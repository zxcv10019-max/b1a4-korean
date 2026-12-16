const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||'index.html'),url='http://bana-meaning.test/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:390,height:520}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-16T10:25:00+08:00'));
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>window.banaTopik.setMiniStudy(true));
  const body=p.locator('#tpBody'),head=p.locator('.bana-mini-head');
  const topik={};
  for(let group=0;group<3;group++){
   await p.locator('[data-mini-fox-group="'+group+'"]').click();
   Object.assign(topik,Object.fromEntries(await body.locator('#banaMiniFoxRows li').evaluateAll(rows=>rows.map(row=>[row.querySelector('[lang=ko]').textContent,row.querySelector('.bana-mini-fox-zh').textContent]))));
  }
  await body.getByRole('button',{name:'認讀意思',exact:true}).click();
  const quiz=body.locator('.tp17-box');
  const q=await quiz.locator('h3[lang=ko]').textContent();
  const answer=topik[q];assert.ok(answer);
  const words=()=>p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('bana_topik_april_17week_v1')).wordDays).find(v=>v.keys.length>=30));
  const original=(await words()).passesByMode.dictation;
  await quiz.getByRole('button',{name:answer,exact:true}).click();
  assert.match(await quiz.getByRole('status').textContent(),/^正確/);
  assert.deepEqual((await words()).passesByMode.dictation,original);
  assert.ok((await words()).passesByMode.recognition.includes(q));
  await body.getByRole('button',{name:'‹ 回單字組別'}).click();
  await head.getByRole('button',{name:'每日必背'}).click();
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('bana_daily_word_pocket_v1')));
  const day='2026-12-16',daily=p.locator('#tpBody[data-bwp-mini]');
  const map=()=>daily.locator('.bwp-list li').evaluateAll(rows=>Object.fromEntries(rows.map(row=>[row.querySelector('strong').textContent,row.querySelector('.bwp-meaning').textContent])));
  const answerIn=async(opts)=>{
   const card=daily.locator('[data-bwp-meaning]');
   const ko=await card.locator('strong[lang=ko]').textContent();
   assert.ok(opts[ko]);
   await card.getByRole('button',{name:opts[ko],exact:true}).click();
   assert.ok(await card.getByText('正確。',{exact:true}).isVisible());
   await card.getByRole('button',{name:'‹ 回這組單字'}).click();
   return ko;
  };
  const core=await map(),savedCore=(await state()).days[day].passed;
  await daily.getByRole('button',{name:/認讀意思 0\/10/}).click();
  const coreWord=await answerIn(core);
  assert.deepEqual((await state()).days[day].passed,savedCore);
  assert.deepEqual((await state()).days[day].recognition,[coreWord]);
  assert.equal(await daily.getByRole('button',{name:/認讀意思 1\/10/}).count(),1);
  await daily.locator('[data-bwp-bubble-tab]').click();
  const bubble=await map();
  await daily.getByRole('button',{name:/認讀意思 0\/10/}).click();
  const bubbleWord=await answerIn(bubble);
  assert.deepEqual((await state()).bubbleDays[day].recognition,[bubbleWord]);
  assert.deepEqual((await state()).bubbleDays[day].passed,[]);
  assert.equal((await state()).bubbleDays[day].started,false);
  await daily.getByRole('button',{name:'開始泡泡默寫'}).click();
  assert.ok(await daily.locator('#bwpBubbleAnswer').isVisible());
  assert.deepEqual((await state()).bubbleDays[day].recognition,[bubbleWord]);
  assert.deepEqual(errors,[]);
  console.log('TOPIK, original Daily Must, and Bubble can select Chinese meanings in mini. Credit is separate from dictation.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
