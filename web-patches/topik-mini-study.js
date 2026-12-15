/* The same renderer and progress model are used in the normal and mini shells. */
let miniRestore=null, miniView='words';
let miniFoxDay=null, miniFoxGroup=0, miniFoxCover='', miniFoxBubble=false;
const miniRegular=()=>['study','baseline'].includes(muse17DayType());
const miniQuietPreview=()=>{
  if(miniRegular())muse17Vocab();
  museQuietDraw();
};
function miniFoxDraw(focus){
  const regular=miniRegular(), day=muse17Day(), pool=muse17WordPool();
  if(day!==miniFoxDay){miniFoxDay=day;miniFoxGroup=0;miniFoxBubble=false;}
  window.banaDailyWords?.leaveMini();
  const canBubble=typeof window.banaDailyWords?.enterMini==='function';
  const inBubble=canBubble&&miniFoxBubble;
  const words=regular
    ?(muse17Store.wordDays?.[day]?.keys||[]).map(key=>pool.get(key)).filter(Boolean)
    :muse17WeeklyWords().slice(0,20);
  const countGroups=Math.ceil(words.length/10);
  miniFoxGroup=Math.min(miniFoxGroup,Math.max(0,countGroups-1));
  const start=miniFoxGroup*10, group=words.slice(start,start+10);
  const read=new Set(museQuietStored(day).read);
  const readCount=words.filter(row=>read.has(row.ko)).length;
  const groupText=Array.from({length:countGroups},(_,i)=>
    '<button type="button" data-mini-fox-group="'+i+'" aria-pressed="'+(!inBubble&&i===miniFoxGroup)+'" aria-controls="banaMiniFoxRows"><b>第 '+(i+1)+' 組</b><small>'+(i*10+1)+'–'+Math.min((i+1)*10,words.length)+'</small></button>').join('')+(canBubble?
    '<button type="button" data-mini-fox-bubble aria-pressed="'+inBubble+'"><b>泡泡</b><small>10 字</small></button>':'');
  const covers=[['ko','韓文'],['zh','中文']].map(([field,label])=>
    '<button type="button" data-mini-fox-cover="'+field+'" aria-pressed="'+(miniFoxCover===field)+'" aria-controls="banaMiniFoxRows">'+(miniFoxCover===field?'顯示':'遮住')+label+'</button>').join('');
  const heart='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>';
  const body=el('tpBody');
  const logo=document.querySelector('.bana-mini-head .bana-mini-fox');
  const rows=group.map((row,i)=>{
    const current=read.has(row.ko), n=i+start, label='第 '+(n+1)+' 個單字';
    return '<li>'+
      '<div class="bana-mini-fox-cell bana-mini-fox-ko" '+(miniFoxCover==='ko'?'hidden':'')+'>'+
      '<span lang="ko">'+e(row.ko)+'</span><button type="button" class="bana-mini-fox-heart" data-mini-fox-play="'+i+'" aria-label="播放 '+e(row.ko)+'">'+heart+'</button></div>'+
      '<div class="bana-mini-fox-cell bana-mini-fox-zh" '+(miniFoxCover==='zh'?'hidden':'')+'>'+e(row.zh)+'</div>'+
      '<button type="button" class="bana-mini-fox-read" data-mini-fox-i="'+i+'" aria-pressed="'+current+'" title="切換已讀" aria-label="'+label+'已讀">'+(current?'✓':'○')+'</button></li>';
  }).join('');
  body.innerHTML='<section class="bana-mini-fox-sheet" aria-labelledby="banaMiniFoxTitle" data-cover="'+miniFoxCover+'">'+
    '<header class="bana-mini-fox-heading"><div><h2 id="banaMiniFoxTitle">狐狸的單字練習本</h2><p>'+(inBubble?'每日必背 · 泡泡 10 字':('TOPIK I · '+(regular?'每日 30 字':'本週複習')))+'</p></div>'+
    '<span id="tpQuietProgress" role="status" '+(inBubble?'hidden':'')+'>已讀 '+readCount+'/'+(regular?muse17Goal:words.length)+'</span></header>'+
    (countGroups||canBubble?'<div class="bana-mini-fox-controls' +(canBubble?' has-bubble':'')+'"><div id="banaMiniFoxGroup" class="bana-mini-fox-groups" role="group" aria-label="組別">'+groupText+'</div>'+
    (inBubble?'':'<div class="bana-mini-fox-covers" role="group" aria-label="遮住單字欄位">'+covers+'</div>')+'</div>'+ (inBubble?'<div id="banaMiniFoxBubbleHost"></div>':
    '<div class="bana-mini-fox-columns" aria-hidden="true"><span '+(miniFoxCover==='ko'?'hidden':'')+'>韓文</span><span '+(miniFoxCover==='zh'?'hidden':'')+'>中文翻譯</span></div>'+
    '<ol id="banaMiniFoxRows" aria-label="TOPIK 單字與翻譯">'+rows+'</ol>'+
    '<div class="bana-mini-fox-actions"><button type="button" id="banaMiniFoxAll" '+(readCount===words.length?'disabled':'')+'>標記全部已讀</button>'+
    muse17Button('muse17-review','複習這週')+'</div>'):'<p>目前沒有可讀的單字。你可以到備考計畫勾選現有題庫。</p>')+
    '<p id="banaMiniFoxNotice" role="status"></p></section>';
  if(logo){
    const image=logo.cloneNode();
    image.className='bana-mini-fox-mascot';
    body.querySelector('.bana-mini-fox-heading').prepend(image);
  }
  const redraw=(selector,save=false)=>{
    const dialog=el('tpMask')?.querySelector('.tp-dialog'), y=dialog?.scrollTop;
    window.banaTopikPlayer.stopWithin(body);
    if(save)prepRefreshDashboard();
    miniFoxDraw(selector);
    if(dialog)dialog.scrollTop=y;
  };
  for(const b of body.querySelectorAll('[data-mini-fox-group]'))b.onclick=()=>{
    const i=Number(b.dataset.miniFoxGroup);
    if(i===miniFoxGroup&&!inBubble)return;
    miniFoxBubble=false;
    miniFoxGroup=i;
    redraw('[data-mini-fox-group="'+i+'"]');
  };
  const bubbleBtn=body.querySelector('[data-mini-fox-bubble]');
  if(bubbleBtn)bubbleBtn.onclick=()=>{if(!inBubble){miniFoxBubble=true;redraw('[data-mini-fox-bubble]');}};
  if(inBubble)window.banaDailyWords.enterMini(el('banaMiniFoxBubbleHost'),()=>{miniFoxBubble=false;redraw('[data-mini-fox-group="'+miniFoxGroup+'"]');},true);
  for(const b of body.querySelectorAll('[data-mini-fox-cover]'))b.onclick=()=>{
    const field=b.dataset.miniFoxCover;
    miniFoxCover=miniFoxCover===field?'':field;
    redraw('[data-mini-fox-cover="'+field+'"]');
  };
  for(const b of body.querySelectorAll('[data-mini-fox-play]'))b.onclick=()=>{
    window.banaTopikPlayer.play(group[Number(b.dataset.miniFoxPlay)].ko,b,{status:el('banaMiniFoxNotice')});
  };
  for(const b of body.querySelectorAll('[data-mini-fox-i]'))b.onclick=()=>{
    const i=Number(b.dataset.miniFoxI), key=group[i].ko;
    if(read.has(key))read.delete(key);else read.add(key);
    if(museQuietSave({quietWords:[...read]}))redraw('[data-mini-fox-i="'+i+'"]',true);
    else el('banaMiniFoxNotice').textContent='目前無法儲存已讀進度。';
  };
  const all=el('banaMiniFoxAll');
  if(all)all.onclick=()=>{
    if(museQuietSave({quietWords:[...new Set([...read,...words.map(row=>row.ko)])]}))redraw('#tpQuietProgress',true);
    else el('banaMiniFoxNotice').textContent='目前無法儲存已讀進度。';
  };
  const next=focus?body.querySelector(focus):null;
  if(next?.id==='tpQuietProgress')next.tabIndex=-1;
  next?.focus({preventScroll:true});
}
function miniPersonalGrammar(){
  const rows=Array.isArray(grammarPoints)?grammarPoints:[];
  const part=document.createElement('details');part.className='mini-personal';
  part.innerHTML='<summary>我的文法（'+rows.length+'）</summary>';
  for(const g of rows){
    if(!g||typeof g!=='object')continue;
    const item=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent=String(g.title||g.pattern||g.name||'未命名文法');
    const explanation=document.createElement('p');
    explanation.textContent=String(g.explanation||g.meaning||g.description||g.note||'');
    item.append(summary,explanation);
    if(g.rule){const rule=document.createElement('p');rule.textContent=String(g.rule);item.append(rule);}
    for(const pair of (Array.isArray(g.examples)?g.examples:[]).slice(0,3)){
      const example=document.createElement('p'),ko=document.createElement('span');
      ko.lang='ko';ko.textContent=String(pair?.kr||'');
      example.append(ko,document.createTextNode(pair?.zh?'　'+pair.zh:''));item.append(example);
    }
    part.append(item);
  }
  return part;
}
function miniRender(view){
  if(!miniRestore||!['words','dictation','grammar'].includes(view))return;
  miniView=view;
  const mask=el('tpMask');
  mask.dataset.miniView=view;
  for(const b of mask.querySelectorAll('[data-mini-view-button]'))
    b.setAttribute('aria-pressed',String(b.dataset.miniViewButton===view));
  window.banaTopikPlayer.stopWithin(mask);
  if(view==='dictation'&&miniRegular()){
    muse17Vocab(true);
    const d=muse17Store.wordDays?.[muse17WordDay];
    if(d&&muse17WordState(d)!=='dictation')muse17SwitchWordMode('dictation');
  }else if(view==='dictation'){
    miniReviewDictation();
  }else if(view==='words'){
    if(miniRegular())muse17Vocab();
    miniFoxDraw();
  }else{
    miniQuietPreview();
  }
  mask.querySelector('.tp-dialog').scrollTop=0;
}
function miniReviewDictation(){
  const rows=muse17WeeklyWords();
  const words=rows.length?rows:[...muse17WordPool().values()].slice(0,10);
  const body=el('tpBody');
  let i=0;
  function question(){
    body.innerHTML='<div class="tp17-box"><h3>舊字默寫</h3><p>這是複習，不計入今天的新字。</p></div>';
    if(!words[i]){
      body.firstElementChild.insertAdjacentHTML('beforeend','<p role="status">'+(words.length?'這批複習完成。':'目前沒有可複習的單字。')+'</p>');
      body.querySelector('[role="status"]').tabIndex=-1;
      body.querySelector('[role="status"]').focus();
      return;
    }
    const row=words[i];
    body.firstElementChild.insertAdjacentHTML('beforeend','<p>'+e(row.zh)+'</p><form class="tp17-dictation-form"><label for="banaMiniReviewInput">看中文寫韓文</label><input id="banaMiniReviewInput" lang="ko" autocomplete="off" spellcheck="false" required><button class="primary" type="submit">確認</button></form><p role="status"></p>');
    const form=body.querySelector('form');
    form.onsubmit=event=>{
      event.preventDefault();
      const input=el('banaMiniReviewInput'), norm=value=>muse17WordKey(value).replace(/\s+/gu,'');
      if(!norm(input.value))return;
      const notice=body.querySelector('[role=status]');
      notice.textContent=norm(input.value)===norm(row.ko)?'正確。':'不正確。正解：'+row.ko;
      for(const control of form.elements)control.disabled=true;
      const next=document.createElement('button');
      next.type='button';next.textContent='下一題';next.onclick=()=>{i++;question();el('banaMiniReviewInput')?.focus();};
      form.after(next);next.focus();
    };
  }
  question();
}
function setMiniStudy(active){
  if(active===Boolean(miniRestore))return true;
  if(active){
    const previous=el('tpMask');
    // Mini study must never replace an active timed question.
    if(previous&&state.attempt&&screen==='exam')return false;
    const focus=document.activeElement,overflow=document.body.style.overflow,scroll=previous?.querySelector('.tp-dialog')?.scrollTop;
    if(previous){window.banaTopikPlayer.stopWithin(previous);previous.remove();}
    document.documentElement.classList.add('bana-mini-study');
    const mask=document.createElement('div');mask.id='tpMask';
    mask.innerHTML='<main class="tp-dialog bana-mini-dialog" aria-labelledby="banaMiniTitle"><header class="bana-mini-head"><small>TOPIK I</small><h1 id="banaMiniTitle">小狐狸讀書窗</h1><nav aria-label="小視窗練習">'+[['words','背單字'],['dictation','默寫'],['grammar','文法']].map(([k,txt])=>'<button type="button" data-mini-view-button="'+k+'" aria-pressed="false">'+txt+'</button>').join('')+'</nav><p id="tp17Notice" role="status"></p></header><div id="tpBody"></div></main>';
    const logo=document.querySelector('[data-fox-handdrawn][src]');
    if(logo){
      const image=document.createElement('img');image.alt='';image.className='bana-mini-fox';image.src=logo.src;
      mask.querySelector('.bana-mini-head').prepend(image);
    }
    miniRestore={previous,screen,focus,overflow,scroll};
    document.body.style.overflow='hidden';
    document.body.append(mask);
    mask.addEventListener('click',event=>{
      const selected=event.target.closest('[data-mini-view-button]');
      if(selected){miniRender(selected.dataset.miniViewButton);return;}
      const btn=event.target.closest('[data-tp]');
      if(!btn||btn.disabled)return;
      if(btn.dataset.tp==='muse17-review'){
        mask.dataset.miniView='review';muse17Review();return;
      }
      if(['muse17-vocab-answer','muse17-vocab-next'].includes(btn.dataset.tp))action(event);
    });
    try{miniRender('words');}catch(error){setMiniStudy(false);throw error;}
    mask.querySelector('[data-mini-view-button]').focus({preventScroll:true});
    return true;
  }
  const {previous,screen:priorScreen,focus,overflow,scroll}=miniRestore;
  const mask=el('tpMask');
  window.banaTopikPlayer.stopWithin(mask);
  mask.remove();
  miniRestore=null;
  document.documentElement.classList.remove('bana-mini-study');
  document.body.style.overflow=overflow;
  screen=priorScreen;
  if(previous){
    document.body.append(previous);
    if(priorScreen==='home')home();
    if(priorScreen==='muse17-quiet')museQuietDraw();
    if(priorScreen==='muse17-vocab'){
      const oldInput=previous.querySelector('#tp17DictationInput')?.value;
      const oldPrompt=previous.querySelector('.tp17-box h3')?.textContent;
      muse17WordQuestion=null;muse17WordFeedback=null;
      muse17DrawVocab();
      if(oldInput&&oldPrompt===previous.querySelector('.tp17-box h3')?.textContent&&el('tp17DictationInput'))
        el('tp17DictationInput').value=oldInput;
    }
    if(state.attempt)tick();
    if(Number.isFinite(scroll))previous.querySelector('.tp-dialog').scrollTop=scroll;
  }
  if(focus?.isConnected)focus.focus({preventScroll:true});
  return true;
}
const miniOriginalQuietDraw=museQuietDraw;
museQuietDraw=function(focus){
  miniOriginalQuietDraw(focus);
  if(!miniRestore)return;
  const content=el('tpBody').querySelector('.tp-quiet-page');
  if(miniView==='grammar')content?.append(miniPersonalGrammar());
};
// Timed practice continues by its real deadline. While mini is open its ticks
// cannot replace the study DOM; returning to the full page catches up.
const miniOriginalTick=tick;
tick=function(){if(!miniRestore)miniOriginalTick();};
window.banaTopik.setMiniStudy=setMiniStudy;

