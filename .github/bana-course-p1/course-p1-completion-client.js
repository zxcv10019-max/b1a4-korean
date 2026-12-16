function courseClearListeningDraft(day,edition,first){
  const d=load(),key=[day,edition,first].join(':');
  if(Object.hasOwn(d.drafts,key)){delete d.drafts[key];store(d);}
}
const courseRetryKey=r=>p1Hash(JSON.stringify([r.resultId,r.id]));
function courseRetryPending(){
  if(!ready())return [];
  const d=load();if(d.start===null)return [];
  const solved={...map(d.sync.retries),...d.retries};
  const seen=new Set();
  return topik.retryRows(d.start,now()).filter(r=>{
    if(solved[courseRetryKey(r)]||seen.has(r.id))return false;
    seen.add(r.id);return true;
  });
}
function courseRetryVerified(id,resultId,picked){
  const d=load();
  if(d.start===null||!ready())return false;
  const hits=topik.retryRows(d.start,now()).filter(r=>r.id===id);
  if(!hits.some(r=>r.resultId===resultId&&r.answerIndex===picked))return false;
  for(const r of hits)if(r.answerIndex===picked)d.retries[courseRetryKey(r)]=Date.now();
  if(!store(d))return false;
  render();return true;
}
function courseEvidence(d,day,e){
  const pending=courseRetryPending(), currentGrammar=topik.grammarStatus(day,e.lesson.grammar?.id);
  const otherCore=e.dw.done&&e.tw.done;
  const recentlyResolved=Object.values({...map(d.sync.retries),...d.retries}).some(at=>Number.isSafeInteger(at)&&Math.floor((at+8*3600000)/MS)===day);
  const redoEligible=pending.length>0||e.localDue>0||e.due>0||e.redo||recentlyResolved||topik.reviewCount(day)>0;
  return {
    available:{word:true,grammar:!!currentGrammar||e.grammar,dialogue:e.dialogue,listen:true,read:true,
      redo:redoEligible},
    grammarPlan:currentGrammar,grammar:e.grammar||currentGrammar?.complete===true,
    wordDone:otherCore&&(!e.lesson.wordItems.length||e.vocab===e.lesson.wordItems.length),
    pending,redo:redoEligible&&pending.length===0&&e.localDue===0&&e.due===0,
    // Sprint weak checks use historic wrong items with known content, even if corrected in the core retry.
    weakRows:topik.retryRows(Math.max(d.start,day-14),day).filter(r=>r.section==='read').filter((r,i,a)=>a.findIndex(q=>q.id===r.id)===i).slice(0,8)
      .map(r=>({...r,id:r.id}))
  };
}
function courseSprintInputs(p){
  const d=load();
  // For distinct skills, accept the higher actual score, preserving the authoritative validated module proof.
  const latest={...map(d.sync.sprints?.[p.day]),...map(d.sprints[p.day])};
  return {day:stamp(p.day),eligible:p.coreDone===true,weakRows:p.e.weakRows||[],priorProof:{day:stamp(p.day),...latest}};
}
function courseReady(p){
  const coreDone=p.active&&!p.review&&!p.blocked&&!p.missing.length;
  p.coreDone=coreDone;
  const sprint=window.banaP1Sprint?.getStatus?.(courseSprintInputs(p));
  // Both offered, real primary skills are required for a streak. Missing media is not a passed skill.
  // A weak-set exercise is only required when there are verified questions available.
  p.sprintDone=coreDone&&sprint?.dictation===true&&sprint?.reading===true&&(!sprint.available?.weak||sprint.weak===true);
  p.sprintState=sprint||null;
  return p;
}
function courseSprintPanel(p){
  const panel=node('section');panel.dataset.courseP1Sprint='1';
  panel.append(node('h4','第二段 60 分鐘｜衝刺'));
  if(!p.coreDone){panel.append(node('p','完成今日實際可做的核心項目後，才會開啟聽寫、限時閱讀和弱點清零。'));return panel;}
  const sprint=window.banaP1Sprint;
  if(!sprint){panel.append(node('p','這個本機預覽尚未接上實際衝刺測驗，不會計入連續完成。'));return panel;}
  panel.append(btn('開衝刺任務','sprint',()=>{
    if(!courseReady(model()).coreDone)return;
    const prior=panel.querySelector('[data-course-p1-sprint-pane]');if(prior){prior.hidden=!prior.hidden;return;}
    const area=node('div');area.dataset.courseP1SprintPane='1';area.dataset.day=String(p.day);area.dataset.owner=owner()||'';panel.append(area);
    const captured=owner();
    sprint.render(area,{...courseSprintInputs(p),onBack:()=>{area.remove();render();},onProof:proof=>{
      if(captured!==owner()||!ready()||proof?.day!==stamp(now())||proof?.day!==stamp(p.day))return;
      const state=courseReady(model());if(!state.coreDone)return;
      const d=load(), skills=['dictation','reading','weak'];
      const safe={...map(d.sprints[p.day])};
      for(const k of skills)if(proof[k])safe[k]=proof[k];
      // The wire sanitizer removes any own/non-proof fields; no individual answer is sent.
      d.sprints[p.day]=safe;
      if(!store(d))return;
      const updated=courseReady(model()),after=load();
      if(updated.checked&&updated.coreDone&&updated.sprintDone&&!courseStamped(after,updated.day)){
        after.stamps[updated.day]=Date.now();store(after);
      }
      // Do not destroy the active embedded sprint UI; update only the enclosing check-in controls.
      for(const id of ['banaCourseP1Home','banaCourseP1Station']){
        const check=by(id)?.querySelector('[data-course-p1-action=check-in]');
        if(check)courseCheckSet(check,courseReady(model()));
      }
    }});
  }));
  if(p.sprintDone)panel.append(node('p','本日可做的衝刺任務已完成。'));
  else panel.append(node('p','只計真實完成的項目。沒有題庫或播放支援的項目會顯示未開放，不會勾選。'));
  return panel;
}

