// BANA_TOPIK_AUTO_SYNC_V1
const tpAuto=window.BanaTopikPracticeMerge;
const tpAutoOwnerKey='banaTopikPracticeOwnerV1',tpAutoResetKey='banaTopikPracticeLocalResetV1',
  tpAutoFlagsKey='banaTopikPracticeChecksV1',tpAutoWordHoldKey='banaTopikPracticeKeepLocalWordsV1';
const tpAutoPastKey='bana_topik_weekly_past_v1';
const tpAutoTracked=new Set([KEY,muse17Key,tpdgKey,tpwgKey,prepPlanKey,tpAutoPastKey,tpAutoResetKey,tpAutoFlagsKey,tpAutoWordHoldKey,
  'banaSyncOwner',tpTodaySyncOwnerKey]);
let tpAutoSeen=null,tpAutoJob=null,tpAutoWriting=false,tpAutoApplyBusy=false,tpAutoAgain=false;
let tpAutoLastSig=null,tpAutoStatus='',tpAutoConflict=false,tpAutoEpoch=0,tpAutoRetry=0,tpAutoWeekOffer=false,tpAutoObserveCount=0;
const tpAutoJson=JSON.stringify;
function tpAutoRead(k,fallback={}){
  const s=localStorage.getItem(k);return s===null?fallback:JSON.parse(s);
}
function tpAutoPaint(message=tpAutoStatus){
  tpAutoStatus=message;
  const node=el('tpAutoSyncStatus');
  if(node&&node.textContent!==message)node.textContent=message;
}
function tpAutoEligible(uid){
  if(!uid||window.banaTopikPracticeCloud?.uid()!==uid)return false;
  const owners=['banaSyncOwner',tpTodaySyncOwnerKey,tpAutoOwnerKey].map(k=>localStorage.getItem(k)).filter(Boolean);
  return owners.includes(uid)&&owners.every(owner=>owner===uid);
}
function tpAutoCutoffs(){
  const out=tpAutoRead(tpAutoResetKey),legacy=tpResetReadBackup();
  // The old "redo" feature was device-only. Do not put old cloud work back
  // onto a device that explicitly redid that date before this update.
  if(!localStorage.getItem(tpAutoResetKey)&&legacy){
    const day=tpResetDayValue(legacy.day);
    if(day!==null)out[day]=Date.now();
    if(day===muse17Period-1&&legacy.changes[tpdgKey]){
      const g=legacy.changes[tpdgKey];
      if(JSON.parse(g.before)[muse17Period]&&!JSON.parse(g.after)[muse17Period])out[muse17Period]=Date.now();
    }
    localStorage.setItem(tpAutoResetKey,tpAutoJson(out));
  }
  return out;
}
function tpAutoLocalReset(day,includePreview,undo=false){
  try{
    const resets=tpAutoCutoffs(),days=[day,...(includePreview?[muse17Period]:[])];
    for(const d of days)if(undo)delete resets[d];else resets[d]=Date.now();
    localStorage.setItem(tpAutoResetKey,tpAutoJson(resets));
    window.banaFlushLocalState?.();
  }catch{tpAutoPaint('本機重來已保留；自動同步尚待重新確認。');}
}
function tpAutoHoldWord(day,hold){
  try{
    const flags=tpAutoRead(tpAutoWordHoldKey);
    if(hold)flags[day]=true;else delete flags[day];
    localStorage.setItem(tpAutoWordHoldKey,tpAutoJson(flags));
  }catch{}
}
const tpAutoPreviousMark=muse17Mark;
muse17Mark=function(piece,done,day=muse17Day()){
  const result=tpAutoPreviousMark.apply(this,arguments);
  if(result&&['read','listen'].includes(piece))try{
    const data=tpAutoRead(tpAutoFlagsKey);
    data[day]={...data[day],[piece]:{on:Boolean(done),at:Date.now()}};
    localStorage.setItem(tpAutoFlagsKey,tpAutoJson(data));
  }catch{}
  return result;
};
function tpAutoTrim(payload,resets){
  const keep=r=>{
    if(!Number.isFinite(r?.started))return true;
    const cutoff=Math.max(resets[prepDay(r.started)]||0,resets[prepDay(r.finished??r.started)]||0);
    return !cutoff||r.started>=cutoff;
  };
  const omitDays=map=>Object.fromEntries(Object.entries(map||{}).filter(([day])=>!resets[day]));
  const split=payload.split||{},safe={...split,done:{...split.done},paused:{...split.paused}};
  for(const side of ['read','listen']){
    const started=Number(/^tp_(\d{10,13})/.exec(safe.done[side]||'')?.[1]);
    if(started&&!keep({started}))delete safe.done[side];
    const held=safe.paused[side];
    if(Array.isArray(held))safe.paused[side]=held.filter(row=>keep(row?.attempt));
    else if(held&&!keep(held.attempt))delete safe.paused[side];
  }
  return {...payload,history:(payload.history||[]).filter(keep),split:safe,
    flags:omitDays(payload.flags),grammar:omitDays(payload.grammar)};
}
function tpAutoLocal(){
  const m=tpAutoRead(KEY),p=tpAutoRead(muse17Key),day=muse17Day(),resets=tpAutoCutoffs();
  const marks=tpAutoRead(tpAutoFlagsKey),flags={...p.days};
  for(const [d,row] of Object.entries(marks))flags[d]={...flags[d],...row};
  const payload=tpAutoTrim({history:m.history,split:m.shortPractice,flags,grammar:tpAutoRead(tpdgKey),
    weeklyGrammar:tpAutoRead(tpwgKey),past:tpAutoRead(tpAutoPastKey),records:tpAutoRead(prepPlanKey).records},resets);
  const d=p.wordDays?.[day],wordApi=window.BanaTopikTodaySync;
  const wordHold=!!resets[day]||tpAutoRead(tpAutoWordHoldKey)[day]===true;
  let words=null,wordUnavailable=false;
  if(!wordHold&&d?.keys?.length){
    try{words=wordApi.fromLocal(day,d,muse17WordPool(day));}catch{wordUnavailable=true;}
  }
  return {payload,d,day,resets,words,wordUnavailable,wordHold,
    wordsCheckpoint:tpTodaySyncCopy(d),wordBytes:words?wordApi.encode(words):wordUnavailable?'unavailable':null};
}
const tpAutoHasAnswers=w=>Boolean(w&&(w.recognition.length||w.dictation.length||w.seen.length||w.missed.length));
function tpAutoCompute(previous,local){
  const known=tpAuto.decode(previous.practice),joined=tpAuto.join(known,local.payload);
  const encoded=tpAuto.encode(joined);
  let words=previous.words,wordConflict=false,wordError=local.wordUnavailable;
  if(!local.wordHold&&!wordError){
    try{
      const api=window.BanaTopikTodaySync,remote=api.current(words,local.day),own=local.words;
      if(remote&&own&&!api.same(remote,own)){
        if(tpAutoHasAnswers(remote)&&tpAutoHasAnswers(own))wordConflict=true;
        else if(tpAutoHasAnswers(own))words=api.encode(api.merge(local.day,own,remote));
        else words=api.encode(api.merge(local.day,remote,own));
      }else if(remote||own)words=api.encode(api.merge(local.day,remote,own));
    }catch{wordError=true;}
  }
  return {practice:previous.practice===null&&encoded===tpAuto.encode(tpAuto.join())?null:encoded,words,wordConflict,wordError};
}
function tpAutoSafeToApply(){
  return !document.hidden&&(!el('tpMask')||screen==='home'&&!state.attempt&&
    !document.activeElement?.closest('#tpBody input,#tpBody select,#tpBody textarea,#tpBody [contenteditable=true]'));
}
function tpAutoApply(saved,submitted){
  if(!tpAutoSafeToApply())return false;
  const current=tpAutoLocal(),remote=tpAutoTrim(tpAuto.decode(saved.practice),current.resets),joined=tpAuto.join(remote,current.payload);
  const matches=r=>r.ids.every(id=>question(id))&&question(r.ids[r.pos])?.section===r.section;
  const history=tpAuto.historyLimit;
  // Preserve local-only reset dates and exclude any record this installed bank can't render.
  const otherIds=new Set(joined.history.map(r=>r.id));
  const privateHistory=state.history.filter(r=>!otherIds.has(r.id)&&
    (current.resets[prepDay(r.started)]||!matches(r)));
  const nextHistory=[...joined.history.filter(matches).map(r=>({...r,score:score(r)})),...privateHistory]
    .sort((a,b)=>b.finished-a.finished||a.id.localeCompare(b.id)).slice(0,history);
  const stored=state.shortPractice||{},nextSplit={...stored,roundAt:joined.split.roundAt,done:{...joined.split.done},paused:{}};
  for(const side of ['read','listen']){
    const held=stored.paused?.[side], candidates=joined.split.paused[side]||[];
    if(held?.attempt&&current.resets[prepDay(held.attempt.started)])nextSplit.paused[side]=held;
    else if(!nextSplit.done[side]){
      const incoming=(held&&candidates.find(r=>r.attempt.id===held.attempt.id))||candidates.find(r=>matches(r.attempt));
      if(incoming&&matches(incoming.attempt))nextSplit.paused[side]=incoming;
    }
  }
  // A receiver may have completed the other section of this same round.
  // Keep both done indicators; opening the recorded result uses the original id.
  const nextState={...state,history:nextHistory,shortPractice:nextSplit};
  const nextMuse={...muse17Store,days:{...muse17Store.days}};
  const oldFlags=tpAutoRead(tpAutoFlagsKey),nextFlags={...oldFlags};
  for(const [d,row] of Object.entries(joined.flags)){
    nextFlags[d]=row;
    nextMuse.days[d]={...nextMuse.days[d],...Object.fromEntries(Object.entries(row).map(([k,v])=>[k,v.on]))};
  }
  const nextGrammar={...tpdgStore,...joined.grammar},nextWeekly={...tpwgStore,...joined.weeklyGrammar};
  const nextPast={...tpAutoRead(tpAutoPastKey),...joined.past};
  const nextPrep={...prepPlan,records:{...prepPlan.records,...joined.records}};
  const writes=[],set=(key,value,existing)=>{if(tpAutoJson(value)!==tpAutoJson(existing))writes.push([key,tpAutoJson(value)]);};
  const api=window.BanaTopikTodaySync;
  if(!current.wordHold&&!saved.wordConflict&&!saved.wordError&&!tpTodaySyncBusy&&
    current.day===submitted.day&&current.wordsCheckpoint===submitted.wordsCheckpoint&&saved.words){
    const w=api.current(saved.words,current.day);
    if(w){
      const prior=current.d,replace=prior?.keys?.length&&!api.same(w,current.words);
      const next=api.apply(w,prior,current.words);
      if(!prior||tpTodaySyncCopy(next)!==tpTodaySyncCopy(prior)){
        if(replace){
          const uid=window.banaTopikPracticeCloud.uid();
          const backup=tpTodaySyncReadBackup(uid,current.day);
          if(!backup?.after)writes.push([tpTodaySyncBackupKey(uid,current.day),
            tpAutoJson({prior,after:tpTodaySyncCheckpoint(next)})]);
        }
        nextMuse.wordDays={...nextMuse.wordDays,[current.day]:next};
      }
    }
  }
  // Avoid creating a history or new empty round on devices without any data.
  if(!state.shortPractice&&!nextSplit.roundAt&&!Object.keys(nextSplit.done).length&&!Object.keys(nextSplit.paused).length)delete nextState.shortPractice;
  set(tpAutoFlagsKey,nextFlags,oldFlags);set(KEY,nextState,state);set(muse17Key,nextMuse,muse17Store);set(tpdgKey,nextGrammar,tpdgStore);
  set(tpwgKey,nextWeekly,tpwgStore);set(tpAutoPastKey,nextPast,tpAutoRead(tpAutoPastKey));set(prepPlanKey,nextPrep,prepPlan);
  if(!writes.length)return true;
  tpAutoApplyBusy=true;
  try{
    if(!tpResetTransaction(writes))throw Error('storage');
    state=nextState;muse17Store=nextMuse;tpdgStore=nextGrammar;tpwgStore=nextWeekly;prepPlan=nextPrep;
    window.banaFlushLocalState?.();
    prepRefreshDashboard();
    if(el('tpBody')&&screen==='home'){
      const dialog=el('tpBody').closest('.tp-dialog'),scroller=dialog?.scrollTop,top=el('tpBody').scrollTop;
      home();
      if(dialog)dialog.scrollTop=scroller;
      if(el('tpBody'))el('tpBody').scrollTop=top;
    }
    return true;
  }finally{tpAutoApplyBusy=false;}
}
function tpAutoQueue(delay=650,force=false){
  if(!window.banaTopikPracticeCloud||tpAutoApplyBusy)return;
  if(tpAutoWriting){tpAutoAgain=true;return;}
  clearTimeout(tpAutoJob);tpAutoJob=setTimeout(()=>tpAutoSync(force),delay);
}
async function tpAutoSync(force=false){
  const cloud=window.banaTopikPracticeCloud,uid=cloud?.uid(),epoch=tpAutoEpoch;
  if(tpAutoWriting)return;
  if(tpTodaySyncBusy){tpAutoQueue(400,force);return;}
  if(!uid)return tpAutoPaint('登入同一個 Google 帳號，TOPIK 進度會自動同步。');
  if(!tpAutoEligible(uid))return tpAutoPaint('等候這台裝置確認帳號；目前練習仍保存在這裡。');
  if(!navigator.onLine)return tpAutoPaint('目前離線，已存這台；連線後會自動補同步。');
  const active=()=>epoch===tpAutoEpoch&&tpAutoEligible(uid);
  tpAutoWriting=true;
  let repeated=false,refresh=false;
  try{
    if(!localStorage.getItem(tpAutoOwnerKey)){
      // Once associated with the existing signed-in owner, keep the fence
      // even if the user later switches the separate deck-backup account.
      localStorage.setItem(tpAutoOwnerKey,uid);
      window.banaFlushLocalState?.();
    }
    if(force||tpAutoSeen?.uid!==uid||!tpAutoSeen.ready){
      if(!await cloud.refresh(uid))throw Error('unready');
      if(!active())return;
    }
    const remote=tpAutoSeen,local=tpAutoLocal(),snapshot=tpAutoObserveCount;
    if(!remote?.ready||remote.uid!==uid)throw Error('unready');
    const sig=tpAutoJson([remote.practice,remote.words,tpAuto.encode(local.payload),local.day,local.wordBytes,local.wordHold,local.resets]);
    if(!force&&sig===tpAutoLastSig)return;
    let saved=tpAutoCompute(remote,local);
    if(saved.practice!==remote.practice||saved.words!==remote.words){
      tpAutoPaint('正在同步 TOPIK 練習…');
      saved=await cloud.run(uid,active,fresh=>tpAutoCompute(fresh,local));
    }
    if(!active())return;
    const after=tpAutoLocal();
    // The user may answer a question while the network is responding.
    repeated=after.wordBytes!==local.wordBytes||tpAuto.encode(after.payload)!==tpAuto.encode(local.payload);
    const applied=tpAutoApply(saved,local);
    tpAutoConflict=!!saved.wordConflict;
    refresh=snapshot!==tpAutoObserveCount&&
      (tpAutoSeen.practice!==saved.practice||tpAutoSeen.words!==saved.words);
    if(!refresh)tpAutoSeen={uid,ready:true,practice:saved.practice,words:saved.words};
    const now=tpAutoLocal();
    tpAutoLastSig=applied&&!repeated&&!refresh?tpAutoJson([saved.practice,saved.words,tpAuto.encode(now.payload),now.day,now.wordBytes,now.wordHold,now.resets]):null;
    tpAutoRetry=0;
    tpAutoPaint(saved.wordConflict?'文法、聽力、閱讀已同步。兩台的今日單字不同且都已作答，先保留兩份。':
      saved.wordError?'文法、聽力、閱讀已同步。今日單字仍保留在這台，暫未合併。':
      local.wordHold?'文法、聽力、閱讀已同步。這台的今日單字依照重來／復原設定保留。':
      applied?'TOPIK 自動同步已開啟 · 進度已同步。':'已保存目前作答。返回 TOPIK 後會載入另一台的進度。');
    el('tpAutoWordConflict')?.toggleAttribute('hidden',!tpAutoConflict);
    if(tpAutoConflict&&!tpTodaySyncBusy&&local.words&&saved.words){
      const api=window.BanaTopikTodaySync;
      tpTodaySyncConflict={uid,day:local.day,local:api.encode(local.words),remote:saved.words};
      tpTodaySyncPaint();
    }
    if(tpAutoConflict&&!tpAutoWeekOffer&&applied){tpAutoWeekOffer=true;el('tpAutoWordOptions')?.setAttribute('open','');}
  }catch(error){
    if(active()){
      tpAutoLastSig=null;
      tpAutoPaint(error?.message==='limit'?'這份雲端備份已到容量上限。這台的 TOPIK 紀錄還在，沒有覆蓋原紀錄。':
        error?.message==='unready'?'等候 Google 雲端同步就緒，進度先保存在這台。':
        error?.message==='storage'?'這台的儲存空間不足，原有進度沒有覆蓋。':
        'TOPIK 尚未同步，原有作答還在這台；重新連線後會再試。');
      const code=String(error?.code||'');
      if(tpAutoRetry<3&&navigator.onLine&&
        (error?.message==='unready'||/unavailable|aborted|deadline-exceeded/.test(code))){
        const delay=[2000,6000,15000][tpAutoRetry++];
        clearTimeout(tpAutoJob);tpAutoJob=setTimeout(()=>tpAutoSync(true),delay);
      }
    }
  }finally{
    tpAutoWriting=false;
    if(tpAutoAgain||repeated||refresh){tpAutoAgain=false;tpAutoQueue(300,refresh);}
  }
}
const tpAutoSet=Storage.prototype.setItem;
Storage.prototype.setItem=function(key,value){
  tpAutoSet.apply(this,arguments);
  if(this===localStorage&&tpAutoTracked.has(String(key)))tpAutoQueue();
};
window.addEventListener('bana-topik-cloud-auth',()=>{
  // A response from an earlier login must never touch this device or a new UID.
  tpAutoEpoch++;tpAutoSeen=null;tpAutoLastSig=null;tpAutoRetry=0;tpAutoConflict=false;
  tpAutoQueue(150);
});
window.addEventListener('bana-topik-cloud-invalid',()=>tpAutoPaint('雲端的 TOPIK 紀錄暫時無法讀取；未更動這台的紀錄。'));
window.addEventListener('bana-topik-cloud-snapshot',ev=>{
  const value=ev.detail;if(value.uid!==window.banaTopikPracticeCloud?.uid())return;
  if(value.uid===tpAutoSeen?.uid&&value.ready===tpAutoSeen.ready&&value.practice===tpAutoSeen.practice&&value.words===tpAutoSeen.words)return;
  tpAutoObserveCount++;tpAutoSeen=value;tpAutoQueue(200);
});
window.addEventListener('online',()=>tpAutoQueue(100,true));
window.addEventListener('offline',()=>tpAutoPaint('目前離線，已存這台；連線後會自動補同步。'));
document.addEventListener('visibilitychange',()=>tpAutoQueue(document.hidden?0:150,!document.hidden));
window.addEventListener('pageshow',()=>tpAutoQueue(150,true));
document.addEventListener('focusout',ev=>{if(ev.target.closest?.('#tpBody input,#tpBody select,#tpBody textarea'))tpAutoQueue(200);});
const tpAutoPreviousHome=home;
home=function(){
  const ret=tpAutoPreviousHome.apply(this,arguments),panel=el('tpTodaySync');
  if(panel){
    panel.querySelector('b').textContent='手機、平板接著練';
    panel.querySelector('p').textContent='登入同一個 Google 帳號，今日單字、文法和站內聽力／閱讀會自動同步。';
    const status=document.createElement('p');
    status.id='tpAutoSyncStatus';status.setAttribute('role','status');
    status.textContent=tpAutoStatus||'登入後會自動同步，不用每次按。';
    const button=document.createElement('button');button.type='button';button.textContent='立即重試同步';
    button.onclick=()=>tpAutoQueue(0,true);
    const options=document.createElement('details');options.id='tpAutoWordOptions';
    const label=document.createElement('summary');label.textContent='備用同步選項';
    const tip=document.createElement('p');tip.id='tpAutoWordConflict';
    tip.textContent='若兩台已有不同的今日單字進度，可手動選一份為主。原清單可復原，不會清空進度。';tip.hidden=!tpAutoConflict;
    panel.insertBefore(status,panel.children[2]);panel.insertBefore(options,panel.children[3]);
    options.append(label,button,tip,panel.querySelector('.tp-today-sync-actions'),el('tpTodaySyncStatus'));
    options.open=!window.banaTopikPracticeCloud||tpAutoConflict;
  }
  const box=el('tpSplitTitle')?.closest('.tp-split-practice');
  [...(box?.querySelectorAll('.tp-split-parts article')||[])].forEach((card,i)=>{
    const side=['read','listen'][i],id=state.shortPractice?.done?.[side];
    if(!id||!state.history.some(r=>r.id===id))return;
    const shortcut=document.createElement('button');shortcut.type='button';
    shortcut.textContent='看'+tpSplitLabel(side)+'錯題／解析';
    shortcut.onclick=()=>{
      const record=state.history.find(r=>r.id===id);
      if(record){reviewWrong=tpGuideWrong(record).length>0;drawResult(record);}
    };
    card.append(shortcut);
  });
  tpAutoQueue();
  return ret;
};
const tpAutoPreviousClose=close;
close=function(){const result=tpAutoPreviousClose.apply(this,arguments);if(!el('tpMask'))tpAutoQueue(0);return result;};
window.banaTopik.close=close;
