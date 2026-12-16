const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||'index.html'),url='http://bana-15-weekly.test/';
const key='bana_daily_word_pocket_v1',day='2026-12-18',wk='2026-12-20';
const vm=require('node:vm');
const source=html.toString('utf8');
const transport=source.slice(source.indexOf('function bwpCloudCheckSplit('),source.indexOf('window.banaDailyMustCloud={'));
const codec=vm.runInNewContext(transport+';({split:bwpCloudCheckSplit,attach:bwpCloudCheckAttach})');
const codecFixture={days:{[day]:[{ids:['보다','가다'],passed:['보다','가다'],check15Mistakes:['보다']}]},seen:[]};
const [ordinary,checks,archive]=codec.split(codecFixture);
assert.equal(ordinary.days[day][0].check15Mistakes,undefined);
assert.equal(checks[day],undefined);
assert.deepEqual(JSON.parse(JSON.stringify(codec.attach(ordinary,{},archive))).days[day][0].check15Mistakes,['보다']);
const words=offset=>Array.from({length:30},(_,i)=>String.fromCharCode(0xac00+offset+i)+'다');
const make=(ids,at=0)=>({ids,passed:ids.slice(),missed:[],redo:[],started:[true,true,true],queues:[[],[],[]],group:0,at,
 custom:Object.fromEntries(ids.map(w=>[w,[w,'測驗詞'+w,'','']]))});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:412,height:700}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const days=Object.fromEntries([['2026-12-10',0],['2026-12-11',30],['2026-12-14',60],['2026-12-15',90],['2026-12-16',120],['2026-12-17',150],[day,180]].map(([date,offset])=>[date,make(words(offset))]));
  const oldWrong=days['2026-12-11'].ids[0];
  days['2026-12-11'].check15={round:1,ids:days['2026-12-11'].ids.slice(0,15),answers:[[oldWrong,false,Date.parse('2026-12-11T12:00:00+08:00')]]};
  await p.clock.setFixedTime(new Date(day+'T18:00:00+08:00'));
  await p.addInitScript(({key,days})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({days}));},{key,days});
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
  await p.goto(url,{waitUntil:'domcontentloaded'});
  const open=()=>p.locator('#home [data-bwp-entry=home]').click();
  await open();
  const full=p.locator('#banaDailyWordsPage'),data=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  await full.getByRole('button',{name:'今日 15 字抽考',exact:true}).click();
  await full.getByRole('button',{name:'開始抽考 15 字'}).click();
  const first=(await data()).days[day].check15.ids;
  for(const word of first.slice(0,6))await full.getByRole('button',{name:'想不起來'}).click();
  for(const word of first.slice(6)){await full.locator('#bwpCheckAnswer').fill(word);await full.locator('#bwpCheckAnswer').press('Enter');}
  assert.equal(await full.locator('[data-bwp-check-history] li').count(),6);
  await full.getByRole('button',{name:'隨機重抽 15 字'}).click();
  const second=(await data()).days[day].check15.ids;
  assert.notDeepEqual(second,first);
  for(const word of second){await full.locator('#bwpCheckAnswer').fill(word);await full.locator('#bwpCheckAnswer').press('Enter');}
  assert.equal(await full.locator('[data-bwp-check-history] li').count(),6);
  await p.clock.setFixedTime(new Date(wk+'T19:00:00+08:00'));
  await p.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual((await data()).days[day].check15Mistakes,first.slice(0,6).sort());
  await p.evaluate(()=>window.banaTopik.setMiniStudy(true));
  await p.locator('.bana-mini-head').getByRole('button',{name:'每日必背'}).click();
  const mini=p.locator('#tpBody[data-bwp-mini]');
  await mini.getByRole('button',{name:/每日必背週日默寫/}).click();
  await mini.getByRole('button',{name:'開始這回 100 字'}).click();
  const round=await p.evaluate(()=>{
    const k=Object.keys(localStorage).find(k=>k.startsWith('bana_weekly_dictation_v'));
    return k?Object.values(JSON.parse(localStorage.getItem(k))).flatMap(x=>Object.values(x)).find(x=>x.kind==='daily'):null;
  });
  assert.equal(round?.rows.length,100);
  const selected=new Set(round.rows.map(([w])=>w));
  for(const word of [...first.slice(0,6),oldWrong])assert.ok(selected.has(word),'weekly missed '+word);
  assert.deepEqual(errors,[]);
  console.log('15-word wrong answers persist across a passing reroll, reload and a crowded Sunday paper; legacy latest-attempt misses are backfilled.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
