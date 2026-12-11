const tpdgBank=/*__TPDG_BANK__*/null;
const tpdgKey='bana_topik_daily_grammar_v1';
const tpdgKinds=['用法','情境','填空','句意','手打韓文'];
const tpdgFive=tpdgKinds.length;
let tpdgStore={},tpdgWeek=1,tpdgDay=0,tpdgPoint=0;
try{
  const saved=JSON.parse(localStorage.getItem(tpdgKey)||'null');
  if(saved&&Object.getPrototypeOf(saved)===Object.prototype)tpdgStore=saved;
}catch{}
const tpdgButton=(action,label,{id='',disabled=false}={})=>'<button type="button" data-tp="'+action+'"'+
  (id===''?'':' data-id="'+e(id)+'"')+(disabled?' disabled':'')+'>'+e(label)+'</button>';
const tpdgShownWeek=()=>muse17View||muse17Week();
const tpdgPeriod=(week)=>muse17Period+7*(week-1);
const tpdgDate=(week,day)=>tpdgPeriod(week)+day;
const tpdgPreview=(week,day)=>week===1&&day===0&&muse17Day()<muse17Period;
const tpdgOffset=(week)=>week===muse17Week()?Math.max(0,Math.min(6,muse17Day()-tpdgPeriod(week))):0;
function tpdgIds(week,day){
  const ids=tpwgCourse.weeks[week-1], [a,b,c,d,f]=ids;
  const bridges=week===1?[]:tpwgCourse.weeks[week-2].filter(id=>!ids.includes(id));
  const first=bridges[0]||a, second=bridges[1]||b;
  return [[a,b],[c,d],[f,first],[a,c],[b,f],[d,second]][day]||[];
}
function tpdgIsReview(week,day,id){
  if(week>=13)return true;
  for(let w=1;w<=week;w++)for(let d=0;d<(w===week?day:6);d++)
    if(tpdgIds(w,d).includes(id))return true;
  return false;
}
function tpdgState(week,day,id) {
  const saved=tpdgStore[tpdgDate(week,day)]?.[id]||{};
  const records=Array.from({length:tpdgFive},(_,i)=>
    Array.isArray(saved.records?.[i])?saved.records[i].filter(x=>
      Number.isInteger(x?.context)&&x.context>=0&&x.context<6&&typeof x.ok==='boolean').slice(0,6):[]);
  const ledger=Array.isArray(saved.ledger)?saved.ledger.filter(x=>Number.isInteger(x?.skill)&&x.skill>=0&&x.skill<tpdgFive&&
    Number.isInteger(x.context)&&x.context>=0&&x.context<6&&typeof x.missed==='boolean').slice(0,30).map(x=>({...x})):[];
  return {read:Boolean(saved.read),records,ledger,
    usedBefore:Array.from({length:tpdgFive},(_,i)=>Number.isInteger(saved.usedBefore?.[i])?saved.usedBefore[i]:-1),
    cycle:Number.isInteger(saved.cycle)&&saved.cycle>0?saved.cycle:0,
    lastContext:Number.isInteger(saved.lastContext)?saved.lastContext:-1};
}
function tpdgSave(id,data) {
  const date=tpdgDate(tpdgWeek,tpdgDay), newer={...tpdgStore,[date]:{...tpdgStore[date],[id]:data}};
  try{localStorage.setItem(tpdgKey,JSON.stringify(newer));tpdgStore=newer;return true;}
  catch{const elNote=el('tpdgNotice');if(elNote)elNote.textContent='儲存失敗，請再試一次。';return false;}
}
const tpdgLearned=rec=>rec.some(r=>r.ok);
const tpdgCount=state=>state.records.filter(tpdgLearned).length;
const tpdgMastered=state=>tpdgCount(state)===tpdgFive;
const tpdgAttempts=state=>state.records.reduce((count,rec)=>count+rec.length,0);
const tpdgShowFeedback=(state,slot)=>state.records[slot].some(r=>!r.ok)||state.usedBefore[slot]>=0;
function tpdgNext(state){
  const indices=Array.from({length:tpdgFive},(_,i)=>i);
  const slot=indices.find(i=>!state.records[i].length)??indices
    .filter(i=>!tpdgLearned(state.records[i])&&state.records[i].length<6)
    .sort((a,b)=>state.records[a].length-state.records[b].length)[0];
  if(slot===undefined)return null;
  const own=new Set(state.records[slot].map(x=>x.context));
  const all=new Set(state.records.flat().map(x=>x.context));
  const ordered=Array.from({length:6},(_,i)=>(slot+i+state.cycle)%6).filter(i=>!own.has(i));
  const context=ordered.find(i=>!all.has(i)&&i!==state.usedBefore[slot]&&i!==state.lastContext)
    ??ordered.find(i=>i!==state.usedBefore[slot]&&i!==state.lastContext)??ordered.find(i=>i!==state.usedBefore[slot])??ordered[0];
  return context===undefined?null:{slot,context};
}
function tpdgContext(id,index){
  if(index)return tpdgBank[id].questions[index-1];
  const q=tpwgCourse.lessons[id];
  return {prompt:q.prompt,zh:q.promptZh,answer:q.answer,options:q.options};
}
const tpdgNormalize=s=>String(s??'').normalize('NFC').replace(/\s+/gu,'').toLowerCase();
const tpdgScene=q=>q.zh.replace(/^.*?：(?=[^：]+$)/u,'');
const tpdgSentence=(q,answer=q.answer)=>q.prompt.replace(/^[^→]*→\s*/u,'').replace('___',answer);
const tpdgScramble=(rows,seed)=>rows.slice().sort((a,b)=>{
  const hash=str=>[...str].reduce((v,c)=>Math.imul(v^c.codePointAt(0),16777619)>>>0,(2166136261^seed)>>>0);
  return hash(a)-hash(b);
});
function tpdgQuestion(id,position,cycle){
  const {slot,context}=position, q=tpdgContext(id,context), lesson=tpwgCourse.lessons[id], study=tpdgBank[id];
  let html='',choices=[],answer=q.answer;
  const ko=text=>'<p class="tpdg-korean" lang="ko">'+e(text)+'</p>';
  if(slot===0){
    const parts=q.prompt.replace(/^[^→]*→\s*/u,'').split('___');
    answer=study.use;
    choices=[answer,...study.distractors.map(x=>tpdgBank[x].use)];
    html='<p>這句加粗的句型主要用來做什麼？</p><p class="tpdg-korean" lang="ko">'+e(parts[0])+'<strong>'+e(q.answer)+'</strong>'+e(parts[1])+'</p>';
  }else if(slot===1){
    answer=tpdgSentence(q);
    choices=q.options.map(option=>tpdgSentence(q,option));
    html='<p>遇到這個情境，選出合適的韓文。</p><p class="tpdg-korean">'+e(tpdgScene(q))+'</p>';
  }else if(slot===2){
    choices=q.options;
    html='<p>選出空格要填的部分。</p>'+ko(q.prompt)+'<p>'+e(tpdgScene(q))+'</p>';
  }else if(slot===3){
    answer=tpdgScene(q);
    const distractors=Array.from({length:5},(_,i)=>(context+i+1)%6).map(i=>tpdgScene(tpdgContext(id,i)));
    choices=[...new Set([answer,...distractors])].slice(0,4);
    html='<p>這個例句是什麼意思？</p>'+ko(tpdgSentence(q));
  }else{
    html='<p>只輸入空格處的韓文，不用重打整句。</p>'+ko(q.prompt)+'<p>'+e(tpdgScene(q))+'</p>';
  }
  choices=tpdgScramble(choices,context+slot*19+cycle*71+id.length*17);
  return {slot,context,q,html,choices,answer,tip:lesson.tip,displayAnswer:slot===0||slot===3?answer:tpdgSentence(q)};
}
function tpdgDomain(day=tpdgDay){
  const ids=tpdgIds(tpdgWeek,day);
  return ids.map(id=>({id,lesson:tpwgCourse.lessons[id],state:tpdgState(tpdgWeek,day,id)}));
}
function tpdgNotice(){
  const root=el('tp17Daily'), legacy=el('tpwgDailyCard');
  if(!root||!legacy)return;
  const week=tpdgShownWeek(), day=tpdgOffset(week), review=day===6||(week===17&&week===muse17Week()&&muse17DayType()==='closing');
  const mastered=tpdgIds(week,day).filter(id=>tpdgMastered(tpdgState(week,day,id))).length;
  const label=review?'複習本週文法':tpdgPreview(week,day)?'預習第 1 天 · '+muse17Date(tpdgPeriod(1)):'第 '+(day+1)+' 天 · 讀 2 個文法';
  const hasQuietRead=week===muse17Week()&&museQuietStored().grammar;
  const panel=document.createElement('article');panel.className='tp17-task';panel.id='tpdgDailyCard';
  panel.innerHTML='<header><b>文法</b><span>20 分鐘</span></header><p>'+
    (review?'複習日不排新文法，可回看本週內容。':'每天 2 個，每個先考 5 題；沒答對的換題再考。已掌握 '+mastered+'/2'+(mastered===2?' · 今日完成':''))+
    '</p>'+(hasQuietRead?'<p>速讀：文法已讀，不計入文法小考。</p>':'')+
    '<div class="tp17-task-actions">'+tpdgButton('tpdg-open',label)+muse17Button('muse17-user-grammar','我的文法')+'</div>';
  legacy.replaceWith(panel);
}
const tpdgPreviousDraw=muse17DrawDaily;
muse17DrawDaily=function(){const result=tpdgPreviousDraw.apply(this,arguments);tpdgNotice();return result;};
function tpdgFrame(title,content,focus){
  screen='muse17-daily-grammar';
  const dayText=tpdgDay===6?'複習日':(tpdgPreview(tpdgWeek,tpdgDay)?'預習':'')+'第 '+(tpdgDay+1)+' 天 · '+muse17Date(tpdgDate(tpdgWeek,tpdgDay));
  el('tpBody').innerHTML='<section class="tpdg" aria-labelledby="tpdgTitle"><nav>'+tpdgButton('tpdg-back','‹ 備考計畫')+
    '</nav><header><small>TOPIK I · 第 '+tpdgWeek+' 週 · '+e(dayText)+'</small><h3 id="tpdgTitle" tabindex="-1">'+e(title)+
    '</h3></header>'+content+'<p id="tpdgNotice" role="status"></p><p class="tp-note">站內原創練習，非官方試題。</p></section>';
  (focus&&el('tpBody').querySelector(focus)||el('tpdgTitle'))?.focus({preventScroll:true});
}
function tpdgDayNav(){
  return '<div class="tpdg-actions" aria-label="選擇本週練習日">'+Array.from({length:7},(_,i)=>{
    const completed=i!==6&&tpdgDomain(i).every(p=>tpdgMastered(p.state));
    return '<button type="button" data-tp="tpdg-day" data-id="'+i+'" aria-pressed="'+(i===tpdgDay)+'">'+
      (i===6?'複習日':'第 '+(i+1)+' 天'+(completed?' ✓':''))+'</button>';
  }).join('')+'</div>';
}
function tpdgArchiveEntry(){
  const old=tpwgState(tpdgWeek);
  if(!(old.read.length||old.active||old.last))return '';
  return '<div class="tpdg-actions">'+tpdgButton('tpdg-archive','回看舊版每週文法紀錄')+'</div>';
}
function tpdgStudy(focus){
  const points=tpdgDomain(),mastered=points.filter(p=>tpdgMastered(p.state)).length;
  if(tpdgDay===6){
    const plans=Array.from({length:6},(_,i)=>{
      const rows=tpdgDomain(i), done=rows.filter(p=>tpdgMastered(p.state)).length;
      return '<li><b>第 '+(i+1)+' 天 · '+done+'/2</b><p lang="ko">'+e(rows.map(p=>p.lesson.form).join('、'))+
        '</p>'+tpdgButton('tpdg-day','回看第 '+(i+1)+' 天',{id:i})+'</li>';
    }).join('');
    tpdgFrame('本週文法複習',tpdgDayNav()+'<p>複習日不加新文法。從本週還沒掌握的項目開始即可。</p><ul class="tpdg-cards">'+plans+'</ul>'+tpdgArchiveEntry(),focus);
    return;
  }
  const preview=tpdgPreview(tpdgWeek,tpdgDay), today=tpdgDate(tpdgWeek,tpdgDay)===muse17Day();
  const heading=preview?'先試做 '+muse17Date(tpdgPeriod(1))+' 的 2 個文法':today?'今天的 2 個文法':'第 '+(tpdgDay+1)+' 天的 2 個文法';
  const completed=preview?'預習已完成':today?'今天文法完成':'這天文法已完成';
  tpdgFrame(heading,tpdgDayNav()+(preview?'<p>試做會保留第 1 天進度。</p>':'')+
    '<p id="tpdgProgress" role="status">已掌握 '+mastered+'/2'+(mastered===2?'・'+completed:'・每個先考 5 題，錯題會換題再考')+
  '</p><ol class="tpdg-cards">'+points.map(({id,lesson,state},i)=>{
    const done=tpdgMastered(state), attempted=tpdgAttempts(state), waiting=attempted&&!done&&!tpdgNext(state);
    const status=done?'✓ 已掌握':attempted?'已通過 '+tpdgCount(state)+'/5':state.read?'已讀，還沒考':'先讀用法和例句';
    return '<li><p class="tpdg-stage">'+(tpdgIsReview(tpdgWeek,tpdgDay,id)?'複習':'初練')+' · '+status+'</p><h4 lang="ko">'+e(lesson.form)+
      '</h4><p>'+e(lesson.tip)+'</p><p lang="ko">'+e(lesson.example)+'</p><p>'+e(lesson.exampleZh)+'</p><div class="tpdg-actions">'+
      (!state.read?tpdgButton('tpdg-read','這個讀完了',{id:i}):'')+
      (done?'':waiting?tpdgButton('tpdg-reread','已重讀，換題再練',{id:i}):
      tpdgButton('tpdg-start',attempted?'繼續這個小考':'開始 5 題',{id:i,disabled:!state.read}))+
      '</div>'+(waiting?'<p>這輪的不同例句已做完，先回看上面的用法，再補考未通過項目。</p>':'')+'</li>';
  }).join('')+'</ol>'+tpdgArchiveEntry(),focus);
}
function tpdgQuiz(feedback){
  const point=tpdgDomain()[tpdgPoint];
  if(!point)return tpdgStudy();
  const {id,state}=point, position=feedback?.position||tpdgNext(state);
  if(!position)return tpdgStudy();
  const {slot,context}=position,q=tpdgQuestion(id,position,state.cycle);
  const label=feedback?feedback.retest? '補考 '+tpdgKinds[slot]:'第 '+(slot+1)+' / 5 題 · '+tpdgKinds[slot]:
    tpdgShowFeedback(state,slot)?'補考 '+tpdgKinds[slot]:'第 '+(slot+1)+' / 5 題 · '+tpdgKinds[slot];
  const answerArea=slot===4
    ?'<form id="tpdgTyped"><label>輸入空格的韓文 <input lang="ko" id="tpdgAnswer" required maxlength="40" autocomplete="off" spellcheck="false"'+(feedback?' disabled value="'+e(feedback.made)+'"':'')+'></label><button type="submit"'+(feedback?' disabled':'')+'>作答</button></form>'
    :'<div class="tpdg-choices" role="group" aria-label="選擇答案">'+q.choices.map((choice,i)=>
      '<button type="button" data-tp="tpdg-grade" data-id="'+i+'"'+(feedback?' disabled':'')+
      (feedback&&feedback.made===choice?' aria-current="true"':'')+(slot===0||slot===3?'':' lang="ko"')+'>'+e(choice)+'</button>').join('')+'</div>';
  const observation=feedback?'<div id="tpdgFeedback" role="status" tabindex="-1"><b>'+(feedback.ok?'正確':'不正確')+
    '</b> · '+(slot===0||slot===3?'正解：':'完整句：')+'<span'+(slot===0||slot===3?'':' lang="ko"')+'>'+e(q.displayAnswer)+
    '</span>'+(slot===4?'<p>空格正解：<span lang="ko">'+e(q.answer)+'</span></p>':'')+'<p>'+e(q.tip)+'</p></div>'+
    tpdgButton('tpdg-next',tpdgMastered(state)?'完成這個文法':tpdgNext(state)?'下一題':'回看用法'):'';
  tpdgFrame('文法小考','<p id="tpdgQuizProgress">'+e(label)+' · 已通過 '+tpdgCount(state)+'/5</p><div id="tpdgPrompt">'+q.html+
    '</div>'+answerArea+observation+'<div class="tpdg-actions">'+tpdgButton('tpdg-study','回這天的文法')+'</div>',
    feedback?'#tpdgFeedback':slot===4?'#tpdgAnswer':null);
  const form=el('tpdgTyped');
  if(form&&!feedback)form.onsubmit=ev=>{ev.preventDefault();const value=el('tpdgAnswer').value;if(value.trim())tpdgGrade(value,true);};
}
function tpdgGrade(value,typed=false){
  const point=tpdgDomain()[tpdgPoint];
  if(!point||!point.state.read)return;
  const {id,state}=point,position=tpdgNext(state);
  if(!position||(position.slot===4)!==typed)return;
  const question=tpdgQuestion(id,position,state.cycle);
  const made=typed?value:question.choices[Number(value)];
  if(typeof made!=='string'||!made.trim())return;
  const ok=typed?tpdgNormalize(made)===tpdgNormalize(question.answer):made===question.answer;
  const retest=tpdgShowFeedback(state,position.slot);
  state.records[position.slot].push({context:position.context,ok});state.lastContext=position.context;
  const seen=state.ledger.find(row=>row.skill===position.slot&&row.context===position.context);
  if(seen){if(!ok){seen.missed=true;seen.lastWrongDay=muse17Day();}}
  else state.ledger.push({skill:position.slot,context:position.context,missed:!ok,lastWrongDay:ok?null:muse17Day()});
  if(tpdgSave(id,state))tpdgQuiz({position,made,ok,retest});
}
const tpdgPreviousRoute=prepRouteStart;
prepRouteStart=function(act,btn){
  if(!act?.startsWith('tpdg-'))return tpdgPreviousRoute.apply(this,arguments);
  if(act==='tpdg-back'){
    const week=tpdgWeek;home();
    if(el('tp17Daily'))muse17SelectWeek(week);
    el('tpdgDailyCard')?.querySelector('button')?.focus();return true;
  }
  if(act==='tpdg-open'){
    tpdgWeek=tpdgShownWeek();
    tpdgDay=tpdgOffset(tpdgWeek);
    if(tpdgWeek===17&&tpdgWeek===muse17Week()&&muse17DayType()==='closing')tpdgDay=6;
    tpdgStudy();return true;
  }
  if(act==='tpdg-day'){
    const day=Number(btn.dataset.id);
    if(Number.isInteger(day)&&day>=0&&day<=6){tpdgDay=day;tpdgStudy();}
    return true;
  }
  if(act==='tpdg-study'){tpdgStudy();return true;}
  if(act==='tpdg-archive'){tpwgWeek=tpdgWeek;tpwgStudy();return true;}
  if(act==='tpdg-grade'){if(!el('tpdgFeedback'))tpdgGrade(btn.dataset.id);return true;}
  if(act==='tpdg-next'){tpdgQuiz();return true;}
  const i=Number(btn.dataset.id),point=tpdgDomain()[i];
  if(!point)return true;
  const {id,state}=point;
  if(act==='tpdg-read'&&tpdgSave(id,{...state,read:true}))tpdgStudy('[data-tp="tpdg-start"][data-id="'+i+'"]');
  if(act==='tpdg-start'&&state.read&&!tpdgMastered(state)){tpdgPoint=i;tpdgQuiz();}
  if(act==='tpdg-reread'&&state.read&&!tpdgNext(state)&&!tpdgMastered(state)){
    state.records=state.records.map((rows,i)=>{
      if(tpdgLearned(rows))return rows;
      state.usedBefore[i]=rows.at(-1)?.context??-1;
      return [];
    });
    state.cycle++;
    if(tpdgSave(id,state)){tpdgPoint=i;tpdgQuiz();}
  }
  return true;
};

