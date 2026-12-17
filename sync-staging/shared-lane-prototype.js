// Staging-only prototypes. The caller must supply authentication, Firestore Rules transport and an explicit migration gate. No production access by importing.
(function(g){'use strict';
function adaptor(P){
 const id=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(s), hash=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
 const requireOk=(x,m)=>{if(!x)throw Error(m)};
 const prefix=uid=>{requireOk(id(uid),'invalid UID');return 'banaSyncV2/'+uid;};
 const path=(uid,n,h)=>prefix(uid)+'/lanes/'+n+'/revisions/'+h;
 const rootPath=(uid,h)=>prefix(uid)+'/versions/'+h;
 async function plan(uid,fields,prior={}){
  const old=await P.build(uid,fields);
  const docs=[], index=old.docs.find(d=>d.path===old.base).data, laneRevisions=Object.create(null);
  for(const lane of index.lanes.split(',')){
   const oldLane=old.base+'/lanes/'+lane, d=old.docs.find(item=>item.path===oldLane), h=d.data.checksum, newLane=path(uid,lane,h);
   laneRevisions[lane]=h;
   if(prior[lane]===h)continue;
   for(const shard of old.docs.filter(item=>item.path.startsWith(oldLane+'/chunks/'))){
    const p=newLane+shard.path.slice(oldLane.length), bytes=P.size(p,shard.data);
    requireOk(bytes<=P.CAP,'shard oversize');
    docs.push({path:p,data:shard.data,bytes});
   }
   docs.push({path:newLane,data:d.data,bytes:d.bytes});
  }
  const record={schema:2,checksum:old.revision,fieldCount:index.fieldCount,laneRevisions};
  return {revision:old.revision,rootPath:rootPath(uid,old.revision),doc:record,docs};
 }
 async function verify(read,uid,rev){
  requireOk(hash(rev),'invalid revision');
  const base=rootPath(uid,rev), root=await read(base);
  requireOk(root?.schema===2&&root?.checksum===rev&&root.laneRevisions&&Number.isSafeInteger(root.fieldCount),'invalid root');
  const names=Object.keys(root.laneRevisions).sort();
  requireOk(names.every(n=>/^[a-z][a-z0-9-]{0,40}$/.test(n)&&hash(root.laneRevisions[n])),'invalid lane reference');
  return P.verify({revision:rev,base},async p=>{
   if(p===base)return {schema:2,checksum:rev,fieldCount:root.fieldCount,lanes:names.join(',')};
   const tail=p.slice((base+'/lanes/').length),name=tail.split('/')[0],dst=path(uid,name,root.laneRevisions[name])+tail.slice(name.length);
   const doc=await read(dst);
   if(tail===name)requireOk(doc?.checksum===root.laneRevisions[name],'wrong sealed lane');
   else if(doc)requireOk(P.size(dst,doc)<=P.CAP,'shard exceeds byte budget');
   return doc;
  });
 }
 return Object.freeze({plan,verify});
}
if(typeof module==='object')module.exports=adaptor;
else g.BanaLanePlan=adaptor(g.BanaShardPlan);
})(globalThis);
(function(g){'use strict';
const HASH=/^[a-f0-9]{64}$/;
function buildStore({uid,driver,lanePlan,canonical}){
 const good=x=>typeof x==='string'&&HASH.test(x);
 function requireOk(x,code){if(!x)throw Object.assign(Error(code),{code});}
 function check(){requireOk(typeof uid==='string'&&uid&&driver.uid()===uid,'owner-changed');}
 const pointer='banaSyncV2/'+uid+'/pointers/active';
 const base='banaSyncV2/'+uid+'/versions/';
 const read=async p=>{check();const x=await driver.read(p,'server');check();return x;};
 function compare(a,b){
  if(!a||!b)return a===b;
  if(Object.keys(a).length!==Object.keys(b).length)return false;
  return Object.keys(a).every(k=>Object.hasOwn(b,k)&&(a[k] instanceof Uint8Array?
   b[k] instanceof Uint8Array&&a[k].length===b[k].length&&a[k].every((v,i)=>v===b[k][i]):canonical(a[k])===canonical(b[k])));
 }
 async function readAt(revision){
  check();requireOk(good(revision),'invalid-revision');
  const fields=await lanePlan.verify(read,uid,revision);check();return fields;
 }
 async function hydrate(p){
  if(!p)return null;
  requireOk(p.schema===2&&good(p.revision)&&good(p.base),'active-pointer-invalid');
  return {revision:p.revision,fields:await readAt(p.revision)};
 }
 async function stage(fields,prior){
  check();const p=await lanePlan.plan(uid,fields,prior);
  await driver.createMissing(p.docs,compare);check();
  await driver.createMissing([{path:p.rootPath,data:p.doc}],compare);check();
  const restored=await readAt(p.revision);
  requireOk(canonical(restored)===canonical(fields),'server-readback-diff');
  return p;
 }
 async function active(){return hydrate(await read(pointer));}
 function watch(onData,onError){
  check();let generation=0,closed=false;
  const detach=driver.watch(pointer,(doc,meta)=>{
   if(closed||meta?.cache||meta?.pending)return;
   const n=++generation;
   hydrate(doc).then(v=>{if(!closed&&n===generation){check();onData(v);}})
    .catch(e=>{if(!closed&&n===generation)onError(e);});
  },e=>{if(!closed)onError(e);});
  return ()=>{closed=true;++generation;detach();};
 }
 async function save(expected,fields){
  check(); requireOk(good(expected),'expected-revision-invalid');
  const seen=await read(pointer);
  requireOk(seen?.schema===2&&good(seen.base)&&good(seen.revision),'not-active');
  if(seen.revision!==expected)return {kind:'conflict-retained',active:seen.revision};
  const index=await read(base+expected);
  requireOk(index?.schema===2&&index?.checksum===expected&&index.laneRevisions,'prior-index-invalid');
  const next=await stage(fields,index.laneRevisions);
  return driver.transaction(async tx=>{
   check();const head=await tx.read(pointer);check();
   requireOk(head?.schema===2&&good(head.base)&&good(head.revision),'not-active');
   if(head.revision===next.revision)return {kind:'already-saved',revision:next.revision};
   if(head.revision!==expected)return {kind:'conflict-retained',active:head.revision};
   tx.put(pointer,{schema:2,revision:next.revision,base:head.base});
   return {kind:'saved',revision:next.revision};
  });
 }
 return Object.freeze({readAt,stage,active,watch,save});
}
g.BanaContentStore=Object.freeze({buildStore});
if(typeof module==='object')module.exports=g.BanaContentStore;
})(globalThis);
