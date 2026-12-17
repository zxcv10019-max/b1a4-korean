/* Staging candidate. Requires an injected, owner-scoped store. No network/config/activation UI. */
(function(g){'use strict';
const P=g.BanaShardPlan||(typeof require==='function'?require('./shard-plan.js'):null);
const fail=code=>Object.assign(Error(code),{code});
const expect=(yes,code)=>{if(!yes)throw fail(code);};
const hash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const id=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(s);
const dataBytes=(a,b)=>a instanceof Uint8Array&&b instanceof Uint8Array&&a.length===b.length&&a.every((v,i)=>v===b[i]);
const equal=(a,b)=>{
 if(!a||!b)return a===b;
 return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>{
  if(!Object.hasOwn(b,k))return false;
  return a[k] instanceof Uint8Array?dataBytes(a[k],b[k]):P.canonical(a[k])===P.canonical(b[k]);
 });
};
function gate(uid,revision,old,e){
 expect(e?.owner===uid&&e.revision===revision&&e.legacyUpdateTime===old,'evidence-mismatch');
 expect(hash(e.backupDigest)&&e.reopened===true&&e.recordIdsChecked===true&&e.quarantineResolved===true,'backup-or-records-unverified');
 expect(e.pendingDevices&&['web','windows','android'].every(k=>hash(e.pendingDevices[k]?.digest)&&e.pendingDevices[k].verified===true&&e.pendingDevices[k].runningProtocol===2),'client-evidence-missing');
 expect(e.noUnresolvedConflicts===true&&e.legacyFrozenAndCompared===true,'cutover-not-safe');
}
class Store{
 constructor({uid,driver,stagingOnly=true}){
  expect(id(uid)&&driver?.uid()===uid,'account');
  expect(stagingOnly&&driver.stagingOnly===true,'no-production-adapter');
  this.uid=uid;this.driver=driver;
 }
 check(){expect(this.driver.uid()===this.uid,'account');}
 get base(){return 'banaSyncV2/'+this.uid}
 get activePath(){return this.base+'/pointers/active'}
 plan(fields){this.check();return P.build(this.uid,fields);}
 async readVersion(revision){
  this.check();expect(hash(revision),'version');
  const base=this.base+'/versions/'+revision;
  const fields=await P.verify({base,revision},p=>this.driver.read(p,'server'));
  this.check();return fields;
 }
 async stage(fields){
  this.check();const planned=await this.plan(fields);
  // Each document is create-only. Publish index last to seal the snapshot.
  // A partial run is invisible. Retrying checks existing bytes instead of overwriting them.
  const manifest=planned.docs.find(x=>x.path===planned.base);
  for(const docs of [planned.docs.filter(x=>x.path!==planned.base),[manifest]]){
   await this.driver.createMissing(docs.map(x=>({path:x.path,data:x.data})),equal);
   this.check();
  }
  const restored=await this.readVersion(planned.revision);
  expect(P.canonical(restored)===P.canonical(fields),'readback-diff');
  return {revision:planned.revision,docs:planned.docs.length,bytes:Math.max(...planned.docs.map(x=>x.bytes)),readback:true};
 }
 async active(){
  this.check();const head=await this.driver.read(this.activePath,'server');this.check();
  if(!head)return null;
  expect(head.schema===2&&hash(head.revision),'active-pointer-invalid');
  const fields=await this.readVersion(head.revision);
  return {revision:head.revision,fields};
 }
 watch(active,onError){
  this.check();let generation=0,closed=false;
  const unwatch=this.driver.watch(this.activePath,(doc,meta)=>{
   if(closed||meta?.cache||meta?.pending)return;
   const token=++generation;
   (async()=>{
    this.check();
    if(!doc){if(token===generation&&!closed)active(null);return;}
    expect(doc.schema===2&&hash(doc.revision),'active-pointer-invalid');
    const fields=await this.readVersion(doc.revision);
    if(token===generation&&!closed&&this.driver.uid()===this.uid)active({revision:doc.revision,fields});
   })().catch(e=>{if(token===generation&&!closed)onError(e);});
  },onError);
  return ()=>{closed=true;++generation;unwatch();};
 }
 async activateForEmulator(revision,evidence){
  this.check();expect(hash(revision),'version');
  await this.readVersion(revision); // fail before writing a pointer if anything vanished or was corrupted
  return this.driver.transaction(async tx=>{
   this.check();
   const previous=await tx.read(this.activePath),legacy=await tx.readLegacy(this.uid);
   expect(hash(legacy?.revision)&&typeof legacy?.updateTime==='string','legacy-unverified');
   gate(this.uid,revision,legacy.updateTime,evidence);
   expect(evidence.legacyDigest===legacy.revision,'legacy-changed');
   expect(!previous,'already-active');
   tx.put(this.activePath,{schema:2,revision,base:legacy.revision});
  });
 }
 async save(expected,fields){
  const proposal=await this.stage(fields);this.check();
  return this.driver.transaction(async tx=>{
   this.check();const active=await tx.read(this.activePath);
   expect(active?.schema===2&&hash(active.revision)&&hash(active.base),'not-active');
   if(active.revision===proposal.revision)return {kind:'already-saved',...proposal};
   if(active.revision!==expected)return {kind:'conflict-retained',active:active.revision,...proposal};
   tx.put(this.activePath,{schema:2,revision:proposal.revision,base:active.base});
   return {kind:'saved',...proposal};
  });
 }
}
g.BanaV2Draft=Object.freeze({Store,equal});
if(typeof module==='object')module.exports=g.BanaV2Draft;
})(globalThis);
