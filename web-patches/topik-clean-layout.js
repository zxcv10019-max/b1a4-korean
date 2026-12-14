// BANA_TOPIK_STUDY_LAYOUT_V1. Reuse the live controls rather than cloning
// their forms or creating a second copy of the learner's data.
const tpCleanExpanded=new Set();
function tpCleanPlace(node,host){
  if(node&&host&&node.parentElement!==host)host.append(node);
}
function tpCleanMake(id,label,note='',fold=true){
  let group=el(id);
  if(group)return group;
  group=document.createElement(fold?'details':'section');group.id=id;group.className='tp-clean-group';
  if(label){
    const heading=document.createElement(fold?'summary':'h3');
    heading.className='tp-clean-label';
    const title=document.createElement('b');title.textContent=label;heading.append(title);
    if(note){const hint=document.createElement('small');hint.textContent=note;heading.append(hint);}
    group.append(heading);
  }
  const content=document.createElement('div');content.className='tp-clean-content';group.append(content);
  if(fold){
    group.open=tpCleanExpanded.has(id);
    group.addEventListener('toggle',()=>{
      if(!group.isConnected)return;
      if(group.open)tpCleanExpanded.add(id);else tpCleanExpanded.delete(id);
    });
  }
  return group;
}
function tpCleanBody(group){return group.querySelector(':scope > .tp-clean-content');}
function tpCleanReveal(target,focus=true){
  if(!target)return;
  for(let n=target;n&&n.id!=='tpBody';n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
  if(!focus)return;
  const p=target.querySelector(':scope > summary')||target;
  p.tabIndex=-1;p.focus({preventScroll:true});
  p.scrollIntoView({block:'start'});
}
function tpCleanJump(root,label,find,invoke=false){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.addEventListener('click',()=>{
    const target=find();
    if(invoke&&typeof tpWhOpen==='function')tpWhOpen(button);
    else if(invoke)target?.click();else tpCleanReveal(target);
  });
  root.append(button);
}
function tpCleanGuide(){
  const body=el('tpBody'),plan=el('topik17Plan'),daily=el('tp17Daily'),prep=el('tpPrep2027');
  if(!body||!plan||!daily||!prep||plan.hidden||prepLevel()!==1||screen!=='home')return;
  const notebook=el('tpOfficialMistakes'),pocketHeading=el('tpDailyForestPocket');
  if(!pocketHeading)return;
  const stand=tpCleanMake('tpStudyStandaloneNotebook','', '',false);
  const mock=tpCleanMake('tpStudyMock','站內模考','短測、完整模考、閱讀加練',false);
  const pocket=tpCleanMake('tpStudyPocket','', '',false);
  const official=tpCleanMake('tpStudyOfficial','官方真題','每週一回、官網每日 5 題、公開歷屆題');
  const records=tpCleanMake('tpStudyRecords','成績與紀錄');
  const schedule=tpCleanMake('tpStudySchedule','週課表與隔週複習');
  const more=tpCleanMake('tpStudyMore','更多','同步、考期、規格與舊課程');
  let previous=daily;
  for(const part of [stand,mock,pocket,more]){
    if(previous.nextElementSibling!==part)previous.after(part);
    previous=part;
  }
  tpCleanPlace(notebook,tpCleanBody(stand));
  const short=el('tpSplitTitle')?.closest('.tp-split-practice');
  const desk=body.querySelector('.tp-forest-exam-desk');
  if(short&&tpCleanBody(mock).firstElementChild!==short)tpCleanBody(mock).prepend(short);
  tpCleanPlace(desk,tpCleanBody(mock));

  if(pocket.firstElementChild!==pocketHeading)pocket.prepend(pocketHeading);
  const pocketCaption=pocketHeading.querySelector(':scope > p');
  if(pocketCaption&&pocketCaption.textContent!=='找官方真題、看成績，或回顧課表。')
    pocketCaption.textContent='找官方真題、看成績，或回顧課表。';
  const tools=tpCleanBody(pocket);
  tpCleanPlace(official,tools);tpCleanPlace(records,tools);tpCleanPlace(schedule,tools);
  tpCleanPlace(el('tp17Sources'),tools);
  const warm=body.querySelector('[data-forest-pocket="warm"]');
  let warmFold=el('tpStudyWarmup');
  if(warm){
    warmFold=tpCleanMake('tpStudyWarmup','第 83 屆基準卷');
    tpCleanPlace(warmFold,tpCleanBody(official));tpCleanPlace(warm,tpCleanBody(warmFold));
  }else warmFold?.remove();
  tpCleanPlace(el('tpWeeklyPast'),tpCleanBody(official));

  const study=tpCleanBody(schedule);
  for(const n of [plan.querySelector('.tp17-kicker'),plan.querySelector('.tp17-sub'),
    plan.querySelector('.tp17-nav'),el('tp17WeekSummary'),el('tpbiCard'),el('tp17Whole')])tpCleanPlace(n,study);
  const out=tpCleanBody(records);
  if(!out.querySelector('.tp-clean-jumps')){
    const shortcuts=document.createElement('div');shortcuts.className='tp-clean-jumps';
    tpCleanJump(shortcuts,'記本週官方分數',()=>el('tpWeeklyPastRecord'));
    tpCleanJump(shortcuts,'看每週官方成績',()=>el('tpWeeklyPastHistory'));
    tpCleanJump(shortcuts,'單字練習紀錄',()=>el('tpTodaySync')?.querySelector('.tp-word-history-button'),true);
    out.append(shortcuts);
  }
  tpCleanPlace(el('tpPrepScoreForm')?.closest('details'),out);
  const history=body.querySelector(':scope > .tp-history');
  if(history){const headline=history.previousElementSibling;
    if(headline?.tagName==='H3'&&headline.textContent.includes('測驗紀錄'))tpCleanPlace(headline,out);
    tpCleanPlace(history,out);
  }
  const meta=tpCleanBody(more);
  for(const n of [el('tpTodaySync'),prep?.querySelector('.tp-prep-tabs'),...prep.querySelectorAll(':scope > .tp-prep-details'),
    body.querySelector(':scope > .tp-legacy-course'),body.querySelector(':scope > .tp-note'),body.querySelector(':scope > .tp-reset-day')])
    tpCleanPlace(n,meta);
  body.dataset.topikStudyLayout='1';
}
const tpCleanPriorHome=home;
home=function(){
  for(const part of el('tpBody')?.querySelectorAll('details.tp-clean-group')||[]){
    if(part.open)tpCleanExpanded.add(part.id);else tpCleanExpanded.delete(part.id);
  }
  const result=tpCleanPriorHome.apply(this,arguments);
  tpCleanGuide();
  return result;
};
const tpCleanPriorDaily=muse17DrawDaily;
muse17DrawDaily=function(){
  const daily=el('tp17Daily'),oldWarm=el('tpStudyWarmup')?.querySelector('[data-forest-pocket="warm"]');
  // Clear week-specific warm-up content with the original daily redraw.
  if(daily&&oldWarm)daily.append(oldWarm);
  const result=tpCleanPriorDaily.apply(this,arguments);
  tpCleanGuide();
  return result;
};
const tpCleanPriorRoute=prepRouteStart;
prepRouteStart=function(act,btn){
  const level=prepLevel();
  const result=tpCleanPriorRoute.apply(this,arguments);
  // TOPIK II has its own route and controls. Restore the untouched layout on
  // a level change rather than leaving either level's controls in a hidden plan.
  if(act==='prep-level'&&prepLevel()!==level)home();
  return result;
};
