/* Staging integration candidate; no Firebase contact until a method is explicitly invoked. */
(function(g){'use strict';
function makeFirebaseDriver(fb,{uid:expected,projectId='b1a4-cc0af'}){
 const must=(x,msg)=>{if(!x)throw Error(msg)};
 must(fb?.app?.().options?.projectId===projectId,'different-project');
 const auth=fb.auth(),db=fb.firestore(), uid=()=>auth.currentUser?.uid||null;
 const base='banaSyncV2/'+expected+'/', pointer=base+'pointers/active';
 function guard(){must(uid()===expected&&/^[A-Za-z0-9_-]{1,128}$/.test(expected),'owner-changed');}
 function ref(p){guard();must(typeof p==='string'&&p.startsWith(base)&&!p.includes('//'),'outside-owner-scope');return db.doc(p);}
 const enc=v=>Object.fromEntries(Object.entries(v).map(([k,w])=>[k,w instanceof Uint8Array?fb.firestore.Blob.fromUint8Array(w):w]));
 const dec=s=>!s.exists?null:Object.fromEntries(Object.entries(s.data()).map(([k,w])=>[k,w instanceof fb.firestore.Blob?w.toUint8Array():w]));
 async function read(p){const s=await ref(p).get({source:'server'});guard();return dec(s);}
 function watch(p,next,onError){
  must(p===pointer,'watch-path');
  return ref(p).onSnapshot({includeMetadataChanges:true},s=>{
   if(uid()!==expected)return;
   next(dec(s),{cache:s.metadata.fromCache,pending:s.metadata.hasPendingWrites});
  },onError);
 }
 async function createMissing(docs,equal){
  for(let i=0;i<docs.length;i+=5){
   const batch=docs.slice(i,i+5);
   must(batch.every(d=>d.path!==pointer),'stage-cannot-activate');
   await db.runTransaction(async tx=>{
    const refs=batch.map(d=>ref(d.path)), results=await Promise.all(refs.map(r=>tx.get(r)));
    guard();
    results.forEach((s,j)=>{const existing=dec(s);if(existing)must(equal(existing,batch[j].data),'immutable-shard-diff');else tx.set(refs[j],enc(batch[j].data));});
   });
   guard();
  }
 }
 function transaction(work){
  return db.runTransaction(async tx=>{
   guard();let observed=false, exists=false;
   return work({
    async read(p){must(p===pointer,'unexpected-transaction-read');const s=await tx.get(ref(p));guard();observed=true;exists=s.exists;return dec(s);},
    put(p,value){guard();must(p===pointer&&observed&&exists,'initial-pointer-admin-only');tx.update(ref(p),enc(value));}
   });
  });
 }
 return Object.freeze({uid,read,watch,createMissing,transaction});
}
g.BanaFirebaseShardDriver=Object.freeze({makeFirebaseDriver});
if(typeof module==='object')module.exports=g.BanaFirebaseShardDriver;
})(globalThis);