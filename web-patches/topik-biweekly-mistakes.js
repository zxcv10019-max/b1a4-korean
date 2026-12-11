(function(){
'use strict';
const key='bana_topik_biweekly_mistakes_v1';
const slots=Object.freeze([2,4,6,8,10,12,14,16]);
const label={word:'單字',grammar:'文法'};
const cap=5;
let activeWeek=null, hostWeek=1, activeItem=null;
const due=week=>muse17Period+7*week-1;
const values=data=>Array.isArray(data)?data:[];
const clean=(value,max=300)=>typeof value==='string'?value.trim().normalize('NFC').slice(0,max):'';
const hangul=text=>clean(text,120).replace(/\s+/gu,'').toLocaleLowerCase('ko');
const plain=x=>x&&Object.getPrototypeOf(x)===Object.prototype;
const button=(action, name, attrs='')=>'<button type="button" data-tp="tpbi-'+action+'" '+attrs+'>'+e(name)+'</button>';
function store(){
  try{const data=JSON.parse(localStorage.getItem(key)||'null');if(plain(data))return data}catch{}
  return {};
}
function persist(data,week,record,notice){
  try{localStorage.setItem(key,JSON.stringify({...data,[week]:record}));return true}
  catch{if(notice)notice.textContent='無法儲存這筆作答，請再試一次。';return false}
}
function existing(data,week){
  const r=data[week];
  if(!plain(r)||!Array.isArray(r.items)||!Array.isArray(r.answers)||r.items.length<1||r.items.length>10)return null;
  if(r.answers.length>r.items.length||!r.items.every(x=>plain(x)&&Boolean(x.id&&x.topic&&x.prompt)&&
    (x.kind==='word'?typeof x.correct==='string':x.kind==='grammar'&&Array.isArray(x.options)&&Number.isInteger(x.index))))return null;
  if(!r.answers.every(a=>plain(a)&&typeof a.ok==='boolean'&&typeof a.value==='string'))return null;
  return r;
}
const complete=round=>round.answers.length===round.items.length;
function priorReviews(data,week){
  const last=new Map(), questions=new Set(), contexts=new Set();
  for(const w of slots.filter(w=>w<week)){
    const r=existing(data,w);if(!r)continue;
    r.items.forEach((q,i)=>{
      const a=r.answers[i];if(!a||!Number.isInteger(a.day)||a.day>due(week))return;
      questions.add(q.id);
      if(q.kind==='grammar'&&Number.isInteger(q.context))contexts.add(q.topic+':'+q.context);
      const k=q.kind+':'+q.topic;
      if(!last.has(k)||last.get(k).day<=a.day)last.set(k,{day:a.day,ok:a.ok});
    });
  }
  return {last,questions,contexts};
}
function knownWordMistakes(pool, maxDay){
  const results=new Map();
  const periods=Object.entries(muse17Store.wordDays||{}).map(([date,row])=>[Number(date),row])
    .filter(([day,row])=>Number.isInteger(day)&&day>0&&day<=maxDay&&plain(row)).sort((a,b)=>a[0]-b[0]);
  for(const [day,row] of periods){
    const known=new Set(values(row.keys));
    const passes=new Set(values(row.passesByMode?.dictation));
    const mistakes=new Set([...values(row.missed),...values(row.dictationRetestV1?.wrong)]);
    for(const ko of mistakes){
      const fromBank=known.has(ko)&&pool.get(ko);
      if(!fromBank||!clean(fromBank.ko,120)||!clean(fromBank.zh))continue;
      results.set(ko,{kind:'word',topic:ko,day,changed:day,resolved:passes.has(ko),fromBank});
    }
    for(const ko of passes){
      const found=results.get(ko);
      if(found&&known.has(ko)){found.resolved=true;found.changed=day}
    }
  }
  return [...results.values()];
}
function knownGrammarMistakes(api,maxDay){
  let history=[];
  try{history=values(api?.getMistakes?.())}catch{}
  const grouped=new Map();
  for(const row of history){
    if(!plain(row)||!Number.isInteger(row.day)||row.day<=0||row.day>maxDay||
        typeof row.resolved!=='boolean'||!clean(row.grammarId,100)||!clean(row.questionId,160))continue;
    const {grammarId:topic,day}=row;
    const current=grouped.get(topic)||{kind:'grammar',topic,day,changed:day,resolved:true,history:[],seen:new Set(),missedContexts:new Set()};
    current.day=Math.max(current.day,day);current.changed=current.day;
    current.resolved=current.resolved&&row.resolved;
    current.history.push(row);
    current.seen.add(row.questionId);
    values(row.seenQuestionIds).filter(x=>typeof x==='string').forEach(id=>current.seen.add(id));
    if(Number.isInteger(row.context))current.missedContexts.add(row.context);
    grouped.set(topic,current);
  }
  return [...grouped.values()];
}
function ranked(items, prior){
  return items.map(row=>{
    const last=prior.last.get(row.kind+':'+row.topic);
    return {...row,reviewed:last?.day||0,resolved:last&&last.day>=row.changed?last.ok:row.resolved};
  }).sort((a,b)=>a.reviewed-b.reviewed||b.day-a.day||a.topic.localeCompare(b.topic,'ko'));
}
function pick(items, make){
  const unresolved=[],fixed=[];
  for(const item of items){
    const target=item.resolved?fixed:unresolved;
    if(target.length>=cap)continue;
    const question=make(item);
    if(question)target.push(question);
  }
  // Save a spot for spaced recall when both kinds exist; otherwise use all real matches.
  return unresolved.length>=cap&&fixed.length?unresolved.slice(0,cap-1).concat(fixed[0]):unresolved.concat(fixed).slice(0,cap);
}
function wordQuestion(row,promptCounts){
  const {fromBank:source,topic,day}=row;
  const correct=clean(source.ko,120);
  const prompt=clean(source.zh);
  const ambiguous=promptCounts.get(prompt)>1;
  const characters=[...correct.replace(/\s+/gu,'')];
  return {kind:'word',id:'word:'+topic,topic,day,prompt,correct,
    detail:ambiguous?'同一中文在題庫有多個寫法。本題要 '+characters.length+' 個字，開頭是「'+characters[0]+'」。':'',
    explanation:clean(source.bank,100)};
}
function validGrammar(raw,topic){
  if(!plain(raw)||raw.grammarId!==topic)return null;
  const id=clean(raw.id,160), prompt=clean(raw.prompt,420);
  const options=values(raw.options).slice(0,6).map(x=>clean(x,420));
  if(!id||!prompt||options.length<2||options.some(x=>!x)||new Set(options).size!==options.length||
    !Number.isInteger(raw.answerIndex)||raw.answerIndex<0||raw.answerIndex>=options.length)return null;
  return {kind:'grammar',id,topic,prompt,options,index:raw.answerIndex,detail:clean(raw.promptZh,420),
    context:Number.isInteger(raw.context)?raw.context:null,skill:raw.skill,explanation:clean(raw.explanation,400),form:clean(raw.form,100)};
}
function grammarQuestion(row,api,prior,week){
  const base=row.history.slice().sort((a,b)=>Number(a.resolved)-Number(b.resolved)||b.day-a.day)[0];
  const badIds=new Set(row.history.map(x=>x.questionId));
  const fromApi=filter=>{
    try{return values(api.getReviewQuestions(row.topic,{...filter,excludeIds:[...badIds]}))}
    catch{return []}
  };
  const source=(Number.isInteger(base.skill)?fromApi({skill:base.skill}):[]).concat(fromApi({}));
  const choices=[...new Map(source.map(raw=>{
    const q=validGrammar(raw,row.topic);
    return [q?.id,q];
  }).filter(([id,q])=>q&&!badIds.has(id)&&!row.missedContexts.has(q.context))).values()];
  if(!choices.length)return null;
  const sorted=choices.map((q,i)=>({q,cost:
    (prior.questions.has(q.id)?16:0)+(prior.contexts.has(q.topic+':'+q.context)?8:0)+
    (row.seen.has(q.id)?4:0)+(q.skill===base.skill?0:2),
    turn:(i-week/2+choices.length*20)%choices.length})).sort((a,b)=>a.cost-b.cost||a.turn-b.turn);
  return {...sorted[0].q,day:row.day};
}
function makeRound(data,week){
  const prior=priorReviews(data,week), limit=due(week);
  const pool=muse17WordPool(), promptCounts=new Map();
  for(const {zh} of pool.values()){
    const prompt=clean(zh);promptCounts.set(prompt,(promptCounts.get(prompt)||0)+1);
  }
  const words=pick(ranked(knownWordMistakes(pool,limit),prior),q=>wordQuestion(q,promptCounts));
  const api=window.banaTopikGrammarReviewV1;
  const grammar=pick(ranked(knownGrammarMistakes(api,limit),prior),q=>grammarQuestion(q,api,prior,week));
  return {items:[...words,...grammar],answers:[]};
}
function stats(r,kind){
  let length=0, correct=0;
  r.items.forEach((q,i)=>{if(q.kind===kind){length++;if(r.answers[i]?.ok)correct++}});
  return length?correct+'/'+length:'無題目';
}
function entryRow(week,day,data){
  const date=muse17Date(due(week)), state=existing(data,week);
  const buttonText=state?(complete(state)?'看第 '+week+' 週成績':'繼續第 '+week+' 週重考'):
    day>due(week)?'補考第 '+week+' 週':'開始第 '+week+' 週重考';
  const sub=state?(complete(state)?'已完成｜單字 '+stats(state,'word')+' · 文法 '+stats(state,'grammar'):
    '作答 '+state.answers.length+'/'+state.items.length+' 題；可隨時繼續。'):
    day>due(week)?'補考用這輪複習日以前的舊錯題。':day===due(week)?'今天複習日，從舊錯題出題。':'到複習日才開放。';
  return '<div class="tpbi-entry"><div><b>第 '+week+' 週 · '+date+'</b><small>'+e(sub)+'</small></div>'+
    (day>=due(week)?button('open',buttonText,'data-week="'+week+'"'):'')+'</div>';
}
function drawCard(){
  const host=el('tp17Daily');if(!host||prepLevel()!==1)return;
  const current=muse17Week(), shown=muse17View||current, day=muse17Day(), data=store();
  let panel=el('tpbiCard');
  if(!panel){
    panel=document.createElement('section');panel.id='tpbiCard';panel.className='tpbi-card';
    panel.setAttribute('aria-labelledby','tpbiCardTitle');
    el('tp17WeekSummary')?.after(panel);
    if(!panel.isConnected)host.before(panel);
  }
  const historyOpen=panel.querySelector('details')?.open;
  const selected=slots.includes(shown)?shown:null;
  const upcoming=slots.find(w=>due(w)>day);
  const inProgress=slots.filter(w=>due(w)<=day&&existing(data,w)&&!isFinished(data,w)).at(-1);
  const focus=selected??inProgress??(slots.includes(current)?current:upcoming??slots.at(-1));
  const overdue=slots.filter(w=>w!==focus&&due(w)<=day&&!isFinished(data,w)).reverse();
  const graded=slots.filter(w=>w!==focus&&isFinished(data,w)).reverse();
  const rows=[...overdue,...graded].map(w=>entryRow(w,day,data)).join('');
  panel.innerHTML='<h4 id="tpbiCardTitle">隔週錯題重考｜單字＋文法</h4>'+
    '<p>第 2、4、6…週的複習日開放。各最多 '+cap+' 題，優先考仍不熟的，也抽已訂正的舊錯題。</p>'+
    entryRow(focus,day,data)+(rows?'<details '+(historyOpen?'open':'')+'><summary>補考／歷次成績'+(overdue.length?'（'+overdue.length+' 輪未完成）':'')+'</summary>'+rows+'</details>':'')+
    '<p id="tpbiCardNotice" role="status"></p>';
}
function isFinished(data,week){const found=existing(data,week);return Boolean(found&&complete(found))}
function quizFrame(title,content,focus){
  screen='muse17-biweekly-mistakes';
  el('tpBody').innerHTML='<section class="tpbi-quiz" aria-labelledby="tpbiTitle">'+button('back','‹ 備考計畫')+
    '<p class="tpbi-timing">TOPIK I · 第 '+activeWeek+' 週 · '+muse17Date(due(activeWeek))+' 複習日</p>'+
    '<h3 id="tpbiTitle" tabindex="-1">'+e(title)+'</h3>'+content+'<p id="tpbiNotice" role="status"></p></section>';
  el('tpMask')?.querySelector('.tp-dialog')?.scrollTo({top:0,behavior:'instant'});
  (focus?el(focus):el('tpbiTitle'))?.focus({preventScroll:true});
}
function report(r){
  activeItem=null;
  const scores=['word','grammar'].map(kind=>'<p>'+label[kind]+'：<strong>'+stats(r,kind)+'</strong>'+
    (r.items.some(q=>q.kind===kind)?'':'（沒有可出的舊錯題）')+'</p>').join('');
  const corrections=r.items.map((q,i)=>({q,a:r.answers[i]})).filter(({a})=>!a.ok);
  const total=r.answers.filter(a=>a.ok).length;
  quizFrame('隔週錯題重考結果','<div id="tpbiScores" class="tpbi-entry" role="status">'+scores+
    '<p>合計：<strong>'+total+'/'+r.items.length+'</strong></p></div>'+
    (corrections.length?'<h4>這次還不熟的題目</h4><ul class="tpbi-corrections">'+corrections.map(({q,a})=>
      '<li><b>'+e(label[q.kind])+(q.form?'｜'+e(q.form):'')+'</b><p>'+e(q.prompt)+'</p>'+
      '<p>你的答案：'+e(a.value)+'<br>正確答案：'+e(q.kind==='word'?q.correct:q.options[q.index])+'</p>'+
      (q.kind==='grammar'&&q.explanation?'<small>'+e(q.explanation)+'</small>':'')+'</li>').join('')+'</ul>':
      '<p>這次抽到的舊錯題都答對了。</p>')+'<p>本次成績另存，不影響日常練習。</p>');
}
function render(r){
  if(complete(r)){report(r);return}
  const i=r.answers.length, q=r.items[i];
  activeItem={id:q.id, index:i, kind:q.kind};
  const tag=q.kind==='word'?'zh-Hant':'ko';
  const intro=q.kind==='word'?'看中文，默寫韓文。':'讀句子或情境，選出符合題意的答案。';
  const controls=q.kind==='word'?'<form id="tpbiDictation"><label for="tpbiWordAnswer">韓文單字</label>'+
    '<input id="tpbiWordAnswer" type="text" lang="ko" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" maxlength="120" required>'+
    '<button type="submit">送出答案</button></form>':
    '<div class="tpbi-options" role="group" aria-label="選擇文法答案">'+q.options.map((s,index)=>
      button('choice',s,'data-index="'+index+'"')).join('')+'</div>';
  quizFrame('隔週錯題重考','<p id="tpbiProgress">第 '+(i+1)+' / '+r.items.length+' 題 · '+label[q.kind]+'</p>'+
    '<p>'+intro+'</p><p class="tpbi-prompt" lang="'+tag+'">'+e(q.prompt)+'</p>'+
    (q.detail?'<p>'+e(q.detail)+'</p>':'')+controls+'<small>每答一題就儲存，可稍後繼續；完成後看分科成績。</small>');
  const form=el('tpbiDictation');
  if(form)form.onsubmit=event=>{event.preventDefault();grade('word',el('tpbiWordAnswer').value)};
}
function grade(kind,value){
  if(prepLevel()!==1||!slots.includes(activeWeek)||due(activeWeek)>muse17Day()||activeItem?.kind!==kind)return;
  const data=store(),r=existing(data,activeWeek);
  if(!r||complete(r))return;
  const q=r.items[r.answers.length];
  if(!q||q.id!==activeItem.id||r.answers.length!==activeItem.index){render(r);return;}
  let answer, ok;
  if(kind==='word'){
    answer=clean(value,120);if(!answer)return;
    ok=hangul(answer)===hangul(q.correct);
  }else{
    const index=Number(value);if(!Number.isInteger(index)||index<0||index>=q.options.length)return;
    answer=q.options[index];ok=index===q.index;
  }
  const next={...r,answers:[...r.answers,{value:answer,ok,day:muse17Day()}]};
  if(persist(data,activeWeek,next,el('tpbiNotice')))render(next);
}
function openRound(week){
  if(prepLevel()!==1||!slots.includes(week)||due(week)>muse17Day())return;
  const data=store(), saved=existing(data,week);
  hostWeek=muse17View||muse17Week();activeWeek=week;
  const round=saved||makeRound(data,week);
  if(!round.items.length){
    activeItem=null;
    quizFrame('這輪沒有可重考的錯題','<p>目前找不到這輪複習日前答錯的單字或可換新句考的文法。沒有舊錯題就不補題，也不算一次考試。</p>');
    return;
  }
  if(saved||persist(data,week,round,el('tpbiCardNotice')))render(round);
}
const oldDraw=muse17DrawDaily;
muse17DrawDaily=function(...args){const result=oldDraw.apply(this,args);drawCard();return result;};
const oldRoute=prepRouteStart;
prepRouteStart=function(act,btn){
  if(!act?.startsWith('tpbi-'))return oldRoute.apply(this,arguments);
  if(act==='tpbi-open'){openRound(Number(btn.dataset.week));return true}
  if(act==='tpbi-choice'){if(btn.dataset.index!==undefined)grade('grammar',btn.dataset.index);return true}
  if(act==='tpbi-back'){
    activeWeek=null;activeItem=null;home();
    if(el('tp17Daily'))muse17SelectWeek(hostWeek);
    el('tpbiCard')?.querySelector('button')?.focus();
    return true;
  }
  return true;
};
})();
