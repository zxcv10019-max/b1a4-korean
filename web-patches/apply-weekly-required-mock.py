from pathlib import Path
import sys

p = Path(sys.argv[1])
s = p.read_text()
if '// BANA_WEEKLY_OFFICIAL_REQUIRED_V1' in s:
    raise SystemExit
def replace(text, old, new):
    if text.count(old)!=1:
        raise SystemExit('weekly official mock patch anchor not unique: '+old[:90])
    return text.replace(old,new,1)
a=s.index('// BANA_TOPIK_WEEKLY_PAST_START')
b=s.index('// BANA_TOPIK_WEEKLY_PAST_END',a)
part=s[a:b]
part=replace(part,"const storage='bana_topik_weekly_past_v1';", """// BANA_WEEKLY_OFFICIAL_REQUIRED_V1
const storage='bana_topik_weekly_past_v1';
const examOwnerKey=storage+':owner';
const examUid=()=>window.banaWeeklyOfficialCloud?.uid()||null;
const examKey=owner=>owner?storage+':account:'+encodeURIComponent(owner):storage;
function readExam(key){
  try{const x=JSON.parse(localStorage.getItem(key)||'{}');return x&&Object.getPrototypeOf(x)===Object.prototype?x:{};}catch{return {};}
}
function saveExam(owner,map){
  const key=examKey(owner), value=JSON.stringify(map);
  if(localStorage.getItem(key)!==value)localStorage.setItem(key,value);
}
const examOwners=()=>['banaSyncOwner','banaTopikTodayOwnerV1','banaTopikPracticeOwnerV1'].map(k=>localStorage.getItem(k)).filter(Boolean);
const examCanSync=owner=>!!owner&&examOwners().every(id=>id===owner);
function ensureExamOwner(owner){
  if(!examCanSync(owner)||localStorage.getItem(examOwnerKey))return;
  saveExam(owner,mergeExam(readExam(examKey(owner)),readExam(storage)));
  localStorage.setItem(examOwnerKey,owner);
}""")
part=replace(part,"""  try{
    const value=JSON.parse(localStorage.getItem(storage)||'null');
    if(value && typeof value==='object' && !Array.isArray(value)) return value;
  }catch{}
  return {};""","""  const owner=examUid();
  try{ensureExamOwner(owner);}catch{}
  if(!owner&&(localStorage.getItem(examOwnerKey)||['banaSyncOwner','banaTopikTodayOwnerV1','banaTopikPracticeOwnerV1'].some(k=>localStorage.getItem(k))))return {};
  return readExam(examKey(owner));""")
part=replace(part,"  return {edition:row.edition,read:normalizeScore(row.read),listen:normalizeScore(row.listen),saved:Number(row.saved)||0};\n}","""  const ts=value=>Number.isSafeInteger(value)&&value>0&&value<=4102444800000?value:0;
  const saved=ts(row.saved),read=normalizeScore(row.read),listen=normalizeScore(row.listen);
  return {edition:row.edition,read,listen,saved,readAt:read===null?0:ts(row.readAt)||saved,listenAt:listen===null?0:ts(row.listenAt)||saved};
}
function mergeExam(a,b){
  const out={};
  const count=r=>Number(r.read!==null)+Number(r.listen!==null);
  for(let w=1;w<=17;w++){
    const x=getWeek(a,w), y=getWeek(b,w);
    if(!x||!y){if(x||y)out[w]=x||y;continue;}
    if(x.edition!==y.edition){
      // Never take a score from a different paper. Prefer the more complete attempt.
      out[w]=count(x)!==count(y)?count(x)>count(y)?x:y:x.saved!==y.saved?x.saved>y.saved?x:y:x.edition<y.edition?x:y;
      continue;
    }
    const record={edition:x.edition,read:null,listen:null,saved:Math.max(x.saved,y.saved),readAt:0,listenAt:0};
    for(const sec of ['read','listen']){
      const key=sec+'At', best=x[sec]===null?y:y[sec]===null?x:x[key]!==y[key]?x[key]>y[key]?x:y:x[sec]>=y[sec]?x:y;
      record[sec]=best[sec];record[key]=best[key];
    }
    out[w]=record;
  }
  return out;
}
let examTimer=0,examBusy=false,examAgain=false;
function queueExam(){clearTimeout(examTimer);examTimer=setTimeout(syncExam,450);}
async function syncExam(){
  const uid=examUid(),cloud=window.banaWeeklyOfficialCloud;
  if(!examCanSync(uid)||!cloud||navigator.onLine===false)return;
  if(examBusy){examAgain=true;return}
  examBusy=true;
  try{
    const result=await cloud.run(uid,()=>examUid()===uid&&examCanSync(uid),prior=>mergeExam(parsedState(),prior||{}));
    if(examUid()!==uid||!examCanSync(uid))return;
    const before=parsedState(),merged=mergeExam(before,result||{});
    saveExam(uid,merged);
    if(JSON.stringify(before)!==JSON.stringify(merged))refreshExamUI();
    if(JSON.stringify(merged)!==JSON.stringify(mergeExam({},result||{})))examAgain=true;
  }catch{}finally{examBusy=false;if(examAgain){examAgain=false;queueExam();}}
}
const mandatoryFrom=1; // Current study-plan week at rollout (12/12–12/18).
function weekFinish(w){return w===17?muse17Exam-1:muse17Period+7*w-1;}
function examRequirement(day=muse17Day()){
  if(day<muse17Period||day>muse17Exam)return null;
  const current=muse17Week(day),records=parsedState();
  for(let w=mandatoryFrom;w<=current;w++){
    const row=getWeek(records,w);
    if(row&&row.read!==null&&row.listen!==null)continue;
    return {week:w,end:weekFinish(w),state:day>weekFinish(w)?'overdue':w===current&&day===weekFinish(w)?'due':'pending',done:Number(row?.read!=null)+Number(row?.listen!=null)};
  }
  return {week:current,end:weekFinish(current),state:'complete',done:2};
}
function showExamTask(){
  const daily=el('tp17Daily'), body=el('tpBody'), task=prepLevel()===1&&screen==='home'?examRequirement():null;
  let card=el('tpRequiredWeeklyMock');
  if(!daily||!body||!task){card?.remove();return;}
  if(!card){
    card=document.createElement('section');card.id='tpRequiredWeeklyMock';card.className='tp-weekly-past';
    const title=document.createElement('b');title.textContent='🦊 每週必做｜TOPIK I 模擬考';
    const detail=document.createElement('p');detail.setAttribute('aria-live','polite');
    const action=document.createElement('button');action.type='button';action.textContent='查看模考';
    action.onclick=()=>{
      const active=examRequirement();if(!active)return;
      muse17SelectWeek(active.week);
      tpCleanReveal(el('tpWeeklyPast'));
    };
    card.append(title,detail,action);
  }
  card.dataset.state=task.state;
  card.querySelector('p').textContent=task.state==='complete'?'本週已完成 ✓｜聽力與閱讀都已記分':
    (task.state==='overdue'?'逾期要補考':task.state==='due'?'今天到期':'本週必做')+'｜第 '+task.week+' 週 · '+muse17Date(task.end)+' 截止 · '+task.done+'/2 科';
  if(daily.previousElementSibling!==card)daily.before(card);
}
function refreshExamUI(force=false){
  const panel=el('tpWeeklyPast');
  if(force||!panel?.querySelector('form:focus-within'))weeklyPastDraw(true);
  showExamTask();
}
for(const event of ['online','bana-topik-cloud-snapshot'])window.addEventListener(event,queueExam);
window.addEventListener('bana-topik-cloud-auth',()=>{refreshExamUI(true);queueExam();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){showExamTask();queueExam();}});
window.addEventListener('pageshow',queueExam);""")
part=replace(part,"  const label=isReview?","  const required=week>=mandatoryFrom&&week<=muse17Week()&&muse17Day()>=muse17Period;\n  const label=isReview?")
part=replace(part,"    '<div id=\"tpWeeklyPastStatus\" aria-live=\"polite\"><b>'+badge+'</b>'+","""    (required?'<p class="tp-weekly-past-meta">必做 · '+muse17Date(weekFinish(week))+' 截止 · 閱讀、聽力可分開考，兩科記分才完成。</p>':'')+
    '<div id="tpWeeklyPastStatus" aria-live="polite"><b>'+badge+'</b>'+""")