function courseStreak(p){
  const d=load(),counters={...map(d.sync.stamps),...d.stamps};
  let streak=0;
  for(let date=p.day-(p.checked&&p.coreDone&&p.sprintDone&&courseStamped(d,p.day)?0:1);date>=d.start;date--){
    if(reviewDay(date))continue;
    if(!Number.isSafeInteger(counters[date]))break;
    const prior={...map(d.sync.sprints?.[date]),...map(d.sprints[date]),day:stamp(date)};
    const proof=window.banaP1Sprint?.getStatus?.({day:stamp(date),eligible:true,weakRows:[],priorProof:prior});
    if(!proof?.dictation||!proof.reading)break;
    streak++;
  }
  return streak;
}
function courseForest(){
  if(!ready())return null;
  const p=courseReady(model());
  if(!p.active)return null;
  return {streak:courseStreak(p),state:{...p.state,wrong:p.e.available?.redo===true&&p.state.redo===true}};
}

function courseCheckAt(d,day){
  return d.checkins[day]||d.sync.checkins?.[day]||d.stamps[day]||d.sync.stamps?.[day]||0;
}
function courseStamped(d,day){return !!(d.stamps[day]||d.sync.stamps?.[day]);}
function courseCheckSet(control,p){
  const counted=!!(p.checked&&p.coreDone&&p.sprintDone&&courseStamped(load(),p.day));
  control.textContent=p.checked?(counted?'今日已打卡・已計入連續':'核心已打卡・衝刺未完成，連續待計'):'今日核心打卡';
  control.disabled=p.checked||!p.coreDone;
}
function courseCheckIn(){
  const p=courseReady(model());
  if(!p.active||p.review||!p.coreDone)return;
  const d=load(),recorded=courseCheckAt(d,p.day);
  if(!recorded)d.checkins[p.day]=Date.now();
  if(p.sprintDone&&!courseStamped(d,p.day))d.stamps[p.day]=Date.now();
  if(!recorded||p.sprintDone)store(d);
  render();
}
