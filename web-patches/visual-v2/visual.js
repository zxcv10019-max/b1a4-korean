// BANA_FOREST_VISUAL_V2_START
// UI only: read current plan snapshots; do not manufacture completion or persist anything.
let bfvMove=true, bfvSeen=null, bfvDay=null;
const bfvAnimal={
 word:'<path d="M3 26l6-8 1-7 7 2 5-7 5 4 8-1 2 6 7 3-3 9-7 8H11z" fill="#9b786d"/><path d="M8 26q11-17 21-8l12 8-6 6q-19 8-27-1z" fill="#efcfa0"/><circle cx="19" cy="25" r="2"/><circle cx="29" cy="25" r="2"/>',
 wrong:'<path d="M28 26q21-7 15-18c-5-9-17-3-11 4 3 3 8 1 7 7l-11 10" fill="#c88859"/><path d="M9 22 8 9q7 0 10 9m8 0q4-7 10-7l-2 12" fill="#ca855a"/><ellipse cx="20" cy="26" rx="15" ry="10" fill="#e3a577"/><ellipse cx="20" cy="29" rx="10" ry="6" fill="#fae9c9"/><circle cx="15" cy="24" r="2"/><circle cx="25" cy="24" r="2"/><path d="M16 34q5-6 10 0l-5 7z" fill="#bc844e"/><path d="M15 34q6-6 12 0z" fill="#886348"/>'
};
function bfvIcon(key){
 return bfvAnimal[key]?'<i class="bfv-icon bfv-custom" aria-hidden="true"><svg viewBox="0 0 48 44">'+bfvAnimal[key]+'</svg></i>':'<i class="bfv-icon bfv-'+key+'" aria-hidden="true"></i>';
}
function bfvGarden(root){
 const grid=root?.querySelector(':scope > .tp-daily-forest-grid');
 if(!grid)return;
 const day=muse17Day(), d=muse17Store.wordDays?.[day], scheduled=d?.keys;
 const words=Array.isArray(scheduled)&&scheduled.length?new Set(scheduled).size:null;
 const learned=words===null?null:muse17ModeProgress(d,tdWords(d)).dictation;
 const week=muse17Week(), offset=tpdgOffset(week);
 const ids=tpdgDate(week,offset)===day?tpdgIds(week,offset):[];
 const mastered=ids.filter(id=>tpdgMastered(tpdgState(week,offset,id))).length;
 const flags=muse17Store.days?.[day]||{};
 const mistakes=window.banaFoxTodayStats?.(day);
 const wrong=Number(mistakes?.mistakes)||0,pending=Number(mistakes?.pending)||0;
 const wordDone=Boolean(words&&learned>=words);
 const done={word:wordDone,grammar:ids.length>0&&mastered===ids.length,listen:!!flags.listen,read:!!flags.read,wrong:wrong>0&&pending===0};
 if(bfvDay!==day){bfvDay=day;bfvSeen=null}
 const previous=bfvSeen;bfvSeen=done;
 root.dataset.bfvMotion=bfvMove?'on':'off';
 const fullArt=grid.querySelector('[data-forest-subject="word"] .tp-daily-forest-icon');
 const wordLabel=grid.querySelector('[data-forest-subject=word] .tp-daily-forest-friend-name');
 if(wordLabel)wordLabel.textContent='刺蝟的單字卡';
 if(fullArt&&!fullArt.querySelector('svg')){fullArt.innerHTML=bfvIcon('word');fullArt.classList.add('bfv-word-art')}
 // These rows are display-only unless an existing route is used. No score or gate.
 if(!grid.querySelector('.bfv-dialog-empty')){
  grid.insertAdjacentHTML('beforeend','<article class="tp17-task bfv-dialog-empty" data-forest-subject="dialogue"><header>'+bfvIcon('dialogue')+'<b>對話</b></header><p>尚未納入每日任務</p></article><article class="tp17-task bfv-wrong-task" data-forest-subject="wrong"><header>'+bfvIcon('wrong')+'<b>錯題重做</b></header><div class="tp17-task-actions">'+muse17Button('prep-wrong','開原有錯題本')+'</div></article>');
 }
 let controls=root.querySelector('.bfv-controls');
 if(!controls){
  controls=document.createElement('div');controls.className='bfv-controls';
  controls.innerHTML='<b>核心段 · 現有任務</b><button type="button" aria-label="森林動畫" aria-pressed="true">動畫：開啟</button>';
  controls.querySelector('button').addEventListener('click',ev=>{
   bfvMove=!bfvMove;root.dataset.bfvMotion=bfvMove?'on':'off';ev.currentTarget.textContent=bfvMove?'動畫：開啟':'動畫：關閉';ev.currentTarget.setAttribute('aria-pressed',String(bfvMove));
  });
  grid.before(controls);
 }
 const motion=controls.querySelector('button');motion.textContent=bfvMove?'動畫：開啟':'動畫：關閉';motion.setAttribute('aria-pressed',String(bfvMove));
 let tail=root.querySelector('.bfv-tail');
 if(!tail){tail=document.createElement('div');tail.className='bfv-tail';grid.after(tail);}
 const streak=typeof computeCurrentStreak==='function'?computeCurrentStreak():0;
 const stage=streak>=14?'開花':streak>=7?'小樹':streak>=3?'長葉':streak>0?'發芽':'種子';
 const sprite=(k,ready,bloom)=>'<span class="bfv-plot'+(ready?' bfv-grown':'')+(bloom?' bfv-bloom':'')+'"><span aria-hidden="true">'+(ready?(k==='word'||k==='wrong'?'✿':'🌳'):'◌')+'</span><small>'+({word:'單字',grammar:'文法',dialogue:'對話',listen:'聽力',read:'閱讀',wrong:'錯題'})[k]+(ready?' ✓':'')+'</small></span>';
 tail.innerHTML='<section class="bfv-sprint"><b>衝刺段預留</b><p>聽力聽寫・閱讀限時・弱點清零（尚未開放，不計進度）</p></section>'+
  '<section class="bfv-garden"><b>今天的森林</b><div class="bfv-plots">'+['word','grammar','dialogue','listen','read','wrong'].map(k=>sprite(k,done[k],previous&&!previous[k]&&done[k])).join('')+'</div><p>連續 '+streak+' 天 · '+stage+' <span aria-hidden="true">'+({種子:'◌',發芽:'🌱',長葉:'🌿',小樹:'🌳',開花:'🌸'})[stage]+'</span></p></section>'+
  '<section class="bfv-summary"><b>小狐狸的今日結算</b><p>'+(Object.values(done).some(Boolean)?'今天的森林有新花和新樹了。':'完成現有練習，就能看到森林成長。')+'</p><dl><div><dt>今日 TOPIK 新單字（已排入）</dt><dd>'+(words===null?'尚無資料':words+' 字 · 默寫通過 '+learned+' 字')+'</dd></div><div><dt>今日文法掌握</dt><dd>'+(ids.length?mastered+'／'+ids.length+' 項':'尚無資料')+'</dd></div><div><dt>預估分數</dt><dd>尚無資料</dd></div><div><dt>距離 180 分</dt><dd>尚無資料</dd></div></dl></section>';
}
const bfvPreviousDaily=muse17DrawDaily;
muse17DrawDaily=function(){
 const r=bfvPreviousDaily.apply(this,arguments);
 bfvGarden(el('tp17Daily'));return r;
};
// React only to existing grader messages; no score inference for ungraded or aggregate results.
const bfvFeedbackSelector='#tpdgFeedback,#tpwgFeedback,.tp-space-feedback,.tp-understand-feedback,.tp-grouped-dictation .tp17-box > p[role=status],.tp17-box > p[role=status]';
function bfvFeedback(root, includeRoot=false){
 const rows=includeRoot&&root.matches(bfvFeedbackSelector)?[root]:[...root.querySelectorAll(bfvFeedbackSelector)];
 for(const msg of rows){
  const match=msg.textContent.trim().match(/^(不正確|這關答錯了|沒記熟|正確|答對了)(?:[。·：:\s]|$)/);
  if(!match)continue;
  const outcome=['正確','答對了'].includes(match[1])?'right':'wrong';
  if(msg.dataset.bfvReact===outcome&&msg.querySelector(':scope>.bfv-icon'))continue;
  const mascot=msg.matches('#tpdgFeedback,#tpwgFeedback')?'grammar':msg.matches('.tp-understand-feedback')?'read':msg.matches('.tp-space-feedback')?'wrong':'word';
  msg.dataset.bfvReact=outcome;msg.dataset.bfvMotion=bfvMove?'on':'off';
  msg.querySelector(':scope>.bfv-icon')?.remove();
  msg.insertAdjacentHTML('afterbegin',bfvIcon(mascot));
 }
}
let bfvObserved=null;
const bfvObserver=new MutationObserver(records=>{
 for(const record of records){
  if(record.type==='characterData'){const n=record.target.parentElement;if(n)bfvFeedback(n,true);continue;}
  // Scan newly rendered feedback or a live status whose text was replaced.
  if(record.target.matches?.(bfvFeedbackSelector))bfvFeedback(record.target,true);
  for(const n of record.addedNodes)if(n.nodeType===1&&!n.classList.contains('bfv-icon'))bfvFeedback(n,true);
 }
});
const bfvPriorHome=home;
home=function(){
 const r=bfvPriorHome.apply(this,arguments),body=el('tpBody');
 if(body&&bfvObserved!==body){
  bfvObserver.disconnect();
  bfvObserver.observe(body,{childList:true,subtree:true,characterData:true});
  bfvObserved=body;
 }
 return r;
};
// BANA_FOREST_VISUAL_V2_END