const tpdgPromptId=(id,skill,context)=>'daily-grammar:'+id+':'+skill+':'+context;
function tpdgReviewMistakes(){
  const out=[];
  for(const [rawDay,byId] of Object.entries(tpdgStore)){
    const day=Number(rawDay);
    if(!Number.isInteger(day)||day<muse17Period||day>=muse17Period+119||!byId||typeof byId!=='object')continue;
    const week=Math.floor((day-muse17Period)/7)+1, offset=day-tpdgPeriod(week);
    for(const id of tpdgIds(week,offset)){
      const state=tpdgState(week,offset,id);
      const seenQuestionIds=state.ledger.map(row=>tpdgPromptId(id,row.skill,row.context));
      for(const row of state.ledger){
        if(!row.missed)continue;
        const actual=Number.isInteger(row.lastWrongDay)?row.lastWrongDay:day;
        out.push({day:actual,studyDay:day,date:new Date(actual*86400000).toISOString().slice(0,10),grammarId:id,
          questionId:tpdgPromptId(id,row.skill,row.context),skill:row.skill,context:row.context,
          resolved:tpdgLearned(state.records[row.skill]),seenQuestionIds:seenQuestionIds.slice()});
      }
    }
  }
  return out;
}
function tpdgReviewQuestions(grammarId,{skill,excludeIds}={}){
  if(!Object.hasOwn(tpdgBank,grammarId))return [];
  const skills=Number.isInteger(skill)&&skill>=0&&skill<tpdgFive?[skill]:[2,1,0,3,4];
  const excluded=new Set(Array.isArray(excludeIds)?excludeIds:[]);
  return skills.flatMap(slot=>Array.from({length:6},(_,context)=>{
    const id=tpdgPromptId(grammarId,slot,context);
    if(excluded.has(id))return null;
    const entry=tpdgQuestion(grammarId,{slot,context},0), q=entry.q, lesson=tpwgCourse.lessons[grammarId];
    const prompt=['判斷用法：'+tpdgSentence(q),'選擇合適的韓文','填空：'+q.prompt,'句意：'+tpdgSentence(q),'填入空格：'+q.prompt][slot];
    const promptZh=(slot===1||slot===2||slot===4)?tpdgScene(q):'';
    const options=slot===4?q.options.slice():entry.choices.slice();
    return {id,grammarId,skill:slot,context,prompt,promptZh,options,answerIndex:options.indexOf(entry.answer),
      explanation:lesson.tip,form:lesson.form};
  }).filter(Boolean));
}
window.banaTopikGrammarReviewV1=Object.freeze({getMistakes:tpdgReviewMistakes,getReviewQuestions:tpdgReviewQuestions});
