const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {resolve} = require('node:path');

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome',args:['--no-sandbox']});
  try {
    const page = await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
    await page.addInitScript(()=>{
      window.topikAudioCalls = [];
      window.speechSynthesis.speak = msg => window.topikAudioCalls.push(msg.text);
    });
    await page.route(/^https?:/,route=>route.abort());
    page.on('dialog',d=>d.accept());
    await page.clock.setFixedTime(new Date('2026-12-12T02:00:00Z'));
    await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
    async function openTopik() {
      await page.evaluate(()=>{
        window.banaTopikPlayer.voice=()=>null;
        window.banaTopikPlayer.play=text=>window.topikAudioCalls.push(text);
      });
      const nav = page.locator('.bottom-nav button[data-tab="topik"]');
      assert.equal(await nav.innerText(),'TOPIK');
      await nav.click();
      assert.equal(await nav.getAttribute('aria-expanded'),'true');
      await page.locator('#tpMask').waitFor();
      assert.ok(await page.locator('#tpDailyForestTitle').evaluate(t=>document.activeElement===t));
      assert.equal(await page.locator('#tpMask .tp-dialog').evaluate(d=>{
        const title=d.querySelector('#tpDailyForestTitle'),header=d.querySelector('.tp-head');
        const daily=d.querySelector('#tp17Daily'),practice=d.querySelector('.tp-split-practice'),plan=d.querySelector('#topik17Plan');
        const periodic=d.querySelector('#tpbiCard'), guide=daily.querySelector('.tp-daily-forest-guide');
        return d.scrollTop<2 && title.getBoundingClientRect().top>=header.getBoundingClientRect().bottom &&
          plan.firstElementChild===daily && guide && practice.closest('#tpStudyMock') &&
          daily.nextElementSibling.id==='tpStudyStandaloneNotebook' && d.querySelector('#tpStudyMock + #tpStudyPocket') &&
          !!(practice.compareDocumentPosition(periodic)&Node.DOCUMENT_POSITION_FOLLOWING);
      }),true);
      assert.deepEqual(await page.locator('#tp17Daily [data-forest-subject] header b').allTextContents(),['單字','文法','聽力','閱讀']);
    }
    const tp = key => page.locator('#tpMask [data-tp="'+key+'"]');
    async function audioCount(n) { assert.equal(await page.evaluate(()=>window.topikAudioCalls.length),n); }
    async function answerToEnd(start=0){
      for(let i=start;i<10;i++){
        await tp('answer').first().click();
        if(i<9)await tp('next').click();
      }
      await tp('submit').click();
    }
    await openTopik();
    assert.equal(await page.locator('#tpSplitTitle').textContent(),'TOPIK 練習｜本回 20 題');
    if(process.env.SPLIT_FRONT_PREVIEW){
      await page.screenshot({path:process.env.SPLIT_FRONT_PREVIEW});
      if(process.env.SPLIT_NEXT_PREVIEW){
        await page.evaluate(()=>{
          const pane=document.querySelector('#tpMask .tp-dialog'), block=document.querySelector('.tp-split-practice');
          const head=pane.querySelector('.tp-head');
          pane.scrollTop+=block.getBoundingClientRect().top-head.getBoundingClientRect().bottom-22;
        });
        await page.screenshot({path:process.env.SPLIT_NEXT_PREVIEW});
      }
    }
    await page.locator('#tpStudyMore > summary').click();
    await page.locator('#tpMask [data-tp=prep-level][data-i="2"]').click();
    assert.equal(await page.locator('.tp-split-practice').getAttribute('data-topik-entry'),'first');
    assert.ok(await tp('split-read').isVisible());
    await page.locator('#tpMask [data-tp=prep-level][data-i="1"]').click();
    assert.equal(await page.locator('.tp-split-practice').getAttribute('data-topik-entry'),'after-daily');
    const done=page.locator('#tp17Daily input[data-muse17-check="read"]');
    await done.check();
    assert.equal(await page.locator('#tpStudyMock .tp-split-practice').count(),1);
    await done.uncheck();
    assert.equal(await page.locator('#tpStudyMock .tp-split-practice').count(),1);
    assert.equal(await tp('short').count(),0);
    assert.ok(await tp('full').isVisible());
    assert.ok(await tp('read').isVisible());
    await tp('split-listen').click();
    assert.match(await page.locator('#tpSplitNotice').textContent(),/先做閱讀/);
    await tp('split-read').click();
    await audioCount(0);
    assert.equal(await tp('play').count(),0);
    await tp('answer').first().click(); await tp('next').click();
    await tp('home').click();
    assert.match(await page.locator('.tp-split-parts').textContent(),/閱讀待補 · 已答 1\/10/);
    await tp('close').click();
    const bottom = page.locator('#banaTopikBottomNav');
    assert.equal(await bottom.getAttribute('aria-expanded'),'false');
    assert.ok(await bottom.evaluate(b=>b===document.activeElement));
    await page.reload();
    await openTopik();
    assert.match(await page.locator('.tp-split-parts').textContent(),/已答 1\/10/);
    await tp('split-read').click();
    assert.match(await page.locator('.tp-exam-top b').textContent(),/閱讀 · 2\/10/);
    await answerToEnd(1);
    assert.equal(await page.locator('.tp-split-result').textContent(),'閱讀已完成，聽力待補。');
    await audioCount(0);
    await tp('home').click();
    await page.evaluate(()=>window.banaTopikPlayer.voice=()=>({lang:'ko-KR'}));
    await tp('split-listen').click();
    await audioCount(0);
    assert.match(await page.locator('.tp-exam-top b').textContent(),/聽力 · 1\/10/);
    await tp('play').click();
    await audioCount(1);
    await tp('answer').first().click(); await tp('next').click();
    await tp('split-defer').click();
    assert.match(await page.locator('#tpSplitStatus').textContent(),/閱讀已完成，聽力待補/);
    assert.match(await page.locator('.tp-split-parts').textContent(),/聽力待補 · 已答 1\/10/);
    await tp('split-listen').click();
    assert.match(await page.locator('.tp-exam-top b').textContent(),/聽力 · 2\/10/);
    await answerToEnd(1);
    assert.match(await page.locator('.tp-split-result').textContent(),/這回完成/);
    await tp('home').click();
    assert.match(await page.locator('#tpSplitStatus').textContent(),/這回已完成/);
    await audioCount(1);
    await tp('split-new').click();
    assert.match(await page.locator('#tpSplitStatus').textContent(),/可先略過/);
    await tp('split-read').click();
    await tp('submit').click();
    assert.match(await page.locator('.tp-split-result').textContent(),/還沒作答完/);
    await tp('home').click();
    assert.ok(await tp('split-read').isVisible());
    assert.ok(await tp('split-listen').isVisible());
    assert.equal(await page.locator('#tpBody').evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);
    // An older combined short test must resume at the same question with the same answers.
    await tp('close').click();
    await page.evaluate(() => {
      const key = 'bana_topik_i_mock_v1', saved = JSON.parse(localStorage.getItem(key));
      const listen = saved.history.find(r=>r.mode==='short-listen').ids;
      const read = saved.history.find(r=>r.mode==='short-read' && r.ids.every(id=>Number.isInteger(r.answers[id]))).ids;
      delete saved.shortPractice;
      saved.attempt = {id:'legacy-short',mode:'short',ids:[...listen,...read],section:'read',pos:11,
        answers:Object.fromEntries([...listen,read[0]].map(id=>[id,0])),flags:[read[0]],started:Date.now(),deadline:Date.now()+360000};
      localStorage.setItem(key,JSON.stringify(saved));
    });
    await page.reload(); await openTopik();
    assert.match(await page.locator('#tpSplitStatus').textContent(),/聽力已完成，閱讀待補/);
    await tp('split-read').click();
    assert.match(await page.locator('.tp-exam-top b').textContent(),/閱讀 · 2\/10/);
    await tp('prev').click();
    assert.equal(await tp('answer').first().getAttribute('aria-pressed'),'true');
    await tp('home').click();
    await page.evaluate(()=>window.banaTopikPlayer.voice=()=>({lang:'ko-KR'}));
    await tp('full').click();
    assert.match(await page.locator('.tp-exam-top b').textContent(),/聽力 · 1\/30/);
    assert.equal(await tp('split-defer').count(),0);
    await tp('submit').click();
    assert.match(await page.locator('.tp-exam-top b').textContent(),/閱讀 · 1\/40/);
    console.log('TOPIK split practice: silent reading, deferred listening, paused/continued progress, both required, old routes retained.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
