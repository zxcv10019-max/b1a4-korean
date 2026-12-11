// The TODAY view reuses the workbook's hand-drawn fox but never remaps today's word IDs.
const tpFoxSource='#home [onclick="banaStartHomeWords()"] .bana-learning-icon img';
const tpFoxHeart='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>';
const tpFoxGroupSize=10;
let tpFoxDay=null,tpFoxGroup=0,tpFoxCover='';
function tpFoxMascot(cls){
  const original=document.querySelector(tpFoxSource);
  if(!original?.getAttribute('src'))return null;
  const img=document.createElement('img');
  img.className=cls;img.src=original.getAttribute('src');img.alt='';
  img.setAttribute('aria-hidden','true');img.draggable=false;
  return img;
}
const tpFoxPreviousShell=shell;
shell=function(){
  const result=tpFoxPreviousShell.apply(this,arguments);
  const mask=el('tpMask'), head=mask?.querySelector('.tp-head');
  if(head&&!head.classList.contains('tp-fox-brand')){
    head.classList.add('tp-fox-brand');
    const mascot=tpFoxMascot('tp-fox-brand-mascot');
    if(mascot)head.prepend(mascot);
  }
  return result;
};
function tpFoxDrawPreview(d,words,focus){
  screen='muse17-vocab';
  const body=el('tpBody'), mode=muse17WordState(d), dictation=mode==='dictation';
  const groups=Math.ceil(words.length/tpFoxGroupSize);
  if(tpFoxDay!==muse17WordDay){tpFoxDay=muse17WordDay;tpFoxGroup=0;}
  tpFoxGroup=Math.min(Math.max(0,tpFoxGroup),groups-1);
  const start=tpFoxGroup*tpFoxGroupSize, group=words.slice(start,start+tpFoxGroupSize);
  const count=d.passed.filter(key=>words.some(w=>w.ko===key)).length;
  const opts=Array.from({length:groups},(_,idx)=>{
    const from=idx*tpFoxGroupSize+1,to=Math.min((idx+1)*tpFoxGroupSize,words.length);
    return '<option value="'+idx+'">第 '+(idx+1)+' 組・'+from+'–'+to+'</option>';
  }).join('');
  const covers=[['ko','韓文'],['zh','中文']].map(([field,label])=>
    '<button type="button" data-tpfox-cover="'+field+'" aria-pressed="'+(tpFoxCover===field)+'" aria-controls="tpFoxRows">'+
    (tpFoxCover===field?'顯示':'遮住')+label+'</button>').join('');
  const rows=group.map((w,i)=>{
    const ko=tpFoxCover==='ko'?'':'<div class="tp-fox-ko"><b lang="ko">'+e(w.ko)+'</b>'+
      '<button type="button" class="tp-fox-heart" data-tpfox-play="'+i+'" aria-label="播放 '+e(w.ko)+'">'+tpFoxHeart+'</button></div>';
    const zh=tpFoxCover==='zh'?'':'<span class="tp-fox-zh" lang="zh-Hant">'+e(w.zh)+'</span>';
    return '<li>'+ko+zh+'</li>';
  }).join('');
  const desc=dictation?'先看一組，再看中文默寫韓文。':'先看一組，再選出正確的中文意思。';
  const modeBtns=[['dictation','默寫韓文'],['recognition','認讀意思']].map(([value,label])=>
    '<button type="button" data-tp="muse17-vocab-mode" data-mode="'+value+'" aria-pressed="'+(value===mode)+'">'+label+'</button>').join('');
  body.innerHTML='<section class="tp-fox-notebook" data-covered="'+tpFoxCover+'" aria-labelledby="tpTodayVocabTitle">'+
    '<div class="tp-fox-nav"><button type="button" data-tp="home">‹ 回備考頁</button><span>TOPIK I · 今日 '+words.length+' 字</span></div>'+
    '<div class="tp-fox-page-head">'+
    '<div class="tp-fox-page-copy"><span class="tp-fox-label">오늘의 단어 · 今日小手帳</span>'+
    '<h3 id="tpTodayVocabTitle" tabindex="-1">狐狸的單字練習本</h3>'+
    '<p>跟小狐狸一起背單字</p></div>'+
    '<div class="tp-fox-cover-art" aria-hidden="true"><span class="tp-fox-home-mascot"></span></div></div>'+
    '<div class="tp-fox-study-bar"><div class="tp-fox-modes" role="group" aria-label="單字測驗方式">'+modeBtns+'</div>'+
    '<span class="tp-fox-count">'+tpFoxHeart+' 已通過 '+count+'/'+words.length+'</span></div>'+
    '<div class="tp-fox-tools"><label for="tpFoxGroup">組別 <select id="tpFoxGroup">'+opts+'</select></label>'+
    '<div class="tp-fox-cover" role="group" aria-label="遮住單字欄位">'+covers+'</div></div>'+
    '<div class="tp-fox-cols" aria-hidden="true">'+(tpFoxCover==='ko'?'':'<span>韓文</span>')+
    (tpFoxCover==='zh'?'':'<span>中文翻譯</span>')+'</div>'+
    '<ol id="tpFoxRows" class="tp-fox-rows" aria-label="這組的 TOPIK 單字" start="'+(start+1)+'">'+rows+'</ol>'+
    '<p id="tpFoxAudio" role="status"></p><footer class="tp-fox-footer"><p>'+desc+'</p>'+
    muse17Button('muse17-vocab-start',d.quiz?(dictation?'繼續默寫':'繼續認讀'):(dictation?'開始默寫':'開始認讀'),'primary')+'</footer></section>';
  const select=el('tpFoxGroup');
  select.value=String(tpFoxGroup);
  const redraw=next=>{
    const pane=el('tpMask').querySelector('.tp-dialog'), scroll=pane.scrollTop;
    window.banaTopikPlayer.stopWithin(body);
    tpFoxDrawPreview(d,words,next);
    pane.scrollTop=scroll;
  };
  select.addEventListener('change',()=>{
    tpFoxGroup=Number(select.value);
    redraw('#tpFoxGroup');
  });
  for(const b of body.querySelectorAll('[data-tpfox-cover]')){
    b.addEventListener('click',()=>{
      const field=b.dataset.tpfoxCover;
      tpFoxCover=tpFoxCover===field?'':field;
      redraw('[data-tpfox-cover="'+field+'"]');
    });
  }
  for(const b of body.querySelectorAll('[data-tpfox-play]')){
    b.addEventListener('click',()=>{
      const word=group[Number(b.dataset.tpfoxPlay)];
      if(word)window.banaTopikPlayer.play(word.ko,b,{status:el('tpFoxAudio')});
    });
  }
  if(focus)body.querySelector(focus)?.focus({preventScroll:true});
}
const tpFoxPreviousDraw=muse17DrawVocab;
muse17DrawVocab=function(){
  const body=el('tpBody'), d=muse17Store.wordDays?.[muse17WordDay];
  if(!body||!d||document.documentElement.classList.contains('bana-mini-study'))
    return tpFoxPreviousDraw.apply(this,arguments);
  window.banaTopikPlayer.stopWithin(body);
  const words=tdWords(d);
  if(words.length&&(!d.quiz||tdPreview))return tpFoxDrawPreview(d,words);
  const result=tpFoxPreviousDraw.apply(this,arguments);
  if(words.length&&muse17WordState(d)==='recognition'&&d.quiz&&
      !body.querySelector('[data-tp="muse17-vocab-list"]')){
    const links=document.createElement('div');
    links.className='tp-actions';
    links.innerHTML=muse17Button('muse17-vocab-list','查看今天的單字');
    body.append(links);
  }
  return result;
};
const tpFoxPreviousRoute=prepRouteStart;
prepRouteStart=function(act,btn){
  const changing=act==='muse17-vocab-mode'&&!!el('tpFoxRows');
  const d=muse17Store.wordDays?.[muse17WordDay];
  if(changing&&d?.quiz){
    tdPreview=true;
    muse17SwitchWordMode(btn?.dataset.mode);
    return true;
  }
  return tpFoxPreviousRoute.apply(this,arguments);
};
