// BANA_STORY_CALENDAR_1234 — read-only existing story and receipt evidence.
function calendarPair1234(w,scope){
 const row={ko:String(w?.ko??w?.term??'').normalize('NFC').trim(),zh:String(w?.zh??w?.definition??'').normalize('NFC').trim()};
 if(!row.ko||!row.zh||row.zh==='中文資料尚未同步')return '';
 const v=scope==='topik'?{term:displayKo(row),definition:row.zh}:reviewCanonical(row);
 return JSON.stringify([v.term,v.definition]);
}
function calendarPass1234(row){
 if(!Array.isArray(row.story?.questions)||!row.story.questions.length)return false;
 return (row.answerReceipts||[]).some(r=>Array.isArray(r.responses)&&r.responses.length===row.story.questions.length&&r.responses.every((a,i)=>Number.isInteger(a)&&a===row.story.questions[i].answer));
}
function calendarEvidence1234(rows){
 const days=new Map();
 for(const row of rows){
  if(!Number.isInteger(row.day)||!['daily','bubble','topik'].includes(row.scope)||row.phase&&row.phase!=='D1'||String(row.story?.title||'').startsWith('短考・'))continue;
  const track=row.scope==='topik'?'topik':'daily',day=days.get(row.day)||{daily:new Map(),topik:new Map()};
  const pairs=(row.rows||[]).map(w=>calendarPair1234(w,row.scope)).filter(Boolean).sort();
  if(!pairs.length)continue;
  const key=JSON.stringify(pairs),old=day[track].get(key)||{pairs,passed:false,started:false};
  old.passed||=calendarPass1234(row);old.started||=old.passed||!!row.completed||!!row.answerReceipts?.length;
  day[track].set(key,old);days.set(row.day,day);
 }
 return days;
}
function calendarEvidenceSummary1234(groups,expected){
 const entries=[...(groups||new Map()).values()],pass=new Set(entries.filter(x=>x.passed).flatMap(x=>x.pairs)),started=entries.some(x=>x.started);
 const known=new Set((expected||[]).filter(Boolean));
 return {saved:entries.length,passedGroups:entries.filter(x=>x.passed).length,started,complete:known.size>0&&[...known].every(k=>pass.has(k))};
}
// Cache only in-memory under the exact owner. No local or cloud write.
let calendarMemo1234=null;
function calendarSummary1234(startDay,endDay){
 const id=owner(),cache=libraryOwner(id)&&libraryCache?.id===id?libraryCache.archive:null;
 // A signed-out account must never display the previous account's saved activity.
 if(id!=='device'&&(root.banaDailyMustCloud?.uid?.()!==id||localStorage.getItem('banaSyncOwner')!==id))return {};
 const ks=[storage(id),reviewStorage(id),historyArchiveKey(id)],prefix=storage(id+'|makeup|');
 try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith(prefix))ks.push(k);}}catch{}
 const fp=ks.sort().map(k=>[k,localStorage.getItem(k)]);
 const same=calendarMemo1234?.id===id&&calendarMemo1234.archive===cache&&fp.length===calendarMemo1234.fp.length&&fp.every(([k,v],i)=>k===calendarMemo1234.fp[i][0]&&v===calendarMemo1234.fp[i][1]);
 if(!same){
  const hist=[...historyEntries(id,'daily'),...historyEntries(id,'topik')];
  const partial=new Map();
  for(const [k] of fp){if(!k.startsWith(prefix))continue;
   const match=/^(daily|topik|bubble)\|([0-9]+)$/.exec(decodeURIComponent(k.slice(prefix.length)));if(!match)continue;
   const scope=match[1],day=Number(match[2]),track=scope==='topik'?'topik':'daily';
   const state=load(makeupId(scope,day)),active=Object.values(state.batches||{}).flatMap(x=>x[track]||[]).some(b=>!b.demo&&Object.keys(b.answered?.D1||{}).length);
   if(active){const pair=partial.get(day)||{};pair[track]=true;partial.set(day,pair);}
  }
  calendarMemo1234={id,archive:cache,fp,groups:calendarEvidence1234(hist),state:load(id),partial};
 }
 const out={};
 for(let d=startDay;d<=endDay&&d<=today();d++){
  const groups=calendarMemo1234.groups.get(d),slot=calendarMemo1234.state.batches[d]||{};
  if(!groups&&!calendarMemo1234.partial.has(d)&&!Object.values(slot).some(x=>Array.isArray(x)&&x.some(b=>!b.demo)))continue;
  const trackStats={};
  for(const source of ['daily','topik']){
   const entries=groups?.[source],attempted=(slot[source]||[]).some(b=>!b.demo&&Object.keys(b.answered?.D1||{}).length>0);
   let assigned=[];
   // Fetch exact saved source only when there is a plausible complete track.
   if(entries&&[...entries.values()].some(x=>x.passed)){
    if(root.Bana2027Season.current(d)&&root.Bana2027UI?.ready?.())assigned=(root.Bana2027UI.cards(source,d)||[]).map(([ko,zh])=>({ko,zh}));
    else if(!root.Bana2027Season.current(d))assigned=getRows(source,d);
   }
   const summary=calendarEvidenceSummary1234(entries,assigned.map(w=>calendarPair1234(w,source)));
   summary.started||=attempted||Boolean(calendarMemo1234.partial.get(d)?.[source]);trackStats[source]=summary;
  }
  out[d]={...trackStats,status:trackStats.daily.complete&&trackStats.topik.complete?'passed':trackStats.daily.started||trackStats.topik.started?'growing':'unread'};
 }
 return out;
}
async function calendarMakeup1234(source,trigger,d){
 const id=owner();if(!Number.isInteger(d)||d>=today())return;
 const pending={id,source,trigger,stage:'calendar-makeup'};view=pending;
 const b=frame(iso(d)+'・補做單字故事','只讀同一天已保存的字表，不會重新排新字或覆寫舊答案。');
 b.append(tag('p','正在查核原題組…'));
 try{
  const data=await bulkSources(id,today());
  if(view!==pending||owner()!==id)return;
  const list=data.records.filter(r=>r.source===source&&r.day===d&&!r.error&&makeupRows(r.rows,r.scope).length);
  const exact=new Map();
  for(const r of list){const old=exact.get(r.scope);if(!old)exact.set(r.scope,r);else if(!old.conflict&&makeupSignature(old.rows)!==makeupSignature(r.rows))exact.set(r.scope,{conflict:true});}
  const body=frame(iso(d)+'・補做單字故事','接續原本題組；不計入今天的新字名額。');
  let found=0;
  for(const r of exact.values()){if(r.conflict)continue;found++;body.append(button(historyScopeName(r.scope)+'・補做故事',e=>void openMakeup(source,trigger,d,r.rows,r.scope),'bws-btn primary'));}
  if(!found)body.append(tag('p','當日沒有可核對的完整原字表，請從日曆中既有補做任務接續；沒有重新派字。'));
 }catch{if(view===pending)frame(iso(d)+'・補做故事','原題組尚未確認，沒有改動紀錄。');}
}
function calendarOpen1234(source,trigger,d){
 if(!Number.isInteger(d)||d>today()||!['daily','topik'].includes(source))return;
 const id=owner(),rows=visibleStoryRows1227(historyEntries(id,source)).filter(r=>r.day===d);
 if(rows.length){openStoryHistory(source,trigger,d,true);return;}
 const v={id,source,trigger,stage:'calendar-empty'};view=v;
 const body=frame(iso(d)+'・'+sourceLabel(source),'這天尚未保存可讀的故事，不會顯示其他日期的故事。');
 if(d===today()&&!root.Bana2027Season.vocabularyWeekend(d)&&!root.Bana2027Transition?.pause(d))body.append(button('開始今日故事',()=>void open(source,trigger),'bws-btn primary'));
 else if(d<today()&&!root.Bana2027Season.vocabularyWeekend(d))body.append(button('接續這天的補做故事',()=>void calendarMakeup1234(source,trigger,d),'bws-btn primary'));
}
