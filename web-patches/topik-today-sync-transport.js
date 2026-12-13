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
    const rows=typeof topikReadState==='function'?await topikReadState(snap.data()):{words:snap.data()?.[topikTodayField]};
    if(this.uid()!==uid)throw Error('auth');
    return window.BanaTopikTodaySync.current(rows.words,day);
  },
  async sync(uid,day,expected,local,active,preferLocal=false){
    const api=window.BanaTopikTodaySync;
    if(window.banaTopikPracticeCloud){
      const next=await window.banaTopikPracticeCloud.run(uid,active,before=>{
        const remote=api.current(before.words,day);
        if((remote||expected)&&!api.same(remote,expected))throw Error('changed');
        if(preferLocal&&(!local||!remote||!expected||api.encode(remote)!==api.encode(expected)))throw Error('changed');
        const words=api.encode(preferLocal?api.merge(day,local,remote):api.merge(day,remote,local));
        return {...before,words};
      });
      return api.current(next.words,day);
    }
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
