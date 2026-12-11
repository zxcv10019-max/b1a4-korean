// Style and regroup the existing four tasks, keeping their original controls and storage.
const tpForestSubjects={
  word:{friend:'狐狸的小書房',act:'muse17-vocab'},
  grammar:{friend:'熊熊的句型筆記',act:'tpdg-open'},
  listen:{friend:'鴨鴨的悄悄話',act:'muse17-listen'},
  read:{friend:'恐龍的故事角',act:'muse17-read'}
};
function tpForestChip(text){
  const node=document.createElement('small');
  node.className='tp-daily-forest-chip';node.textContent=text;
  return node;
}
function tpForestDress(hintsOpen){
  const host=el('tp17Daily'), grid=host?.querySelector(':scope > .tp17-daily');
  if(!grid||grid.classList.contains('tp-daily-forest-grid'))return;
  const cards=Object.entries(tpForestSubjects).map(([key,spec])=>[key,spec,grid.querySelector('[data-tp="'+spec.act+'"]')?.closest('article')]);
  if(cards.some(([, ,card])=>!card||card.parentElement!==grid))return;
  grid.classList.add('tp-daily-forest-grid');
  const title=document.createElement('div');
  title.className='tp-daily-forest-cover';
  title.innerHTML='<div><div class="tp-daily-forest-note"><i aria-hidden="true">✦</i> TOPIK I · 今日手帳</div>'+
    '<h4 id="tpDailyForestTitle">小狐狸的任務森林</h4><p>今天想先跟誰一起練？</p></div>'+
    '<span class="tp-daily-forest-mascot" aria-hidden="true"></span>';
  grid.before(title);
  grid.setAttribute('role','group');
  grid.setAttribute('aria-labelledby','tpDailyForestTitle');
  const guide=document.createElement('details');guide.className='tp-daily-forest-guide';guide.open=hintsOpen;
  const summary=document.createElement('summary');summary.textContent='查看四科練習提示';guide.append(summary);
  const tips=document.createElement('div');tips.className='tp-daily-forest-guide-items';guide.append(tips);
  for(const [key,spec,card] of cards){
    const header=card.querySelector(':scope > header'), label=header?.querySelector('b');
    const actions=card.querySelector(':scope > .tp17-task-actions');
    if(!header||!label||!actions)continue;
    card.dataset.forestSubject=key;
    const titleWrap=document.createElement('div');titleWrap.className='tp-daily-forest-card-title';
    const icon=document.createElement('i');icon.className='tp-daily-forest-icon';icon.setAttribute('aria-hidden','true');
    const friend=document.createElement('small');friend.className='tp-daily-forest-friend-name';friend.textContent=spec.friend;
    card.prepend(icon);header.prepend(titleWrap);titleWrap.append(label,friend);
    const para=Array.from(card.querySelectorAll(':scope > p'));
    const desc=para.map(p=>p.textContent).join(' ');
    const status=document.createElement('div');status.className='tp-daily-forest-status';
    const checkbox=card.querySelector(':scope > label input[data-muse17-check]');
    if(key==='word'){
      const read=desc.match(/已讀\s*([0-9]+\/[0-9]+)/),pass=desc.match(/已通過\s*([0-9]+\/[0-9]+)/);
      if(read)status.append(tpForestChip('已讀 '+read[1]));
      if(pass)status.append(tpForestChip('已通過 '+pass[1]));
    }else if(key==='grammar'){
      const mastered=desc.match(/已掌握\s*([0-9]+\/[0-9]+)/);
      if(mastered)status.append(tpForestChip('已掌握 '+mastered[1]+(desc.includes('今日完成')?' · 今日完成':'')));
      if(desc.includes('速讀：文法已讀'))status.append(tpForestChip('安靜讀已看過'));
    }else if(key==='listen'){
      status.append(tpForestChip(checkbox?.checked?'今天已完成':'下班再補也可以'));
    }else if(key==='read'){
      status.append(tpForestChip(checkbox?.checked?'今天已完成':'可安靜練習'));
    }
    if(status.childElementCount)actions.before(status);
    const primary=actions.querySelector('[data-tp="'+spec.act+'"]');
    if(primary)primary.classList.add('tp-daily-forest-go');
    if(checkbox){const wrap=checkbox.closest('label');wrap.classList.add('tp-daily-forest-check');actions.append(wrap);}
    if(para.length){
      const tip=document.createElement('div');tip.dataset.forestTip=key;
      const labelCopy=document.createElement('b');labelCopy.textContent=label.textContent;
      tip.append(labelCopy,...para);tips.append(tip);
    }
  }
  grid.after(guide);
  const firstBox=guide.nextElementSibling;
  if(firstBox?.querySelector(':scope>b')?.textContent==='開始前做一回基準卷')
    firstBox.classList.add('tp-daily-forest-baseline');
}
function tpForestPocket(){
  const host=el('tp17Daily'), sources=el('tp17Sources'), whole=el('tp17Whole');
  if(!host||!sources||!whole)return;
  const plan=el('topik17Plan');
  let head=el('tpDailyForestPocket');
  if(!head){
    head=document.createElement('div');head.id='tpDailyForestPocket';head.className='tp-daily-forest-pocket';
    head.innerHTML='<span class="tp-daily-pocket-kicker">✦ 手帳後頁</span><h4>小狐狸的備考口袋</h4>'+
      '<p>暖身卷、自己的題庫，還有完整課表。</p>';
  }
  const guide=host.querySelector(':scope > .tp-daily-forest-guide');
  const ticket=host.querySelector(':scope > .tp-daily-forest-baseline');
  if(ticket)ticket.before(head);else sources.before(head);
  for(const [key,details] of [['banks',sources],['weeks',whole]]){
    details.dataset.forestPocket=key;
    const summary=details.querySelector(':scope > summary');
    if(!summary||summary.querySelector('.tp-daily-pocket-friend'))continue;
    const icon=document.createElement('i');icon.className='tp-daily-pocket-friend';
    icon.setAttribute('aria-hidden','true');summary.prepend(icon);
  }
  if(ticket){
    ticket.dataset.forestPocket='warm';
    const headText=ticket.querySelector(':scope > b');
    const image=document.createElement('i');image.className='tp-daily-pocket-friend';image.setAttribute('aria-hidden','true');
    if(headText&&!headText.querySelector('.tp-daily-pocket-friend'))headText.prepend(image);
    ticket.querySelector('[data-tp="muse17-record"]')?.classList.add('tp-daily-pocket-score');
  }
  if(plan&&guide)plan.classList.add('tp-forest-daily-handbook');
}
const tpForestPrevDraw=muse17DrawDaily;
muse17DrawDaily=function(){
  const host=el('tp17Daily'), open=!!host?.querySelector('.tp-daily-forest-guide')?.open;
  const shortPractice=el('tpSplitTitle')?.closest('.tp-split-practice');
  if(shortPractice&&host?.contains(shortPractice))host.after(shortPractice);
  const result=tpForestPrevDraw.apply(this,arguments);
  tpForestDress(open);
  tpForestPocket();
  if(shortPractice&&typeof tpSplitPlaceAfterDaily==='function')tpSplitPlaceAfterDaily();
  return result;
};

