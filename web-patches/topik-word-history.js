// BANA_TOPIK_WORD_HISTORY_START
const tpWhModel=window.BanaTopikWordHistory;
let tpWhSeen=null,tpWhCloudRows=[],tpWhCandidates=[],tpWhToken=0,tpWhLoading=false,tpWhRerun=false,
  tpWhJob=null,tpWhLast=null,tpWhRetry=0,tpWhStatus='',tpWhSelected=null,tpWhVariant=0,tpWhAtOpen=null;
function tpWhBlocked(){
  const holds=tpAutoRead(tpAutoWordHoldKey),resets=tpAutoCutoffs();
  return day=>holds[day]===true||Boolean(resets[day]);
}
function tpWhLocal(today=muse17Day(),includeHeld=false){
  const blocked=tpWhBlocked(),api=window.BanaTopikTodaySync,out=[];
  for(let day=today-1;day>=today-tpWhModel.days;day--){
    const row=muse17Store.wordDays?.[day];
    if(!row?.keys?.length||!includeHeld&&blocked(day))continue;
    try{
      const record=api.fromLocal(day,row,muse17WordPool(day));
      if(record&&(tpWhModel.have(record)||record.quiz))out.push(record);
    }catch{}
  }
  return out;
}
function tpWhBubble(){
  if(el('banaWordHistory')?.open)tpWhRender();
}
function tpWhPaint(next){
  tpWhStatus=next;
  const node=el('tpWhStatus');if(node&&node.textContent!==next)node.textContent=next;
}
function tpWhApply(dated,today){
  const blocked=tpWhBlocked(),api=window.BanaTopikTodaySync;
  const days={...muse17Store.wordDays};let changed=false;
  for(const day of new Set(dated.map(row=>row.day))){
    if(day>=today||day<today-tpWhModel.days||blocked(day))continue;
    const prior=days[day],candidates=dated.filter(row=>row.day===day);
    let own=null,remote=candidates[0];
    if(prior?.keys?.length){
      try{own=api.fromLocal(day,prior,muse17WordPool(day));}catch{continue;}
      const same=candidates.find(row=>api.same(row,own));
      // Never overwrite an existing answered list with a different day's variant.
      if(same)remote=same;
      else if(tpWhModel.have(own))continue;
    }
    const merged=own&&api.same(remote,own)?api.merge(day,remote,own):remote;
    if(own&&api.encode(merged)===api.encode(own))continue;
    const next=api.apply(merged,prior,own);
    days[day]=next;changed=true;
  }
  if(!changed)return true;
  const next={...muse17Store,wordDays:days};
  // Crucially, clone today's entire record from the live model without writing or reselecting it.
  if(!tpResetTransaction([[muse17Key,JSON.stringify(next)]]))return false;
  muse17Store=next;
  window.banaFlushLocalState?.();
  return true;
}
function tpWhQueue(delay=550,force=false){
  if(force)tpWhLast=null;
  if(!window.banaTopikWordHistoryCloud)return;
  if(tpWhLoading){tpWhRerun=true;return;}
  clearTimeout(tpWhJob);
  tpWhJob=setTimeout(tpWhSync,delay);
}
async function tpWhSync(){
  const cloud=window.banaTopikWordHistoryCloud,uid=cloud?.uid(),token=tpWhToken,today=muse17Day();
  if(!uid)return tpWhPaint('登入同一個 Google 帳號，近 14 天的單字練習可跨裝置查看。');
  if(!tpAutoEligible(uid))return tpWhPaint('等候這台確認帳號，舊紀錄仍保留在本機。');
  if(!navigator.onLine)return tpWhPaint('目前離線，顯示這台已保存的紀錄。');
  if(tpWhLoading){tpWhRerun=true;return;}
  const api=window.BanaTopikTodaySync,active=()=>token===tpWhToken&&tpAutoEligible(uid)&&today===muse17Day();
  try{
    const blocked=tpWhBlocked();
    const local=tpWhModel.join(today,tpWhLocal(today),tpWhCandidates.filter(r=>!blocked(r.day)),api);
    const localSig=JSON.stringify([uid,today,tpWhSeen?.wire??null,local]);
    if(localSig===tpWhLast)return;
    tpWhLoading=true;tpWhPaint('正在同步近 14 天的單字紀錄…');
    const dated=await cloud.run(uid,today,active,local);
    if(!active())return;
    tpWhCloudRows=dated;
    const saved=tpWhApply(dated,today);
    if(!saved)throw Error('storage');
    tpWhRetry=0;
    tpWhCandidates=tpWhCandidates.filter(candidate=>!dated.some(row=>window.BanaTopikTodaySync.same(row,candidate)));
    tpWhLast=tpWhRerun?null:JSON.stringify([uid,today,tpWhSeen?.wire??null,tpWhLocal(today)]);
    tpWhPaint('近 14 天的單字紀錄已同步。');
    tpWhBubble();
  }catch(error){
    if(active()){
      tpWhLast=null;
      tpWhPaint(error?.message==='limit'?'雲端暫無空間，近 14 天的原紀錄仍保留在本機。':
        error?.message==='storage'?'這台的儲存空間不足，沒有覆蓋原紀錄。':'舊單字紀錄暫未同步，本機紀錄仍可查看。');
      if(tpWhRetry<2&&(error?.message==='unready'||/unavailable|aborted|deadline-exceeded/.test(String(error?.code||'')))){
        const delay=[1800,6000][tpWhRetry++];tpWhLoading=false;tpWhQueue(delay);
      }
    }
  }finally{
    tpWhLoading=false;
    if(tpWhRerun){tpWhRerun=false;tpWhQueue(350);}
  }
}
function tpWhLocalFingerprint(value,today=muse17Day()){
  try{
    const days=JSON.parse(value||'null')?.wordDays??{};
    return JSON.stringify(Array.from({length:tpWhModel.days},(_,i)=>days[today-i-1]??null));
  }catch{return null;}
}
let tpWhFingerprint=tpWhLocalFingerprint(localStorage.getItem(muse17Key));
const tpWhStorageSet=Storage.prototype.setItem;
Storage.prototype.setItem=function(key,value){
  tpWhStorageSet.apply(this,arguments);
  if(this!==localStorage)return;
  if(key===muse17Key){
    const next=tpWhLocalFingerprint(value);
    if(next!==tpWhFingerprint){tpWhFingerprint=next;tpWhQueue();}
  }else if(key==='banaSyncOwner'||key===tpAutoOwnerKey||key===tpTodaySyncOwnerKey||key===tpAutoWordHoldKey||key===tpAutoResetKey)tpWhQueue();
};
window.addEventListener('bana-topik-cloud-auth',()=>{
 tpWhToken++;tpWhSeen=null;tpWhCloudRows=[];tpWhCandidates=[];tpWhRetry=0;tpWhStatus='';
 tpWhQueue(140,true);tpWhBubble();
});
window.addEventListener('bana-topik-cloud-snapshot',ev=>{
 const x=ev.detail,uid=window.banaTopikWordHistoryCloud?.uid();
 if(!uid||x.uid!==uid||!x.ready||!tpAutoEligible(uid))return;
 const wire=x.wordHistoryWire??null,today=muse17Day();
 const changed=tpWhSeen?.uid!==uid||tpWhSeen?.wire!==wire||tpWhSeen?.today!==today;
 const previous=tpWhSeen?.uid===uid?tpWhSeen.legacy:null;
 tpWhSeen={uid,wire,legacy:x.words,today};
 try{
   const old=[previous,x.words].map(raw=>window.BanaTopikTodaySync.decodeStored(raw)).filter(r=>r&&r.day<today&&r.day>=today-tpWhModel.days&&(tpWhModel.have(r)||r.quiz));
   const before=JSON.stringify(tpWhCandidates);
   tpWhCandidates=tpWhModel.join(today,tpWhCandidates,old);
   if(changed||before!==JSON.stringify(tpWhCandidates))tpWhQueue(240,true);
 }catch{if(changed)tpWhQueue(240,true);}
});
window.addEventListener('online',()=>tpWhQueue(180,true));
window.addEventListener('offline',()=>tpWhPaint('目前離線，顯示這台已保存的紀錄。'));
window.addEventListener('pageshow',()=>tpWhQueue(320,true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tpWhQueue(300,true);});
let tpWhMidnight=muse17Day();
setInterval(()=>{
 const today=muse17Day();if(today!==tpWhMidnight){tpWhMidnight=today;tpWhQueue(300,true);tpWhBubble();}
},75000);
function tpWhBtn(){
 const b=document.createElement('button');b.type='button';b.className='tp-word-history-button';b.textContent='練習紀錄';
 b.addEventListener('click',()=>tpWhOpen(b));
 return b;
}
function tpWhDate(day){return new Date(day*86400000).toISOString().slice(0,10).replaceAll('-','/');}
function tpWhRender(){
 const panel=el('banaWordHistory');if(!panel)return;
 const today=muse17Day(),blocked=tpWhBlocked(),local=tpWhLocal(today,true);
 const cloud=tpAutoEligible(window.banaTopikWordHistoryCloud?.uid())?tpWhCloudRows.filter(r=>!blocked(r.day)):[];
 let records=tpWhModel.join(today,local,cloud);
 // Keep this device's own variant visible even if a busy date has multiple variants.
 for(const own of local)if(!records.some(r=>window.BanaTopikTodaySync.same(r,own)))records.push(own);
 const days=[...new Set(records.map(r=>r.day))].sort((a,b)=>b-a);
 if(!days.includes(tpWhSelected)){tpWhSelected=days[0]??null;tpWhVariant=0;}
 const dated=records.filter(r=>r.day===tpWhSelected);
 tpWhVariant=Math.min(tpWhVariant,Math.max(0,dated.length-1));
 const selected=dated[tpWhVariant],active=document.activeElement?.id;
 const holder=panel.querySelector('.tp-wh-content');
 holder.innerHTML=selected?'<div class="tp-wh-controls"><label>練習日期<select id="tpWhDate">'+days.map(d=>
   '<option value="'+d+'"'+(d===tpWhSelected?' selected':'')+'>'+tpWhDate(d)+'</option>').join('')+'</select></label>'+
   (dated.length>1?'<label>當天有不同清單<select id="tpWhVariant">'+dated.map((row,i)=>'<option value="'+i+'"'+(i===tpWhVariant?' selected':'')+
   '>清單 '+(i+1)+'：'+e(row.rows[0][0])+'</option>').join('')+'</select></label>':'')+
   '</div><p class="tp-wh-progress"><span>認讀 '+selected.recognition.length+'/'+selected.rows.length+'</span><span>默寫 '+selected.dictation.length+'/'+selected.rows.length+'</span></p>'+
   (dated.length>1?'<p>不同裝置的作答各自保留，沒有蓋掉原清單。</p>':'')+
   '<ol aria-label="當天的韓文單字與翻譯">'+selected.rows.map(([ko,zh])=>'<li><b lang="ko">'+e(ko)+'</b><span>'+e(zh)+'</span><small>'+
   (selected.recognition.includes(ko)?'認讀通過':'')+(selected.recognition.includes(ko)&&selected.dictation.includes(ko)?' · ':'')+
   (selected.dictation.includes(ko)?'默寫通過':selected.missed.includes(ko)?'待複習':'')+'</small></li>').join('')+'</ol>':
   '<p>目前還沒有可回看的單字紀錄。若是在另一台練習，請先讓那台用同一個 Google 帳號開啟新版並連線。</p>';
 const select=el('tpWhDate'),alt=el('tpWhVariant');
 if(select)select.onchange=()=>{tpWhSelected=Number(select.value);tpWhVariant=0;tpWhRender();};
 if(alt)alt.onchange=()=>{tpWhVariant=Number(alt.value);tpWhRender();};
 if(active==='tpWhDate'||active==='tpWhVariant')el(active)?.focus({preventScroll:true});
}
function tpWhOpen(trigger){
 let panel=el('banaWordHistory');
 if(!panel){
   panel=document.createElement('dialog');panel.id='banaWordHistory';panel.setAttribute('aria-labelledby','tpWhTitle');
   panel.innerHTML='<header class="tp-wh-head"><h2 id="tpWhTitle">🦊 單字練習紀錄</h2><button type="button" id="tpWhClose">關閉 ×</button></header>'+
    '<div class="tp-wh-body"><p>查看近 14 天的 TOPIK 單字。這裡只回看，不改動今天的練習。</p><p id="tpWhStatus" class="tp-wh-status" role="status"></p><div class="tp-wh-content"></div></div>';
   document.body.append(panel);
   panel.querySelector('button').onclick=()=>panel.close();
   panel.addEventListener('close',()=>{if(tpWhAtOpen?.isConnected)tpWhAtOpen.focus({preventScroll:true});});
 }
 tpWhAtOpen=trigger;tpWhSelected=null;tpWhVariant=0;
 tpWhRender();tpWhPaint(tpWhStatus||'顯示這台已保存的紀錄。');
 if(!panel.open)panel.showModal();
 tpWhQueue(0,true);
}
// BANA_TOPIK_WORD_HISTORY_END
