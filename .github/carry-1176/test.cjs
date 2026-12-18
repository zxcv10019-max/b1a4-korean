const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/workspace/scratch/8ba178a890c5/BANA-Forest-20261211-weekly-grammar/browser/chromium',headless:true,args:['--no-sandbox']});
for(const file of process.argv.slice(2)){
const p=await browser.newPage({viewport:{width:1024,height:768},timezoneId:'Asia/Taipei'});
await p.clock.setFixedTime(new Date('2026-12-18T04:00:00Z'));
const hook=`
window.__fixture=(answered,remote)=>{
 const day=muse17Day();
 const keys=['얼굴','눈','코','입',...Array.from({length:26},(_,i)=>'단어'+i)],newWord='새단어',second='다음단어';
 const rows=keys.map(ko=>[ko,ko==='눈'?'眼睛；雪':'測試意思']);
 muse17WordPool=()=>new Map([...rows,[newWord,'新詞'],[second,'另一個新詞']].map(([ko,zh])=>[ko,{ko,zh,bank:'測試'}]));
 const old={keys,passed:answered?[keys[0]]:[],missed:[],pos:0,quiz:answered,topikSyncRowsV1:rows};
 muse17Store.wordDays ||= {};muse17Store.wordDays[day]=old;
 const daily=window.banaDailyWords;
 window.__seedDaily();
 if(!daily.previousMastered('2026-12-18').includes('입')||!daily.previousMastered('2026-12-18').includes('눈'))throw Error('daily mastery fixture');
 daily.reservedKeys=()=>[];
 window.banaTopikVerifiedOldWords=()=>[];
 window.banaTopik17AlreadyLearned=()=>[];
 tpWordsAccount=()=>remote?{uid:'test-user',resolved:true}:{uid:null,resolved:true};
 tpWordsBound=()=>true;
 if(remote){
   const api=window.BanaTopikTodaySync;
   const winner=api.fromLocal(day,old,muse17WordPool());
   tpWordsVerified={uid:'test-user',today:day,head:api.encode(winner),winner,history:[]};
 }
 const previous=JSON.stringify(muse17Store.wordDays[day-1]??null);
 window.banaCourseP1Topik.wordOpen(day);
 const after=muse17Store.wordDays[day];
 return {keys:after.keys,original:keys,passed:after.passed,previousIntact:previous===JSON.stringify(muse17Store.wordDays[day-1]??null),basis:after.topikVerifiedEmptyBasisV1||null};
};
`;
const url='http://localhost:3147/index.html';
const src=fs.readFileSync(file,'utf8').replace('function tpGroupDeck(day,index){',hook+'\nfunction tpGroupDeck(day,index){').replace('  window.banaDailyWords = {',`  window.__seedDaily=()=>{const [data,row]=model(true), words=['눈','입',...row.ids.filter(w=>!['눈','입'].includes(w))].slice(0,30);data.days['2026-12-17']={...row,ids:words,passed:words,started:[true,true,true],queues:[[],[],[]]};save(data);};\n  window.banaDailyWords = {`);
await p.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html; charset=utf-8',body:src}):r.abort());
await p.goto(url);
for(const remote of [false,true]){
 const r=await p.evaluate(remote=>window.__fixture(false,remote),remote);
 assert.equal(r.keys.length,30);
 assert.equal(r.keys[1],'새단어');assert.equal(r.keys[3],'다음단어');
 assert.deepEqual(r.keys.filter((_,i)=>i!==1&&i!==3),r.original.filter((_,i)=>i!==1&&i!==3));
 assert.equal(r.previousIntact,true);
 assert.equal(Boolean(r.basis),remote);
}
const kept=await p.evaluate(()=>window.__fixture(true,false));
assert.deepEqual(kept.keys,kept.original);assert.deepEqual(kept.passed,['얼굴']);
console.log(file,'PASS: rechecks cached and verified cloud decks, replaces only 눈 and 입, preserves answered progress');
await p.close();
}
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
