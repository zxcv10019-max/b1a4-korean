const fs=require('node:fs'),assert=require('node:assert/strict');
const s=fs.readFileSync('1156-new-word-staging.html','utf8');
const fn=(a,b)=>s.slice(s.indexOf('  function '+a),s.indexOf('  function '+b));
const master=fn('bwpPreviousMustMastered','bwpAlreadyMastered');
const draft=fn('bwpDraftDailyPool','model');
const test=new Function('const limit=30,maxRedo=5,bwpValidDay=d=>/^20/.test(d),bwpList=x=>Array.isArray(x)?x:[],bubbleClean=x=>x;'+master+`
const past={days:{'2026-12-13':{passed:['learned','redo-solved']},'2026-12-15':{passed:['old']},'2026-12-16':{passed:['yesterday'],missed:['redo-solved','actual-retry']}},dailyMustAlternates:{'2026-12-15':[{passed:['other-device']}]},bubbleDays:{'2026-12-14':{passed:['bubble']}}};
const bwpDailyDistinctKey=x=>x,bwpAlreadyMastered=bwpPreviousMustMastered,bwpOtherTopikKeys=()=>[],bwpDailyBubbleIds=()=>[];
const textbook=Array.from({length:32},(_,i)=>'text'+i), fresh=Array.from({length:37},(_,i)=>'fresh'+i), byWord=new Map(fresh.map(x=>[x,[x,x]]));
const poolFor=()=>Object.assign(new Map([...textbook,'learned','old','yesterday','other-device','bubble','redo-solved','actual-retry',...fresh].map(x=>[x,[x,x]])),{textbook:new Map([...textbook,'learned','old','yesterday','other-device','bubble','redo-solved','actual-retry'].map(x=>[x,[x,x]])),everyday:new Map()});
past.seen=textbook;
`+draft+"return bwpDraftDailyPool(past,'2026-12-17');");
const plan=test();
assert.equal(plan.ids.length,30);assert.deepEqual(plan.redo,['actual-retry']);assert.equal(plan.ids[0],'actual-retry');
assert.ok(plan.ids.slice(1).every(x=>x.startsWith('fresh')));
console.log('PASS: all prior mastered excluded; missed unresolved prioritized; 30 assigned; fresh fallback before seen');
