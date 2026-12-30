// BANA_WORD_ARCHIVE_TRANSPORT_1238 — use existing UID-bound, server-verified logical shard transport.
Object.defineProperty(window,'banaWordArchiveAccount1238',{configurable:true,get(){
 return window.BanaWordArchive1238?.transport({uidNow:v2Uid,refs,transaction:v2Transaction,storage:localStorage,
 now:()=>Math.floor((Date.now()+28800000)/86400000),
 writeAllowed:async()=>{try{const r=await fetch('https://zxcv10019-max.github.io/b1a4-korean/bana-word-archive-write.json?check='+Date.now(),{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(3000)});return r.ok&&(await r.json()).wordArchiveWrite===true;}catch{return false;}},
 cloudRows:async(doc,uid,today)=>{
  const out=[],daily=window.banaDailyWords,api=window.BanaTopikTodaySync;
  const sources=[doc];if(doc._bana2026VocabularyArchiveV1?.uid===uid&&doc._bana2026VocabularyArchiveV1.fields)sources.push(doc._bana2026VocabularyArchiveV1.fields);
  for(const d of sources){
   try{const raw=await topikReviewUnpack(d[dailyMustCloudField]),bubble=await topikReviewUnpack(d[dailyMustBubbleField]);
     out.push(...(daily?.archiveRows1238?.({days:raw?.days||{},bubbleDays:bubble||{}},true)||[]));}catch{}
   try{const C=window.BanaDailyFreshCandidate,r=d._banaDailyFreshDec22V1;if(r&&C){const v=C.validate(r,uid,C.DAY,r.topik);out.push({day:Date.parse(C.DAY+'T00:00:00Z')/86400000,scope:'daily',source:'daily',rows:v.words});}}catch{}
   try{for(const row of await topikWordArchiveRead(d))out.push({day:row.day,scope:'topik',source:'topik',rows:row.rows});}catch{}
   // Keep all independently saved current variants, never merge incompatible rows.
   try{const r=api.decodeStored(d[topikTodayField]);if(r)out.push({day:r.day,scope:'topik',source:'topik',rows:r.rows});}catch{}
   try{if(d[topikPackedField]){const p=await topikUnpack(d[topikPackedField]),r=api.decodeStored(p.words);if(r)out.push({day:r.day,scope:'topik',source:'topik',rows:r.rows});}}catch{}
  }
  return out;
 }});
}});
