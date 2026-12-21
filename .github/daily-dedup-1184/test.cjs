const fs=require('node:fs'),vm=require('node:vm'),a=require('node:assert/strict');
const src=fs.readFileSync(process.argv[2],'utf8');
const begin=src.indexOf('  function bwpPriorPracticed(data,day){');
const end=src.indexOf('  // BANA_DAILY_WORD_WEEKLY_START',begin);
a.ok(begin>0&&end>begin);
a.match(src,/bana-content-version" content="1184"/);
a.match(src,/已練過・回訪/);a.match(src,/BANA_WORD_CARD_FIT_1182/);a.match(src,/story-progress-writes-off/);
const choices=['가정주부','학생','우산','눈','공원','시장','친구','학교','사람','도서관','주말'];
let calls=0,current;
const c=vm.createContext({byWord:new Map(choices.map(w=>[w,[w,w]])),
 bwpList:x=>Array.isArray(x)?x:[],bwpValidDay:x=>/^\d{4}-\d{2}-\d{2}$/.test(x),bubbleClean:x=>x,
 bwpAlreadyMastered:()=>[],bwpOtherTopikKeys:()=>[],bwpDailyBubbleIds:()=>[],bwpDailyDistinctKey:x=>x.normalize('NFC').replace(/\s/gu,''),
 limit:4,maxRedo:1,poolFor(){const p=new Map(choices.map(w=>[w,[w,w]]));p.textbook=p;p.everyday=new Map();return p;},
 bwpLessonDay:()=> '2026-12-21',load:()=>current,save:()=>{calls++;},date:()=> '2026-12-15'});
vm.runInContext(src.slice(begin,end),c);
const fresh={days:{'2026-12-18':{ids:['가정주부','우산','도서관'],recognition:['가정주부'],passed:['가짜']},'2026-12-20':{ids:['학생','학교'],missed:['학생']}},bubbleDays:{'2026-12-19':{ids:['주말'],recognition:['주말']}},dailyMustAlternates:{'2026-12-17':[{ids:['눈'],check15:{answers:[['눈',false]]}}]},seen:['우산']};
const before=JSON.stringify(fresh);
a.deepEqual([...c.bwpPriorPracticed(fresh,'2026-12-21')].sort(),['가정주부','학생','눈','주말'].sort());
const result=c.bwpDraftDailyPool(fresh,'2026-12-21');
a.equal(result.ids.length,4);a.equal(new Set(result.ids).size,4);
a.deepEqual([...result.redo],['학생']); // existing explicit recovery is preserved.
a.ok(result.ids.includes('공원'));
for(const old of ['가정주부','눈','주말','가짜'])a.ok(!result.ids.includes(old));
a.equal(JSON.stringify(fresh),before,'picking must not modify inputs');
current=JSON.parse(before);
current.days['2026-12-21']={ids:['가정주부','학교'],passed:['학교'],recognition:['가정주부'],missed:[],custom:{},check15:{answers:[['학교',true,1]]}};
const savedToday=JSON.stringify(current);
a.equal(JSON.stringify(c.model(true)[1]),JSON.stringify(current.days['2026-12-21']));
a.equal(JSON.stringify(current),savedToday);a.equal(calls,0,'do not save or rewrite an existing group even if it contains a duplicate');
console.log('PASS fresh picks dedup against previous attempts and Bubble/alternate proof; explicit review preserved; existing day byte-for-byte unchanged');
