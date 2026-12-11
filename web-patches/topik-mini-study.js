/* The same renderer and progress model are used in the normal and mini shells. */
let miniRestore=null, miniView='words';
const miniRegular=()=>['study','baseline'].includes(muse17DayType());
const miniQuietPreview=()=>{
  if(miniRegular())muse17Vocab();
  museQuietDraw();
};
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
  else if(miniView==='words')content?.querySelector('section')?.insertAdjacentHTML('beforeend',muse17Button('muse17-review','複習這週'));
};
// Timed practice continues by its real deadline. While mini is open its ticks
// cannot replace the study DOM; returning to the full page catches up.
const miniOriginalTick=tick;
tick=function(){if(!miniRestore)miniOriginalTick();};
window.banaTopik.setMiniStudy=setMiniStudy;
