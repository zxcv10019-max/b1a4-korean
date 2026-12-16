const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const html=readFileSync(process.argv[2]||'index.html','utf8');
const seed=Math.floor(Date.UTC(2026,11,12)/86400000);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try {
  const page=await browser.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(seed=>{
    const done={version:1,read:true,records:Array.from({length:5},()=>[{context:0,ok:true}])};
    localStorage.setItem('bana_topik_daily_grammar_v1',JSON.stringify({[seed]:{topic:done},[seed+3]:{topic:{read:true}},[seed+4]:{subject:{read:true}}}));
  },seed);
  await page.route('https://bana-weekly-cadence.test/',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));
  await page.route(url=>url.hostname!=='bana-weekly-cadence.test',r=>r.abort());
  const open=async(date)=>{
    await page.clock.setFixedTime(new Date(date));
    await page.goto('https://bana-weekly-cadence.test/');
    await page.locator('#banaTopikBottomNav').click();
    await page.locator('[data-tp="tpdg-open"]').click();
  };
  const title=()=>page.locator('#tpdgTitle').textContent();
  await open('2026-12-16T12:00:00+08:00');
  assert.match(await title(),/今天的.*文法/);
  await page.getByRole('button',{name:'回看本週',exact:true}).click();
  assert.equal(await title(),'本週課程回顧');
  assert.equal(await page.locator('#tpdgWeeklyReviewTopics').count(),0);
  await open('2026-12-18T00:00:00+08:00');
  assert.equal(await title(),'本週文法複習');
  const topics=page.locator('#tpdgWeeklyReviewTopics li');
  assert.equal(await topics.count(),2,'only studied topics, no duplicates');
  assert.match(await topics.first().innerText(),/優先複習/);
  assert.match(await topics.last().innerText(),/已掌握/);
  await open('2026-12-19T00:00:00+08:00');
  assert.match(await title(),/今天的.*文法/);
  assert.deepEqual(errors,[]);
  console.log('One scheduled grammar review on the seventh day; prior lessons and progress still accessible.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
