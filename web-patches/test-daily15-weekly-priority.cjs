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
  const oldWrong=days['2026-12-11'].ids[0],priority60=days['2026-12-14'].ids[0];
  days['2026-12-14'].check15Mistakes=[priority60];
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
  await mini.getByRole('button',{name:'開始這回 150 字'}).click();
  const round=await p.evaluate(()=>{
    const k='bana_weekly_daily150_v1';
    return k?Object.values(JSON.parse(localStorage.getItem(k))).flatMap(x=>Object.values(x)).find(x=>x.kind==='daily'):null;
  });
  assert.equal(round?.rows.length,150);
  const selected=new Set(round.rows.map(([w])=>w));
  for(const word of [...first.slice(0,6),oldWrong])assert.ok(selected.has(word),'weekly missed '+word);
  await mini.getByRole('button',{name:'‹ 返回'}).click();
  await mini.getByRole('button',{name:'三天 60 字抽考'}).click();
  await mini.getByRole('button',{name:'開始抽考 60 字'}).click();
  const cycle=(await data()).days['2026-12-16'].check60.run;
  assert.equal(cycle.ids.length,60);
  assert.ok(cycle.ids.includes(priority60));
  assert.deepEqual(errors,[]);
  const q=await b.newPage({viewport:{width:412,height:700}});
  await q.clock.setFixedTime(new Date(wk+'T19:00:00+08:00'));
  const legacyDates=['2026-12-14','2026-12-15','2026-12-16'];
  const oldRows=legacyDates.flatMap(d=>days[d].ids).slice(0,45).map(w=>[w,'測驗詞'+w]);
  const oldDay=legacyDates[2],ts=Date.parse('2026-12-16T13:00:00+08:00');
  const previous={days:{...days,[oldDay]:{...days[oldDay],check45:{days:legacyDates,rows:oldRows,run:{ids:oldRows.map(w=>w[0]),answers:[[oldRows[0][0],true,ts]],round:1}}}}};
  const anchor=Date.parse(wk+'T00:00:00Z')/86400000;
  const oldWeek=Object.values(days).flatMap(x=>x.ids).slice(0,100).map(w=>[w,'測驗詞'+w]);
  const id=String(ts)+'-123456789abc';
  await q.addInitScript(({key,previous,id,anchor,ts,oldWeek})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(previous));
    localStorage.setItem('bana_weekly_dictation_v1',JSON.stringify({guest:{[id]:{id,kind:'daily',rows:oldWeek,sunday:anchor,started:ts,answers:{0:{at:ts,value:oldWeek[0][0]}}}}}));
  },{key,previous,id,anchor,ts,oldWeek});
  await q.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
  await q.goto(url,{waitUntil:'domcontentloaded'});
  await q.evaluate(()=>window.banaTopik.setMiniStudy(true));
  await q.locator('.bana-mini-head').getByRole('button',{name:'每日必背'}).click();
  const oldMini=q.locator('#tpBody[data-bwp-mini]');
  await oldMini.getByRole('button',{name:'每日必背週日默寫 · 100 字'}).click();
  await oldMini.getByText('第 2／100 題 · 交卷後才顯示正解',{exact:true}).waitFor();
  await oldMini.getByRole('button',{name:'‹ 返回'}).click();
  await oldMini.getByRole('button',{name:'三天 45 字抽考'}).click();
  await oldMini.getByText('第 2 / 45 題・看中文寫韓文',{exact:true}).waitFor();
  await q.evaluate(({oldWeek,anchor})=>{
    const host=document.querySelector('#tpBody');
    window.banaWeeklyDictation.open('topik',host,()=>oldWeek.map(([ko,zh])=>({ko,zh,day:anchor,weak:false})),()=>{});
  },{oldWeek,anchor});
  await oldMini.getByRole('button',{name:'開始這回 100 字'}).click();
  await oldMini.getByText('第 1／100 題 · 交卷後才顯示正解',{exact:true}).waitFor();
  console.log('15-word errors survive redraw, and lead new 60 and 150 papers; partially answered 45 and 100 papers retain their questions and resume at item 2.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
