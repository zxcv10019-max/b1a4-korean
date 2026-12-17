(function(g){'use strict';
const DEMO='demo-bana-gate-local';
const must=(b,m)=>{if(!b)throw Error(m)};
const bytes=(v)=>v instanceof Uint8Array;
function newDriver(fb){
 must(location.hostname==='127.0.0.1'&&fb.app().options.projectId===DEMO,'emulator only');
 const db=fb.firestore(),auth=fb.auth();
 const ref=path=>db.doc(path), uid=()=>auth.currentUser?.uid;
 const enc=data=>Object.fromEntries(Object.entries(data).map(([k,v])=>[k,bytes(v)?fb.firestore.Blob.fromUint8Array(v):v]));
 const dec=s=>!s.exists?null:Object.fromEntries(Object.entries(s.data()).map(([k,v])=>[k,v instanceof fb.firestore.Blob?v.toUint8Array():v]));
 function account(){must(!!uid(),'auth changed');}
 return {stagingOnly:true,uid,
  read:async p=>{account();return dec(await ref(p).get({source:'server'}));},
  watch:(p,ok,bad)=>ref(p).onSnapshot({includeMetadataChanges:true},s=>ok(dec(s),{cache:s.metadata.fromCache,pending:s.metadata.hasPendingWrites}),bad),
  createMissing:async(docs,equal)=>{
   for(let i=0;i<docs.length;i+=6){
    account();const batch=docs.slice(i,i+6);
    await db.runTransaction(async tx=>{
     const seen=await Promise.all(batch.map(d=>tx.get(ref(d.path))));
     account();
     batch.forEach((d,i)=>{
      const before=dec(seen[i]);
      if(before)must(equal(d.data,before),'existing immutable data differs');
      else tx.set(ref(d.path),enc(d.data));
     });
    });
   }
  },
  transaction:work=>db.runTransaction(t=>work({
   read:async p=>dec(await t.get(ref(p))),
   put:(p,v)=>t.set(ref(p),enc(v)),
   // Test marker stands in for SDK/REST CAS of exact legacy doc. Not a production hash adapter.
   readLegacy:async u=>dec(await t.get(ref('b1a4StudyData/'+u)))
  }))
 };
}
g.banaEmulatorDriver=newDriver;
})(globalThis);