part=replace(part,"(older?'<button type=\"button\" id=\"tpWeeklyPastFillLegacy\">","(older&&!required?'<button type=\"button\" id=\"tpWeeklyPastFillLegacy\">")
part=replace(part,"""    const next={...parsedState(),[week]:updated};
    try{localStorage.setItem(storage,JSON.stringify(next));}""","""    const owner=examUid(), next=mergeExam(parsedState(),{[week]:updated});
    if(!owner&&(localStorage.getItem(examOwnerKey)||['banaSyncOwner','banaTopikTodayOwnerV1','banaTopikPracticeOwnerV1'].some(k=>localStorage.getItem(k)))){
      errTarget.textContent='請先登入，再儲存本週成績。';return;
    }
    try{saveExam(owner,next);}""")
part=replace(part,"    weeklyPastDraw(true,good);","    weeklyPastDraw(true,good);showExamTask();queueExam();")
part=replace(part,"        next[section]=score;","        if(next[section]!==score)next[section+'At']=next.saved;\n        next[section]=score;".replace("        next[section]=score;","        next[section]=score;")) if part.count("        next[section]=score;")==1 else part.replace("        next[section]=score;","        if(next[section]!==score)next[section+'At']=next.saved;\n        next[section]=score;")
part=replace(part,"  if(!force&&panel.dataset.week===String(week))return;","  if(!force&&panel.dataset.week===String(week)&&panel.dataset.owner===(examUid()||''))return;\n  panel.dataset.owner=examUid()||'';")
part=replace(part,"weeklyPastDraw();return result;","weeklyPastDraw();showExamTask();return result;")
s=s[:a]+part+s[b:]
s=replace(s,'// BANA_WEEKLY_DICTATION_TRANSPORT_START',"""// Weekly official mock scores are independent from dictation and ordinary quizzes.
window.banaWeeklyOfficialCloud={
  uid:()=>firebaseAuth.currentUser?.uid||null,
  async run(uid,active,merge){
    const allowed=()=>firebaseAuth.currentUser?.uid===uid&&active()&&
      ['banaSyncOwner','banaTopikTodayOwnerV1','banaTopikPracticeOwnerV1'].every(key=>{
        const owner=localStorage.getItem(key);return !owner||owner===uid;
      });
    if(!allowed())throw Error('auth');
    return firebaseDb.runTransaction(async tx=>{
      const ref=refs(uid),snap=await tx.get(ref);
      if(!allowed())throw Error('auth');
      if(!snap.exists)throw Error('unready');
      const field='_banaTopikWeeklyOfficialV1',before=snap.data()?.[field]||{};
      const next=merge(before);
      if(!allowed())throw Error('auth');
      if(JSON.stringify(before)!==JSON.stringify(next)) tx.set(ref,{[field]:next},{mergeFields:[field]});
      return next;
    });
  }
};
// BANA_WEEKLY_DICTATION_TRANSPORT_START""")
p.write_text(s)
