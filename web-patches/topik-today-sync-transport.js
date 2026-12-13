// Shared with the app's existing authenticated, uid-scoped document.
// Use a single field and no whole-document writes or automatic upload.
const topikTodayField='_banaTopikTodayWordsV1';
window.banaTopikTodayCloud={
  uid:()=>firebaseAuth.currentUser?.uid||null,
  async read(uid,day){
    if(this.uid()!==uid)throw Error('auth');
    const snap=await refs(uid).get({source:'server'});
    if(this.uid()!==uid)throw Error('auth');
    if(!snap.exists)throw Error('unready');
    return window.BanaTopikTodaySync.current(snap.data()?.[topikTodayField],day);
  },
  async sync(uid,day,expected,local,active,preferLocal=false){
    const api=window.BanaTopikTodaySync;
    return firebaseDb.runTransaction(async tx=>{
      if(this.uid()!==uid||!active())throw Error('changed');
      const ref=refs(uid),snap=await tx.get(ref);
      if(this.uid()!==uid||!active())throw Error('changed');
      if(!snap.exists)throw Error('unready');
      const raw=snap.data()?.[topikTodayField];
      const remote=api.current(raw,day);
      if((remote||expected)&&!api.same(remote,expected))throw Error('changed');
      // A replacement must not silently drop a newer same-list submission.
      if(preferLocal&&(!local||!remote||!expected||api.encode(remote)!==api.encode(expected)))throw Error('changed');
      const result=preferLocal?api.merge(day,local,remote):api.merge(day,remote,local);
      const next=api.encode(result);
      if(next!==raw)tx.set(ref,{[topikTodayField]:next},{merge:true});
      return result;
    });
  }
};
