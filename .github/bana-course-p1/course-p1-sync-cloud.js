// Independent versioned field in the same authenticated account document.
// Older backup and TOPIK versions write only their own fields with merge.
window.banaCourseP1Cloud={
  uid:()=>firebaseAuth.currentUser?.uid||null,
  eligible(uid){
    const actual=firebaseAuth.currentUser?.uid;
    return !!uid&&actual===uid&&localStorage.getItem('banaSyncOwner')===uid&&
      ['banaTopikPracticeOwnerV1','banaTopikTodayOwnerV1'].every(k=>{
        const owner=localStorage.getItem(k);return !owner||owner===uid;
      });
  },
  watch(uid,active,receive){
    if(!this.eligible(uid)||!active())return ()=>{};
    return refs(uid).onSnapshot({includeMetadataChanges:true},snap=>{
      if(!this.eligible(uid)||!active()||snap.metadata.fromCache||snap.metadata.hasPendingWrites||!snap.exists)return;
      receive(snap.data()?._banaCourseP1V1??null);
    },()=>{});
  },
  async run(uid,active,reduce){
    const allowed=()=>this.eligible(uid)&&active();
    if(!allowed())throw Error('p1-auth');
    return firebaseDb.runTransaction(async tx=>{
      if(!allowed())throw Error('p1-auth');
      const ref=refs(uid),snap=await tx.get(ref);
      if(!allowed())throw Error('p1-auth');
      if(!snap.exists)throw Error('p1-unready');
      const field='_banaCourseP1V1',doc=snap.data(),before=doc?.[field]??null,next=reduce(before);
      if(!allowed())throw Error('p1-auth');
      if(next!==before){
        if(typeof next!=='string'||topikFirestoreSize({...doc,[field]:next})>1000000)throw Error('p1-limit');
        tx.set(ref,{[field]:next},{mergeFields:[field]});
      }
      return next;
    });
  }
};
