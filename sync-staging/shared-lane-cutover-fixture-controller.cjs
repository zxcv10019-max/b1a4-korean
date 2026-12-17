
'use strict';
function buildCutoverController({api,canonical,digest,countFields}) {
  let staged=null;
  if(!api||typeof canonical!=='function'||typeof digest!=='function'||typeof countFields!=='function')throw Error('migration not configured');
  function requireOk(v,code){if(!v)throw Object.assign(Error(code),{code});}
  const noActive=async()=>requireOk(!(await api.readActive()),'already-active');
  async function snapshot(){
    const x=await api.readLegacyFromServer();
    requireOk(x&&typeof x.updateTime==='string'&&x.fields&&Object.keys(x.fields).length>0,'legacy-unavailable');
    return {fields:x.fields,at:x.updateTime,hash:await digest(canonical(x.fields))};
  }
  async function attemptStage(){
    staged=null;
    await noActive();
    const src=await snapshot();
    const manifest=await api.writeUnactivatedShards(src.fields);
    requireOk(manifest&&manifest.count>0&&Number.isInteger(manifest.maxBytes)&&
      manifest.maxBytes<=270336&&manifest.sourceHash===src.hash,'shard-receipt-mismatch');
    const observed=await api.readStagedFromServer(manifest.id);
    requireOk(observed&&await digest(canonical(observed))===src.hash,'shard-readback-diff');
    await noActive();
    const totals=countFields(observed);
    requireOk(canonical(totals)===canonical(countFields(src.fields)),'study-counts-differ');
    staged=Object.freeze({revision:manifest.id,sourceHash:src.hash,updateTime:src.at,totals,count:manifest.count,maxBytes:manifest.maxBytes});
    return {...staged};
  }
  async function requestActivation() {
    requireOk(staged,'missing-stage-receipt');
    await noActive();
    // Must return the currently deployed, verified rules receipt. Do not infer from a local flag.
    requireOk(await api.isLegacyReadOnlyAndReady(),'legacy-not-frozen');
    const latest=await snapshot();
    requireOk(latest.at===staged.updateTime&&latest.hash===staged.sourceHash,'cloud-changed-restage');
    const current=await api.readStagedFromServer(staged.revision);
    requireOk(current&&await digest(canonical(current))===latest.hash,'shard-readback-diff');
    // The driver must condition creation on absence and never write the legacy document.
    await api.createActiveIfAbsent(staged.revision,latest.hash,latest.at);
    const active=await api.readActive();
    requireOk(active?.revision===staged.revision,'active-pointer-not-confirmed');
    return {...staged,active:true};
  }
  return Object.freeze({attemptStage,requestActivation});
}
module.exports={buildCutoverController};
