const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||'index.html'),url='http://bana-bubble-snapshot.test/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const page=await b.newPage({viewport:{width:390,height:560}});
  const key='bana_daily_word_pocket_v1',y='2026-12-16',today='2026-12-17';
  await page.clock.setFixedTime(new Date(y+'T18:00:00+08:00'));
  await page.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const open=async()=>{
   await page.evaluate(()=>window.banaTopik.setMiniStudy(true));
   await page.locator('.bana-mini-head').getByRole('button',{name:'每日必背'}).click();
  };
  await open();
  const mini=page.locator('#tpBody[data-bwp-mini]');
  const state=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  await mini.locator('[data-bwp-mini-bubble-carry]').click();
  assert.ok(await mini.locator('[data-bwp-missing-bubble]').isVisible());
  assert.equal((await state()).bubbleDays?.['2026-12-15'],undefined);
  await mini.getByRole('button',{name:'回今天的每日必背'}).click();
  await mini.locator('[data-bwp-bubble-tab]').click();
  const shown=await mini.locator('[data-bwp-bubble] .bwp-word strong').allTextContents();
  assert.equal(shown.length,10);
  assert.deepEqual((await state()).bubbleDays[y].ids,shown);
  assert.equal((await state()).bubbleDays[y].started,false);
  await page.clock.setFixedTime(new Date(today+'T09:35:00+08:00'));
  await page.reload({waitUntil:'domcontentloaded'});
  await open();
  await page.evaluate(skips=>{window.banaTopikAssignedDailyKeys=()=>skips;},shown);
  await mini.locator('[data-bwp-mini-bubble-carry]').click();
  assert.ok(await mini.locator('#bwpBubbleAnswer').isVisible());
  const saved=(await state()).bubbleDays[y];
  assert.deepEqual(saved.ids,shown);
  assert.ok(saved.queue.every(w=>shown.includes(w)));
  assert.equal((await state()).bubbleDays[today],undefined);
 }finally{await b.close();}
 console.log('Showing a Bubble list pins its exact words; a next-day draw cannot replace it; missing historical records never fabricate a deck.');
})().catch(e=>{console.error(e);process.exitCode=1});
