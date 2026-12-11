const tpwgCourse = /*__TPWG_COURSE__*/null;
const tpwgKey = 'bana_topik_weekly_grammar_v1';
const tpwgCap = (value, limit) => Number.isInteger(value) ? Math.max(0,Math.min(value,limit)) : 0;
let tpwgStore={};
try{
  const saved=JSON.parse(localStorage.getItem(tpwgKey)||'null');
  if(saved&&Object.getPrototypeOf(saved)===Object.prototype)tpwgStore=saved;
}catch{}
let tpwgWeek=1;

const tpwgLessons=(week)=>tpwgCourse.weeks[week-1].map(id=>tpwgCourse.lessons[id]);
const tpwgStudyLabel=(week)=>week>=13?'本週複習 5 個':'本週文法 5 個';
function tpwgState(week){
  const saved=tpwgStore[week]||{}, lessons=tpwgLessons(week), ids=lessons.map(x=>x.id);
  const read=Array.isArray(saved.read)?ids.filter(id=>saved.read.includes(id)):[];
  const answers=Array.isArray(saved.answers)?saved.answers.slice(0,lessons.length).reduce((out,value,i)=>{
    if(out.length===i&&lessons[i].options.includes(value))out.push(value);
    return out;
  },[]):[];
  const last=Array.isArray(saved.last)&&saved.last.length===lessons.length&&
    saved.last.every((value,i)=>lessons[i].options.includes(value))?saved.last.slice():null;
  return {read,answers,last,active:Boolean(saved.active),attempts:tpwgCap(saved.attempts,1000000),best:tpwgCap(saved.best,lessons.length)};
}
function tpwgSave(newState){
  const next={...tpwgStore,[tpwgWeek]:newState};
  try{localStorage.setItem(tpwgKey,JSON.stringify(next));tpwgStore=next;return true}
  catch{const notice=el('tpwgNotice');if(notice)notice.textContent='無法儲存這筆進度，請再試一次。';return false}
}
const tpwgScore=(week,answers)=>tpwgLessons(week).reduce((score,q,i)=>score+Number(q.answer===answers[i]),0);
const tpwgButton=(act,label,disabled=false,id='')=>
  '<button type="button" data-tp="'+act+'"'+(id?' data-id="'+e(id)+'"':'')+(disabled?' disabled':'')+'>'+e(label)+'</button>';
