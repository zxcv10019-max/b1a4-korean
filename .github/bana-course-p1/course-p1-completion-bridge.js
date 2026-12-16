/* BANA_COURSE_P1_COMPLETION_V1: genuine existing station grades and scoped retries. */
window.banaP1SprintReading=[...tpStationReadingBankV2.map(({q})=>q),...DATA.questions.filter(q=>q.section==='read')].map(q=>({id:q.id,question:q.prompt,stimulus:q.stimulus,options:q.options,
  answerIndex:q.answer,source:'站內 TOPIK 閱讀'}));
function courseP1Grammar(day,preferred){
  if(!Number.isInteger(day)||day<muse17Period||day>muse17Day()||day>=muse17Exam)return null;
  const week=muse17Week(day),offset=day-tpdgPeriod(week);
  const ids=tpdgIds(week,offset),exact=preferred?.startsWith('alias:')?preferred.slice(6):null;
  const id=ids.includes(exact)?exact:ids[0];
  const lesson=tpwgCourse.lessons[id];
  return lesson?{id,week,offset,title:lesson.title,complete:tpdgMastered(tpdgState(week,offset,id))}:null;
}
let courseP1GrammarFocus=null;
const courseP1DomainBefore=tpdgDomain;
tpdgDomain=function(day=tpdgDay){
  const rows=courseP1DomainBefore(day),focus=courseP1GrammarFocus;
  return focus&&day===focus.offset&&tpdgWeek===focus.week?rows.filter(r=>r.id===focus.id):rows;
};
function courseP1GrammarOpen(day,preferred){
  const g=courseP1Grammar(day,preferred);
  if(!g)return false;
  if(!el('tpMask'))open();
  courseP1GrammarFocus=g;tpdgWeek=g.week;tpdgDay=g.offset;tpdgPoint=0;tpdgStudy();
  return true;
}
function courseP1ResultDay(result,section){
  const uid=window.banaCourseP1?.owner(), local=result.courseP1Owner===uid?result.courseP1Day:null;
  const joined=uid?window.banaCourseP1?.claimDay(result,section):null;
  if(joined==='!')return null;
  const day=joined??local??(uid?null:prepDay(result.finished));
  return Number.isSafeInteger(day)&&!courseP1WasReset(result,day)?day:null;
}
function courseP1RetryRows(first,last){
  const rows=[];
  for(const r of state.history){
    const section=r.mode==='muse17-listen'?'listen':r.mode==='muse17-read'?'read':null;
    if(!section||!courseP1GenuineResult(r,section)||r.score.correct*5>=r.score.total*4)continue;
    const day=courseP1ResultDay(r,section);
    if(day===null||day<first||day>last)continue;
    for(const id of r.ids){
      const q=question(id);
      if(!q||r.answers[id]===q.answer)continue;
      rows.push({id,resultId:r.id,day,section,question:q.prompt,stimulus:q.stimulus||'',
        options:q.options,answerIndex:q.answer,unanswered:r.answers[id]===undefined,source:section==='listen'?'官方 TOPIK 原卷':'站內 TOPIK 閱讀'});
    }
  }
  return rows.sort((a,b)=>a.day-b.day||a.id.localeCompare(b.id)||a.resultId.localeCompare(b.resultId));
}
function courseP1RetryOpen(){
  if(!el('tpMask'))open();
  courseP1RetryDraw();
}
function courseP1RetryDraw(notice=''){
  const host=el('tpBody'),pending=window.banaCourseP1?.retryPending()||[],row=pending[0];
  if(!host)return;
  window.banaTopikPlayer.stopWithin(host);
  screen='course-p1-retry';
  let audio='';
  if(row?.section==='listen'){
    const plan=tpFivePlans.find(p=>tpFiveIds(p).includes(row.id));
    if(plan){
      const origin=muse17Past(plan.edition,'listen'),mirror=tpFiveMirror(plan.edition);
      const stream='https://topiknepal.com/storage/papers/'+mirror.split('/').pop()+'-listening.mp3';
      audio='<p>聽本組原卷錄音，只重答這一題。'+muse17Link(origin,'開題本')+' · '+muse17Link(mirror+'/audio','備用音檔')+'</p>'+
        '<audio controls preload="none" id="courseP1RetryAudio" style="width:100%" src="'+e(stream+'#t='+plan.from+','+plan.to)+'"></audio>';
    }
  }
  host.innerHTML='<section class="tp17-box" data-course-p1-retry><button type="button" data-tp="course-p1-retry-back">‹ 回每日清單</button>'+
    '<h3>重做聽力／閱讀錯題</h3><p role="status">'+e(notice)+'</p>'+
    (!row?'<p>原本列入重做的題都已答對。</p>':'<p>還有 '+pending.length+' 題・'+(row.unanswered?'之前未作答':'之前答錯')+
      '</p><p lang="ko">'+e(row.stimulus)+'</p><h4>'+e(row.question)+'</h4>'+audio+
      '<div class="tp-options">'+row.options.map((x,i)=>'<button type="button" data-course-p1-retry-answer="'+i+'">'+e(x)+'</button>').join('')+'</div>')+
    '</section>';
  const startedScope=window.banaCourseP1?.owner();
  for(const button of host.querySelectorAll('[data-course-p1-retry-answer]'))button.addEventListener('click',()=>{
    if(startedScope!==window.banaCourseP1?.owner()||!window.banaCourseP1?.ready())return;
    const picked=Number(button.dataset.courseP1RetryAnswer);
    if(picked!==row.answerIndex){button.disabled=true;host.querySelector('[role=status]').textContent='還沒答對，這題仍留在清單。';return;}
    if(window.banaCourseP1.retryVerified(row.id,row.resultId,picked))courseP1RetryDraw('答對了，已從重做待辦移除。原成績不變。');
  });
}
const courseP1CompletionRoute=prepRouteStart;
prepRouteStart=function(act,btn){
  if(act==='course-p1-retry-back'){home();return true;}
  if(['home','close','tpdg-day','tpdg-back','tpdg-open'].includes(act))courseP1GrammarFocus=null;
  return courseP1CompletionRoute.apply(this,arguments);
};
