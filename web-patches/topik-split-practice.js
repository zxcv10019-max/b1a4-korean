// Short TOPIK practice has two separately timed sections in the same round.
const tpSplitSection = a => a?.mode === 'short-read' ? 'read' : a?.mode === 'short-listen' ? 'listen' : null;
const tpSplitLabel = section => section === 'read' ? '閱讀' : '聽力';
function tpSplitState() {
  if (!state.shortPractice || typeof state.shortPractice !== 'object') state.shortPractice = {};
  const s = state.shortPractice;
  s.done ||= {}; s.paused ||= {};
  return s;
}
function tpSplitPark() {
  const a = state.attempt, section = tpSplitSection(a);
  if (!section) return false;
  const s = tpSplitState();
  s.paused[section] = {attempt:a, millis:Math.max(0,a.deadline-Date.now())};
  state.attempt = null;
  clearInterval(timer);
  window.banaTopikPlayer.stopWithin(el('tpMask'));
  window.speechSynthesis?.cancel();
  persist();
  return true;
}
function tpSplitMigrate() {
  const a = state.attempt;
  if (a?.mode !== 'short' || state.shortPractice?.done?.read || state.shortPractice?.done?.listen ||
      Object.keys(state.shortPractice?.paused || {}).length) return;
  const s = tpSplitState();
  for (const section of ['read','listen']) {
    const ids = a.ids.filter(id=>question(id)?.section===section);
    if (ids.length !== 10) return;
  }
  for (const section of ['read','listen']) {
    const ids = a.ids.filter(id=>question(id).section===section);
    const id = a.id+'-'+section;
    const answers = Object.fromEntries(ids.filter(key=>Number.isInteger(a.answers[key])).map(key=>[key,a.answers[key]]));
    if (section==='listen' && a.section==='read' && Object.keys(answers).length===ids.length) {
      s.done[section]=id;
      continue;
    }
    if (section!==a.section && !Object.keys(answers).length) continue;
    const millis = section===a.section && a.deadline>Date.now() ? a.deadline-Date.now() : (section==='read'?12:8)*60000;
    s.paused[section]={millis,attempt:{...a,id,mode:'short-'+section,ids,section,answers,
      pos:Math.max(0,ids.indexOf(a.ids[a.pos])),flags:(a.flags||[]).filter(key=>ids.includes(key))}};
  }
  state.attempt=null; clearInterval(timer); persist();
}
function tpSplitStart(section) {
  if (!['read','listen'].includes(section)) return;
  const s = tpSplitState();
  const notice = message => {
    const host = el('tpSplitNotice');
    if (host) { host.textContent = message; host.focus({preventScroll:true}); }
    else if (el('tpNotice')) el('tpNotice').textContent = message;
  };
  if (s.done[section]) { home(); return; }
  if (state.attempt && !tpSplitSection(state.attempt)) {
    notice('你還有一份其他計時測驗。請先完成它，原有作答不會被取代。');
    return;
  }
  if (section === 'listen' && !voice()) {
    notice('找不到韓語語音。先做閱讀即可，聽力會保留為待補。');
    return;
  }
  tpSplitPark();
  const held = s.paused[section];
  if (held?.attempt && held.millis > 0) {
    state.attempt = {...held.attempt,deadline:Date.now()+held.millis};
    delete s.paused[section]; persist();
    drawExam(); clearInterval(timer); timer = setInterval(tick,1000); tick();
    return;
  }
  delete s.paused[section];
  const ids = DATA.questions.filter(q=>q.section===section)
    .filter((_,i)=>i%(section==='listen'?3:4)===0).map(q=>q.id);
  start('short-'+section,ids);
}
function tpSplitHome() {
  const body = el('tpBody'), modes = body?.querySelector('.tp-modes');
  if (!modes) return;
  const s = tpSplitState();
  const both = Boolean(s.done.read && s.done.listen);
  const box = document.createElement('section');
  box.className = 'tp-split-practice';
  box.setAttribute('aria-labelledby','tpSplitTitle');
  const panel = section => {
    const name = tpSplitLabel(section), held = s.paused[section];
    const tag = s.done[section] ? name+'已完成' : held?.attempt && held.millis>0
      ? name+'待補 · 已答 '+answerCount(held.attempt)+'/10 題' : name+'待補';
    const copy = section === 'read' ? '10 題 · 12 分鐘 · 不用開聲音' : '10 題 · 8 分鐘 · 有空再補，題目不會自動播放';
    return '<article><h4>'+name+'測驗</h4><p>'+copy+'</p><small>'+tag+'</small>'+
      (s.done[section] ? '' : '<button class="'+(section==='read'?'primary':'')+'" data-tp="split-'+section+'">'+
        (held?.millis>0?'繼續':'開始')+name+'</button>')+'</article>';
  };
  box.innerHTML='<h3 id="tpSplitTitle">TOPIK 練習｜本回 20 題</h3>'+
    '<p id="tpSplitStatus" role="status">'+(both?'這回已完成：閱讀、聽力都做完了。':
      s.done.read?'閱讀已完成，聽力待補。':s.done.listen?'聽力已完成，閱讀待補。':
      '可先略過聽力，上班先做閱讀；兩部分都做完才算本回完成。')+'</p>'+
    '<div class="tp-split-parts">'+panel('read')+panel('listen')+'</div>'+
    (both?'<button data-tp="split-new">再練一回</button>':'')+
    '<p id="tpSplitNotice" role="status" tabindex="-1"></p>';
  modes.querySelector('[data-tp="short"]')?.closest('article')?.remove();
  const heading = modes.previousElementSibling;
  if (heading?.tagName === 'H3') heading.textContent = '完整模考與閱讀加練';
  body.prepend(box);
  tpSplitPlaceAfterDaily();
}
function tpSplitPlaceAfterDaily() {
  const body=el('tpBody'), prep=el('tpPrep2027'), plan=el('topik17Plan'), daily=el('tp17Daily');
  const box=el('tpSplitTitle')?.closest('.tp-split-practice'), notice=el('tpNotice');
  if(!body||!box)return;
  if(prep&&plan&&!plan.hidden&&daily?.parentElement===plan){
    if(plan.parentElement===prep&&prep.firstElementChild!==plan)prep.prepend(plan);
    if(plan.firstElementChild!==daily)plan.prepend(daily);
    const next=daily.querySelector(':scope > .tp-daily-forest-guide')||daily;
    if(next.nextElementSibling!==box)next.after(box);
    box.dataset.topikEntry='after-daily';
    return;
  }
  const oldTrack=el('tpPrepTrack1'), dailyNotice=el('tp17Notice');
  if(plan?.parentElement===prep&&oldTrack&&oldTrack.nextElementSibling!==plan)oldTrack.after(plan);
  if(dailyNotice?.parentElement===plan&&daily?.parentElement===plan&&daily.nextElementSibling!==dailyNotice)dailyNotice.before(daily);
  if(notice?.parentElement===body)notice.after(box);
  else body.prepend(box);
  box.dataset.topikEntry='first';
}
const tpSplitOriginalHome = home, tpSplitOriginalClose = close, tpSplitOriginalDraw = drawExam;
const tpSplitOriginalFinish = finish, tpSplitOriginalResult = drawResult, tpSplitOriginalAction = action;
home = function() {
  tpSplitMigrate();
  tpSplitPark();
  tpSplitOriginalHome();
  tpSplitHome();
};
close = function(ask=true) {
  if (tpSplitPark()) return tpSplitOriginalClose(false);
  return tpSplitOriginalClose(ask);
};
drawExam = function() {
  tpSplitOriginalDraw();
  const which = tpSplitSection(state.attempt);
  if (!which) return;
  const bar = el('tpBody').querySelector('.tp-exam-top');
  bar?.querySelector('[data-tp="home"]')?.replaceChildren('暫停並返回');
  if (which==='listen') {
    const defer = document.createElement('button');
    defer.type = 'button'; defer.dataset.tp = 'split-defer'; defer.textContent = '先略過聽力';
    bar?.append(defer);
  }
};
finish = function() {
  const a = state.attempt, section = tpSplitSection(a);
  if (section) {
    const s = tpSplitState();
    a.shortSectionAnswered = answerCount(a) === a.ids.length;
    if (a.shortSectionAnswered) s.done[section] = a.id;
    a.shortRoundComplete = Boolean(s.done.read && s.done.listen);
    delete s.paused[section];
  }
  return tpSplitOriginalFinish();
};
drawResult = function(result) {
  tpSplitOriginalResult(result);
  const section = tpSplitSection(result);
  if (!section) return;
  const copy = document.createElement('p');
  copy.className = 'tp-split-result'; copy.setAttribute('role','status');
  const complete = result.shortSectionAnswered === true;
  copy.textContent = !complete ? '本節還沒作答完，仍是待補；可以回 TOPIK 練習再做。' :
    result.shortRoundComplete ? '閱讀和聽力都已完成，這回完成！' :
    section==='read'?'閱讀已完成，聽力待補。':'聽力已完成，閱讀待補。';
  const resultBox = el('tpBody').querySelector('.tp-result');
  const scoreLine = [...(resultBox?.querySelectorAll('p')||[])].find(p=>p.textContent.startsWith('聽力 ')&&p.textContent.includes(' · 閱讀 '));
  if (scoreLine) {
    const score = section==='read' ? result.score.reading : result.score.listening;
    scoreLine.textContent = tpSplitLabel(section)+' '+score.correct+'/'+score.total;
  }
  resultBox?.append(copy);
  el('tpBody').querySelector('[data-tp="home"]')?.replaceChildren('回 TOPIK 練習');
};
action = function(ev) {
  const btn = ev.target.closest('[data-tp]');
  if (btn && !btn.disabled) {
    const act = btn.dataset.tp;
    if (act==='prep-level') {
      const result=tpSplitOriginalAction(ev);
      tpSplitPlaceAfterDaily();
      return result;
    }
    if (act==='split-read'||act==='split-listen') return tpSplitStart(act.slice(6));
    if (act==='split-defer') {
      tpSplitPark(); home();
      if (!tpSplitState().done.read) tpSplitStart('read');
      return;
    }
    if (act==='split-new') {
      if (tpSplitState().done.read && tpSplitState().done.listen) { state.shortPractice = {done:{},paused:{}}; persist(); home(); }
      return;
    }
  }
  return tpSplitOriginalAction(ev);
};
window.banaTopik.close = close;
window.addEventListener('pagehide',()=>{tpSplitPark();});
