/* 1156 staging audit reader. No network, DOM, storage mutation, migration or activation. */
(function(g){
'use strict';
const E=new TextEncoder(),D=new TextDecoder('utf-8',{fatal:true}),M=86400000,TW=28800000;
const own=(a,b)=>Object.hasOwn(a||{},b), plain=x=>x&&Object.getPrototypeOf(x)===Object.prototype;
const list=x=>Array.isArray(x)?x:[], obj=x=>plain(x)?x:{}, key=x=>typeof x==='string'&&x.length>0&&x.length<=300;
const ws=x=>key(x)&&/^[가-힣 ]+$/u.test(x)&&x.trim()===x;
const stamp=x=>Number.isSafeInteger(x)&&x>=946684800000&&x<=8640000000000000;
const day=x=>{
 if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x))return null;
 const t=Date.parse(x+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===x?x:null;
};
const dn=x=>/^[0-9]{5}$/.test(String(x))&&Number(x)>=19000&&Number(x)<=50000?new Date(Number(x)*M).toISOString().slice(0,10):null;
const tw=x=>stamp(x)&&x+TW<=8640000000000000?new Date(x+TW).toISOString().slice(0,10):null;
const uidOK=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const qid=x=>typeof x==='string'&&(/^(?:read|listen)\d{1,2}$/.test(x)||/^readStation(?:0[1-9]|10)$/.test(x)||/^listen(?:10[1-9]|11[0-9]|120|13[1-5]|16[1-5]|19[1-5])$/.test(x));
const aid=x=>typeof x==='string'&&/^tp_\d{10,13}(?:-[a-z0-9]{1,20}){0,3}$/.test(x);
const side=x=>['read','listen'].includes(x);
const modes=new Set(['full','read','short','wrong','short-read','short-listen','prep-read','prep-listen','muse17-read','muse17-listen','muse17-check']);
const ownerKeys=['banaSyncOwner','banaTopikTodayOwnerV1','banaTopikPracticeOwnerV1','banaDailyMustLegacyOwnerV1','banaFoxProgressOwnerV1','bana_topik_weekly_past_v1:owner'];
const exact=(array,n,check=key)=>Array.isArray(array)&&array.length===n&&new Set(array).size===n&&array.every(check);
const ordered=x=>[...new Set(list(x))].sort();
const dateMap=x=>Object.entries(obj(x)).filter(([k])=>day(k));
const keyMap=x=>Object.entries(obj(x)).filter(([k])=>dn(k));
const knownPassthrough=['_banaCourseP1V1','_banaTopikWeeklyOfficialV1','_banaWeeklyDictationV1','_banaWeeklyDaily150V1','_banaFoxPassedWordsV1'];
const localPass=['bana_course_p1_plan_v1','bana_weekly_dictation_v1','bana_weekly_daily150_v1','bana_topik_weekly_past_v1'];
const lanes=['topik-submissions','topik-words','topik-local-attempts','topik-grammar','topik-flags-only','topik-isolated-notes','daily-core','daily-bubble','daily-check15-45','daily-check60','daily-repeat-wrong','official-review-attempts','official-review-answers','official-review-notes','official-review-annotations','official-scoped-vocabulary','official-legacy-isolated','opaque-practice'];
function c(x){
 if(x===null||typeof x==='string'||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x))return Object.is(x,-0)?'-0':JSON.stringify(x);
 if(Array.isArray(x))return '['+x.map(c).join(',')+']';
 if(!plain(x))throw Error('opaque-shape');
 return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+c(x[k])).join(',')+'}';
}
function parsed(v,max){
 if(typeof v!=='string'||!v.length||E.encode(v).byteLength>max)throw Error('format');
 const x=JSON.parse(v);if(!plain(x))throw Error('format');return x;
}
async function unzip(v,maxExpanded,maxEncoded){
 if(typeof v!=='string'||!v.length||v.length>maxEncoded||!g.DecompressionStream)throw Error('format');
 const bytes=Uint8Array.from(atob(v),ch=>ch.charCodeAt(0));
 const r=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 const cs=[];let n=0;
 try{
  for(;;){const q=await r.read();if(q.done)break;n+=q.value.byteLength;if(n>maxExpanded)throw Error('expanded-budget');cs.push(q.value);}
  return parsed(D.decode(await new Blob(cs).arrayBuffer()),maxExpanded);
 }finally{r.cancel().catch(()=>{});}
}
function source(role){
 return {role, lanes:new Map(lanes.map(x=>[x,new Map()])),issues:{},daily:new Map(),topikProof:[],journal:'not-present',scope:'observed'};
}
function issue(s,name){s.issues[name]=(s.issues[name]||0)+1;}
function put(s,l,id,data){
 try{
  const keyed=c(id),hash=c(data),lane=s.lanes.get(l),prior=lane.get(keyed)||new Set();
  prior.add(hash);lane.set(keyed,prior);
 }catch{issue(s,'unrepresentable-record');}
}
function evidence(s,day,k,row){
 if(!s.daily.has(day))s.daily.set(day,{});
 const bucket=s.daily.get(day);
 (bucket[k]||=[]).push(row);
}
function cleanAnswers(ids,a){
 if(!Array.isArray(a)||a.length>ids.length)return null;
 const found=new Set();
 for(const item of a){
  if(!Array.isArray(item)||item.length!==3||!ids.includes(item[0])||found.has(item[0])||typeof item[1]!=='boolean'||!stamp(item[2]))return null;
  found.add(item[0]);
 }
 return [...a].sort((x,y)=>ids.indexOf(x[0])-ids.indexOf(y[0]));
}
function checkRun(r,n,pool){
 if(!plain(r)||!Number.isSafeInteger(r.round)||r.round<1||!exact(r.ids,n,ws)||r.ids.some(x=>!pool.includes(x)))return null;
 const answers=cleanAnswers(r.ids,r.answers);return answers?{round:r.round,ids:r.ids,answers}:null;
}
function checkedCycle(r,d,n){
 if(!plain(r)||!exact(r.days,3,x=>!!day(x))||r.days[0]<'2026-12-13'||r.days.at(-1)!==d||r.days.some((x,i)=>i&&x<=r.days[i-1])||
  !Array.isArray(r.rows)||r.rows.length<n||r.rows.length>90)return null;
 const wo=new Set(),zh=new Set();
 for(const item of r.rows){
  if(!Array.isArray(item)||item.length!==2||!ws(item[0])||!key(item[1])||wo.has(item[0])||zh.has(item[1]))return null;
  wo.add(item[0]);zh.add(item[1]);
 }
 const run=checkRun(r.run,n,[...wo]);return run?{days:r.days,rows:r.rows,run}:null;
}
function dailyCheck(s,k,d,baseIds,raw,matched){
 const n=k==='check15'?15:k==='check45'?45:60;
 const item=n===15?checkRun(raw,n,baseIds):checkedCycle(raw,d,n);
 if(!item){issue(s,'invalid-'+k);return;}
 const run=n===15?item:item.run;
 const correct=run.answers.filter(x=>x[1]).length, wrong=run.answers.length-correct;
 const last=run.answers.length?tw(Math.max(...run.answers.map(x=>x[2]))):null;
 // Exact ordered 30-word deck ties the split cloud sidecar to an observed daily row.
 // Keep any orphan as evidence with no daily pass.
 const id=[k,d,baseIds,run.round,run.ids,...(n===15?[]:[item.days,item.rows])];
 put(s,n===60?'daily-check60':'daily-check15-45',id,{answers:run.answers,attached:matched});
 evidence(s,d,k,{matched,n,round:run.round,answered:run.answers.length,correct,wrong,last,runKey:c(id),proofKey:c([id,matched,run.answers])});
 if(!matched)issue(s,'orphan-'+k);
}
function dayRow(s,d,row,k){
 const n=k==='core'?30:10;if(!plain(row)||!exact(row.ids,n,ws)){issue(s,'invalid-daily-'+k);return null;}
 const passed=list(row.passed),rec=list(row.recognition);
 if(!passed.every(x=>row.ids.includes(x))||new Set(passed).size!==passed.length||
    !rec.every(x=>row.ids.includes(x))||new Set(rec).size!==rec.length){issue(s,'invalid-daily-'+k);return null;}
 const canonical={passed:ordered(passed),recognition:ordered(rec)};
 if(k==='core'){
  canonical.missed=ordered(row.missed);canonical.redo=list(row.redo);
  canonical.started=list(row.started);canonical.queues=list(row.queues);canonical.custom=obj(row.custom);
 }else{canonical.started=row.started===true;canonical.queue=list(row.queue);}
 put(s,k==='core'?'daily-core':'daily-bubble',[d,row.ids],canonical);
 evidence(s,d,k,{deckKey:c(row.ids),dictated:passed.length,recognition:rec.length,total:n});
 return row.ids;
}
function badRows(s,items){
 for(const x of list(items)){
  if(!Array.isArray(x)||x.length!==4||!ws(x[0])||!key(x[1])||!Array.isArray(x[2])||x[2].length>3){issue(s,'invalid-repeat-wrong');continue;}
  for(const p of x[2]){
   if(!Array.isArray(p)||p.length!==3||!day(p[0])||!Number.isSafeInteger(p[1])||p[1]<1||!stamp(p[2])){issue(s,'invalid-repeat-wrong');continue;}
   put(s,'daily-repeat-wrong',[x[0],p[0],p[1]],{at:p[2],reviewed:stamp(x[3])?x[3]:0});
  }
 }
}
function dailyLocal(s,p){
 for(const [d,row] of dateMap(p.days)){
  if(!Array.isArray(row?.ids)){issue(s,'invalid-daily-core');continue;}
  for(const r of [row,...list(p.dailyMustAlternates?.[d])]){
   const ids=dayRow(s,d,r,'core');if(!ids)continue;
   for(const k of ['check15','check45','check60'])if(own(r,k))dailyCheck(s,k,d,ids,r[k],true);
  }
 }
 for(const [d,row] of dateMap(p.bubbleDays))dayRow(s,d,row,'bubble');
 badRows(s,p.check60Wrong);
}
function exam(s,r,done){
 if(!plain(r)||!aid(r.id)||!modes.has(r.mode)||!side(r.section)||!stamp(r.started)||!Array.isArray(r.ids)||r.ids.length<1||r.ids.length>70||
    new Set(r.ids).size!==r.ids.length||!r.ids.every(qid)||!Number.isInteger(r.pos)||r.pos<0||r.pos>=r.ids.length||!stamp(r.deadline)||
    done&&(!stamp(r.finished)||r.finished<r.started)){
  issue(s,done?'unsupported-submission':'unsupported-paused-attempt');return;
 }
 if(!plain(r.answers)||Object.entries(r.answers).some(([k,v])=>!r.ids.includes(k)||!Number.isInteger(v)||v<0||v>3)){
  issue(s,done?'invalid-submission-answers':'invalid-paused-answers');return;
 }
 const tag=done?'topik-submissions':'topik-local-attempts';
 const core={mode:r.mode,section:r.section,started:r.started,ids:r.ids,answers:r.answers,...(done?{finished:r.finished}:{}),
  ...(plain(r.banaUnderstandingV1)?{understanding:r.banaUnderstandingV1}:{})};
 put(s,tag,[r.id],core);
 if(done){
  const matching=r.ids.every(x=>x.startsWith(r.section)), choiceCount=Object.keys(r.answers).length;
  s.topikProof.push({id:r.id,day:tw(r.finished),section:matching?r.section:null,answers:choiceCount,total:r.ids.length,
   fullyAnswered:choiceCount===r.ids.length,comparison:c(core),scope:matching?'single-section':'mixed-sections'});
 }
}
function history(s,p){
 if(own(p,'history')&&!Array.isArray(p.history)){issue(s,'invalid-history');return;}
 for(const r of list(p.history))exam(s,r,true);
 for(const side of ['read','listen']){
  const paused=p.split?.paused?.[side];
  for(const r of Array.isArray(paused)?paused:paused?[paused]:[])exam(s,r.attempt,false);
 }
}
function topikMeta(s,p){
 for(const [d,v] of keyMap(p.grammar)){
  for(const [topic,rec] of Object.entries(obj(v)))if(/^[a-z][a-z-]{0,40}$/.test(topic)&&plain(rec))put(s,'topik-grammar',[dn(d),topic],rec);
 }
 for(const [d,v] of keyMap(p.flags)){
  for(const k of ['read','listen','personalGrammar'])if(own(v,k)){
   const x=v[k],on=plain(x)?x.on:x;
   if(typeof on==='boolean')put(s,'topik-flags-only',[dn(d),k],{on});
  }
 }
}
function wordMeta(s,w,d,fallback=false){
 if(!plain(w)||!d){issue(s,'invalid-topik-words');return;}
 const fromCloud=!fallback;
 const rows=fromCloud?w.rows:w.topikSyncRowsV1,ids=fromCloud?list(rows).map(x=>x?.[0]):w.keys;
 if(fromCloud&&w.v!==1||!Array.isArray(ids)||ids.length<1||ids.length>30||!exact(ids,ids.length,key)){issue(s,'invalid-topik-words');return;}
 if(!Array.isArray(rows)||rows.length!==ids.length||rows.some((x,i)=>!Array.isArray(x)||x.length!==2||x[0]!==ids[i]||!key(x[1]))){
  issue(s,'topik-word-meanings-unverified');return;
 }
 const scores=fallback?w.passesByMode:w,redo=fallback?w.dictationRetestV1:w;
 const r=fallback?scores?.recognition??w.passed??[]:scores.recognition??[];
 const dict=scores?.dictation??[];
 const selected=[r,dict,w.missed??[],redo?.seen??[],redo?.wrong??[],redo?.retrySeen??[]];
 if(selected.some(x=>!Array.isArray(x)||x.some(k=>!ids.includes(k)))){issue(s,'invalid-topik-word-progress');return;}
 const [recognition,dictation,missed,seen,wrong,retrySeen]=selected.map(ordered);
 put(s,'topik-words',[d,rows],{recognition,dictation,missed,seen:ordered([...seen,...dictation,...wrong]),wrong,retrySeen});
}
const reviewEditions=new Set([35,36,37,41,47,52,60,64,83,91,96,102]);
const reviewId=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9-]{5,79}$/.test(x);
const reviewTime=x=>Number.isSafeInteger(x)&&x>=1700000000000&&x<4102444800000;
const reviewNumber=(section,n)=>Number.isInteger(n)&&(section==='read'?n>=31&&n<=70:section==='listen'&&n>=1&&n<=30);
const reviewChoice=x=>[1,2,3,4].includes(x);
const reviewScore=x=>x===null||Number.isInteger(x)&&x>=0&&x<=100;
const annotationParts=['prompt','choice1','choice2','choice3','choice4'];
const noteText=(x,n)=>typeof x==='string'&&x.length<=n?x.normalize('NFC'):null;
function noteField(x,limit){
 if(!plain(x)||!(x.at===0||reviewTime(x.at)))return null;
 const text=noteText(x.text,limit);
 if(text===null||x.at===0&&text||x.marks!==undefined&&!Array.isArray(x.marks))return null;
 return {text,marks:x.marks||[],at:x.at};
}
function keyedOfficial(s,reviews,annotations,legacy){
 const tally={reviews:0,annotations:0,reviewAnswers:{correct:0,wrong:0,unanswered:0},legacy:0};
 for(const [id,p] of Object.entries(obj(reviews))){
  if(!reviewId(id)||p?.id!==id||p?.format!=='bana-topik-official-review-v1'||!reviewEditions.has(p.edition)||
   !side(p.side)||!day(p.date)||!reviewScore(p.score)||!reviewTime(p.updated)||!Array.isArray(p.items)||!p.items.length||
   p.items.length>(p.side==='read'?40:30)||new Set(p.items.map(x=>x?.q)).size!==p.items.length||
   p.items.some(x=>!reviewNumber(p.side,x?.q)||!reviewChoice(x.right)||!(x.mine===null||reviewChoice(x.mine)))){
   issue(s,'official-review-unknown-held');continue;
  }
  const anchor=[id,p.edition,p.side],m=p.metadata;
  if(m!=null&&!(plain(m)&&day(m.date)&&reviewTime(m.at)&&reviewScore(m.score)))issue(s,'official-review-meta-held');
  const validMeta=plain(m)&&day(m.date)&&reviewTime(m.at)&&reviewScore(m.score)?m:null;
  put(s,'official-review-attempts',anchor,{date:validMeta?.date??p.date,score:validMeta?validMeta.score:p.score,complete:p.complete===true});
  tally.reviews++;
  for(const it of p.items){
   const result=it.mine===null?'unanswered':it.mine===it.right?'correct':'wrong';
   tally.reviewAnswers[result]++;
   put(s,'official-review-answers',[...anchor,it.q],{mine:it.mine,right:it.right,result});
  }
  for(const [n,v] of Object.entries(obj(p.notes))){
   const q=Number(n), text=noteText(v?.text,600);
   if(!/^[1-9][0-9]?$/.test(n)||!p.items.some(i=>i.q===q)||text===null||!reviewTime(v?.at)){issue(s,'official-review-note-held');continue;}
   const vocabulary=noteField(v.fields?.vocabulary,6000),extra=noteField(v.fields?.extra,600);
   if(v.fields!==undefined&&(!vocabulary||!extra||Math.max(vocabulary.at,extra.at)!==v.at)){issue(s,'official-rich-note-held');continue;}
   put(s,'official-review-notes',[...anchor,q],{at:v.at,text,fields:vocabulary&&extra?{vocabulary,extra}:null});
  }
 }
 for(const [k,fields] of Object.entries(obj(annotations))){
  const vocabulary=/^pack:scoped-vocab-v1-[0-9a-f]{32}:1$/.test(k);
  const pack=/^pack:([a-z0-9][a-z0-9-]{5,79}):([1-9][0-9]?)$/.exec(k), direct=/^([0-9]{2,3}):(read|listen):([1-9][0-9]?)$/.exec(k);
  if(!plain(fields)||!(pack&&Number(pack[2])<=70||direct&&reviewEditions.has(Number(direct[1]))&&reviewNumber(direct[2],Number(direct[3])))){
   issue(s,'official-annotation-unknown-held');continue;
  }
  for(const part of annotationParts)if(own(fields,part)){
   const typed=noteField(fields[part],600);
   if(!typed?.at){issue(s,'official-annotation-part-held');continue;}
   tally.annotations++;
   put(s,vocabulary?'official-scoped-vocabulary':'official-review-annotations',[k,part],typed);
  }
 }
 // This older browser collection has no item-level account binding. Keep a held
 // local-only row; never treat matching edition/section/Q as the same attempt.
 for(const [k,v] of Object.entries(obj(legacy))){
  const a=/^([0-9]{2,3}):(read|listen):([1-9][0-9]?)$/.exec(k);
  if(!a||!reviewEditions.has(Number(a[1]))||!reviewNumber(a[2],Number(a[3]))||!plain(v)){issue(s,'official-legacy-unknown-held');continue;}
  tally.legacy++;put(s,'official-legacy-isolated',[s.role,k],v);
 }
 if(reviews||annotations||legacy)s.officialCounts=tally;
 if(reviews||annotations||legacy)issue(s,'official-review-isolated-not-merged');
}
async function cloudDecode(s,doc){
 const fields=doc?.fields??doc??{}, fetch=k=>{
  if(!own(fields,k)||fields[k]==null)return null;
  const v=fields[k];return plain(v)&&typeof v.stringValue==='string'&&Object.keys(v).length===1?v.stringValue:v;
 };
 const read=(k,kind,limit)=>{try{const raw=fetch(k);return raw==null?null:parsed(raw,limit);}catch{issue(s,kind);return null;}};
 const packed=async(k,code,limit,max)=>{const raw=fetch(k);if(raw==null)return null;
  try{return await unzip(raw,limit,max);}catch{issue(s,code);return null;}};
 const compact=await packed('_banaTopikCompactV2','invalid-topik-compact',520000,700000);
 const variants=[];
 if(compact){
  if(compact.v!==2||![compact.words,compact.practice].every(x=>x===null||typeof x==='string'))issue(s,'invalid-topik-compact');
  else{
   try{if(compact.practice!==null)variants.push(['practice',parsed(compact.practice,420000)]);}catch{issue(s,'invalid-topik-compact-practice');}
   try{if(compact.words!==null)variants.push(['words',parsed(compact.words,30000)]);}catch{issue(s,'invalid-topik-compact-words');}
  }
 }
 const practice=read('_banaTopikPracticeV1','invalid-topik-practice',420000),words=read('_banaTopikTodayWordsV1','invalid-topik-today',30000);
 if(practice)variants.push(['practice',practice]);if(words)variants.push(['words',words]);
 for(const [kind,p] of variants){
  if(p.v!==1){issue(s,'unknown-topik-version');continue;}
  if(kind==='practice'){history(s,p);topikMeta(s,p);}else wordMeta(s,p,dn(p.day));
 }
 try{
  const wire=fetch('_banaTopikWordHistoryV1');
  if(wire!==null){const p=typeof wire==='string'&&wire.startsWith('{')?parsed(wire,325000):await unzip(wire,2400000,325000);
   if(p.v!==1||!Array.isArray(p.rows)||p.rows.length>28)throw Error('invalid');
   for(const r of p.rows)wordMeta(s,r,dn(r?.day));
  }
 }catch{issue(s,'invalid-topik-word-history');}
 const [base,bubbles,c15,c60,wr,miss,...official]=await Promise.all([
  ['_banaDailyMustProgressV1','invalid-daily-core-wire'],['_banaDailyMustBubbleV1','invalid-bubble-wire'],
  ['_banaDailyMustCheck15V1','invalid-check15-wire'],['_banaDailyMustCheck60V1','invalid-check60-wire'],
  ['_banaDailyMustCheck60WrongV1','invalid-check60-wrong-wire'],['_banaDailyMustCheckMissesV1','invalid-check-misses-wire'],
  ['_banaTopikOfficialReviewV1','invalid-official-review-wire'],['_banaTopikOfficialAnnotationsV1','invalid-official-annotations-wire']
 ].map(([k,reason])=>packed(k,reason,2400000,920000)));
 const bases=new Map();
 for(const [d,rows] of dateMap(base?.days)){
  if(!Array.isArray(rows)){issue(s,'invalid-daily-core-day');continue;}
  for(const row of rows){
   const ids=dayRow(s,d,row,'core');if(!ids)continue;
   (bases.get(d)||bases.set(d,new Set()).get(d)).add(c(ids));
   for(const k of ['check15','check45','check60'])if(own(row,k))dailyCheck(s,k,d,ids,row[k],true);
  }
 }
 for(const [kind,pack] of [['small',c15],['large',c60]]){
  for(const [d,rows] of dateMap(pack)){
   if(!Array.isArray(rows)){issue(s,'invalid-quiz-sidecar-day');continue;}
   for(const r of rows){
    if(!exact(r?.ids,30,ws)){issue(s,'invalid-quiz-sidecar-deck');continue;}
    const matched=bases.get(d)?.has(c(r.ids))===true;
    const expected=kind==='large'?['check60']:['check15','check45'];
    if(!expected.some(k=>own(r,k))){issue(s,'invalid-quiz-sidecar-shape');continue;}
    for(const k of expected)if(own(r,k))dailyCheck(s,k,d,r.ids,r[k],matched);
   }
  }
 }
 for(const [d,row] of dateMap(bubbles))dayRow(s,d,row,'bubble');
 badRows(s,wr?.rows);
 if(miss)for(const [d,rows] of dateMap(miss))for(const r of list(rows)){
  if(exact(r?.ids,30,ws)&&Array.isArray(r.check15Mistakes))put(s,'daily-check15-45',['mistakes',d,r.ids],ordered(r.check15Mistakes));
  else issue(s,'invalid-short-mistake-archive');
 }
 keyedOfficial(s,official[0],official[1],null);
 for(const k of knownPassthrough)if(fetch(k)!==null)issue(s,'other-opaque-cloud-packet');
}
function localDecode(s,entries,uid,isolated){
 if(!(entries instanceof Map))throw Error('entries-map-required');
 if(ownerKeys.some(k=>entries.has(k)&&entries.get(k)!==''&&entries.get(k)!==uid)){issue(s,'foreign-owner-hold');s.scope='owner-hold';return;}
 s.scope=ownerKeys.some(k=>entries.get(k)===uid)?'owner-marker-confirmed':'archive-owner-only';
 function get(k){
  if(!entries.has(k))return null;
  try{return parsed(entries.get(k),8000000);}catch{issue(s,'bad-local-json');return null;}
 }
 const j=get('banaSyncJournal:'+uid);
 s.journal=!entries.has('banaSyncJournal:'+uid)?'not-present':typeof j?.pending!=='boolean'?'unreadable':j.pending?'pending':'no-pending-flag';
 const mock=get('bana_topik_i_mock_v1'),muse=get('bana_topik_april_17week_v1');
 if(mock){history(s,{history:mock.history,split:mock.shortPractice});if(mock.attempt)exam(s,mock.attempt,false);}
 // A reset/hold is not permission to deduplicate or silently restore cloud evidence.
 const resets=get('banaTopikPracticeLocalResetV1'),holds=get('banaTopikPracticeKeepLocalWordsV1');
 if(Object.keys(resets||{}).length||Object.keys(holds||{}).length)issue(s,'local-reset-or-keep-local-hold');
 if(muse)for(const [d,w] of keyMap(muse.wordDays))wordMeta(s,w,dn(d),true);
 topikMeta(s,{grammar:get('bana_topik_daily_grammar_v1'),flags:{...obj(muse?.days),...obj(get('banaTopikPracticeChecksV1'))}});
 const base='bana_daily_word_pocket_v1', scoped=base+':'+encodeURIComponent(uid);
 if(entries.has(scoped)){const p=get(scoped);if(p)dailyLocal(s,p);}
 else if(entries.has(base)){
  if(s.scope==='owner-marker-confirmed'){const p=get(base);if(p)dailyLocal(s,p);issue(s,'legacy-unscoped-daily-context');}
  else issue(s,'unclaimed-legacy-daily-hold');
 }
 if(entries.has(scoped)&&entries.has(base))issue(s,'older-unscoped-daily-preserved-separately');
 const getOwnerBucket=k=>{
  const p=get(k);if(!p)return null;
  const bucket='account:'+uid;
  if(!own(p,bucket)){
   if(Object.keys(p).length)issue(s,'official-local-unscoped-held');
   return null;
  }
  if(!plain(p[bucket])){issue(s,'official-local-invalid-bucket-held');return null;}
  return p[bucket];
 };
 keyedOfficial(s,getOwnerBucket('bana_topik_official_packs_v1'),getOwnerBucket('bana_topik_official_annotations_v1'),get('bana_topik_official_mistakes_v1'));
 for(const k of localPass)if(entries.has(k)||entries.has(k+':'+encodeURIComponent(uid)))issue(s,'other-local-lane-isolated');
 s.isolatedEntries=list(isolated).length;
}
function stats(d,x,k,byAnswerDay=false){
 const list=x.daily.get(d)?.[k]||[];
 if(k==='core'||k==='bubble'){
  const states=new Set(list.map(l=>l.dictated===l.total?'complete':'incomplete'));
  return {state:states.size>1?'multiple-variants':states.values().next().value||'not-observed',variants:new Set(list.map(l=>l.deckKey)).size,
   proofRows:list.length,dictatedRange:list.length?[Math.min(...list.map(x=>x.dictated)),Math.max(...list.map(x=>x.dictated))]:null,
   recognitionRange:list.length?[Math.min(...list.map(x=>x.recognition)),Math.max(...list.map(x=>x.recognition))]:null};
 }
 let all=list;
 if(byAnswerDay)all=[...x.daily.values()].flatMap(p=>p[k]||[]).filter(p=>p.last===d);
 all=[...new Map(all.map(r=>[r.proofKey,r])).values()];
 const statuses=new Set(all.map(r=>r.matched?r.answered===r.n?r.wrong<=5?'passed':'finished-retake-required':'in-progress':'orphan'));
 const onlyAttached=all.filter(r=>r.matched);
 if(onlyAttached.length>1&&new Set(onlyAttached.map(r=>r.runKey)).size>1)statuses.add('multiple-runs');
 return {state:statuses.size>1?'needs-review':statuses.values().next().value||'not-observed',
  variants:new Set(all.map(z=>z.runKey)).size,records:all.length,attached:onlyAttached.length,
  finished:onlyAttached.filter(r=>r.answered===r.n).length,passed:onlyAttached.filter(r=>r.answered===r.n&&r.wrong<=5).length,
  retake:onlyAttached.filter(r=>r.answered===r.n&&r.wrong>5).length,orphan:all.length-onlyAttached.length};
}
function summarize(s,d){
 const target=s.topikProof.filter(p=>p.day===d), ids=new Map();
 for(const p of target){let v=ids.get(p.id);if(!v)ids.set(p.id,v=new Map());v.set(p.comparison,p);}
 const all=[...ids.values()], stable=all.filter(v=>v.size===1).map(v=>v.values().next().value);
 const proof={fullReadingAttempts:stable.filter(x=>x.section==='read'&&x.fullyAnswered).length,
  fullListeningAttempts:stable.filter(x=>x.section==='listen'&&x.fullyAnswered).length,
  partialOrMixed:stable.filter(x=>!x.section||!x.fullyAnswered).length,competingAttempts:all.length-stable.length};
 return {scope:s.scope,journal:{ordinary:s.journal,topikOrDailyAcknowledgment:'not-available-in-this-journal'},
  issues:s.issues,officialMetadataCounts:s.officialCounts||null,isolatedLocalEntries:s.isolatedEntries??0,topikSubmittedOnTaipeiDay:proof,
  dailyCore:stats(d,s,'core'),dailyBubble:stats(d,s,'bubble'),check15:stats(d,s,'check15'),legacy45:stats(d,s,'check45'),
  check60CycleEndingThatDay:stats(d,s,'check60'),check60LastAnswerOnTaipeiDay:stats(d,s,'check60',true)};
}
async function compareInternal({uid,cloudFields,devices={},focusDay='2026-12-16'}={},internal=false){
 if(!uidOK(uid)||!plain(devices)||!day(focusDay))throw Error('audit-input');
 const cs=source('cloud');
 if(cloudFields==null){cs.scope='not-observed';}
 else await cloudDecode(cs,cloudFields);
 const sources=[cs];
 for(const [role,input] of Object.entries(devices)){
  if(!/^(?:web|windows|android)(?:-[1-9][0-9]*)?$/.test(role))throw Error('audit-device-label');
  const s=source(role);const dev=input instanceof Map?{entries:input}:input;
  if(dev?.ownerUid!==undefined&&dev.ownerUid!==uid)throw Error('audit-device-owner');
  if(!dev?.entries)s.scope='not-observed';
  else localDecode(s,dev.entries,uid,dev.isolated);
  sources.push(s);
 }
 const byLane={};
 for(const [i,l] of lanes.entries()){
  const counts=Object.fromEntries(sources.map(s=>[s.role,s.lanes.get(l).size]));
  const keys=new Set(sources.flatMap(s=>[...s.lanes.get(l).keys()]));
  let onlyOneObserved=0, matchingAcrossObserved=0, conflicting=0, withMultipleVariantsInSource=0;
  const rows=[];
  for(const k of keys){
   const observed=sources.map(s=>[s.role,s.lanes.get(l).get(k)]);
   const variants=observed.map(m=>m[1]).filter(Boolean);
   const isHeld=l==='official-legacy-isolated'||l==='opaque-practice'||l==='topik-flags-only'||l==='topik-isolated-notes';
   if(variants.some(v=>v.size>1))withMultipleVariantsInSource++;
   let status;
   if(new Set(variants.flatMap(v=>[...v])).size>1){conflicting++;status='conflicting-observed';}
   else if(variants.length>1){matchingAcrossObserved++;status='matched-observed';}
   else{onlyOneObserved++;status='only-one-observed';}
   rows.push({status,isHeld,observations:Object.fromEntries(observed.map(([role,v])=>[role,!v?'not-observed':v.size>1?'multiple-variants':'one-variant']))});
  }
  // Randomize display order once per comparison so aliases cannot be mapped to
  // alphabet, original item positions, dates, a raw key, or replayed hashes.
  for(let j=rows.length-1;j>0;j--){
   const rr=crypto.getRandomValues(new Uint32Array(1))[0];
   const k=rr%(j+1);[rows[k],rows[j]]=[rows[j],rows[k]];
  }
  const limit=220;
  // Prefer surfacing held/conflicting records when a lane exceeds display budget.
  rows.sort((a,b)=>Number(b.isHeld||b.status==='conflicting-observed')-Number(a.isHeld||a.status==='conflicting-observed'));
  const records=rows.slice(0,limit).map((r,j)=>({alias:'L'+(i+1).toString().padStart(2,'0')+'-'+(j+1).toString().padStart(3,'0'),...r}));
  byLane[l]={counts,union:keys.size,onlyOneObserved,matchingAcrossObserved,conflicting,withMultipleVariantsInSource,records,aliasesOmitted:Math.max(0,rows.length-limit)};
 }
 const summary={schema:'bana-practice-1156-redacted-audit-v1',focusDay,comparison:'session-aliases-no-deletion-inference',stagingOnly:true,
  eligibleForActivation:false, sources:Object.fromEntries(sources.map(s=>[s.role,summarize(s,focusDay)])),lanes:byLane};
 return internal?{summary,sources}:summary;
}
/* Owner-local V4 readback. Original V3 compare is unchanged for existing callers. */
const STABLE_SCHEMA='bana-practice-owner-local-v4', RETAIN_SCHEMA='bana-practice-retained-row-v4';
const heldLane=l=>['official-legacy-isolated','opaque-practice','topik-flags-only','topik-isolated-notes'].includes(l);
const rolesOrder=(a,b)=>a===b?0:a<b?-1:1;
const isStable=v=>typeof v==='string'&&/^P4-[0-9a-f]{32}$/.test(v);
const safeError=code=>Object.assign(new Error(code),{code});
function deepFreeze(x){
 if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))deepFreeze(v);Object.freeze(x);}
 return x;
}
function ownerLocalIDKey(ownerKey){
 if(!(ownerKey instanceof Uint8Array)||ownerKey.byteLength!==32||!crypto.subtle)throw safeError('audit-owner-key-required');
 if(ownerKey.every(x=>x===0))throw safeError('audit-owner-key-invalid');
 return crypto.subtle.importKey('raw',ownerKey,{name:'HMAC',hash:'SHA-256'},false,['sign']);
}
async function stableID(hmac,uid,l,canonical){
 const digest=new Uint8Array(await crypto.subtle.sign('HMAC',hmac,E.encode(c([STABLE_SCHEMA,uid,l,canonical]))));
 return 'P4-'+Array.from(digest.subarray(0,16),ch=>ch.toString(16).padStart(2,'0')).join('');
}
function stableFlags(l,observed){
 const samples=observed.map(([,v])=>v).filter(Boolean);
 const versions=new Set(samples.flatMap(v=>[...v]));
 return {status:versions.size>1?'conflicting-observed':samples.length>1?'matched-observed':'only-one-observed',
  isHeld:heldLane(l),observations:Object.fromEntries(observed.map(([role,v])=>[role,!v?'not-observed':v.size>1?'multiple-variants':'one-variant']))};
}
function sig(r){
 const obs=Object.fromEntries(Object.entries(obj(r?.observations)).sort(([a],[b])=>rolesOrder(a,b)));
 for(const [key,v] of Object.entries(obs)){
  if(!/^(?:cloud|(?:web|windows|android)(?:-[1-9][0-9]*)?)$/.test(key)||!['not-observed','multiple-variants','one-variant'].includes(v))return null;
 }
 if(!['conflicting-observed','matched-observed','only-one-observed'].includes(r?.status)||typeof r.isHeld!=='boolean')return null;
 return c([r.status,r.isHeld,obs]);
}
function countsID(m){
 return c([obj(m?.counts),m?.union??null,m?.onlyOneObserved??null,m?.matchingAcrossObserved??null,m?.conflicting??null,m?.withMultipleVariantsInSource??null]);
}
function priorAliases(prior,current,rows,i){
 if(!plain(prior)||prior.aliasesOmitted!==0||prior.union!==rows.length||!Array.isArray(prior.records)||
    prior.records.length!==rows.length||countsID(prior)!==countsID(current))return new Map();
 const names=new Set(),old=new Map(),now=new Map(),pref='L'+String(i+1).padStart(2,'0')+'-';
 for(const row of prior.records){
  const signature=sig(row),alias=row?.alias;
  if(!signature||typeof alias!=='string'||!alias.startsWith(pref)||!/^\d{3}$/.test(alias.slice(pref.length))||
      alias.slice(pref.length)==='000'||Number(alias.slice(pref.length))>rows.length||names.has(alias))return new Map();
  names.add(alias);
  (old.get(signature)||old.set(signature,[]).get(signature)).push(alias);
 }
 for(const item of rows){
  const signature=sig(item.summary);if(!signature)return new Map();
  (now.get(signature)||now.set(signature,[]).get(signature)).push(item.id);
 }
 if(now.size!==old.size||[...now].some(([k,v])=>old.get(k)?.length!==v.length))return new Map();
 const result=new Map();
 for(const [k,ids] of now){
  const options=old.get(k).slice().sort();
  if(ids.length===1)result.set(ids[0],{kind:'unique-observation-inference',alias:options[0]});
  if(ids.length>1)for(const id of ids)result.set(id,{kind:'unmapped-observation-group',aliases:options});
 }
 return result;
}
function leaves(value,origin,map){
 if(map.size>=2048)return;
 if(plain(value)&&Object.keys(value).length){
  for(const k of Object.keys(value).sort())leaves(value[k],[...origin,k],map);
 }else map.set(c(origin),c(value));
}
function detail(row){
 const inventory=[],all=new Set();
 for(const [role,values] of row.observed){
  if(!values){inventory.push({role,observation:'not-observed',variants:[]});continue;}
  const variants=[...values].sort().map((json,index)=>{
   const value=JSON.parse(json),paths=new Map();
   leaves(value,[],paths);
   for(const p of paths.keys())all.add(p);
   return {value,index,paths};
  });
  inventory.push({role,observation:values.size===1?'one-variant':'multiple-variants',variants});
 }
 const fields=[];
 for(const path of [...all].sort().slice(0,2048)){
  const changed=new Set();
  const values=inventory.flatMap(({role,variants})=>variants.length===0?[{role,presence:'record-not-observed'}]:
   variants.map(v=>{
    if(!v.paths.has(path)){changed.add('missing');return {role,variant:v.index,presence:'field-not-observed'};}
    const content=v.paths.get(path);changed.add('value:'+content);
    return {role,variant:v.index,presence:'observed',value:JSON.parse(content)};
   }));
  fields.push({path:JSON.parse(path),status:changed.size>1?'different-observed':inventory.filter(x=>x.variants.length).length>1?'matching-observed':'one-source-observed',values});
 }
 return {id:row.id,lane:row.lane,key:JSON.parse(row.canonical),status:row.summary.status,
  isHeld:row.summary.isHeld,observations:row.summary.observations,
  versions:inventory.map(({role,observation,variants})=>({role,observation,variants:variants.map(({index,value})=>({index,value}))})),
  fields,fieldsPossiblyOmitted:inventory.some(s=>s.variants.some(v=>v.paths.size>=2048))||all.size>2048,
  diffScope:'normalized-audit-projection—not-original-backup'};
}
function retainProjection(row,uid,choice){
 if(!plain(choice)||typeof choice.source!=='string'||!Number.isSafeInteger(choice.variant)||choice.variant<0)throw safeError('audit-explicit-variant-required');
 const from=row.observed.find(([s])=>s===choice.source)?.[1];
 const selected=from&&[...from].sort()[choice.variant];
 if(selected===undefined)throw safeError('audit-variant-not-observed');
 return {schema:RETAIN_SCHEMA,storageLocalOnly:true,applyAllowed:false,replacesOriginalBackup:false,
  stableId:row.id,lane:row.lane,ownerUid:uid,scope:'normalized-audit-projection',key:JSON.parse(row.canonical),
  source:choice.source,variant:choice.variant,value:JSON.parse(selected),observations:row.summary.observations};
}
async function compareOwnerLocal(input,{ownerKey,v3Report,v3SameSnapshotsConfirmed=false}={}){
 const hmac=await ownerLocalIDKey(ownerKey);
 const {summary,sources}=await compareInternal(input,true);
 const countLimit=220,privateRows=new Map(),laneRows=new Map();
 const eligibleLegacy=v3SameSnapshotsConfirmed===true&&v3Report?.schema==='bana-practice-1156-redacted-audit-v1'&&v3Report.focusDay===summary.focusDay;
 const share={...summary,schema:STABLE_SCHEMA,comparison:'keyed-owner-local-aliases-no-deletion-inference',lanes:{}};
 for(const [i,l] of lanes.entries()){
  const canonicalKeys=[...new Set(sources.flatMap(s=>[...s.lanes.get(l).keys()]))];
  const rows=[];
  // Batched crypto avoids holding thousands of simultaneous WebCrypto requests.
  for(let j=0;j<canonicalKeys.length;j+=128){
   const chunk=await Promise.all(canonicalKeys.slice(j,j+128).map(async(canonical)=>{
    const observed=sources.map(s=>[s.role,s.lanes.get(l).get(canonical)]);
    const id=await stableID(hmac,input.uid,l,canonical);
    return {id,lane:l,canonical,summary:{stableId:id,...stableFlags(l,observed)},observed};
   }));
   rows.push(...chunk);
  }
  rows.sort((a,b)=>Number(b.summary.isHeld||b.summary.status==='conflicting-observed')-Number(a.summary.isHeld||a.summary.status==='conflicting-observed')||rolesOrder(a.id,b.id));
  const previous=eligibleLegacy?priorAliases(v3Report.lanes?.[l],summary.lanes[l],rows,i):new Map();
  for(const r of rows){
   if(privateRows.has(r.id))throw safeError('audit-stable-id-collision');
   if(previous.has(r.id)&&previous.get(r.id))r.summary.legacy=previous.get(r.id);
   privateRows.set(r.id,r);
  }
  laneRows.set(l,rows);
  const redacted=summary.lanes[l];
  share.lanes[l]={...redacted,records:rows.slice(0,countLimit).map(r=>r.summary),aliasesOmitted:Math.max(0,rows.length-countLimit)};
 }
 const selected=id=>isStable(id)?privateRows.get(id):null;
 const session={share:deepFreeze(share)};
 const ownerRetention=(options={})=>{
  const {lane,offset=0,limit=countLimit}=options;
  if(!plain(options)||lane!==undefined&&!laneRows.has(lane)||!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(limit)||limit<1||limit>countLimit)throw safeError('audit-retention-page-invalid');
  const rows=(lane===undefined?[...privateRows.values()]:laneRows.get(lane)).filter(r=>r.observed.filter(([,values])=>values?.size).length===1);
  const entries=rows.slice(offset,offset+limit).map(r=>({
   id:r.id,lane:r.lane,key:JSON.parse(r.canonical),isHeld:r.summary.isHeld,status:r.summary.status,scope:'normalized-audit-projection',
   sources:Object.fromEntries(r.observed.filter(([,values])=>values).map(([role,values])=>[role,
    [...values].sort().map((v,index)=>({index,value:JSON.parse(v)}))]))
  }));
  return deepFreeze({entries,total:rows.length,offset,localOnly:true,applyAllowed:false});
 };
 Object.defineProperties(session,{
  retention:{value:ownerRetention},
  details:{value:id=>{const r=selected(id);return r?deepFreeze(detail(r)):null;}},
  selectEnvelope:{value:(id,choice)=>{const r=selected(id);if(!r)throw safeError('audit-record-not-found');return deepFreeze(retainProjection(r,input.uid,choice));}},
  listLocal:{value:(lane,offset=0,limit=countLimit)=>{
   if(!laneRows.has(lane)||!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(limit)||limit<1||limit>countLimit)throw safeError('audit-page-invalid');
   return deepFreeze(laneRows.get(lane).slice(offset,offset+limit).map(r=>r.summary));
  }}
 });
 return Object.freeze(session);
}
async function compare(input){return compareInternal(input);}
g.BanaPracticeAudit=Object.freeze({compare,compareOwnerLocal});
})(globalThis);
