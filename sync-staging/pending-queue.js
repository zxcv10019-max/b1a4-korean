/* Synthetic queue proposal. It never activates or decides conflicts. */
(function(g){'use strict';
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const need=(x,c)=>{if(!x)throw Object.assign(Error(c),{code:c});};
const retryable=e=>['unavailable','deadline-exceeded','offline','aborted'].includes(String(e?.code||''));
class Queue{
 constructor(store,journal){
  need(store?.driver?.stagingOnly,'testing-only');
  this.store=store;this.journal=journal;this.flight=null;
 }
 async capture(expected,fields){
  this.store.check();need(hash(expected),'missing-base');
  const {revision}=await this.store.plan(fields);this.store.check();
  const id=this.store.uid+':'+expected+':'+revision;
  const previous=await this.journal.get(id);
  if(previous)return previous;
  const row={id,uid:this.store.uid,expected,revision,fields,state:'pending',stagedAt:Date.now()};
  await this.journal.create(row);return (await this.journal.get(id))||row;
 }
 drain(){
  if(!this.flight)this.flight=this.replay().finally(()=>{this.flight=null;});
  return this.flight;
 }
 async replay(){
  this.store.check();
  const rows=await this.journal.list(this.store.uid),results=[];
  for(const row of rows){
   this.store.check();need(row.uid===this.store.uid,'foreign-row');
   if(row.state!=='pending')continue;
   need((await this.store.plan(row.fields)).revision===row.revision,'local-checksum-failed');
   try{
    const result=await this.store.save(row.expected,row.fields);
    need(result.revision===row.revision,'ack-mismatch');
    if(result.kind==='conflict-retained'){
     await this.journal.hold(row.id,result.active);
     results.push({id:row.id,state:'conflict-held'});break;
    }
    need(['saved','already-saved'].includes(result.kind),'not-acknowledged');
    await this.journal.remove(row.id);
    results.push({id:row.id,state:'saved'});
   }catch(e){
    if(!retryable(e))throw e;
    results.push({id:row.id,state:'still-local'});break;
   }
  }
  return results;
 }
}
function browserJournal(idb,name='bana-v2-synthetic-journal'){
 need(g.location?.hostname==='127.0.0.1','testing-only');
 const open=()=>new Promise((res,rej)=>{
  const r=idb.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore('pending',{keyPath:'id'});
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(Error('journal-blocked'));
 });
 async function work(mode,f){
  const db=await open();
  try{return await new Promise((res,rej)=>{
   const tx=db.transaction('pending',mode),table=tx.objectStore('pending'),out=f(table);
   tx.oncomplete=()=>res(out?.result);tx.onabort=()=>rej(tx.error);tx.onerror=()=>rej(tx.error);
  });}finally{db.close();}
 }
 return {
  get:id=>work('readonly',s=>s.get(id)),
  create:row=>work('readwrite',s=>s.add(row)).catch(e=>{if(e?.name!=='ConstraintError')throw e;}),
  list:async uid=>(await work('readonly',s=>s.getAll())).filter(row=>row.uid===uid).sort((a,b)=>a.stagedAt-b.stagedAt),
  remove:id=>work('readwrite',s=>s.delete(id)),
  hold:(id,active)=>work('readwrite',s=>{const get=s.get(id);get.onsuccess=()=>{if(get.result)s.put({...get.result,state:'conflict-held',active});};})
 };
}
g.BanaV2QueueDraft=Object.freeze({Queue,browserJournal});
if(typeof module==='object')module.exports=g.BanaV2QueueDraft;
})(globalThis);
