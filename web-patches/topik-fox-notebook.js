// The TODAY view reuses the workbook's hand-drawn fox but never remaps today's word IDs.
const tpFoxSource='#home [onclick="banaStartHomeWords()"] .bana-learning-icon img';
const tpFoxHeart='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>';
// Code-native storybook illustration. The original hand-drawn fox remains the notebook seal.
const tpFoxBookArt='<svg class="tp-fox-story-art" viewBox="0 0 132 104" aria-hidden="true" focusable="false">'+
  '<ellipse cx="74" cy="85" rx="50" ry="9" fill="#e7c5aa" opacity=".34"/>'+
  '<path d="M87 81c17 5 39-9 35-32-15 2-15 16-30 14-13-1-14 13-5 18Z" fill="#f3a078" stroke="#804a3a" stroke-width="2.2"/>'+
  '<path d="M119 50c4-2 4-1 4 1 1 10-4 18-9 24-2-4-7-6-9-6 6-5 7-16 14-19Z" fill="#fff4dc"/>'+
  '<path d="M87 81c17 5 39-9 35-32-15 2-15 16-30 14-13-1-14 13-5 18Z" fill="none" stroke="#804a3a" stroke-width="2.2"/>'+
  '<path d="M48 61c-7 9-8 19-2 25 8 8 40 8 49-2 4-6 0-15-6-24" fill="#ec986d" stroke="#804a3a" stroke-width="2.2" stroke-linecap="round"/>'+
  '<ellipse cx="47" cy="84" rx="7" ry="4.8" fill="#bd654e"/><ellipse cx="91" cy="83" rx="7" ry="4.8" fill="#bd654e"/>'+
  '<path d="M38 37c-2-8-3-19-1-23 7 0 16 6 23 12 6-2 14-2 20 0 7-6 16-11 24-12 1 6 0 18-3 26 5 16-7 28-31 29-23 0-38-11-32-32Z" fill="#f3a078" stroke="#804a3a" stroke-linejoin="round" stroke-width="2.2"/>'+
  '<path d="m42 32-1-11 12 8Zm46-3 12-8-2 11Z" fill="#ffd4bd"/>'+
  '<path d="M37 48c12-5 18 9 26 10 5 0 5-5 7-5 3 0 4 6 8 6 8-1 13-14 25-11-1 13-15 20-33 20S39 59 37 48Z" fill="#fff5df"/>'+
  '<path d="M38 37c-2-8-3-19-1-23 7 0 16 6 23 12 6-2 14-2 20 0 7-6 16-11 24-12 1 6 0 18-3 26 5 16-7 28-31 29-23 0-38-11-32-32Z" fill="none" stroke="#804a3a" stroke-linejoin="round" stroke-width="2.2"/>'+
  '<path d="M50 46q3-4 7 0m26 0q4-4 7 0" fill="none" stroke="#694034" stroke-width="2.2" stroke-linecap="round"/>'+
  '<ellipse cx="48" cy="53" rx="5" ry="2.4" fill="#efaaa0"/><ellipse cx="92" cy="53" rx="5" ry="2.4" fill="#efaaa0"/>'+
  '<path d="M67 49q3-1 6 0l-3 3Z" fill="#704139"/><path d="M70 52v2m-4 1q2 2 4-1 2 3 4 1" fill="none" stroke="#704139" stroke-width="1.3" stroke-linecap="round"/>'+
  '<path d="M44 67c9-3 18-2 25 4 8-7 16-8 24-4l-1 18c-8-3-15-1-23 3-8-4-15-6-24-3Z" fill="#fff3d4" stroke="#5d7152" stroke-width="2" stroke-linejoin="round"/>'+
  '<path d="M44 71c12-2 19 1 25 6 7-6 15-8 24-6l-1 16c-8-1-15 0-23 5-8-5-15-6-23-5Z" fill="#a0b68b" stroke="#5d7152" stroke-width="2" stroke-linejoin="round"/>'+
  '<path d="M69 77v14m-18-15 11 3m-10 2 9 2m16-4 9-3m-8 7 8-3" fill="none" stroke="#5d7152" stroke-width="1.05" stroke-linecap="round"/>'+
  '<ellipse cx="47" cy="72" rx="4.8" ry="4.1" fill="#f3a078" stroke="#804a3a" stroke-width="1.4"/><ellipse cx="92" cy="72" rx="4.8" ry="4.1" fill="#f3a078" stroke="#804a3a" stroke-width="1.4"/>'+
  '<path d="M18 32c-2-4-7-3-7 1 0 3 4 6 7 8 3-2 7-5 7-8 0-4-5-5-7-1Z" fill="#e79b91"/>'+
  '<path d="M112 23v9m-4-4h8M28 56v8m-4-4h8" fill="none" stroke="#dfa36f" stroke-width="1.7" stroke-linecap="round"/>'+
  '<circle cx="22" cy="48" r="1.5" fill="#e7ae85"/><circle cx="118" cy="39" r="1.5" fill="#e7ae85"/>'+
  '</svg>';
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
    '<div class="tp-fox-cover-art" aria-hidden="true">'+tpFoxBookArt+'<span class="tp-fox-sticker"></span></div></div>'+
    '<div class="tp-fox-study-bar"><div class="tp-fox-modes" role="group" aria-label="單字測驗方式">'+modeBtns+'</div>'+
    '<span class="tp-fox-count">'+tpFoxHeart+' 已通過 '+count+'/'+words.length+'</span></div>'+
    '<div class="tp-fox-tools"><label for="tpFoxGroup">組別 <select id="tpFoxGroup">'+opts+'</select></label>'+
    '<div class="tp-fox-cover" role="group" aria-label="遮住單字欄位">'+covers+'</div></div>'+
    '<div class="tp-fox-cols" aria-hidden="true">'+(tpFoxCover==='ko'?'':'<span>韓文</span>')+
    (tpFoxCover==='zh'?'':'<span>中文翻譯</span>')+'</div>'+
    '<ol id="tpFoxRows" class="tp-fox-rows" aria-label="這組的 TOPIK 單字" start="'+(start+1)+'">'+rows+'</ol>'+
    '<p id="tpFoxAudio" role="status"></p><footer class="tp-fox-footer"><p>'+desc+'</p>'+
    muse17Button('muse17-vocab-start',d.quiz?(dictation?'繼續默寫':'繼續認讀'):(dictation?'開始默寫':'開始認讀'),'primary')+'</footer></section>';
  const mascot=tpFoxMascot('tp-fox-page-mascot');
  if(mascot)body.querySelector('.tp-fox-sticker').prepend(mascot);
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
