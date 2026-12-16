const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const url = 'http://bana-weekly-grammar.test/';
const html = fs.readFileSync(process.argv[2]||'index.html');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
    await page.clock.setFixedTime(new Date('2026-12-12T03:00:00Z'));
    const old={banks:[],days:{123:{grammar:true,keepWordList:['가다'],quietWords:['오다']}},wordDays:{123:{keys:['오다']}}};
    const oldKey='bana_topik_april_17week_v1', grammarKey='bana_topik_weekly_grammar_v1';
    await page.addInitScript(({oldKey,old})=>{if(!localStorage.getItem(oldKey))localStorage.setItem(oldKey,JSON.stringify(old));},{oldKey,old});
    await page.route('**/*',route=>route.request().url()===url
      ?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):route.abort());
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    const tp=act=>page.locator('#tpMask [data-tp="'+act+'"]');
    const open=async()=>{await page.locator('#banaTopikBottomNav').click();await page.locator('#tpdgDailyCard').waitFor();};
    await page.addInitScript(k=>{if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({1:{read:['topic']}}));},grammarKey);
    await page.reload();
    const study=async()=>{await tp('tpdg-open').click();await tp('tpdg-archive').click();};
    await open();
    assert.match(await page.locator('#tpdgDailyCard').innerText(),/已掌握 0\/2/);
    assert.equal(await page.locator('#tpdgDailyCard [data-tp="muse17-user-grammar"]').textContent(),'我的文法');
    await study();
    assert.equal(await page.locator('.tpwg-cards li').count(),5);
    assert.equal(await page.locator('.tpwg-cards [lang="ko"]').count(),10);
    assert.ok(await tp('tpwg-start').isDisabled());
    for(let i=1;i<5;i++)await page.locator('.tpwg-cards li').nth(i).locator('[data-tp="tpwg-read"]').click();
    assert.equal(await page.locator('#tpwgProgress').textContent(),'讀過 5/5');
    await tp('tpwg-start').click();
    assert.equal(await page.locator('#tpwgQuizProgress').textContent(),'第 1 / 5 題');
    assert.equal(await tp('tpwg-grade').count(),4);
    await page.locator('[data-tp="tpwg-grade"][data-id="는"]').click();
    assert.match(await page.locator('#tpwgFeedback').textContent(),/不正確.*答案：은/);
    await tp('tpwg-next').click();
    assert.equal(await page.locator('#tpwgQuizProgress').textContent(),'第 2 / 5 題');
    const beforeReload=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),grammarKey);
    assert.equal(beforeReload[1].active,true);
    assert.deepEqual(beforeReload[1].answers,['는']);
    await page.reload({waitUntil:'domcontentloaded'});
    assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),grammarKey),beforeReload);
    await open();await study();
    assert.match(await tp('tpwg-start').textContent(),/繼續/);
    await tp('tpwg-start').click();
    for(const answer of ['이','예요','아니에요','없어요']){
      await page.locator('[data-tp="tpwg-grade"][data-id="'+answer+'"]').click();
      assert.match(await page.locator('#tpwgFeedback').textContent(),/^正確/);
      await tp('tpwg-next').click();
    }
    assert.match(await page.locator('#tpwgScore').textContent(),/答對 4\/5/);
    assert.match(await page.locator('.tpwg-cards li').innerText(),/은 \/ 는/);
    const persisted=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),grammarKey);
    assert.equal(persisted[1].best,4);
    assert.deepEqual(persisted[1].last,['는','이','예요','아니에요','없어요']);
    await tp('tpwg-back').click();
    await study();
    assert.match(await page.locator('#tpwgProgress').innerText(),/最近 4\/5/);
    await tp('tpwg-back').click();
    await page.locator('#tpStudySchedule > summary').click();
    await page.locator('#tp17Week').selectOption('2');await tp('tpdg-open').click();
    assert.equal(await tp('tpdg-archive').count(),0);
    assert.equal(await page.locator('.tpdg-cards li').count(),2);
    assert.equal(await page.evaluate(k=>JSON.stringify(JSON.parse(localStorage.getItem(k))),oldKey),JSON.stringify(old));
    assert.deepEqual(errors,[]);
    console.log('TOPIK weekly grammar: 5 study cards, gated quiz, independent saved/read and score/resume, feedback, other weeks, prior study data preserved.');
  } finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
