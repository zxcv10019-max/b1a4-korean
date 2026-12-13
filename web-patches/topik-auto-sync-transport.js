// Reuse the registered user's existing document and its access rules.
const topikPracticeField='_banaTopikPracticeV1';
function topikObservePractice(uid,snap){
  if(snap.metadata.fromCache||snap.metadata.hasPendingWrites||firebaseAuth.currentUser?.uid!==uid)return;
  const data=snap.exists?snap.data():null;
  window.dispatchEvent(new CustomEvent('bana-topik-cloud-snapshot',{detail:{uid,ready:data!==null,
    practice:data?.[topikPracticeField]??null,words:data?.[topikTodayField]??null}}));
}
window.banaTopikPracticeCloud={
  uid:()=>firebaseAuth.currentUser?.uid||null,
  run:(uid,active,reduce)=>firebaseDb.runTransaction(async tx=>{
    if(firebaseAuth.currentUser?.uid!==uid||!active())throw Error('auth');
    const ref=refs(uid),snap=await tx.get(ref);
    if(firebaseAuth.currentUser?.uid!==uid||!active())throw Error('auth');
    if(!snap.exists)throw Error('unready');
    const doc=snap.data();
    const previous={practice:doc[topikPracticeField]??null,words:doc[topikTodayField]??null};
    const next=reduce(previous),patch={};
    if(next.practice!==null&&next.practice!==previous.practice)patch[topikPracticeField]=next.practice;
    if(next.words!==null&&next.words!==previous.words)patch[topikTodayField]=next.words;
    if(Object.keys(patch).length){
      // Leave headroom for the document's existing deck/notes and Firestore overhead.
      const bytes=window.BanaTopikPracticeMerge.bytes;
      const size=Object.entries({...doc,...patch}).reduce((n,[k,v])=>n+bytes(k)+bytes(typeof v==='string'?v:JSON.stringify(v)??'')+8,0);
      if(size>970000)throw Error('limit');
      tx.set(ref,patch,{merge:true});
    }
    return next;
  }),
  async refresh(uid){
    if(firebaseAuth.currentUser?.uid!==uid)return;
    const snap=await refs(uid).get({source:'server'});
    topikObservePractice(uid,snap);
    return snap.exists;
  }
};
