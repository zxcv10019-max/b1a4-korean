/* Local encrypted scratch read-back; never opens the app's database, writes Firestore, modifies originals, or keeps plaintext. */
(function(g){'use strict';
const E=new TextEncoder(),D=new TextDecoder('utf-8',{fatal:true});
const need=(x,code)=>{if(!x)throw Object.assign(new Error(code),{code});};
const own=(o,k)=>Object.hasOwn(o,k);
const fingerprint=async bytes=>new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
const bytesEq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const asJson=x=>g.BanaReconciliation.readOnly.canonical(x);
async function scratch(entries,still=()=>true,idb=indexedDB){
 need(entries instanceof Map&&entries.size>0&&entries.size<=5000,'retention-size');
 need(still(),'account');
 const name='bana-audit-v4-independent-'+crypto.randomUUID(),key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const expected=new Map();let total=0;
 for(const [id,value] of entries){
  need(still(),'account');
  const bytes=E.encode(asJson(value));total+=bytes.length;
  need(typeof id==='string'&&id.length<280&&total<=32*1024*1024,'retention-bytes');
  const nonce=crypto.getRandomValues(new Uint8Array(12));
  const additionalData=E.encode(id);
  expected.set(id,{digest:await fingerprint(bytes),nonce,cipher:await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce,additionalData},key,bytes)});
 }
 let db;
 const cleared=()=>new Promise((res,rej)=>{const q=idb.deleteDatabase(name);q.onsuccess=()=>res();q.onerror=q.onblocked=()=>rej(Error('scratch-delete-failed'));});
 const open=()=>new Promise((res,rej)=>{const q=idb.open(name,1);q.onupgradeneeded=()=>q.result.createObjectStore('encrypted');q.onsuccess=()=>res(q.result);q.onerror=q.onblocked=()=>rej(Error('scratch-open-failed'));});
 const transact=(mode,fn)=>new Promise((res,rej)=>{const tx=db.transaction('encrypted',mode), s=tx.objectStore('encrypted'), r=fn(s);tx.oncomplete=()=>res(r?.result);tx.onerror=tx.onabort=()=>rej(tx.error||Error('scratch-transaction'));});
 try{
  db=await open();
  await transact('readwrite',s=>{for(const [id,v] of expected)s.add({id,nonce:v.nonce,cipher:v.cipher},id);});
  db.close();db=null;
  need(still(),'account');
  db=await open();
  const stored=await transact('readonly',s=>s.getAll());
  need(stored.length===expected.size&&new Set(stored.map(r=>r.id)).size===expected.size,'retention-row-count');
  for(const {id,nonce,cipher} of stored){
   need(still(),'account');
   need(expected.has(id),'retention-unexpected-id');
   const bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:nonce,additionalData:E.encode(id)},key,cipher));
   const original=entries.get(id),decoded=JSON.parse(D.decode(bytes));
   need(bytesEq(expected.get(id).digest,await fingerprint(bytes))&&asJson(original)===asJson(decoded),'retention-content');
  }
  return {verified:stored.length,bytes:total};
 }finally{if(db)db.close();await cleared();}
}
function packet(ctx){
 const {uid,captures,recon,practice,freshScan}=ctx, records=new Map();
 let android=0,practiceOnly=0,unknown=0;
 const rawContainers=new Map();
 const key=(p)=>String(p||'').trim();
 function add(id,data){need(id&& !records.has(id),'duplicate-retention-id');records.set(id,data);}
 for(const r of recon.retention){
  // Every record or original field is kept in its own envelope, each source separate.
  need(r.cloud?.observed||r.android?.observed,'retention-no-variant');
  add('android-diff:'+r.id,{field:r.field,key:r.key,cloud:r.cloud,android:r.android});android++;
 }
 for(const r of practice.retention||[]){
  const id=key(r.id||r.alias);need(id,'retention-practice-id');
  add('one-source:'+id,r);practiceOnly++;
 }
 const isPractice=k=>/^_bana(?:Topik|DailyMust)/.test(k);
 for(const [k,v] of Object.entries(recon.rawFields)) if(isPractice(k))rawContainers.set('raw:cloud:'+k,v);
 const keyIsRelevant=k=>/^bana_(?:daily_word_pocket|topik_|weekly_)|^banaTopik|^banaSyncJournal:/.test(k);
 for(const role of ['web','windows','android','fresh']){
  const cap=captures[role];if(!cap)continue;
  for(const [k,v] of cap.local.entries) if(keyIsRelevant(k))rawContainers.set('raw:'+role+':'+k,v);
  for(const [i,v] of (cap.local.isolated||[]).entries()) {rawContainers.set('raw:'+role+':isolated:'+i,v);unknown++;}
 }
 // Raw source packets are verification only; no synthesized stats, merging or replacing keys.
 for(const [id,v] of rawContainers)add(id,v);
 return {records,android,expectedAndroid:recon.expectedAndroid,practiceOnly,raw:rawContainers.size,unknown,freshScan};
}
g.BanaAuditRetention=Object.freeze({scratch,packet});
})(globalThis);
