// BANA_TOPIK_WORD_HISTORY_TRANSPORT_START
const topikWordArchiveField='_banaTopikWordHistoryV1';
const topikWordArchiveCap=325000;
async function topikWordArchiveRead(doc){
  const packed=doc?.[topikWordArchiveField];
  if(packed==null)return [];
  if(typeof packed!=='string'||!packed.length||packed.length>topikWordArchiveCap)throw Error('format');
  const packet=packed.startsWith('{')?JSON.parse(packed):await topikReviewUnpack(packed);
  if(packet?.v!==1||!Array.isArray(packet.rows)||packet.rows.length>28)throw Error('format');
  return packet.rows.map(r=>window.BanaTopikTodaySync.normalize(r));
}
async function topikWordArchiveEncode(rows){
  const packet={v:1,rows};
  const encoded=topikCanPack()?await topikReviewPack(packet):JSON.stringify(packet);
  if(encoded.length>topikWordArchiveCap)throw Error('limit');
  return encoded;
}
async function topikWordArchiveCarry(doc,priorWord,nextWord){
  const api=window.BanaTopikTodaySync,previous=api.decodeStored(priorWord),next=api.decodeStored(nextWord);
  if(!previous||!next||previous.day>=next.day||previous.day<next.day-window.BanaTopikWordHistory.days||
     !window.BanaTopikWordHistory.have(previous)&&!previous.quiz)return null;
  const old=await topikWordArchiveRead(doc);
  const merged=window.BanaTopikWordHistory.join(next.day,old,[previous]);
  return JSON.stringify(merged)===JSON.stringify(old)?null:topikWordArchiveEncode(merged);
}
window.banaTopikWordHistoryCloud={
  uid:()=>firebaseAuth.currentUser?.uid||null,
  async run(uid,today,active,local){
    const allowed=()=>this.uid()===uid&&active();
    let legacyPresent=false;
    const run=compact=>firebaseDb.runTransaction(async tx=>{
      if(!allowed())throw Error('auth');
      const ref=refs(uid),snap=await tx.get(ref);
      if(!allowed())throw Error('auth');
      if(!snap.exists)throw Error('unready');
      const doc=snap.data(),old=await topikWordArchiveRead(doc);
      const candidate=await topikReadState(doc).then(s=>window.BanaTopikTodaySync.decodeStored(s.words)).catch(()=>null);
      const api=window.BanaTopikWordHistory;
      // Older clients used one field. Import its last prior day if it hasn't rolled over.
      const next=api.join(today,old,[...local,...(candidate&&candidate.day<today&&(api.have(candidate)||candidate.quiz)?[candidate]:[])]);
      if(!allowed())throw Error('auth');
      if(JSON.stringify(next)===JSON.stringify(old))return next;
      const encoded=await topikWordArchiveEncode(next);
      const patch={[topikWordArchiveField]:encoded};
      legacyPresent=doc[topikPracticeField]!=null||doc[topikTodayField]!=null;
      if(compact){
        patch[topikPackedField]=await topikPack(await topikReadState(doc));
        for(const key of [topikPracticeField,topikTodayField])if(doc[key]!=null)patch[key]=firebase.firestore.FieldValue.delete();
      }
      if(!allowed())throw Error('auth');
      tx.set(ref,patch,{merge:true});
      return next;
    });
    try{return await run(false);}catch(error){
      if(!topikStorageCapacityError(error))throw error;
      if(!legacyPresent||!topikCanPack()||!allowed()||typeof firebase.firestore.FieldValue?.delete!=='function')throw Error('limit');
      try{return await run(true);}catch(retry){if(topikStorageCapacityError(retry))throw Error('limit');throw retry;}
    }
  }
};
// BANA_TOPIK_WORD_HISTORY_TRANSPORT_END
