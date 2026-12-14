// BANA_DAILY_MUST_CLOUD_V1: separate from TOPIK and Sunday dictation.
const dailyMustCloudField='_banaDailyMustProgressV1';
window.banaDailyMustCloud={
  uid:()=>firebaseAuth.currentUser?.uid||null,
  watch(uid,changed){
    if(firebaseAuth.currentUser?.uid!==uid)return ()=>{};
    let previous;
    return refs(uid).onSnapshot(snap=>{
      if(firebaseAuth.currentUser?.uid!==uid||snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;
      const value=snap.exists?snap.data()?.[dailyMustCloudField]:null;
      if(value!==previous){previous=value;changed();}
    },()=>{});
  },
  async run(uid,active,merge){
    const allowed=()=>firebaseAuth.currentUser?.uid===uid&&active();
    if(!allowed())throw Error('auth');
    return firebaseDb.runTransaction(async tx=>{
      const ref=refs(uid),snap=await tx.get(ref);
      if(!allowed())throw Error('auth');
      if(!snap.exists)throw Error('unready');
      const raw=snap.data()?.[dailyMustCloudField];
      const before=await topikReviewUnpack(raw);
      const next=merge(before);
      if(!raw&&!Object.keys(next.days||{}).length)return next;
      if(JSON.stringify(before)!==JSON.stringify(next)){
        const value=await topikReviewPack(next);
        if(value.length>96000)throw Error('limit');
        if(!allowed())throw Error('auth');
        tx.set(ref,{[dailyMustCloudField]:value},{merge:true});
      }
      if(!allowed())throw Error('auth');
      return next;
    });
  }
};
