/* One-time first-device hydration. Local quarantine is separate from V1 and encrypted user archives. */
(function(g){'use strict';
const SIDES=new Set(('bana_daily_word_pocket_v1 bana_topik_i_mock_v1 bana_topik_april_17week_v1 bana_topik_daily_grammar_v1 banaTopikPracticeChecksV1 banaTopikPracticeKeepLocalWordsV1 banaTopikPracticeLocalResetV1 bana_topik_reset_day_undo_v1 bana_topik_weekly_past_v1 bana_weekly_dictation_v1 bana_weekly_daily150_v1 bana_topik_official_packs_v1 bana_topik_official_annotations_v1 bana_topik_official_mistakes_v1 bana_course_p1_plan_v1').split(' '));
const OWNERS=['banaSyncOwner','banaTopikTodayOwnerV1','banaTopikPracticeOwnerV1','banaDailyMustLegacyOwnerV1','banaFoxProgressOwnerV1','bana_topik_weekly_past_v1:owner'];
const marker=uid=>'banaSyncV2Primary:'+uid, journal=uid=>'banaSyncV2Journal:'+uid, ID=/^[a-zA-Z0-9_-]{1,128}$/;
const err=code=>Object.assign(Error(code),{code});
const sanitizedKeys=(storage,uid,main)=>{
 if(!ID.test(uid)||!Array.isArray(main))throw err('v2-owner');
 const suffix=':'+uid, legacyJournal='banaSyncJournal'+suffix, fox='banaFoxPassedWordsV1'+suffix, present=Array.from({length:storage.length},(_,i)=>storage.key(i));
 const owns=k=>SIDES.has(k)||[...SIDES].some(n=>k===n+suffix||k===n+':account'+suffix)||k===fox||k==='bana_daily_word_pocket_v1'+suffix+':migrated'||
  ['banaTopikTodayBackupV1','banaTopikPriorCloudV1'].some(n=>k.startsWith(n+suffix+':')&&/^\d{4}-\d{2}-\d{2}$/.test(k.slice(n.length+suffix.length+1)));
 const side=present.filter(k=>k&&owns(k)).sort();
 const keys=[...new Set([...main,...side,...OWNERS,legacyJournal])].sort();
 return {keys,side};
};
const capture=(storage,keys)=>Object.fromEntries(keys.map(k=>[k,storage.getItem(k)]));
function atomicLocal(storage,pairs,check){
 const keys=Object.keys(pairs),original=capture(storage,keys);
 const store=(k,v)=>v===null?storage.removeItem(k):storage.setItem(k,v);
 if(!check())throw err('v2-account-changed-before-apply');
 try{
  for(const k of keys)store(k,pairs[k]);
  if(!check()||keys.some(k=>storage.getItem(k)!==pairs[k]))throw err('v2-local-readback-mismatch');
 }catch(cause){
  // Roll back partial local writes. Even if storage denies rollback, the whole
  // original raw snapshot was verified before the first mutation.
  for(const k of keys){try{store(k,original[k]);}catch{}}
  throw cause;
 }
}
async function stash(indexedDB,uid,raw,canonical){
 const bytes=new TextEncoder().encode(canonical(raw));
 const checksum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 const key='before-v2:'+uid+':'+checksum, db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open('BanaForestV2LocalQuarantine',1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('snapshots'))r.result.createObjectStore('snapshots');};
  r.onerror=r.onblocked=()=>reject(err('v2-quarantine-unavailable'));r.onsuccess=()=>resolve(r.result);
 });
 try{
  await new Promise((resolve,reject)=>{
   const txn=db.transaction('snapshots','readwrite'), store=txn.objectStore('snapshots'), old=store.get(key);
   old.onsuccess=()=>{if(!old.result)store.add({schema:2,uid,checksum,raw},key);};
   txn.oncomplete=resolve;txn.onabort=txn.onerror=()=>reject(err('v2-quarantine-write-failed'));
  });
  const saved=await new Promise((resolve,reject)=>{
   const req=db.transaction('snapshots','readonly').objectStore('snapshots').get(key);
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(err('v2-quarantine-read-failed'));
  });
  if(saved?.uid!==uid||saved.checksum!==checksum||canonical(saved.raw)!==canonical(raw))throw err('v2-quarantine-readback-mismatch');
  return {key,checksum};
 }finally{db.close();}
}
async function install({uid,storage,indexedDB,canonical,mainKeys,fields,remoteSignature,check}){
 if(!ID.test(uid)||!check()||OWNERS.some(k=>{const x=storage.getItem(k);return x&&x!==uid;}))throw err('v2-owner-marker-hold');
 if(storage.getItem(marker(uid))==='verified')return {initialized:false};
 const {keys,side}=sanitizedKeys(storage,uid,mainKeys),raw=capture(storage,keys);
 await stash(indexedDB,uid,raw,canonical);
 if(!check()||canonical(capture(storage,sanitizedKeys(storage,uid,mainKeys).keys))!==canonical(raw))throw err('v2-local-changed-during-archive');
 const pairs=Object.fromEntries(side.map(k=>[k,null]));
 // Suppress V1 unscoped daily re-import and record initial same-UID base.
 Object.assign(pairs, fields, {banaSyncOwner:uid,banaDailyMustLegacyOwnerV1:uid,[journal(uid)]:JSON.stringify({base:remoteSignature,pending:false}),[marker(uid)]:'verified'});
 atomicLocal(storage,pairs,check);
 return {initialized:true};
}
g.BanaV2Primary=Object.freeze({install,marker,journal});
})(globalThis);
