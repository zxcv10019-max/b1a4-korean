// BANA_WEEKLY_DICTATION_CLOUD_V1: independent of older TOPIK and review fields.
const topikWeeklyDictationField='_banaWeeklyDictationV1';
window.banaWeeklyDictationCloud={
  uid:()=>firebaseAuth.currentUser?.uid||null,
  async run(uid,active,merge){
    const authorized=()=>firebaseAuth.currentUser?.uid===uid&&active();
    if(!authorized())throw Error('auth');
    return firebaseDb.runTransaction(async tx=>{
      const ref=refs(uid),snap=await tx.get(ref);
      if(!authorized())throw Error('auth');
      if(!snap.exists)throw Error('unready');
      const before=await topikReviewUnpack(snap.data()?.[topikWeeklyDictationField]);
      const next=merge(before);
      if(JSON.stringify(before)!==JSON.stringify(next)){
        const value=await topikReviewPack(next);
        if(value.length>240000)throw Error('limit');
        if(!authorized())throw Error('auth');
        tx.set(ref,{[topikWeeklyDictationField]:value},{merge:true});
      }
      if(!authorized())throw Error('auth');
      return next;
    });
  }
};
