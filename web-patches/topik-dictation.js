function muse17WordState(d){
  if(!d.mode||!['dictation','recognition'].includes(d.mode))d.mode='dictation';
  if(!d.passesByMode||!Array.isArray(d.passesByMode.recognition)||!Array.isArray(d.passesByMode.dictation)){
    d.passesByMode={recognition:[...d.passed],dictation:[]};
  }
  return d.mode;
}
function muse17SwitchWordMode(mode){
  if(!['dictation','recognition'].includes(mode))return;
  const d=muse17Store.wordDays?.[muse17WordDay];if(!d)return;
  const prev=muse17WordState(d);
  d.mode=mode;
  if(!muse17Write()){d.mode=prev;return;}
  muse17WordQuestion=null;
  muse17WordFeedback=null;
  muse17DrawVocab();
}
function muse17DrawVocab(){
  screen='muse17-vocab';
  const d=muse17Store.wordDays?.[muse17WordDay], pool=muse17WordPool();
  const words=(d?.keys||[]).map(key=>pool.get(key)).filter(Boolean);
  const shell='<button type="button" data-tp="home">← 回備考頁</button><h3>今天的 20 個新字</h3>';
  const body=el('tpBody');
  if(!d||!words.length){
    body.innerHTML=shell+'<p>目前題庫沒有更多還沒練過的字。可以加進其他題庫，或先複習這一週；複習的字不重算為新字。</p>'+muse17Button('muse17-review','複習這週');
    return;
  }
  const mode=muse17WordState(d),dictation=mode==='dictation',done=d.passesByMode[mode];
  const tabs='<div class="tp17-word-modes" role="group" aria-label="單字測驗方式">'+
    ['dictation','recognition'].map(key=>'<button type="button" data-tp="muse17-vocab-mode" data-mode="'+key+'" aria-pressed="'+(mode===key)+'">'+(key==='dictation'?'默寫韓文':'認讀意思')+'</button>').join('')+'</div>'+
    '<p class="tp17-sub">任一種答對就算進今天的進度，切換不會清掉已做的題目。</p>';
  const remain=words.filter(w=>!done.includes(w.ko));
  const result=muse17WordFeedback;
  if(!remain.length&&!result){
    body.innerHTML=shell+tabs+'<div class="tp17-box"><b>今天已通過 '+d.passed.length+'/'+muse17Goal+' 個新字</b><p>'+(dictation?'本組默寫':'本組認讀')+'已做完。答錯過的字會留在本週複習。</p></div>'+muse17Button('muse17-review','複習這週');
    prepRefreshDashboard();return;
  }
  if(!d.quiz){
    body.innerHTML=shell+tabs+'<p class="tp17-sub">先快速看一遍，再開始'+(dictation?'默寫韓文':'選中文意思')+'。</p><ol class="tp17-words">'+words.map(w=>'<li><b lang="ko">'+e(w.ko)+'</b><span>'+e(w.zh)+'</span></li>').join('')+'</ol>'+muse17Button('muse17-vocab-start','開始單字測驗','primary');
    return;
  }
  const current=d.keys[d.pos],word=remain.find(row=>row.ko===current)||remain[0];
  if(!result&&muse17WordQuestion?.word!==word.ko)muse17WordQuestion={word:word.ko,choices:dictation?[]:muse17WordChoices(word,pool)};
  const prompt=result?(dictation?result.zh:result.ko):(dictation?word.zh:word.ko);
  const controls=result?'':dictation?
    '<form id="tp17DictationForm" class="tp17-dictation-form"><label for="tp17DictationInput">看中文，寫出韓文單字</label><input type="text" id="tp17DictationInput" lang="ko" autocomplete="off" spellcheck="false" autocapitalize="off" enterkeyhint="done" maxlength="120" required><button type="submit" class="primary">確認</button></form>':
    '<div class="tp-options">'+muse17WordQuestion.choices.map((value,i)=>'<button type="button" data-tp="muse17-vocab-answer" data-i="'+i+'">'+e(value)+'</button>').join('')+'</div>';
  const feedback=result?'<p role="status">'+(result.correct?'正確。':'不正確。')+' <span lang="'+(dictation?'ko':'zh-Hant')+'">'+e(dictation?result.ko:result.zh)+'</span></p>'+muse17Button('muse17-vocab-next','下一題','primary'):'';
  body.innerHTML=shell+tabs+'<div class="tp17-box"><p>今日已通過 '+d.passed.length+'/'+muse17Goal+' 個 · 本模式 '+done.length+'/'+words.length+'</p><h3 lang="'+(dictation?'zh-Hant':'ko')+'">'+e(prompt)+'</h3>'+controls+feedback+'</div>';
  const form=el('tp17DictationForm');
  if(form)form.onsubmit=ev=>{
    ev.preventDefault();
    const value=el('tp17DictationInput').value;
    if(value.trim())muse17VocabGrade(value);
  };
}
function muse17VocabGrade(answer){
  if(muse17WordFeedback||!muse17WordQuestion)return;
  const d=muse17Store.wordDays?.[muse17WordDay], pool=muse17WordPool(), question=muse17WordQuestion;
  const word=pool.get(question.word);if(!d||!word)return;
  const mode=muse17WordState(d),dictation=mode==='dictation';
  if(dictation&&typeof answer!=='string'||!dictation&&!Number.isInteger(answer))return;
  const snapshot={...d,passed:[...d.passed],missed:[...d.missed],
    passesByMode:{dictation:[...d.passesByMode.dictation],recognition:[...d.passesByMode.recognition]}};
  const norm=value=>muse17WordKey(value).replace(/\s+/gu,'');
  const correct=dictation?norm(answer)===norm(word.ko):question.choices[answer]===word.zh;
  if(correct&&!d.passed.includes(word.ko))d.passed.push(word.ko);
  if(correct&&!d.passesByMode[mode].includes(word.ko))d.passesByMode[mode].push(word.ko);
  if(!correct&&!d.missed.includes(word.ko))d.missed.push(word.ko);
  const rest=d.keys.filter(k=>pool.has(k)&&!d.passesByMode[mode].includes(k));
  const next=rest.find(k=>d.keys.indexOf(k)>d.keys.indexOf(word.ko))??rest[0];
  d.pos=next===undefined?0:d.keys.indexOf(next);
  if(!muse17Write()){
    muse17Store.wordDays[muse17WordDay]=snapshot;
    const notice=el('tpBody').querySelector('[data-word-save-alert]')||document.createElement('p');
    notice.dataset.wordSaveAlert='';notice.setAttribute('role','status');notice.textContent='無法儲存作答，請確認裝置儲存空間後重試。';
    if(!notice.isConnected)el('tpBody').append(notice);
    return;
  }
  prepRefreshDashboard();
  muse17WordFeedback={ko:word.ko,zh:word.zh,correct};
  muse17DrawVocab();
}
