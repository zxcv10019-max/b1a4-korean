'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(process.argv[2]||'cross-candidate.html','utf8');
const C=require('node:crypto');
const digest=x=>C.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const rows=[['점원','店員'],['변호사','律師'],['주부','家庭主婦'],['눈','眼睛'],['학교','學校'],['우산','雨傘']];
const pool=new Map([['점원',[null,'店員']],['변호사',[null,'律師']],['가정주부',[null,'家庭主婦']],['눈',[null,'雪']],['학원',[null,'學校']],['주말',[null,'週末']],['버스',[null,'公車']],['약속',[null,'約定']],['우산',[null,'雨傘']]]);
let calls=0,current;
const c=vm.createContext({
 window:null,day:20900,tpWordsVerified:{uid:'same',today:20900,history:[],winner:null},tpWhCloudRows:[],
 muse17Store:{wordDays:{}},tpWordsAccount:()=>({uid:'same',resolved:true}),tpWordsBound:()=>true,tpWhBlocked:()=>()=>false,
 tpWhLocal:today=>[{day:today-3,rows,recognition:['점원','주부','눈','학교'],dictation:['변호사']}],
 tpWhTodayRecords:()=>[],muse17WordPool:()=>new Map(),tpWordsPull:()=>Promise.reject(Error('not needed')),
 byWord:pool,bwpList:x=>Array.isArray(x)?x:[],bwpValidDay:x=>/^\d{4}-\d{2}-\d{2}$/.test(x),
 bubbleClean:x=>x,bwpDailyBubbleIds:()=>[],bwpDailyDistinctKey:x=>x.normalize('NFC').replace(/\s/gu,''),
 limit:4,maxRedo:1,poolFor(){const p=new Map(pool);p.textbook=p;p.everyday=new Map();return p;},
 bwpLessonDay:()=> '2026-12-21',load:()=>current,save:()=>{calls++;},date:()=> '2026-12-15',
 draw:()=>{},addEventListener:()=>{},
});
c.window=c;
const evalJS=s=>vm.runInContext(s,c);
evalJS(fs.readFileSync('cross.js','utf8'));
const t0=src.indexOf('window.banaTopikMasteredSenses='),t1=src.indexOf('// BANA_TOPIK_WORD_RECOVERY_END',t0);
a.ok(t0>0&&t1>t0);evalJS(src.slice(t0,t1));
const d0=src.indexOf('    masteredSenses(day){'),d1=src.indexOf('    dailyAssignedSenses(day){',d0);
a.ok(d0>0&&d1>d0);evalJS('window.banaDailyWords={'+src.slice(d0,d1)+'};');
const start=src.indexOf('  function bwpPriorPracticed(data,day){'),end=src.indexOf('  // BANA_DAILY_WORD_WEEKLY_START',start);
a.ok(start>0&&end>start);evalJS(src.slice(start,end));
const day='2026-12-21';const dt=Date.parse(day+'T00:00:00Z')/86400000;c.tpWordsVerified.today=dt;
c.tpWhCloudRows.push({day:dt-2,rows:[['약속','約定']],recognition:[],dictation:['약속']});
current={days:{'2026-12-18':{ids:['우산','주말'],recognition:['주말'],passed:['우산']}},bubbleDays:{},seen:[]};
const startHash=digest(current);
const unified=c.banaUnifiedVocab(day);
a.equal(unified.has('점원','店員'),true);
a.equal(unified.has('변호사','律師'),true);
a.equal(unified.has('가정주부','家庭主婦'),true);
a.equal(unified.has('눈','雪'),false);
a.equal(unified.has('눈','眼睛；雪'),false);
a.equal(unified.has('학원','學校'),false);
a.equal(unified.has('우산','雨傘'),true);
a.equal(unified.has('주말','週末'),true);
a.equal(unified.has('약속','約定'),true);
const newDaily=c.bwpDraftDailyPool(current,day);
a.ok(!newDaily.ids.includes('점원')&&!newDaily.ids.includes('변호사')&&!newDaily.ids.includes('가정주부')&&!newDaily.ids.includes('약속'));
a.ok(newDaily.ids.includes('눈')&&newDaily.ids.includes('학원'));
a.equal(digest(current),startHash);
current.days[day]={ids:['점원','변호사'],recognition:['변호사'],passed:[],check15:{answers:[['점원',false,1]]},started:[true,false,false],queues:[['점원'],[],[]]};
const frozen=digest(current);a.deepEqual([...c.model(true)[1].ids],['점원','변호사']);a.equal(digest(current),frozen);a.equal(calls,0);
const topik=src.slice(src.indexOf('function muse17Vocab('),src.indexOf('function muse17WordChoices('));
a.match(topik,/keepAssigned=Boolean\(old\?\.keys\?\.length\)/);
a.match(topik,/result=remote\?\{kind:'receive',record:remote\}/);
const selection=topik.slice(topik.indexOf('    const vocabulary='),topik.indexOf('    const remote='));
let xpool=new Map([['우산',{zh:'雨傘'}],['주말',{zh:'週末'}],['눈',{zh:'雪'}],['학원',{zh:'學校'}]]);
c.fixture=xpool;
const excluded=evalJS('(()=>{const iso="2026-12-21",pool=fixture;window.banaDailyWords.dailyAssignedSenses=()=>[];\n'+selection+'\nreturn learned;})()');
a.deepEqual([...excluded],['우산','주말']);
// Execute the actual TOPIK entry with fixture transport, not just a text assertion.
const poolFixture=new Map([['우산',{ko:'우산',zh:'雨傘'}],['주말',{ko:'주말',zh:'週末'}],['눈',{ko:'눈',zh:'雪'}],['학원',{ko:'학원',zh:'學校'}]]);
let selections=0,edits=0,remoteCase=null;
Object.assign(c,{muse17Day:()=>dt,banaDistinctDailyDate:()=>day,muse17WordPool:()=>poolFixture,
 el:()=>null,muse17DrawVocab:()=>{},muse17Write:()=>{},tpTodaySyncCopy:JSON.stringify,
 tpTodaySyncEdit:(on,x)=>{edits++;c.muse17Store.wordDays[on]=x;},tpTodaySyncBackupKey:()=>null,
 BanaTopikWordReady:{select(o){selections++;return {kind:'fresh',keys:o.pool.filter(x=>!o.learned.includes(x)&&!o.reserved.includes(x))};}},
 BanaTopikTodaySync:{apply(r){remoteCase=r;return {keys:r.rows.map(x=>x[0]),passesByMode:{recognition:r.recognition,dictation:r.dictation}};}},
});
evalJS(topik+';');
const stored={keys:['우산','눈'],passesByMode:{recognition:[],dictation:[]},position:1};
c.muse17Store.wordDays[dt]=stored;const tpOriginal=digest(stored);
a.equal(c.muse17Vocab(false,'forest-word'),true);a.equal(selections,0);a.equal(edits,0);
a.equal(digest(c.muse17Store.wordDays[dt]),tpOriginal);
delete c.muse17Store.wordDays[dt];
const remote={rows:[['우산','雨傘'],['눈','雪']],recognition:[],dictation:[]};
c.tpWordsVerified.winner=remote;
a.equal(c.muse17Vocab(false,'forest-word'),true);a.equal(selections,0);a.equal(edits,1);a.equal(remoteCase,remote);
delete c.muse17Store.wordDays[dt];c.tpWordsVerified.winner=null;
a.equal(c.muse17Vocab(false,'forest-word'),true);a.equal(selections,1);a.equal(edits,2);
a.deepEqual([...c.muse17Store.wordDays[dt].keys],['눈','학원']);
console.log(JSON.stringify({case:'cross-list same-sense dedup and frozen current day',status:'PASS',exact:['점원','변호사'],mapped:['가정주부','주부'],retained:['눈：雪','학원：學校'],cloudPastExcluded:'약속',bothDirections:true,initialHash:startHash,frozenHash:frozen,topikFrozenHash:tpOriginal,noSaveCalls:calls}));