// Dress the two original timed routes without touching exam logic, banks, or progress.
function tpForestExamTickets(){
  const body=el('tpBody'), modes=body?.querySelector(':scope > .tp-modes');
  if(!modes||modes.closest('.tp-forest-exam-desk'))return;
  const heading=modes.previousElementSibling;
  const sound=body.querySelector(':scope > [data-tp="sound"]'), audio=el('tpAudioStatus');
  const oldSoundHeading=sound?.previousElementSibling;
  const options=[
    {mode:'full',title:'完整模考',tag:'70 題',facts:['聽力 30 題 · 40 分','閱讀 40 題 · 60 分'],cta:'開始模考'},
    {mode:'read',title:'閱讀加練',tag:'不用開聲音',facts:['閱讀 40 題 · 60 分'],cta:'開始閱讀'}
  ].map(spec=>({...spec,button:modes.querySelector('[data-tp="'+spec.mode+'"]')}));
  if(heading?.tagName!=='H3'||oldSoundHeading?.tagName!=='H3'||audio?.parentElement!==body||
     options.some(x=>x.button?.closest('article')?.parentElement!==modes))return;

  const desk=document.createElement('section');
  desk.className='tp-forest-exam-desk';
  desk.setAttribute('aria-labelledby','tpForestExamTitle');
  const top=document.createElement('header');top.className='tp-forest-exam-top';
  const mark=document.createElement('small');mark.className='tp-forest-exam-mark';
  mark.textContent='✦ TOPIK I · 原創計時練習';
  heading.id='tpForestExamTitle';heading.textContent='模考與閱讀加練';
  heading.before(desk);top.append(mark,heading);desk.append(top);
  const resume=body.querySelector(':scope > .tp-resume');
  if(resume)desk.append(resume);
  modes.classList.add('tp-forest-tickets');desk.append(modes);

  for(const spec of options){
    const card=spec.button.closest('article'), title=card.querySelector('h4');
    card.dataset.forestTicket=spec.mode;
    const sticker=document.createElement('span');sticker.className='tp-forest-ticket-sticker';sticker.setAttribute('aria-hidden','true');
    const detail=document.createElement('div');detail.className='tp-forest-ticket-body';
    const row=document.createElement('div');row.className='tp-forest-ticket-label';
    const tag=document.createElement('span');tag.className='tp-forest-ticket-tag';tag.textContent=spec.tag;
    title.textContent=spec.title;row.append(title,tag);
    const facts=document.createElement('p');
    for(const fact of spec.facts){
      const line=document.createElement('span');line.textContent=fact;facts.append(line);
    }
    detail.append(row,facts);
    spec.button.textContent=spec.cta;
    card.replaceChildren(sticker,detail,spec.button);
  }
  const controls=document.createElement('div');controls.className='tp-forest-exam-audio';
  sound.textContent='▶ 試播韓語';
  audio.textContent='裝置韓語朗讀，非真人錄音。';
  controls.append(audio,sound);
  oldSoundHeading.remove();desk.append(controls);
  const warning=document.createElement('p');
  warning.id='tpForestExamWarning';warning.setAttribute('role','status');
  warning.tabIndex=-1;warning.hidden=true;desk.append(warning);
}
const tpForestPreviousHome=home;
home=function(){
  const result=tpForestPreviousHome.apply(this,arguments);
  tpForestExamTickets();
  return result;
};
const tpForestPreviousStart=start;
start=function(mode){
  const warning=mode==='full'&&el('tpForestExamWarning');
  const notice=el('tpNotice');
  if(warning){
    warning.hidden=true;warning.textContent='';
    if(notice?.textContent.startsWith('找不到韓語語音'))notice.textContent='';
  }
  const result=tpForestPreviousStart.apply(this,arguments);
  // The original notice lives at the very top, out of view when starting this mock.
  if(warning?.isConnected&&notice?.textContent.startsWith('找不到韓語語音')){
    warning.textContent='找不到韓語語音。可以先練閱讀，或到裝置設定安裝韓語語音。';
    warning.hidden=false;warning.focus();
  }
  return result;
};
