// A full first pass records each answer once; a second pass contains only missed words.
const tdOldDraw = muse17DrawVocab, tdOldGrade = muse17VocabGrade, tdOldRoute = prepRouteStart;
let tdPreview = false;
function tdState(d) {
  if (d.dictationRetestV1) return d.dictationRetestV1;
  // Old dictation passes stay passed. Old mixed-mode misses did not identify their mode.
  return d.dictationRetestV1={seen:[...d.passesByMode.dictation],wrong:[],retrySeen:[],retryStarted:false};
}
function tdWords(d,pool=muse17WordPool()) {
  return (d?.keys||[]).map(k=>pool.get(k)).filter(Boolean);
}
function tdRound(d,rows) {
  const v=tdState(d);
  const first=rows.filter(w=>!v.seen.includes(w.ko));
  const weak=rows.filter(w=>v.wrong.includes(w.ko)&&!d.passesByMode.dictation.includes(w.ko));
  const retry=weak.filter(w=>!v.retrySeen.includes(w.ko));
  return {first,weak,retry,v};
}
function tdList(rows) {
  return '<ol class="tp17-words">'+rows.map(w=>'<li><b lang="ko">'+e(w.ko)+'</b><span>'+e(w.zh)+'</span></li>').join('')+'</ol>';
}
function tdTabs() {
  return '<div class="tp17-word-modes" role="group" aria-label="單字測驗方式">'+
    ['dictation','recognition'].map(mode=>'<button type="button" data-tp="muse17-vocab-mode" data-mode="'+mode+'" aria-pressed="'+(mode==='dictation')+'">'+(mode==='dictation'?'默寫韓文':'認讀意思')+'</button>').join('')+'</div>';
}
function tdFocus() {
  el('tp17DictationInput')?.focus({preventScroll:true});
}
muse17DrawVocab=function() {
  const d=muse17Store.wordDays?.[muse17WordDay];
  if(!d||muse17WordState(d)!=='dictation'){tdPreview=false;return tdOldDraw();}
  const rows=tdWords(d);
  if(!rows.length)return tdOldDraw();
  const mini=document.documentElement.classList.contains('bana-mini-study');
  screen='muse17-vocab';
  const body=el('tpBody'), label='今天的單字', round=tdRound(d,rows);
  const shell=(mini?'':'<button type="button" data-tp="home">← 回備考頁</button>')+
    '<h3 id="tpTodayVocabTitle" tabindex="-1">'+label+'</h3>'+(mini?'':tdTabs());
  const previewButton=muse17Button('muse17-vocab-list','查看今天的單字');
  const done=d.passesByMode.dictation.filter(k=>rows.some(w=>w.ko===k)).length;
  if(!d.quiz||tdPreview){
    const caption=d.quiz?'回到默寫':'開始默寫';
    body.innerHTML=shell+'<p class="tp17-sub">本組 '+rows.length+' 個新字。先看韓文和中文，再看中文默寫韓文。</p>'+
      tdList(rows)+'<div class="tp-actions tp17-dictation-preview-actions">'+muse17Button('muse17-vocab-start',caption,'primary')+'</div>';
    return;
  }
  const result=muse17WordFeedback, isRetry=result?result.pass==='retry':!round.first.length&&round.v.retryStarted;
  const pending=isRetry?round.retry:round.first;
  if(!pending.length&&!result) {
    const review=muse17Button('muse17-review','複習這週');
    const title=round.weak.length?(round.v.retryStarted?'重考後還不熟':'本輪還不熟'):(round.v.retryStarted?'重考完成':'本輪默寫完成');
    const copy=round.weak.length?(round.v.retryStarted?'這 '+round.weak.length+' 個字可以在本週複習再練。':
      '有 '+round.weak.length+' 個字答錯，下一輪只考這些字。'):'這組沒有還不熟的字。';
    body.innerHTML=shell+'<section id="tp17WeakSummary" class="tp17-box" aria-labelledby="tp17WeakTitle"><h4 id="tp17WeakTitle">'+title+
      '</h4><p>本模式 '+done+'/'+rows.length+' 字通過。'+copy+'</p>'+
      (round.weak.length?tdList(round.weak):'')+'<div class="tp-actions">'+
      (round.weak.length&&!round.v.retryStarted?muse17Button('muse17-vocab-retest','只重考不熟的字','primary'):'')+
      previewButton+review+'</div></section>';
    prepRefreshDashboard();return;
  }
  const current=d.keys[d.pos];
  const word=pending.find(w=>w.ko===current)||pending[0];
  if(!result&&muse17WordQuestion?.word!==word.ko)muse17WordQuestion={word:word.ko,choices:[]};
  const heading=result?result.zh:word.zh;
  const questionLabel=isRetry?'重考 · 剩 '+pending.length+' 題':'第一輪 · 剩 '+pending.length+' 題';
  const control=result?'<p role="status">'+(result.correct?'正確。':'不正確。')+' <span lang="ko">'+e(result.ko)+'</span></p>'+
    muse17Button('muse17-vocab-next',pending.length?'下一題':isRetry?'看重考結果':'看默寫結果','primary'):
    '<form id="tp17DictationForm" class="tp17-dictation-form"><label for="tp17DictationInput">看中文，寫出韓文單字</label><input type="text" id="tp17DictationInput" lang="ko" autocomplete="off" spellcheck="false" autocapitalize="off" enterkeyhint="done" maxlength="120" required><button type="submit" class="primary">確認</button></form>';
  body.innerHTML=shell+'<div class="tp17-box"><p>'+questionLabel+' · 本模式 '+done+'/'+rows.length+' 字通過</p>'+
    '<h3 lang="zh-Hant">'+e(heading)+'</h3>'+control+'</div><div class="tp-actions">'+previewButton+'</div>';
  const form=el('tp17DictationForm');
  if(form)form.onsubmit=ev=>{
    ev.preventDefault();
    const answer=el('tp17DictationInput')?.value;
    if(answer?.trim())muse17VocabGrade(answer);
  };
  if(result)body.querySelector('[data-tp="muse17-vocab-next"]')?.focus({preventScroll:true});
};
muse17VocabGrade=function(answer) {
  const d=muse17Store.wordDays?.[muse17WordDay];
  if(!d||muse17WordState(d)!=='dictation')return tdOldGrade(answer);
  if(muse17WordFeedback||typeof answer!=='string'||!answer.trim())return;
  const rows=tdWords(d), r=tdRound(d,rows);
  const pass=!r.first.length&&r.v.retryStarted?'retry':'first', pending=pass==='retry'?r.retry:r.first;
  const word=pending.find(w=>w.ko===muse17WordQuestion?.word);
  if(!word)return;
  const v=r.v, snapshot={...d,passed:[...d.passed],missed:[...d.missed],
    passesByMode:{...d.passesByMode,dictation:[...d.passesByMode.dictation]},
    dictationRetestV1:{...v,seen:[...v.seen],wrong:[...v.wrong],retrySeen:[...v.retrySeen]}};
  const norm=value=>muse17WordKey(value).replace(/\s+/gu,'');
  const correct=norm(answer)===norm(word.ko);
  if(pass==='first'){
    v.seen.push(word.ko);
    if(!correct&&!v.wrong.includes(word.ko))v.wrong.push(word.ko);
  }else v.retrySeen.push(word.ko);
  if(correct){
    if(!d.passed.includes(word.ko))d.passed.push(word.ko);
    if(!d.passesByMode.dictation.includes(word.ko))d.passesByMode.dictation.push(word.ko);
  }else if(!d.missed.includes(word.ko))d.missed.push(word.ko);
  const rr=tdRound(d,rows), next=(pass==='retry'?rr.retry:rr.first)[0];
  d.pos=next?d.keys.indexOf(next.ko):0;
  if(!muse17Write()){
    muse17Store.wordDays[muse17WordDay]=snapshot;
    const host=el('tpBody'), notice=host.querySelector('[data-word-save-alert]')||document.createElement('p');
    notice.dataset.wordSaveAlert='';notice.setAttribute('role','status');notice.textContent='目前無法儲存，請再試一次。';
    if(!notice.isConnected)host.append(notice);
    return;
  }
  muse17WordFeedback={ko:word.ko,zh:word.zh,correct,pass};
  prepRefreshDashboard();muse17DrawVocab();
};
prepRouteStart=function(act,btn) {
  const d=muse17Store.wordDays?.[muse17WordDay];
  if(act==='muse17-vocab-list'&&d){
    tdPreview=true;muse17DrawVocab();el('tpTodayVocabTitle')?.focus({preventScroll:true});
    el('tpMask')?.querySelector('.tp-dialog')?.scrollTo({top:0,behavior:'instant'});
    return true;
  }
  if(act==='muse17-vocab-retest'){
    if(!d||muse17WordState(d)!=='dictation')return true;
    const r=tdRound(d,tdWords(d));
    if(r.first.length||!r.weak.length||r.v.retryStarted)return true;
    const prev=d.pos;
    r.v.retryStarted=true;d.pos=d.keys.indexOf(r.weak[0].ko);
    if(!muse17Write()){
      r.v.retryStarted=false;d.pos=prev;
      const retryButton=el('tpBody')?.querySelector('[data-tp="muse17-vocab-retest"]');
      if(retryButton){const note=document.createElement('p');note.setAttribute('role','status');note.textContent='無法儲存重考進度，請再試一次。';retryButton.after(note);}
      return true;
    }
    tdPreview=false;muse17WordQuestion=null;muse17WordFeedback=null;muse17DrawVocab();tdFocus();
    return true;
  }
  if(act==='muse17-vocab-start'&&tdPreview&&d?.quiz){
    tdPreview=false;muse17DrawVocab();tdFocus();
    return true;
  }
  if(['muse17-vocab','muse17-vocab-start','muse17-vocab-mode','prep-words','home','close'].includes(act))tdPreview=false;
  const handled=tdOldRoute(act,btn);
  if(act==='muse17-vocab-next'&&handled)tdFocus();
  return handled;
};
