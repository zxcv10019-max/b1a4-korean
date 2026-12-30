/* BANA_LANGUAGE_LAB_SYNC_1239 — independent versioned additive fields; no legacy writes. */
(function(root){'use strict';
const D=root.BanaLanguageLabData1239;
const types=['dialogue','blocks','verbs','particles'];
const suffix={dialogue:'Dialogue',blocks:'Blocks',verbs:'Verbs',particles:'Particles'};
const field=t=>'_banaLanguageLabProgress1239'+suffix[t]+'V1';
const ids={
 dialogue:new Set(D.dialogues.flatMap(x=>[...x.qs.map(q=>q.id),x.arrange.id])),
 blocks:new Set(D.blocks.map(x=>x.id)),
 verbs:new Set(D.verbs.flatMap(x=>[0,1,2].map(i=>x.id+'-'+i))),
 particles:new Set(D.particles.map(x=>x.id))
};
const sourceID={dialogue:/^s_d_[0-9a-f]{64}-(?:1|2|arrange)$/,blocks:/^s_b_[0-9a-f]{64}$/,verbs:/^s_v_[0-9a-f]{64}-[0-2]$/,particles:/^s_p_[0-9a-f]{64}$/};
const knownID=(t,id)=>ids[t]?.has(id)||sourceID[t]?.test(id);
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x),check=(b,c='lab-progress-format')=>{if(!b)throw Error(c)};
const rid=/^r_[0-9a-f]{32}$/;
const stable=x=>Array.isArray(x)?'['+x.map(stable).join(',')+']':plain(x)?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}':JSON.stringify(x);
const bytes=x=>new TextEncoder().encode(stable(x)).length;
const blank=()=>({v:1,replicas:{}});
function validate(t,p){
 check(types.includes(t));if(p==null)return blank();
 check(plain(p)&&p.v===1&&Object.keys(p).length===2&&plain(p.replicas)&&Object.keys(p.replicas).length<=32&&bytes(p)<=180000);
 const out=blank();
 for(const [device,qs] of Object.entries(p.replicas)){
  check(rid.test(device)&&plain(qs)&&Object.keys(qs).length<=2000);
  const dest={};out.replicas[device]=dest;
  for(const [id,v] of Object.entries(qs)){
   check(knownID(t,id)&&plain(v)&&Object.keys(v).length===2&&Number.isSafeInteger(v.attempts)&&Number.isSafeInteger(v.correct)&&v.attempts>0&&v.attempts<=999999&&v.correct>=0&&v.correct<=v.attempts);
   dest[id]={attempts:v.attempts,correct:v.correct};
  }
 }
 return out;
}
function merge(t,a,b){
 const out=validate(t,a),next=validate(t,b);
 for(const [device,qs] of Object.entries(next.replicas)){
  const dest=out.replicas[device]??={};
  for(const [id,v] of Object.entries(qs)){
   const p=dest[id]||{attempts:0,correct:0};dest[id]={attempts:Math.max(p.attempts,v.attempts),correct:Math.max(p.correct,v.correct)};
  }
 }
 return validate(t,out);
}
const contains=(t,a,b)=>stable(merge(t,a,b))===stable(validate(t,a));
const normalize=x=>Object.fromEntries(types.map(t=>[t,validate(t,x?.[t])]));
function combine(a,b){return Object.fromEntries(types.map(t=>[t,merge(t,a?.[t],b?.[t])]));}
function aggregate(p){
 const out={};for(const t of types){
  const dest=out[t]={};for(const qs of Object.values(validate(t,p?.[t]).replicas))for(const [id,v] of Object.entries(qs)){
   const d=dest[id]??={attempts:0,correct:0};d.attempts+=v.attempts;d.correct+=v.correct;
  }
 }return out;
}
const localKey=a=>'banaLanguageLab1239:local:v1:'+encodeURIComponent(a);
const replicaKey=a=>localKey(a)+':replica';
function localRead(a,storage){
 const text=storage.getItem(localKey(a));if(!text)return normalize(null);
 let data;try{data=JSON.parse(text);}catch{throw Error('lab-local-corrupt');}
 check(data?.schema===1&&plain(data.fields),'lab-local-format');
 return normalize(data.fields);
}
function localWrite(a,p,storage){const fields=normalize(p);storage.setItem(localKey(a),JSON.stringify({schema:1,fields}));return fields;}
function localRecord(a,t,id,correct,storage,random=()=>{
 const b=new Uint8Array(16);root.crypto.getRandomValues(b);return 'r_'+Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');}){
 check(types.includes(t)&&knownID(t,id)&&typeof correct==='boolean');
 const fields=localRead(a,storage);let replica=storage.getItem(replicaKey(a));
 if(!replica){replica=random();check(rid.test(replica),'lab-replica');storage.setItem(replicaKey(a),replica);}
 check(rid.test(replica),'lab-replica');
 const p=fields[t].replicas[replica]??={},v=p[id]||{attempts:0,correct:0};
 p[id]={attempts:Math.min(999999,v.attempts+1),correct:Math.min(999999,v.correct+(correct?1:0))};
 return localWrite(a,fields,storage);
}
function transport({uidNow,refs,transaction,storage,writeAllowed}){
 const active=id=>typeof id==='string'&&id!=='device'&&uidNow()===id&&storage.getItem('banaSyncOwner')===id&&['banaDailyMustLegacyOwnerV1','banaTopikTodayOwnerV1','banaTopikPracticeOwnerV1'].every(k=>!storage.getItem(k)||storage.getItem(k)===id);
 const guard=id=>check(active(id),'lab-progress-owner');
 const permission=async id=>{guard(id);let ok=false;try{ok=await writeAllowed()===true;}catch{}guard(id);return ok;};
 const writable=async id=>{check(await permission(id),'lab-progress-write-off');};
 const server=(snapshot,id)=>{guard(id);check(snapshot?.exists&&snapshot.metadata?.fromCache===false&&snapshot.metadata?.hasPendingWrites===false&&snapshot.isCurrent?.()!==false,'lab-progress-server');return snapshot.data();};
 const parse=doc=>Object.fromEntries(types.map(t=>[t,validate(t,doc[field(t)])]));
 async function sync(id,local){
  guard(id);local=normalize(local);
  let prior=parse(server(await refs(id).get({source:'server'}),id));const merged=combine(prior,local);
  const missing=()=>types.filter(t=>!contains(t,prior[t],local[t]));
  if(!missing().length)return {fields:merged,pending:false,cloudWrite:false};
  if(!await permission(id))return {fields:merged,pending:true,cloudWrite:false};
  const expected=await transaction(async tx=>{
   const ref=refs(id),doc=server(await tx.get(ref),id);const old=parse(doc),next=combine(old,local),patch={};
   for(const t of types)if(!contains(t,old[t],local[t]))patch[field(t)]=next[t];
   if(Object.keys(patch).length){await writable(id);tx.set(ref,patch,{mergeFields:Object.keys(patch)});}
   return next;
  },()=>writable(id));
  const after=parse(server(await refs(id).get({source:'server'}),id));
  for(const t of types)check(contains(t,after[t],expected[t]),'lab-progress-readback');
  guard(id);return {fields:combine(after,local),pending:false,cloudWrite:true};
 }
 return Object.freeze({sync,active});
}
root.BanaLanguageLabSync1239=Object.freeze({types,field,normalize,validate,merge,combine,contains,aggregate,localRead,localWrite,localRecord,localKey,replicaKey,transport});
})(globalThis);
