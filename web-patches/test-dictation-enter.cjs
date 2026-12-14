const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const html=readFileSync(process.argv[2]||'index.html');
const url='http://127.0.0.1:49738/b1a4-korean/desktop.html';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:1080,height:760}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-20T11:00:00+08:00'));
    await page.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    const focused=(selector)=>page.locator(selector).evaluate(e=>document.activeElement===e);
    const enter=(name='Enter')=>page.keyboard.press(name);
    async function hold(){
      await page.keyboard.down('Enter');await page.keyboard.down('Enter');await page.keyboard.up('Enter');
    }
    async function ime(selector,feedbackSelector){
      const field=page.locator(selector);
      await field.dispatchEvent('compositionstart');
      await enter();
      assert.equal(await field.isVisible(),true,'IME Enter must keep the answer in the input');
      assert.equal(await page.locator(feedbackSelector).count(),0,'IME candidate confirmation does not grade the word');
      await field.dispatchEvent('compositionend');
    }
    await page.locator('#home .bwp-entry').click();
    const daily=page.locator('#banaDailyWordsPage.active');
    await daily.locator('[data-bwp=start]').click();
    const input='#banaDailyWordsPage #bwpResponse', next='#banaDailyWordsPage [data-bwp=next]';
    assert.equal(await focused(input),true);
    await enter();
    assert.match(await daily.locator('.bwp-hint').textContent(),/先輸入/);
    const key=await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('bana_daily_word_pocket_v1')).days).at(-1).queues[0][0]);
    await page.keyboard.insertText(key);
    await ime(input,next);
    await hold();
    assert.equal(await focused(next),true,'held Enter is not also interpreted as next');
    assert.match(await daily.locator('.bwp-result').textContent(),/答對了/);
    await enter('NumpadEnter');
    assert.equal(await focused(input),true,'after next, type the second answer without a mouse');
    await daily.locator('.bwp-back').click();

    await page.locator('#banaTopikBottomNav').click();
    await page.locator('[data-forest-subject=word] [data-tp=muse17-vocab]').click();
    const table=await page.locator('#tpFoxRows li').evaluateAll(rows=>Object.fromEntries(rows.map(n=>[n.querySelector('.tp-fox-zh').textContent,n.querySelector('b').textContent])));
    await page.getByRole('button',{name:'默寫第 1 組',exact:true}).click();
    const grouped='.tp-grouped-dictation', tpInput=grouped+' #tp17DictationInput',tpNext=grouped+' [data-bana-dictation-next]';
    const prompt=()=>page.locator(grouped+' h4').textContent();
    const first=await prompt();
    await page.keyboard.insertText(table[first]);
    await ime(tpInput,tpNext);
    await hold();
    assert.equal(await focused(tpNext),true);
    assert.match(await page.locator(grouped+' [role=status]').textContent(),/^正確/);
    await enter();
    assert.equal(await focused(tpInput),true);
    assert.notEqual(await prompt(),first);
    await page.getByRole('button',{name:'‹ 回單字組別',exact:true}).click();
    await page.getByRole('button',{name:'默寫今天全部',exact:true}).click();
    assert.equal(await focused('#tp17DictationInput'),true);
    await page.keyboard.insertText('가나다');
    await ime('#tp17DictationInput','[data-tp=muse17-vocab-next]');
    await hold();
    assert.equal(await focused('[data-tp=muse17-vocab-next]'),true);
    await enter();
    assert.equal(await focused('#tp17DictationInput'),true);

    await page.evaluate(()=>window.banaTopik.setMiniStudy(true));
    await page.locator('[data-mini-view-button=dictation]').click();
    await page.locator(tpInput).waitFor();
    await page.keyboard.insertText('가나다');
    await hold();
    assert.equal(await focused(tpNext),true);
    await enter();
    assert.equal(await focused(tpInput),true);
    await page.locator('[data-mini-view-button=daily]').click();
    const mini='#tpBody';
    if(await page.locator(mini+' [data-bwp=start]').isVisible()) await page.locator(mini+' [data-bwp=start]').click();
    await page.locator(mini+' #bwpResponse').waitFor();
    await page.locator(mini+' #bwpResponse').focus();
    await page.keyboard.insertText('가나다');
    await hold();
    assert.equal(await focused(mini+' [data-bwp=next]'),true);
    await enter();
    assert.equal(await focused(mini+' #bwpResponse'),true);

    await page.evaluate(()=>{
      const host=document.createElement('main');document.body.replaceChildren(host);
      const day=Math.floor(Date.now()/86400000);
      window.banaWeeklyDictation.open('daily',host,()=>Array.from({length:100},(_,i)=>({ko:'테스트'+i,zh:'問題 '+i,day})),()=>{});
    });
    await page.getByRole('button',{name:'開始這回 100 字',exact:true}).click();
    assert.equal(await focused('#banaWeeklyWordAnswer'),true);
    await page.keyboard.insertText('가나다');
    await hold();
    assert.match(await page.locator('.bana-weekly-paper').textContent(),/第 2／100 題/);
    assert.doesNotMatch(await page.locator('.bana-weekly-paper').textContent(),/正確。|不正確。/);
    assert.equal(await focused('#banaWeeklyWordAnswer'),true);
    assert.deepEqual(errors,[]);
    console.log('Desktop Daily Must, TOPIK ten-word and whole-list dictation, both mini entries, and weekly confirm/next; focus, Korean IME guard, NumpadEnter, held keys and unopened answers.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
