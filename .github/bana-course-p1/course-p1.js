/* BANA_COURSE_P1_V1
 * Local course plan only. The source inventory and old skill/weekly stores are not reset or migrated.
 */
(function(){
'use strict';
const topik=window.banaCourseP1Topik, source=window.banaCourseP0;
if(!topik||!source)return;
const key='bana_course_p1_plan_v1', MS=86400000;
const by=id=>document.getElementById(id), now=()=>Math.floor((Date.now()+8*3600000)/MS);
const stamp=d=>new Date(d*MS).toISOString().slice(0,10);
const short=d=>stamp(d).slice(5).replace('-','/');
const reviewDay=d=>new Date(d*MS).getUTCDay()===0;
const normal=x=>String(x??'').normalize('NFC').trim().replace(/\s+/gu,' ');
const map=x=>x&&Object.getPrototypeOf(x)===Object.prototype?x:{};
const labels={word:'單字',grammar:'文法',dialogue:'對話',listen:'TOPIK 聽力',read:'TOPIK 閱讀',redo:'錯題重做'};
const owner=()=>window.banaDailyMustCloud?.uid?.()||null;
const scopedKey=()=>owner()?key+':'+encodeURIComponent(owner()):key;
function ready(){
  try{
    const actual=owner(), vault=localStorage.getItem('banaSyncOwner'), topikOwner=localStorage.getItem('banaTopikTodayOwnerV1');
    return actual?vault===actual&&(!topikOwner||topikOwner===actual):!vault&&!topikOwner;
  }catch{return false;}
}
const rows=[['word',15],['grammar',15],['dialogue',10],['listen',10],['read',10],['redo',null]];
let issue='', inventory=null, inventoryAt=-1, pick=null, feedback='';
function load(){
  try{const d=map(JSON.parse(localStorage.getItem(scopedKey())||'null'));
    return {start:Number.isSafeInteger(d.start)?d.start:null,days:map(d.days),lessons:map(d.lessons),drafts:map(d.drafts),checks:map(d.checks),scores:map(d.scores)};
  }catch{return {start:null,days:{},lessons:{},drafts:{},checks:{},scores:{}};}
}
function store(d){
  try{localStorage.setItem(scopedKey(),JSON.stringify(d));issue='';return true;}
  catch{issue='目前無法儲存每日清單，請確認裝置的儲存空間。';return false;}
}
function book(){
  if(inventoryAt===now()&&inventory)return inventory;
  try{inventory=source.snapshot();inventoryAt=now();}catch{inventory=null;}
  return inventory;
}
function lessonWords(index,lesson){
  const idSet=new Set(lesson?.vocabIds||[]), groups=new Map();
  for(const v of index?.vocabulary||[]){
    if(!idSet.has(v.id))continue;
    const clue=normal(v.definition), answer=normal(v.term);
    if(!clue||!answer)continue;
    if(!groups.has(clue))groups.set(clue,new Set());
    groups.get(clue).add(answer);
  }
  return [...groups].map(([clue,as])=>({id:JSON.stringify([clue,[...as].sort()]),clue,answers:[...as]}));
}
function textbook(d, day, persist=false){
  const index=book(), lessons=(index?.lessons||[]).filter(l=>Number.isInteger(l.lesson)&&l.lesson>=1)
    .sort((a,b)=>a.lesson-b.lesson);
  const saved=map(d.days[day]), phase2=window.banaCourseP2Evidence;
  const done=l=>{const words=lessonWords(index,l), evidence=map(d.lessons[l.lesson]);
    return words.length>0&&words.every(w=>evidence[w.id]==='correct')&&phase2?.lessonMastered?.(l.lesson)===true;};
  const lesson=lessons.find(l=>l.lesson===saved.lesson)||lessons.find(l=>!done(l));
  if(!lesson)return {lesson:null,wordItems:[],grammar:null,dialogs:[]};
  // Respect P0 aliases. Do not teach a second copy of the same textbook/TOPIK point.
  const grammarIds=new Set(lesson.grammarIds), meta=new Map(index.grammar.map(g=>[g.id,g]));
  const families=index.grammarGroups.filter(f=>f.sourceIds.some(id=>grammarIds.has(id)));
  const previous=new Set(Object.entries(d.days).filter(([k,v])=>Number(k)<day&&v?.lesson===lesson.lesson)
    .map(([,v])=>v.grammar).filter(Boolean));
  const grammar=reviewDay(day)?null:families.find(f=>f.id===saved.grammar)||families.find(f=>!previous.has(f.id))||null;
  const model={lesson:lesson.lesson,grammar:grammar?.id||null};
  if(persist&&(!Object.hasOwn(d.days,day)||saved.lesson!==model.lesson||saved.grammar!==model.grammar))
    d.days[day]=model;
  const gids=new Set(lesson.dialogueIds||[]);
  return {lesson:lesson.lesson,wordItems:lessonWords(index,lesson),
     grammar:grammar&&{title:grammar.title,id:grammar.id,sourceId:grammar.sourceIds.find(id=>grammarIds.has(id)&&meta.has(id))},
     dialogs:reviewDay(day)?[]:index.dialogue.filter(x=>gids.has(x.id))};
}
function evidence(d,day){
  const lesson=textbook(d,day), tally=map(d.lessons[lesson.lesson]);
  const vocab=lesson.wordItems.filter(w=>tally[w.id]==='correct').length;
  const dayTxt=stamp(day), tw=topik.wordStatus(day), dw=window.banaDailyWords?.courseP1Status(dayTxt)||{};
  const grade=window.banaCourseP2Evidence?.dayStatus?.({day:dayTxt,lesson:lesson.lesson,grammarGroupId:lesson.grammar?.id||null})||{};
  const p3=window.banaCourseP3Evidence?.todayStatus?.(dayTxt)||null;
  const localDue=day===now()?topik.dueWords():0;
  const due=p3&&Number.isSafeInteger(p3.due)&&p3.due>0?p3.due:0;
  return {lesson,tw,dw,vocab,wordDone:tw.done&&dw.done&&lesson.wordItems.length>0&&vocab===lesson.wordItems.length,
    grammar:grade.grammar===true,dialogue:grade.dialogue===true,
    listen:stationScore(d,day,'listen'),read:stationScore(d,day,'read'),localDue,due,redo:!!p3&&p3.complete===true&&localDue===0&&due===0};
}
function stationScore(d,day,section){
  const score=topik.testStatus(day,section), archived=d.scores[day]?.[section];
  if(score)return score;
  // Do not resurrect recent results that were removed by the existing reset flow.
  return day<now()-1&&archived?.total===(section==='listen'?5:10)?archived:null;
}
function archiveScores(d,day){
  let changed=false;
  const dates=new Set([day,day-1,...Object.keys(d.days).map(Number)]);
  for(const date of dates){
    if(!Number.isInteger(date)||date<d.start||date>day)continue;
    const score={...map(d.scores[date])};
    for(const section of ['listen','read']){
      const latest=topik.testStatus(date,section);
      if(latest&&JSON.stringify(score[section])!==JSON.stringify(latest)){score[section]=latest;changed=true;}
      // Remove scores on the two live dates if the lesson's original score was removed.
      if(!latest&&date>=day-1&&Object.hasOwn(score,section)){delete score[section];changed=true;}
    }
    if(Object.keys(score).length)d.scores[date]=score;
    else delete d.scores[date];
  }
  return changed;
}
const statuses=e=>({word:e.wordDone,grammar:e.grammar,dialogue:e.dialogue,listen:!!e.listen,read:!!e.read,redo:e.redo});
function carryover(d,day){
  if(d.start===null||day<=d.start)return [];
  // Always surface yesterday; retain explicitly scheduled older work, without generating a new TOPIK word list for skipped dates.
  const dates=[...new Set([day-1,...Object.keys(d.days).map(Number)])].filter(x=>Number.isSafeInteger(x)&&x>=d.start&&x<day&&!reviewDay(x))
    .sort((a,b)=>a===day-1?-1:b===day-1?1:a-b);
  return dates.flatMap(x=>{
    const e=evidence(d,x), parts=[];
    if(e.tw.assigned&&!e.tw.done)parts.push('topik-word');
    if(e.dw.assigned&&!e.dw.done)parts.push('daily-word');
    // P2/P3 and lesson vocabulary are course-scoped until their day-level evidence exists.
    // Do not block with a phantom new-vocabulary list or an unavailable module.
    if(!e.listen)parts.push('listen');
    if(!e.read)parts.push('read');
    return parts.map(task=>({day:x,task}));
  });
}
function model(d=load()){
  const day=now(),e=evidence(d,day),carry=carryover(d,day);
  const state=statuses(e),missing=reviewDay(day)?[]:rows.map(r=>r[0]).filter(k=>!state[k]);
  return {day,e,carry,state,missing,review:reviewDay(day),active:d.start!==null,checked:d.checks[day]===true,
    blocked:carry.length>0||e.localDue>0||e.due>0};
}
const node=(tag,label)=>{const el=document.createElement(tag);if(label!==undefined)el.textContent=label;return el;};
function btn(label,action,fn,disabled=false){
  const b=node('button',label);b.type='button';b.dataset.courseP1Action=action;b.disabled=disabled;b.onclick=fn;return b;
}
function launch(task,day){
  if(!ready())return;
  const p=model(),today=day===p.day;
  const isCarry=p.carry.some(x=>x.day===day&&x.task===task);
  if(!p.active||today&&p.review||!today&&!isCarry||today&&p.blocked)return;
  let ok=true;
  if(task==='listen'||task==='read')ok=topik.testOpen(day,task);
  else if(task==='topik-word')ok=topik.wordOpen(day);
  else if(task==='daily-word'){
    window.banaTopik?.close?.(false);
    ok=window.banaDailyWords?.courseP1Open(stamp(day));
  }
  else if(task==='textbook')return openWords(day);
  if(!ok){issue='先繼續先前未交卷的 TOPIK 測驗，這一項不會覆蓋原本作答。';render();}
}
const taskName={'topik-word':'TOPIK 原單字', 'daily-word':'每日必背測驗', listen:labels.listen,read:labels.read};
function actionRow(li,task,day,name,disabled=false){
  li.append(btn(name,task,()=>launch(task,day),disabled));
}
function showNotes(detail,kind,p){
  if(kind==='grammar'&&p.e.lesson.grammar?.sourceId)
    detail.append(btn('讀這個文法點（不計達標）','grammar-note',()=>{
      window.banaTopik?.close?.(false);window.banaOpenGrammarNote?.(p.e.lesson.grammar.sourceId);
    },p.blocked||p.review));
  if(kind==='dialogue'&&p.e.lesson.dialogs.length)
    detail.append(btn('看當課對話（不計達標）','dialogue-note',()=>{
      window.banaTopik?.close?.(false);
      if(typeof openDialogueReader==='function')openDialogueReader(p.e.lesson.dialogs[0].id);
    },p.blocked||p.review));
}
function renderPanel(panel,p){
  panel.replaceChildren();
  const header=node('header');header.append(node('h3','今日學習清單'),node('p',stamp(p.day)+'・'+(p.review?'第 7 天：複習與補進度':'每日核心 60 分鐘')));
  panel.append(header);
  const status=node('p',issue);status.setAttribute('role','status');panel.append(status);
  if(!p.active){
    panel.append(node('p','先開啟新版每日清單。讀書原始資料和舊紀錄不變。'),
      btn('開始試用每日清單','activate',()=>{const d=load();if(d.start===null){d.start=now();textbook(d,d.start,true);store(d);}render();}));
    return;
  }
  if(p.carry.length){
    const carry=node('section');carry.dataset.courseP1Carry='1';
    const title=node('h4',p.carry.some(x=>x.day===p.day-1)?'補昨天的':'補先前未完成的');
    carry.append(title,node('p','先補下列項目，再開始今天的新內容。單字只接續原本那份，不補發另一份新字。'));
    const list=node('ul');
    for(const x of p.carry){
      const li=node('li');actionRow(li,x.task,x.day,short(x.day)+'・'+taskName[x.task]);list.append(li);
    }
    carry.append(list);panel.append(carry);
  }
  const redo=node('section');redo.dataset.courseP1Due='1';
  redo.append(node('h4','先做錯題與到期複習'));
  const total=p.e.localDue;
  redo.append(node('p',total?'TOPIK 舊字到期 '+total+' 字。':'TOPIK 舊字沒有到期待複習。'));
  if(total)redo.append(btn('做到期 TOPIK 舊字','srs',()=>topik.wrongOpen()));
  if(p.e.due)redo.append(btn('做跨題庫到期錯題','p3-redo',()=>window.banaCourseP3Evidence?.open?.()));
  else if(!window.banaCourseP3Evidence)redo.append(node('small','單字、文法、聽力與閱讀的共用錯題排程待 P3。'));
  panel.append(redo);
  if(p.review){
    panel.append(node('p','今天不排新單字、新文法或新對話。把未完成的項目補好，或到原有題庫溫習。'));
    return;
  }
  const list=node('ol');
  const e=p.e;
  const notes={
    word:'TOPIK 默寫 '+(e.tw.passed||0)+'/30・每日必背：'+(e.dw.done?'抽考已通過':e.dw.core?'待完成 15 字抽考':'待練原有字表與抽考')+
      '・當課測驗 '+e.vocab+'/'+e.lesson.wordItems.length+(e.lesson.wordItems.length?'':'（沒有已配對的當課單字）'),
    grammar:(e.lesson.grammar?.title||'沒有下一個已配對的當課文法點')+'・'+(e.grammar?'已有達標紀錄':'五級達標待 P2'),
    dialogue:(e.lesson.dialogs.length?'第 '+e.lesson.lesson+' 課・'+e.lesson.dialogs.length+' 則':'沒有已配對的當課對話')+'・'+(e.dialogue?'已有達標紀錄':'四種練習待 P2'),
    listen:e.listen?'實際作答 '+e.listen.correct+'/'+e.listen.total:'歷屆原卷 5 題，交卷後自動計入，可下班後完成。',
    read:e.read?'實際作答 '+e.read.correct+'/'+e.read.total:'站內閱讀 10 題，交卷後自動計入。',
    redo:e.redo?'到期錯題已處理':p.e.localDue||p.e.due?'先完成上方的到期項目':'跨題庫紀錄待 P3。'
  };
  for(const [kind,mins] of rows){
    const li=node('li');li.dataset.courseP1Item=kind;li.dataset.done=String(p.state[kind]===true);
    li.append(node('b',(p.state[kind]?'✓ ':'')+labels[kind]+'・'+(mins?mins+' 分':'含在上述')),node('p',notes[kind]));
    if(kind==='word'){
      actionRow(li,'topik-word',p.day,'TOPIK 30 字',p.blocked);
      actionRow(li,'daily-word',p.day,'每日必背測驗',p.blocked);
      if(e.lesson.wordItems.length)actionRow(li,'textbook',p.day,'考第 '+e.lesson.lesson+' 課單字',p.blocked);
    }
    if(kind==='listen'||kind==='read')actionRow(li,kind,p.day,p.state[kind]?'再練一回':'開始／繼續作答',p.blocked);
    showNotes(li,kind,p);
    list.append(li);
  }
  panel.append(list);
  const why=node('p',p.missing.length?'還差：'+p.missing.map(k=>labels[k]).join('、'):'六項都完成了。');
  why.dataset.courseP1Missing='1';panel.append(why);
  if(!p.checked)panel.append(btn('今日打卡','check-in',()=>{
    const current=model();if(current.blocked||current.review||current.missing.length)return;
    const d=load();d.checks[current.day]=true;store(d);render();
  },p.blocked||p.missing.length>0));
  else panel.append(node('p','今日已打卡。'));
  const counters=load().checks;
  let streak=0;
  for(let d=p.day-(p.checked?0:1);d>=load().start;d--){
    if(reviewDay(d))continue;
    if(counters[d]!==true)break;
    streak++;
  }
  panel.append(node('p','連續 '+streak+' 個完成日。未完成不計，複習日不打斷。'));
}
function render(){
  const home=by('home'), station=by('topik17Plan');
  if(!home)return;
  if(!ready()){
    for(const [host,id] of [[home,'banaCourseP1Home'],[station,'banaCourseP1Station']]){
      if(host){let panel=by(id);if(!panel){panel=node('section');panel.id=id;panel.className='card panel';host.prepend(panel);}
        panel.replaceChildren(node('h3','今日學習清單'),node('p','這部裝置的帳號資料正在確認。先不讀取或沿用上一個帳號的每日清單。'));}
    }
    return;
  }
  const d=load(), day=now();
  if(d.start!==null&&!reviewDay(day)&&day>=d.start&&!Object.hasOwn(d.days,day)){
    // Save the intended lesson/day, not a completion mark.
    textbook(d,day,true);
    if(!Object.hasOwn(d.days,day))d.days[day]={lesson:null,grammar:null};
    store(d);
  }
  if(d.start!==null&&archiveScores(d,day))store(d);
  const p=model();
  for(const [host,id] of [[home,'banaCourseP1Home'],[station,'banaCourseP1Station']]){
    if(!host)continue;let panel=by(id);
    if(!panel){panel=node('section');panel.id=id;panel.className=host===home?'card panel':'tp17-box';
      if(host===home)host.prepend(panel);else host.querySelector('#tp17Daily')?.before(panel);}
    const active=document.activeElement, restore=panel.contains(active)?active.dataset.courseP1Action:null;
    renderPanel(panel,p);
    if(restore)panel.querySelectorAll('[data-course-p1-action="'+restore+'"]').item(0)?.focus({preventScroll:true});
  }
}
function openWords(day){
  if(!by('tpBody'))window.banaTopik?.open?.();
  pick=day;feedback='';drawWords();
}
function drawWords(){
  const host=by('tpBody'),d=load(),e=evidence(d,pick),l=e.lesson;
  if(!host||!l.lesson)return;
  const rec=map(d.lessons[l.lesson]);
  const ordered=[...l.wordItems.filter(w=>!Object.hasOwn(rec,w.id)),...l.wordItems.filter(w=>rec[w.id]==='miss')];
  const current=ordered[0];
  const wrap=node('section');wrap.className='tp17-box';wrap.dataset.courseP1Textbook='1';
  wrap.append(btn('‹ 回每日清單','back',()=>{window.banaTopik?.close?.(false);window.banaTopik?.open?.();}),node('h3','大家的韓國語・第 '+l.lesson+' 課單字測驗'));
  wrap.append(node('p',e.vocab+'/'+l.wordItems.length+' 組答對。看中文，寫題庫裡的韓文。'));
  if(feedback){const info=node('p',feedback);info.setAttribute('role','status');wrap.append(info);}
  if(!current){wrap.append(node('p','當課的單字測驗已通過。文法與對話達標後才會換下一課。'));host.replaceChildren(wrap);return;}
  const form=node('form'), label=node('label',current.clue),field=node('input'),confirm=node('button','送出');
  field.id='banaCourseP1WordAnswer';field.required=true;field.lang='ko';field.autocomplete='off';field.spellcheck=false;field.maxLength=120;
  label.htmlFor=field.id;confirm.type='submit';form.append(label,field,confirm);window.banaDictationKeyboard?.bind?.(form);
  form.onsubmit=ev=>{
    ev.preventDefault(); if(!ready()||!normal(field.value))return;
    const fresh=load(), latest=textbook(fresh,pick);
    if(latest.lesson!==l.lesson||!latest.wordItems.some(w=>w.id===current.id)){
      inventory=null;feedback='當課題庫已更新，請以目前的單字再答一次。';drawWords();return;
    }
    const ok=current.answers.includes(normal(field.value));
    fresh.lessons[l.lesson]={...map(fresh.lessons[l.lesson]),[current.id]:ok?'correct':'miss'};
    if(!store(fresh)){feedback=issue;drawWords();return;}
    feedback=ok?'正確。':'再練一次。題庫答案：'+current.answers.join('／');drawWords();
  };
  wrap.append(form);host.replaceChildren(wrap);field.focus({preventScroll:true});
}
function attachListeningForm(form,day,edition,first){
  form.dataset.courseP1Day=String(day);
  form.dataset.courseP1Owner=owner()||'';
  const slot=[day,edition,first].join(':'), data=load(), known=map(data.drafts[slot]);
  const fields=[...form.querySelectorAll('input[type="radio"]')];
  for(const f of fields)if(known[f.name]===f.value)f.checked=true;
  form.addEventListener('change',ev=>{
    const f=ev.target;if(!ready()||form.dataset.courseP1Owner!==(owner()||'')||!fields.includes(f)||!f.checked)return;
    const d=load();d.drafts[slot]={...map(d.drafts[slot]),[f.name]:f.value};store(d);
  });
}
window.banaCourseP1=Object.freeze({render,attachListeningForm,owner,ready});
window.addEventListener('bana-topik-cloud-auth',()=>{
  issue='';inventory=null;topik.accountChanged();
  if(by('tpBody')?.querySelector('[data-course-p1-textbook], [data-course-p1-day]'))window.banaTopik?.close?.(false);
  render();
});
window.addEventListener('storage',ev=>{
  if([scopedKey(),'banaSyncOwner','banaTopikTodayOwnerV1'].includes(ev.key)){inventory=null;render();}
});
window.addEventListener('focus',()=>{inventory=null;render();});
window.addEventListener('bana-fox-study-updated',render);
window.addEventListener('bana-weekly-dictation-updated',render);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){inventory=null;render();}});
// These original buttons remain visible for the existing route but cannot bypass the daily carry gate.
document.addEventListener('click',event=>{
  const control=event.target.closest('#tp17Daily [data-tp], #banaTopikToday [data-prep-home]');
  if(!control)return;
  const action=control.dataset.tp||control.dataset.prepHome;
  if(!['muse17-vocab','muse17-listen','muse17-read','muse17-read-again','tpdg-open','prep-words','skill'].includes(action))return;
  if(!ready())return;
  const p=model();
  if(!p.active||!p.blocked&&!p.review)return;
  event.preventDefault();event.stopImmediatePropagation();
  issue=p.review?'今天只安排複習與補進度。':'先完成每日清單上方的補進度與到期題。';render();
  const panel=by('tpMask')?by('banaCourseP1Station'):by('banaCourseP1Home');
  panel?.scrollIntoView({block:'start'});
},true);
const home=by('home');
if(home)new MutationObserver(()=>{if(home.classList.contains('active')){inventory=null;render();}})
  .observe(home,{attributes:true,attributeFilter:['class']});
render();
})();
