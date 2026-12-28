// BANA_2027_SEASON_TRANSPORT — append-only epoch metadata through existing account-scoped shard connector.
const seasonPlanField='_bana2027VocabularyPlanV1',seasonArchiveField='_bana2026VocabularyArchiveV1',seasonReviewField='_bana2027RecognitionReviewsV1';
const seasonOldFields=[dailyMustCloudField,dailyMustCheck15Field,dailyMustCheckMissesField,dailyMustCheck60Field,dailyMustCheck60WrongField,dailyMustBubbleField,
 topikTodayField,topikPracticeField,topikPackedField,topikWordArchiveField,topikWeeklyDictationField,topikWeekly150Field,'_banaDailyReallocationV1','_banaDailyFreshDec22V1'];
const seasonStable=x=>Array.isArray(x)?x.map(seasonStable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,seasonStable(x[k])])):x;
const seasonEq=(a,b)=>JSON.stringify(seasonStable(a))===JSON.stringify(seasonStable(b));
const seasonNow=()=>Math.floor((Date.now()+8*3600000)/86400000);
const seasonAllowed=uid=>v2Uid()===uid&&localStorage.getItem('banaSyncOwner')===uid&&window.Bana2027Season.current(seasonNow());
async function seasonLocalArchive(uid){
 if(!seasonAllowed(uid))throw Error('season-account');
 // All old date-keyed entries are left in place. This independent archive is
 // immutable and includes original local-only story data, never uploaded.
 const keys=['bana_topik_april_17week_v1','bana_daily_word_pocket_v1:'+encodeURIComponent(uid),
 'bana_daily_word_pocket_v1','bana_weekly_dictation_v1','bana_weekly_daily150_v1','bana_story_progress_account_preview_v2:'+encodeURIComponent(uid)];
 const raw=Object.fromEntries(keys.flatMap(k=>{const v=localStorage.getItem(k);if(v==null)return [];
   if(['bana_weekly_dictation_v1','bana_weekly_daily150_v1'].includes(k)){try{const map=JSON.parse(v);return Object.hasOwn(map,'account:'+uid)?[[k,JSON.stringify({['account:'+uid]:map['account:'+uid]})]]:[];}catch{return [];}}
   if(k==='bana_daily_word_pocket_v1'&&localStorage.getItem('banaDailyMustLegacyOwnerV1')!==uid)return [];
   return [[k,v]];
 }));
 const text=JSON.stringify(raw),sum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,'0')).join('');
 const db=await new Promise((ok,no)=>{const r=indexedDB.open('BanaForest2027Archives',1);r.onupgradeneeded=()=>r.result.createObjectStore('archives');r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=()=>no(Error('season-local-archive'));});
 const id='2026:'+uid;
 try{
   await new Promise((ok,no)=>{const tx=db.transaction('archives','readwrite'),store=tx.objectStore('archives'),get=store.get(id);
     get.onsuccess=()=>{if(!get.result){if(!seasonAllowed(uid)){tx.abort();return;}store.add({v:1,uid,raw,sum},id);}};
     tx.oncomplete=ok;tx.onerror=tx.onabort=()=>no(Error('season-local-archive'));});
   const saved=await new Promise((ok,no)=>{const r=db.transaction('archives','readonly').objectStore('archives').get(id);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(Error('season-local-archive'));});
   const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(saved?.raw)))),x=>x.toString(16).padStart(2,'0')).join('');
   if(saved?.uid!==uid||actual!==saved?.sum||!seasonAllowed(uid))throw Error('season-local-archive-readback');
 }finally{db.close();}
}
window.bana2027Cloud={
 uid:v2Uid,
 async prepare(uid,saturday){
  const S=window.Bana2027Season;if(!seasonAllowed(uid))throw Error('season-account');
  await seasonLocalArchive(uid);
  const pair=await v2Transaction(async tx=>{
    if(!seasonAllowed(uid))throw Error('season-account');
    const ref=refs(uid),snap=await tx.get(ref);if(!snap.exists||!seasonAllowed(uid))throw Error('season-account');
    const doc=snap.data(),old=doc[seasonArchiveField],plan=doc[seasonPlanField];
    if(plan||old){
      if(!plan||!old||plan.uid!==uid||old.uid!==uid||plan.start!==S.START||plan.saturday!==saturday)throw Error('season-existing-receipt');
      return {plan,archive:old};
    }
    const stock=S.chooseSources(doc,parseCards);
    const archive={v:1,uid,cutoff:'2026-12-31',fields:Object.fromEntries(seasonOldFields.filter(k=>Object.hasOwn(doc,k)).map(k=>[k,structuredClone(doc[k])]))};
    const receipt={...stock,uid,saturday,startedAt:Date.now()};
    // New fields only. Never replace, clear, or merge the original learning records.
    tx.set(ref,{[seasonPlanField]:receipt,[seasonArchiveField]:archive},{merge:true});
    return {plan:receipt,archive};
  });
  const snap=await refs(uid).get({source:'server'});
  if(!seasonAllowed(uid)||!snap.exists||snap.metadata.fromCache||snap.metadata.hasPendingWrites||!seasonEq(snap.data()[seasonPlanField],pair.plan)||!seasonEq(snap.data()[seasonArchiveField],pair.archive))throw Error('season-readback');
  return pair.plan;
 },
 async review(uid,track,d,index,correct){
   const S=window.Bana2027Season;
   if(!seasonAllowed(uid)||!['daily','topik'].includes(track)||d>seasonNow()||!Number.isInteger(index))throw Error('season-review-account');
   const result=await v2Transaction(async tx=>{
     const ref=refs(uid),snap=await tx.get(ref);if(!snap.exists||!seasonAllowed(uid))throw Error('season-review-account');
     const doc=snap.data(),plan=doc[seasonPlanField];if(plan?.uid!==uid)throw Error('season-review-plan');
     const rows=S.review(plan,d,plan.saturday)[track];if(index<0||index>=rows.length)throw Error('season-review-question');
     const prior=doc[seasonReviewField]||{},date=S.iso(d),old=prior[date]?.[track]||{passed:[],missed:[]};
     const next={passed:[...new Set([...old.passed,...(correct?[index]:[])])].sort((a,b)=>a-b),missed:[...new Set([...old.missed,...(!correct?[index]:[])])].sort((a,b)=>a-b)};
     tx.set(ref,{[seasonReviewField]:{...prior,[date]:{...prior[date],[track]:next}}},{merge:true});return next;
   });
   const snap=await refs(uid).get({source:'server'}),r=snap.data()?.[seasonReviewField]?.[window.Bana2027Season.iso(d)]?.[track];
   if(!seasonAllowed(uid)||!snap.exists||snap.metadata.fromCache||snap.metadata.hasPendingWrites||!r||!result.passed.every(x=>r.passed.includes(x))||!result.missed.every(x=>r.missed.includes(x)))throw Error('season-review-receipt');
   return r;
 },
 async reviewState(uid){
   if(!seasonAllowed(uid))throw Error('season-account');
   const snap=await refs(uid).get({source:'server'});
   if(!seasonAllowed(uid)||!snap.exists||snap.metadata.fromCache||snap.metadata.hasPendingWrites)throw Error('season-review-receipt');
   return snap.data()[seasonReviewField]||{};
 }
};
