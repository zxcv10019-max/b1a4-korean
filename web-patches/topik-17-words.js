const muse17Goal=20;
let muse17WordDay=null, muse17WordQuestion=null, muse17WordFeedback=null;
const muse17WordKey=text=>String(text||'').trim().normalize('NFC');
function muse17WordPool(){
  const picked=new Set(window.banaTopik17BankSources?.()||[]);
  const banks=[...folders.filter(f=>picked.has(f)),...folders.filter(f=>f.topikPackId)];
  const pool=new Map();
  for(const bank of banks)for(const pair of parseCards(bank.content||'')){
    const ko=muse17WordKey(pair.term),zh=String(pair.definition||'').trim();
    if(ko&&zh&&!pool.has(ko))pool.set(ko,{ko,zh,bank:bank.name||'未命名題庫'});
  }
  return pool;
}
function muse17WordCount(day=muse17Day()){
  const d=muse17Store.wordDays?.[day];
  return d&&Array.isArray(d.passed)?d.passed.length:0;
}
function muse17Vocab(startQuiz=false){
  const pool=muse17WordPool(), day=muse17Day();
  const days=muse17Store.wordDays ||= {};
  const old=days[day];
  if(!old||!Array.isArray(old.keys)||!Array.isArray(old.passed)){
    const seen=new Set(Object.entries(days).filter(([when])=>Number(when)!==day).flatMap(([,value])=>value?.passed||[]));
    for(const term of window.banaTopik17AlreadyLearned?.()||[])seen.add(muse17WordKey(term));
    const proposed=[...pool.keys()].filter(term=>!seen.has(term)).slice(0,muse17Goal);
    days[day]={keys:proposed,passed:[],missed:[],pos:0,quiz:false};
    if(!muse17Write())delete days[day];
  }
  const d=days[day];
  if(!d){el('tp17Notice').textContent='目前無法儲存今日單字。';return;}
  const active=d.keys.filter(k=>pool.has(k));
  if(active.length<d.keys.length){
    const seen=new Set(Object.values(days).flatMap(value=>value?.passed||[]));
    for(const term of window.banaTopik17AlreadyLearned?.()||[])seen.add(muse17WordKey(term));
    for(const k of active)seen.add(k);
    d.keys=active.concat([...pool.keys()].filter(term=>!seen.has(term)).slice(0,muse17Goal-active.length));
    muse17Write();
  }
  if(startQuiz){d.quiz=true;muse17Write();}
  muse17WordDay=day;muse17WordQuestion=null;muse17WordFeedback=null;
  muse17DrawVocab();
  el('tpMask').querySelector('.tp-dialog').scrollTop=0;
}
function muse17WordChoices(word,pool){
  const values=[...new Set([...pool.values()].map(row=>row.zh).filter(zh=>zh!==word.zh))];
  const shuffle=xs=>{
    for(let i=xs.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[xs[i],xs[j]]=[xs[j],xs[i]]}
    return xs;
  };
  return shuffle([word.zh,...shuffle(values).slice(0,3)]);
}
function muse17DrawVocab(){
  screen='muse17-vocab';
  const d=muse17Store.wordDays?.[muse17WordDay], pool=muse17WordPool();
  const words=(d?.keys||[]).map(key=>pool.get(key)).filter(Boolean);
  const shell='<button type="button" data-tp="home">← 回備考頁</button><h3>今天的 20 個新字</h3><p>只練看懂意思。不要打字，也不用默寫。</p>';
  if(!words.length){
    el('tpBody').innerHTML=shell+'<p>目前題庫沒有更多還沒練過的字。可以加進其他題庫，或者先複習這一週。別把複習的字重算成新字。</p>'+muse17Button('muse17-review','複習這週');
    return;
  }
  const remain=words.filter(w=>!d.passed.includes(w.ko));
  if(!remain.length){
    el('tpBody').innerHTML=shell+'<div class="tp17-box"><b>今天認得 '+d.passed.length+'/'+muse17Goal+' 個新字</b><p>答錯過的字會留在本週複習。</p></div>'+muse17Button('muse17-review','複習這週');
    prepRefreshDashboard();return;
  }
  if(!d.quiz){
    el('tpBody').innerHTML=shell+'<p class="tp17-sub">先快速看一遍，再選中文意思。</p><ol class="tp17-words">'+words.map(w=>'<li><b lang="ko">'+e(w.ko)+'</b><span>'+e(w.zh)+'</span></li>').join('')+'</ol>'+muse17Button('muse17-vocab-start','開始認字測驗','primary');
    return;
  }
  const current=d.keys[d.pos], word=pool.get(current)&&remain.find(row=>row.ko===current)||remain[0];
  const result=muse17WordFeedback;
  const show=result?pool.get(result.ko)||word:word;
  if(!result&&muse17WordQuestion?.word!==word.ko)muse17WordQuestion={word:word.ko,choices:muse17WordChoices(word,pool)};
  const choices=result?'':muse17WordQuestion.choices.map((value,i)=>'<button type="button" data-tp="muse17-vocab-answer" data-i="'+i+'">'+e(value)+'</button>').join('');
  const feedback=result?'<p role="status">'+(result.correct?'正確。':'不正確。')+' '+e(result.zh)+'</p>'+muse17Button('muse17-vocab-next','下一題','primary'):'';
  el('tpBody').innerHTML=shell+'<div class="tp17-box"><p>已通過 '+d.passed.length+'/'+muse17Goal+' 個</p><h3 lang="ko">'+e(show.ko)+'</h3><div class="tp-options">'+choices+'</div>'+feedback+'</div>';
}
function muse17VocabGrade(index){
  if(muse17WordFeedback||!muse17WordQuestion)return;
  const d=muse17Store.wordDays?.[muse17WordDay], pool=muse17WordPool(), question=muse17WordQuestion;
  const word=pool.get(question.word);if(!d||!word||!question.choices[index])return;
  const snapshot={...d,passed:[...d.passed],missed:[...d.missed]};
  const correct=question.choices[index]===word.zh;
  if(correct&&!d.passed.includes(word.ko))d.passed.push(word.ko);
  if(!correct&&!d.missed.includes(word.ko))d.missed.push(word.ko);
  const rest=d.keys.filter(k=>pool.has(k)&&!d.passed.includes(k));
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
  if(rest.length)muse17DrawVocab();else{muse17WordFeedback=null;muse17DrawVocab();}
}
function muse17WeeklyWords(){
  const now=muse17Day(), start=muse17Period+(muse17Week(now)-1)*7, pool=muse17WordPool();
  const collected=new Map();
  for(const [day,d] of Object.entries(muse17Store.wordDays||{})){
    if(Number(day)<start||Number(day)>now)continue;
    for(const key of d.passed||[])if(pool.has(key))collected.set(key,{...pool.get(key),wasWrong:false});
    for(const key of d.missed||[])if(pool.has(key))collected.set(key,{...pool.get(key),wasWrong:true});
  }
  return [...collected.values()].sort((a,b)=>Number(b.wasWrong)-Number(a.wasWrong));
}