function tpwgDaily(){
  const root=el('tp17Daily');
  if(!root)return;
  const week=muse17View||muse17Week(), status=tpwgState(week);
  if(week===muse17Week()&&['exam','past'].includes(muse17DayType()))return;
  const sentence=tpwgStudyLabel(week)+'｜讀過 '+status.read.length+'/5・'+
    (status.active?'小考進行中':status.last?'最近 '+tpwgScore(week,status.last)+'/5':'讀完有 5 題小考');
  const old=root.querySelector('[data-tp="muse17-user-grammar"]')?.closest('article');
  const panel=document.createElement('article');
  panel.id='tpwgDailyCard';panel.className='tp17-task';
  const quietRead=week===muse17Week() && museQuietStored().grammar;
  panel.innerHTML='<header><b>文法</b><span>20 分鐘</span></header><p>'+e(sentence)+
    (quietRead?' <small>安靜讀：今日文法已讀</small>':'')+'</p><div class="tp17-task-actions">'+
    tpwgButton('tpwg-study',tpwgStudyLabel(week))+muse17Button('muse17-user-grammar','我的文法')+'</div>';
  if(old)old.replaceWith(panel);else root.prepend(panel);
}
const tpwgPreviousDrawDaily=muse17DrawDaily;
muse17DrawDaily=function(){const result=tpwgPreviousDrawDaily.apply(this,arguments);tpwgDaily();return result;};
function tpwgFrame(title,inner,focus){
  screen='muse17-weekly-grammar';
  el('tpBody').innerHTML='<section class="tpwg" aria-labelledby="tpwgTitle"><nav>'+tpwgButton('tpwg-back','‹ 備考計畫')+
    '</nav><header><small>TOPIK I · 第 '+tpwgWeek+' 週 · '+e(muse17Dates(tpwgWeek))+'</small>'+
    '<h3 id="tpwgTitle" tabindex="-1">'+e(title)+'</h3></header>'+inner+
    '<p id="tpwgNotice" role="status"></p><p class="tp-note">站內原創練習，非官方試題。</p></section>';
  const desired=focus&&el('tpBody').querySelector(focus)||el('tpwgTitle');
  desired?.focus({preventScroll:true});
}
function tpwgStudy(focus){
  const state=tpwgState(tpwgWeek),lessons=tpwgLessons(tpwgWeek);
  let entry=state.active?'繼續本週小考':state.last?'再考一次':'開始 5 題小考';
  if(!state.active&&state.read.length!==5)entry='讀完 5 個後小考';
  const summary=state.last?'・最近 '+tpwgScore(tpwgWeek,state.last)+'/5・最佳 '+state.best+'/5':'';
  tpwgFrame(tpwgStudyLabel(tpwgWeek),'<p id="tpwgProgress" role="status">讀過 '+state.read.length+'/5'+e(summary)+'</p>'+
    '<ol class="tpwg-cards">'+lessons.map(lesson=>'<li><h4 lang="ko">'+e(lesson.form)+'</h4><p>'+e(lesson.tip)+
    '</p><p lang="ko">'+e(lesson.example)+'</p><p>'+e(lesson.exampleZh)+'</p>'+
    tpwgButton('tpwg-read',state.read.includes(lesson.id)?'✓ 已讀':'標記這個已讀',state.read.includes(lesson.id),lesson.id)+'</li>').join('')+
    '</ol><div class="tpwg-actions">'+tpwgButton('tpwg-start',entry,!state.active&&state.read.length!==5)+
    (state.last?tpwgButton('tpwg-scores','看上次訂正'):'')+'</div>',focus);
}
function tpwgQuiz(feedbackIndex=-1, focus){
  const state=tpwgState(tpwgWeek), lessons=tpwgLessons(tpwgWeek);
  const index=feedbackIndex>=0?feedbackIndex:Math.min(state.answers.length,lessons.length-1),q=lessons[index];
  const picked=state.answers[index], answered=picked!==undefined;
  const offset=(tpwgWeek+index+state.attempts)%q.options.length;
  const ordered=q.options.slice(offset).concat(q.options.slice(0,offset));
  tpwgFrame('本週文法小考','<p id="tpwgQuizProgress">第 '+(index+1)+' / 5 題</p><p lang="ko" class="tpwg-prompt">'+e(q.prompt)+'</p><p>'+e(q.promptZh)+'</p>'+
    '<div class="tpwg-choices" role="group" aria-label="選擇答案">'+ordered.map(choice=>
    '<button type="button" data-tp="tpwg-grade" data-id="'+e(choice)+'"'+(answered?' disabled':'')+
    (answered&&picked===choice?' aria-current="true"':'')+' lang="ko">'+e(choice)+'</button>').join('')+'</div>'+
    (answered?'<div id="tpwgFeedback" role="status" tabindex="-1"><b>'+(picked===q.answer?'正確':'不正確')+'</b> · 答案：<span lang="ko">'+e(q.answer)+
    '</span><p>'+e(q.tip)+'</p></div>'+tpwgButton('tpwg-next',index===4?'看本週結果':'下一題'):'')+
    '<div class="tpwg-actions">'+tpwgButton('tpwg-study','回本週文法')+'</div>',focus);
}
function tpwgReport(){
  const state=tpwgState(tpwgWeek), lessons=tpwgLessons(tpwgWeek);
  const answers=state.last;
  if(!answers)return tpwgStudy();
  const score=tpwgScore(tpwgWeek,answers);
  const wrong=lessons.map((q,i)=>({q,i})).filter(({q,i})=>q.answer!==answers[i]);
  const correction=wrong.length?'<h4>還要複習 '+wrong.length+' 個</h4><ul class="tpwg-cards">'+wrong.map(({q,i})=>
    '<li><b lang="ko">'+e(q.form)+'</b><p lang="ko">'+e(q.prompt)+'</p><p>你選了 <span lang="ko">'+e(answers[i])+
    '</span>；正解是 <span lang="ko">'+e(q.answer)+'</span>。</p><p>'+e(q.tip)+'</p></li>').join('')+'</ul>':'<p>5 題都答對了。</p>';
  tpwgFrame('本週文法小考結果','<p id="tpwgScore" role="status">答對 '+score+'/5・最佳 '+state.best+'/5</p>'+correction+
    '<div class="tpwg-actions">'+tpwgButton('tpwg-study','回本週文法')+tpwgButton('tpwg-start',state.active?'繼續小考':'再考一次')+'</div>');
}

const tpwgPreviousRoute=prepRouteStart;
prepRouteStart=function(act,btn){
  if(!act?.startsWith('tpwg-'))return tpwgPreviousRoute.apply(this,arguments);
  if(act==='tpwg-back'){
    const week=tpwgWeek;
    home();
    if(el('tp17Daily'))muse17SelectWeek(week);
    el('tpwgDailyCard')?.querySelector('button')?.focus();
    return true;
  }
  if(screen!=='muse17-weekly-grammar')tpwgWeek=muse17View||muse17Week();
  const saved=tpwgState(tpwgWeek), lessons=tpwgLessons(tpwgWeek);
  if(act==='tpwg-study'){tpwgStudy();return true}
  if(act==='tpwg-read'&&lessons.some(x=>x.id===btn.dataset.id)){
    const id=btn.dataset.id;
    if(!saved.read.includes(id)&&tpwgSave({...saved,read:[...saved.read,id]}))tpwgStudy(
      saved.read.length===lessons.length-1?'[data-tp="tpwg-start"]':null);
    return true;
  }
  if(act==='tpwg-start'){
    if(saved.active){tpwgQuiz();return true}
    if(saved.read.length===5&&tpwgSave({...saved,active:true,answers:[]}))tpwgQuiz();
    return true;
  }
  if(act==='tpwg-scores'){tpwgReport();return true}
  if(act==='tpwg-grade'){
    const i=saved.answers.length,q=lessons[i],value=btn.dataset.id;
    if(saved.active&&q?.options.includes(value)&&tpwgSave({...saved,answers:[...saved.answers,value]}))
      tpwgQuiz(i,'#tpwgFeedback');
    return true;
  }
  if(act==='tpwg-next'){
    if(!saved.active)return true;
    if(saved.answers.length<5){tpwgQuiz();return true}
    const score=tpwgScore(tpwgWeek,saved.answers);
    if(tpwgSave({...saved,active:false,last:saved.answers,answers:[],attempts:saved.attempts+1,best:Math.max(score,saved.best)}))
      tpwgReport();
    return true;
  }
  return true;
};
