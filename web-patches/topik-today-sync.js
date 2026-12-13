// Sync only today's TOPIK vocabulary. Login, main backups, notes, and scores
// for all other activities retain their existing behavior.
const tpTodaySyncOwnerKey='banaTopikTodayOwnerV1';
const tpTodaySyncCopy=value=>JSON.stringify(value||null);
let tpTodaySyncBusy=false,tpTodaySyncMessage='';
let tpTodaySyncConflict=null;
const tpTodaySyncBackupKey=(uid,day)=>'banaTopikTodayBackupV1:'+uid+':'+day;
const tpTodaySyncCloudBackupsKey=(uid,day)=>'banaTopikPriorCloudV1:'+uid+':'+day;
const tpTodaySyncDay=()=>muse17Day();
const tpTodaySyncStoredDay=day=>JSON.parse(localStorage.getItem(muse17Key)||'null')?.wordDays?.[day];
const tpTodaySyncCheckpoint=d=>tpTodaySyncCopy({keys:d?.keys,passed:d?.passed,
  passesByMode:d?.passesByMode,missed:d?.missed,
  seen:d?.dictationRetestV1?.seen,wrong:d?.dictationRetestV1?.wrong,retrySeen:d?.dictationRetestV1?.retrySeen});
function tpTodaySyncReadBackup(uid,day){
  try{return JSON.parse(localStorage.getItem(tpTodaySyncBackupKey(uid,day))||'null');}catch{return null;}
}
function tpTodaySyncAuthority(uid){
  if(!uid||window.banaTopikTodayCloud?.uid()!==uid)return false;
  return [localStorage.getItem('banaSyncOwner'),localStorage.getItem(tpTodaySyncOwnerKey)].every(owner=>!owner||owner===uid);
}
function tpTodaySyncEdit(day,replacement,extra=[]){
  const daily={...muse17Store.wordDays};
  if(replacement)daily[day]=replacement;else delete daily[day];
  const next={...muse17Store,wordDays:daily};
  if(!tpResetTransaction([...extra,[muse17Key,JSON.stringify(next)]]))throw Error('storage');
  muse17Store=next;
  window.banaFlushLocalState?.();
}
function tpTodaySyncPaint(text=tpTodaySyncMessage){
  tpTodaySyncMessage=text;
  const status=el('tpTodaySyncStatus');
  if(status)status.textContent=text;
  const sync=el('tpTodaySyncNow');
  if(sync)sync.disabled=tpTodaySyncBusy;
  const restore=el('tpTodaySyncRestore'),uid=window.banaTopikTodayCloud?.uid();
  if(restore){restore.disabled=tpTodaySyncBusy;restore.hidden=!uid||!tpTodaySyncReadBackup(uid,tpTodaySyncDay())?.after;}
  const prefer=el('tpTodaySyncPreferLocal');
  if(prefer){
    prefer.disabled=tpTodaySyncBusy;
    prefer.hidden=!uid||tpTodaySyncConflict?.uid!==uid||tpTodaySyncConflict.day!==tpTodaySyncDay();
  }
}
const tpTodaySyncErrors={
  auth:'請先到「我的」用 Google 登入，兩支手機要用同一個帳號。',
  owner:'這台的學習資料屬於另一個帳號，沒有上傳，請切回原帳號。',
  unready:'這個帳號的雲端還沒準備好。請先到「我的」確認登入與連線，不用按「使用雲端資料」。',
  missing:'雲端還沒有今天的清單。先開「今日單字」，再回來同步。',
  'missing-words':'本機清單有字找不到原題庫，先保留原紀錄，沒有上傳不完整的清單。',
  changed:'同步期間帳號、日期或清單有變動，沒有替換本機；請再按一次同步。',
  storage:'無法寫入本機；原本的清單和進度保留。',
  time:'兩支手機的日期不一致。請確認日期和時間後重試。',
  invalid:'雲端格式不符，沒有覆蓋任何資料。'
};
async function tpTodaySyncNow(preferLocal=false){
  if(tpTodaySyncBusy)return;
  const cloud=window.banaTopikTodayCloud,api=window.BanaTopikTodaySync,uid=cloud?.uid(),day=tpTodaySyncDay();
  const requested=preferLocal===true;
  const priorConflict=tpTodaySyncConflict;
  tpTodaySyncConflict=null;
  if(!uid)return tpTodaySyncPaint(tpTodaySyncErrors.auth);
  let prior,before,persisted;
  try{
    if(!tpTodaySyncAuthority(uid))return tpTodaySyncPaint(tpTodaySyncErrors.owner);
    prior=muse17Store.wordDays?.[day]||null;
    before=tpTodaySyncCopy(prior);persisted=tpTodaySyncCopy(tpTodaySyncStoredDay(day));
  }catch{return tpTodaySyncPaint(tpTodaySyncErrors.storage);}
  const active=()=>tpTodaySyncAuthority(uid)&&tpTodaySyncDay()===day&&
    before===tpTodaySyncCopy(muse17Store.wordDays?.[day])&&
    persisted===tpTodaySyncCopy(tpTodaySyncStoredDay(day));
  tpTodaySyncBusy=true;
  tpTodaySyncPaint('正在查看這個帳號今天的單字…');
  try{
    const remote=await cloud.read(uid,day);
    if(!active())throw Error('changed');
    let local=null;
    try{local=api.fromLocal(day,prior,muse17WordPool());}
    catch(error){if(!remote||error.message!=='missing-words')throw error;}
    if(!remote&&!local)throw Error('missing');
    const replace=!!prior?.keys?.length&&!!remote&&!api.same(remote,local);
    const describe=x=>x.rows.slice(0,3).map(([ko])=>ko).join('、')+'｜認讀 '+x.recognition.length+'/'+x.rows.length+'、默寫 '+x.dictation.length+'/'+x.rows.length;
    if(replace&&local)tpTodaySyncConflict={uid,day,remote:api.encode(remote),local:api.encode(local)};
    if(requested){
      if(!tpTodaySyncConflict||priorConflict?.uid!==uid||priorConflict.day!==day||
         priorConflict.remote!==tpTodaySyncConflict.remote||priorConflict.local!==tpTodaySyncConflict.local)throw Error('changed');
      if(!confirm('要用這台作為今日共用清單？\n這台：'+describe(local)+'\n雲端：'+describe(remote)+'\n會先備份舊雲端清單，這台已作答的進度保留。其他日期、題庫和筆記不動。')){
        tpTodaySyncPaint('已取消，兩邊原本的資料都沒動。');return;
      }
    }else if(replace&&!confirm('這台和雲端的今日單字不一樣。\n'+(local?'這台：'+describe(local)+'\n':'')+'雲端：'+describe(remote)+'\n要先備份這台，再改用雲端清單嗎？如果想保留這台作為共用清單，請先按取消。')){
      tpTodaySyncPaint('已取消，兩邊原本的資料都沒動。'+(local?'要保留這台，請按「以這台的清單為主」。':''));return;
    }
    if(!active())throw Error('changed');
    // A cloud refresh never clears local data. Backup and replacement commit
    // together below, so a failed sync cannot overwrite an existing backup.
    const backupKey=tpTodaySyncBackupKey(uid,day);
    if(requested){
      // Before any write, keep an exact, owner- and day-scoped copy of the
      // cloud record being replaced. A storage failure stops the upload.
      const archiveKey=tpTodaySyncCloudBackupsKey(uid,day);
      const archive=JSON.parse(localStorage.getItem(archiveKey)||'[]');
      if(!Array.isArray(archive))throw Error('storage');
      const priorCloud=api.encode(remote);
      if(!archive.includes(priorCloud)&&!tpResetTransaction([[archiveKey,JSON.stringify([...archive,priorCloud])]]))throw Error('storage');
      window.banaFlushLocalState?.();
    }
    const synced=await cloud.sync(uid,day,remote,local,active,requested);
    if(!active())throw Error('changed');
    const next=api.apply(synced,prior,local), extra=[[tpTodaySyncOwnerKey,uid]];
    if(replace&&!requested)extra.unshift([backupKey,JSON.stringify({prior,after:tpTodaySyncCheckpoint(next)})]);
    tpTodaySyncEdit(day,next,extra);
    tpTodaySyncConflict=null;
    const status='已同步 '+synced.rows.length+' 字｜認讀 '+synced.recognition.length+'、默寫 '+synced.dictation.length+'。'+
      (requested?'已以這台為主。平板或手機再按一次同步就會接上。':
      remote?'這台已用同一份今日單字。':'另一支用同帳號也按一次就會接上。')+
      ' '+muse17Date(day)+' 前三字：'+synced.rows.slice(0,3).map(([ko])=>ko).join('、');
    tpTodaySyncMessage=status;
    if(screen==='home'&&el('tpTodaySync'))home();
    else prepRefreshDashboard();
    tpTodaySyncPaint(status);
  }catch(error){
    const message=tpTodaySyncErrors[error?.message]||
      (/permission|unauthenticated/.test(String(error?.code||''))?'雲端拒絕這次同步，本機資料沒有覆蓋。':
        '暫時連不上雲端，原本的單字和進度還在。');
    tpTodaySyncPaint(message);
  }finally{tpTodaySyncBusy=false;tpTodaySyncPaint();}
}
function tpTodaySyncRestore(){
  const uid=window.banaTopikTodayCloud?.uid(),day=tpTodaySyncDay(), backup=uid&&tpTodaySyncReadBackup(uid,day);
  if(!backup?.after||!tpTodaySyncAuthority(uid))return;
  const current=tpTodaySyncCheckpoint(muse17Store.wordDays?.[day]);
  if(current!==backup.after)return tpTodaySyncPaint('這台已有新的作答，為了不蓋掉新進度，保留備份不復原。');
  if(!confirm('只復原這台原本的今日單字和進度？雲端與另一支手機不會改。'))return;
  try{tpTodaySyncEdit(day,backup.prior,[[tpTodaySyncBackupKey(uid,day),null]]);home();tpTodaySyncPaint('這台已恢復同步前的今日單字，雲端不變。');}
  catch{tpTodaySyncPaint(tpTodaySyncErrors.storage);}
}
const tpTodaySyncOldHome=home;
home=function(){
  const result=tpTodaySyncOldHome.apply(this,arguments);
  const host=el('topik17Plan'),anchor=el('tp17Daily');
  if(prepLevel()!==1||!host||!anchor||el('tpTodaySync'))return result;
  const section=document.createElement('section');
  section.id='tpTodaySync';section.className='tp-today-sync';
  // Place below the existing day plan without rearranging the TOPIK home.
  section.innerHTML='<b>兩支手機接著做</b><p>手機和平板用同一個 Google 帳號。先同步有進度的裝置，再到另一台按同步。</p>'+
    '<div class="tp-today-sync-actions"><button type="button" id="tpTodaySyncNow">同步今日 TOPIK 單字</button>'+
    '<button type="button" id="tpTodaySyncPreferLocal" hidden>以這台的清單為主</button>'+
    '<button type="button" id="tpTodaySyncRestore" hidden>復原這台同步前的清單</button></div>'+
    '<p id="tpTodaySyncStatus" role="status" aria-live="polite"></p>';
  anchor.after(section);
  el('tpTodaySyncNow').onclick=()=>tpTodaySyncNow();
  el('tpTodaySyncPreferLocal').onclick=()=>tpTodaySyncNow(true);
  el('tpTodaySyncRestore').onclick=tpTodaySyncRestore;
  tpTodaySyncPaint();
  return result;
};
