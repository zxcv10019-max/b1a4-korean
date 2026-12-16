// BANA_TOPIK_PERSONAL_GRAMMAR_DAILY_V1
const tppgStartDay=Math.floor(Date.UTC(2026,11,16)/86400000);
const tppgText=(value)=>typeof value==='string'?value.trim():'';
function tppgDefaultSample(g){
  return g.title==='V-(으)세요'&&g.meaning==='請～（禮貌命令/建議）'&&
    g.rule==='動詞語幹有收尾子音時加「으세요」；沒有收尾子音時加「세요」。'&&
    g.note==='正式禮貌用語，常用於長輩、服務業或公開場合。'&&
    g.examples?.length===2&&g.examples[0]?.kr==='앉으세요.'&&g.examples[0]?.zh==='請坐。'&&
    g.examples[1]?.kr==='기다리세요.'&&g.examples[1]?.zh==='請稍等。'&&!g.favorite&&!g.libraryFolder&&
    !g.mastery?.correct&&!g.mastery?.wrong;
}
function tppgPool(){
  return (Array.isArray(grammarPoints)?grammarPoints:[]).filter(g=>g&&tppgText(g.id)&&tppgText(g.title)&&!/^bana_topik_i_grammar_\d+$/.test(g.id)&&!tppgDefaultSample(g))
    .map(g=>({id:g.id,title:tppgText(g.title),meaning:tppgText(g.meaning),rule:tppgText(g.rule),note:tppgText(g.note),
      examples:(Array.isArray(g.examples)?g.examples:[]).filter(x=>tppgText(x?.kr)&&tppgText(x?.zh)).map(x=>({kr:tppgText(x.kr),zh:tppgText(x.zh)}))}))
    .filter(g=>g.meaning||g.rule||g.note||g.examples.length).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
}
function tppgToday(day=muse17Day(),pool=tppgPool()){
  const offset=day-tppgStartDay;
  if(offset<0||day>=muse17Exam||!pool.length)return null;
  return pool[offset%pool.length];
}
const tppgComplete=(day=muse17Day())=>muse17Store.days?.[day]?.personalGrammar===true;
let tppgRun=null;
function tppgHeader(){
  const root=el('tp17Daily'),day=muse17Day();
  if(!root||root.querySelector('#tppgDaily')||day<tppgStartDay||day>=muse17Exam||
    (muse17View||muse17Week())!==muse17Week())return;
  const lesson=tppgToday(day),done=tppgComplete(day);
  const card=document.createElement('article');card.id='tppgDaily';card.className='tp17-task';
  card.innerHTML='<header><b>我的文法</b><span>每日必做</span></header><p>'+
    (done?'✓ 今日已完成':lesson?'待完成 · 今天練「'+e(lesson.title)+'」':'目前沒有可練的文法。新增文法意思、用法或韓中例句，就會排進每日任務。')+
    '</p><div class="tp17-task-actions">'+(lesson?tpdgButton('tppg-open',done?'回看今日練習':'練今天的文法'):muse17Button('muse17-user-grammar','打開我的文法'))+'</div>';
  const standard=root.querySelector('#tpdgDailyCard');
  if(standard)standard.after(card);else(root.querySelector('.tp17-daily')||root).prepend(card);
}
const tppgDrawPrevious=muse17DrawDaily;
muse17DrawDaily=function(){const result=tppgDrawPrevious.apply(this,arguments);tppgHeader();return result;};
function tppgMakeQuestions(g,pool,day){
  const qs=[];
  const add=(label,kr,answer,alts=[])=>{
    if(!answer)return;
    const others=[...new Set(alts.filter(x=>x&&x!==answer))].slice(0,3);
    // A one-entry bank still has recall, without inventing distractors.
    const options=others.length?[...others]:[];
    if(options.length)options.splice((day+qs.length)% (options.length+1),0,answer);
    qs.push({label,kr,answer,options});
  };
  add('先想一想：這個文法是什麼意思？',g.title,g.meaning,pool.filter(x=>x.id!==g.id).map(x=>x.meaning));
  const otherExamples=pool.filter(x=>x.id!==g.id).flatMap(x=>x.examples.map(y=>y.zh));
  for(const ex of [...new Map(g.examples.map(x=>[x.kr,x])).values()].slice(0,2))
    add('這句韓文是什麼意思？',ex.kr,ex.zh,otherExamples.filter(x=>!g.examples.some(own=>own.zh===x)));
  if(!qs.length)add('先回想這個句型的用法，再核對你存的筆記。',g.title,g.rule||g.note);
  return qs;
}
function tppgFrame(title,html){
  screen='tppg-personal';
  el('tpBody').innerHTML='<section class="tpdg" aria-labelledby="tppgTitle"><nav>'+
    tpdgButton('tppg-back','‹ 今日備考')+'</nav><header><small>我的文法 · 你的題庫</small><h3 id="tppgTitle" tabindex="-1">'+
    e(title)+'</h3></header>'+html+'<p id="tppgNotice" role="status"></p></section>';
  el('tppgTitle')?.focus({preventScroll:true});
}
function tppgStudy(lesson,day){
  const done=tppgComplete(day),active=tppgRun?.day===day&&tppgRun.lesson.id===lesson.id&&!tppgRun.finished;
  tppgFrame(lesson.title,(done?'<p>✓ 今日已完成</p>':'<p>今日必做一個句型，練習用你自己的文法和例句。</p>')+
    [lesson.meaning,lesson.rule,lesson.note].filter(Boolean).map(x=>'<p>'+e(x)+'</p>').join('')+
    (lesson.examples.length?'<ul class="tpdg-cards">'+lesson.examples.slice(0,5).map(x=>'<li><p lang="ko">'+e(x.kr)+'</p><p>'+e(x.zh)+'</p></li>').join('')+'</ul>':'')+
    tpdgButton('tppg-start',active?'繼續練習':done?'再練一次':'開始練習'));
}
function tppgQuiz(){
  const run=tppgRun,q=run?.questions[run.index];if(!q)return;
  const check=run.picked!==null;
  const message=check?(q.options.length?(q.options[run.picked]===q.answer?'正確':'不正確'):'對照你剛剛想的答案'):'';
  tppgFrame('我的文法小練習','<p>第 '+(run.index+1)+'／'+run.questions.length+' 題</p><p>'+e(q.label)+'</p><p lang="ko">'+e(q.kr)+'</p>'+
    (check?'<p role="status">'+e(message)+'</p><p>你的題庫：'+e(q.answer)+'</p>'+tpdgButton('tppg-next',run.index+1===run.questions.length?'完成今天的練習':'下一題'):
      '<div class="tpdg-actions">'+(q.options.length?q.options.map((x,i)=>tpdgButton('tppg-answer',x,{id:i})).join(''):tpdgButton('tppg-answer','顯示我存的答案',{id:0}))+'</div>'));
}
let tppgFromDaily=false;
window.banaPersonalGrammarDaily=Object.freeze({
  status(){
    const day=muse17Day();
    return day<tppgStartDay||day>=muse17Exam?null:{done:tppgComplete(day),available:!!tppgToday(day)};
  },
  open(){
    if(!tppgToday()){goPage('grammar');return;}
    tppgFromDaily=true;muse17View=null;open();tppgStudy(tppgToday(),muse17Day());
  }
});
const tppgRoutePrevious=prepRouteStart;
prepRouteStart=function(act,btn){
  if(!act?.startsWith('tppg-'))return tppgRoutePrevious.apply(this,arguments);
  const day=muse17Day(),pool=tppgPool(),lesson=tppgToday(day,pool);
  if(act==='tppg-back'||!lesson){
    if(tppgFromDaily&&el('banaDailyWordsPage')?.classList.contains('active')){
      tppgFromDaily=false;close(false);window.banaDailyWords?.refreshFull();
      el('banaDailyWordsPage')?.querySelector('[data-bwp-personal-grammar]')?.focus();
    }else{tppgFromDaily=false;home();el('tppgDaily')?.querySelector('button')?.focus();}
    return true;
  }
  if(act==='tppg-open'){tppgFromDaily=false;tppgStudy(lesson,day);return true;}
  if(act==='tppg-start'){
    if(tppgRun?.day!==day||tppgRun.lesson.id!==lesson.id||tppgRun.finished)tppgRun={
      day,lesson,questions:tppgMakeQuestions(lesson,pool,day),index:0,picked:null,finished:false};
    tppgQuiz();return true;
  }
  const run=tppgRun;
  if(!run||run.day!==day||run.finished){tppgStudy(lesson,day);return true;}
  if(act==='tppg-answer'&&run.picked===null){
    const answer=Number(btn.dataset.id),q=run.questions[run.index];
    if(!q||!Number.isInteger(answer)||answer<0||answer>=Math.max(q.options.length,1))return true;
    run.picked=answer;tppgQuiz();return true;
  }
  if(act==='tppg-next'&&run.picked!==null){
    if(run.index+1<run.questions.length){run.index++;run.picked=null;tppgQuiz();return true;}
    if(!tppgComplete(day)&&!muse17Mark('personalGrammar',true,day)){
      el('tppgNotice').textContent='這台暫時無法儲存進度，請再按一次。';return true;
    }
    run.finished=true;window.banaDailyWords?.refreshPersonalSummary?.();
    tppgFrame('今天的我的文法完成','<p>✓ 已完成「'+e(run.lesson.title)+'」。TOPIK 文法進度沒有變更。</p>'+tpdgButton('tppg-back','回今日備考'));
  }
  return true;
};
