/* Executed inside the existing Firebase connector only after Firebase initialized. */
const foxProgressField='_banaFoxPassedWordsV1';
const foxOwnerKey='banaFoxProgressOwnerV1';
const foxProgressCacheKey=uid=>'banaFoxPassedWordsV1:'+uid;
const foxProgress=new BanaFoxCompletedSync.FoxSync({
  readOwner:()=>localStorage.getItem(foxOwnerKey),
  storeOwner:uid=>{localStorage.setItem(foxOwnerKey,uid);window.banaFlushLocalState?.();},
  read:uid=>readJSON(foxProgressCacheKey(uid),[]),
  store:(uid,words)=>{localStorage.setItem(foxProgressCacheKey(uid),JSON.stringify(words));window.banaFlushLocalState?.();},
  collect:uid=>window.banaFoxSyncCollect?.(uid)||[],
  status:text=>{
    const line=$('banaFoxSyncStatus');
    if(line)line.textContent=text;
  },
  changed:()=>{
    try{renderFolders();renderDashboard();window.dispatchEvent(new Event('bana-fox-sync-render'));}catch(error){console.warn('狐狸進度畫面未更新',error);}
  },
  write:(uid,local,active)=>firebaseDb.runTransaction(async tx=>{
    if(!active()||firebaseAuth.currentUser?.uid!==uid)throw Error('帳號已變更');
    const ref=refs(uid),snap=await tx.get(ref);
    if(!active()||firebaseAuth.currentUser?.uid!==uid)throw Error('帳號已變更');
    if(!snap.exists)return null;
    const old=BanaFoxCompletedSync.normalize(snap.data()?.[foxProgressField]);
    const joined=BanaFoxCompletedSync.merge(old,local);
    if(joined.length>BanaFoxCompletedSync.maxIds)throw Error('狐狸進度超過同步上限');
    if(!BanaFoxCompletedSync.same(old,joined))tx.set(ref,{[foxProgressField]:joined},{merge:true});
    return joined;
  })
});
window.banaFoxCloudProgress=foxProgress;
function observeFox(uid,snap){
  try{
    const doc=snap.exists?(snap.data()?.[foxProgressField]||[]):null;
    foxProgress.observe(uid,doc,{cache:snap.metadata.fromCache,pending:snap.metadata.hasPendingWrites});
  }catch(error){foxProgress.status('狐狸進度暫時無法載入；本機紀錄保留。');}
}
window.addEventListener('bana-fox-study-updated',()=>foxProgress.changed());
window.addEventListener('online',()=>foxProgress.queue());
function syncFoxExplicit(){
  if(!foxProgress.uid){foxProgress.status('請先登入 Google，再同步狐狸已背單字。');return;}
  try{
    if(!foxProgress.claim()){foxProgress.status('這台的既有紀錄屬於另一個帳號，不會上傳。');return;}
  }catch(error){foxProgress.status('無法儲存同步設定；練習本仍保留。');return;}
  const uid=foxProgress.uid;
  refs(uid).get({source:'server'}).then(snap=>observeFox(uid,snap)).catch(()=>foxProgress.status('目前無法連網，練習本仍保留。'));
}
