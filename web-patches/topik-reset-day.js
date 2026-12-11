// Device-local reset with an explicit date and an undo backup. Never run on update or in the background.
const tpResetBackupKey='bana_topik_reset_day_undo_v1';
const tpResetClone=value=>JSON.parse(JSON.stringify(value));
const tpResetDayText=day=>new Date(day*86400000).toISOString().slice(0,10);
function tpResetDayValue(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
  const day=Date.parse(value+'T00:00:00Z')/86400000;
  return Number.isInteger(day)&&tpResetDayText(day)===value&&day<=prepDay()?day:null;
}
function tpResetEntryDay(record){
  const t=record?.finished??record?.started;
  return Number.isFinite(t)?prepDay(t):null;
}
function tpResetDraft(day,includePreview){
  const a=tpResetClone(state), daily=tpResetClone(muse17Store), grammar=tpResetClone(tpdgStore), prep=tpResetClone(prepPlan);
  delete daily.days?.[day];
  delete daily.wordDays?.[day];
  delete daily.srsReviewDays?.[day];
  delete grammar[day];
  if(includePreview&&day===muse17Period-1)delete grammar[muse17Period];
  if(prep.iiDay===day)prep.iiDay=null;
  const removed=a.history.filter(row=>tpResetEntryDay(row)===day);
  const gone=new Set(removed.map(row=>row.id));
  a.history=a.history.filter(row=>tpResetEntryDay(row)!==day);
  if(tpResetEntryDay(a.attempt)===day)a.attempt=null;
  if(a.shortPractice){
    for(const side of ['read','listen']){
      const completed=a.shortPractice.done?.[side];
      const timestamp=/^tp_(\d{10,13})/.exec(String(completed||''))?.[1];
      if(gone.has(completed)||(timestamp&&prepDay(Number(timestamp))===day))delete a.shortPractice.done?.[side];
      if(tpResetEntryDay(a.shortPractice.paused?.[side]?.attempt)===day)delete a.shortPractice.paused?.[side];
    }
  }
  const changes={
    [KEY]:[state,a],
    [muse17Key]:[muse17Store,daily],
    [tpdgKey]:[tpdgStore,grammar],
    [prepPlanKey]:[prepPlan,prep]
  };
  return Object.fromEntries(Object.entries(changes).flatMap(([key,[before,after]])=>{
    const b=JSON.stringify(before),n=JSON.stringify(after);
    return b===n?[]:[[key,{before:b,after:n}]];
  }));
}
function tpResetReadBackup(){
  try{
    const saved=JSON.parse(localStorage.getItem(tpResetBackupKey)||'null');
    const allowed=[KEY,muse17Key,tpdgKey,prepPlanKey];
    return saved&&typeof saved.day==='string'&&saved.changes&&
      Object.entries(saved.changes).every(([k,v])=>allowed.includes(k)&&typeof v.before==='string'&&typeof v.after==='string')?saved:null;
  }catch{return null;}
}
function tpResetTransaction(writes){
  const originals=[];
  try{
    for(const [key,value] of writes){
      originals.push([key,localStorage.getItem(key)]);
      if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
    }
    return true;
  }catch{
    for(const [key,value] of originals.reverse())try{
      if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
    }catch{}
    return false;
  }
}
function tpResetLoad(changes,side){
  if(changes[KEY])state=JSON.parse(changes[KEY][side]);
  if(changes[muse17Key])muse17Store=JSON.parse(changes[muse17Key][side]);
  if(changes[tpdgKey])tpdgStore=JSON.parse(changes[tpdgKey][side]);
  if(changes[prepPlanKey])prepPlan=JSON.parse(changes[prepPlanKey][side]);
  if(!state.attempt)clearInterval(timer);
  else {clearInterval(timer);timer=setInterval(tick,1000);}
  prepRefreshDashboard();
}
function tpResetRender(hold={}){
  const elBody=el('tpBody');if(!elBody)return;
  const panel=document.createElement('details');
  panel.className='tp-reset-day';
  const saved=tpResetReadBackup();
  panel.innerHTML='<summary>重來指定日期的 TOPIK 練習</summary><div class="tp-reset-body">'+
    '<p>只清選定日期的每日單字、文法練習和站內測驗。題庫、筆記、其他日期與手動登記的歷屆成績不動。</p>'+
    '<label>練習日期 <input type="date" data-reset-date></label>'+
    '<label data-reset-preview hidden><input type="checkbox">也包含這天預習的第一天文法（若隔天另做過，請不要勾）</label>'+
    '<div class="tp-actions"><button type="button" data-reset-confirm>備份後重來</button>'+
    (saved?'<button type="button" data-reset-undo>復原 '+e(saved.day)+'</button>':'')+
    '</div><p class="tp-reset-feedback" role="status"></p></div>';
  elBody.append(panel);
  const date=panel.querySelector('[data-reset-date]'), option=panel.querySelector('[data-reset-preview]'), feedback=panel.querySelector('[role=status]');
  date.max=tpResetDayText(prepDay());date.value=hold.value||date.max;
  const show=()=>{
    const day=tpResetDayValue(date.value);
    option.hidden=day!==muse17Period-1||!tpdgStore[muse17Period];
  };date.addEventListener('change',show);show();
  if(hold.message){panel.open=true;feedback.textContent=hold.message;}
  panel.querySelector('[data-reset-confirm]').addEventListener('click',()=>{
    const day=tpResetDayValue(date.value);
    if(day===null){feedback.textContent='請先選擇有效的練習日期。';return;}
    const changes=tpResetDraft(day,!option.hidden&&option.querySelector('input').checked);
    if(!Object.keys(changes).length){feedback.textContent='這個日期沒有可重來的練習。';return;}
    if(!confirm('把 '+date.value+' 的 TOPIK 練習進度重來？會先在這台裝置備份。在開始新練習前可復原。'))return;
    const backup=JSON.stringify({day:date.value,changes});
    if(!tpResetTransaction([[tpResetBackupKey,backup],...Object.entries(changes).map(([k,v])=>[k,v.after])])){
      feedback.textContent='備份或寫入失敗，沒有清除原本的進度。';return;
    }
    tpResetLoad(changes,'after');
    home();const fresh=elBody.querySelector('.tp-reset-day'); fresh?.remove();tpResetRender({value:date.value,message:date.value+' 的進度已清除。開始新練習前可以復原。'});
  });
  panel.querySelector('[data-reset-undo]')?.addEventListener('click',()=>{
    const backup=tpResetReadBackup();if(!backup)return;
    if(Object.entries(backup.changes).some(([k,v])=>localStorage.getItem(k)!==v.after)){
      feedback.textContent='已經有新的 TOPIK 練習或變更；為了保護新進度，不會用舊備份蓋掉。';return;
    }
    if(!tpResetTransaction([...Object.entries(backup.changes).map(([k,v])=>[k,v.before]),[tpResetBackupKey,null]])){
      feedback.textContent='復原失敗，備份仍在，請稍後再試。';return;
    }
    tpResetLoad(backup.changes,'before');
    home();elBody.querySelector('.tp-reset-day')?.remove();tpResetRender({value:date.value,message:'已復原 '+backup.day+' 的練習進度。'});
  });
}
const tpResetPreviousHome=home;
home=function(){
  const result=tpResetPreviousHome.apply(this,arguments);
  if(!document.documentElement.classList.contains('bana-mini-study'))tpResetRender();
  return result;
};
