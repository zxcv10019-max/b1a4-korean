const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const url='http://127.0.0.1:49811/index.html',html=readFileSync(process.argv[2]||'index.html');
const boot=process.env.TOPIK_NATIVE_BOOT?readFileSync(process.env.TOPIK_NATIVE_BOOT):null;
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await p.clock.setFixedTime(new Date('2026-12-12T02:00:00Z'));
    await p.addInitScript(native=>{
      window.quietAudioCalls=0;
      if(native)window.BanaAndroid={readLocalState:()=> '{}',saveLocalState(){},stopSpeech(){},speak(){window.quietAudioCalls++}};
      else Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{cancel(){},speak(){window.quietAudioCalls++},getVoices(){return[]},addEventListener(){},removeEventListener(){}}});
    },Boolean(boot));
    await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):
      boot&&r.request().url().endsWith('/android-boot.js')?r.fulfill({body:boot,contentType:'application/javascript'}):r.fulfill({status:404,body:''}));
    await p.goto(url,{waitUntil:'domcontentloaded'});
    const home=p.locator('#banaTopikToday');
    await home.getByRole('button',{name:'安靜讀',exact:true}).click();
    const reading=p.locator('.tp-quiet-page');
    assert.equal(await reading.locator('section').count(),2);
    assert.match(await reading.locator('#tpQuietGrammarTitle').textContent(),/本週文法/);
    assert.equal(await reading.locator('.tp-quiet-words li').count(),30);
    const first=await reading.locator('.tp-quiet-words li:first-child b').textContent();
    await reading.locator('[data-quiet-i="0"]').check();
    assert.match(await reading.locator('#tpQuietProgress').textContent(),/1\/30/);
    await reading.locator('#tpQuietGrammar').click();
    assert.equal(await reading.locator('#tpQuietGrammar').getAttribute('aria-pressed'),'true');
    await reading.locator('#tpQuietAll').click();
    assert.match(await reading.locator('#tpQuietProgress').textContent(),/30\/30/);
    assert.equal(await p.evaluate(()=>window.quietAudioCalls),0);
    await reading.getByRole('button',{name:'‹ 備考計畫',exact:true}).click();
    assert.match(await p.locator('#tp17Daily').textContent(),/已讀 30\/30；認讀 0\/30，默寫 0\/30/);
    assert.match(await p.locator('#tp17Daily').textContent(),/文法已讀/);
    assert.match(await p.locator('#tpdgDailyCard').textContent(),/已掌握 0\/2/,'legacy quiet reading must not mark either daily grammar point as mastered');
    await p.locator('#topik17Plan [data-tp="muse17-vocab"]').click();
    assert.equal(await p.locator('#tpFoxRows li:first-child b').textContent(),first);
    await p.locator('[data-tp="close"]').click();
    assert.match(await home.locator('#banaTopikQuietProgress').textContent(),/單字已讀 30\/30.*文法已讀/);
    await p.reload({waitUntil:'domcontentloaded'});
    await home.getByRole('button',{name:'安靜讀',exact:true}).click();
    assert.match(await reading.locator('#tpQuietProgress').textContent(),/30\/30/);
    assert.equal(await reading.locator('#tpQuietGrammar').getAttribute('aria-pressed'),'true');
    assert.equal(await p.evaluate(()=>window.quietAudioCalls),0);
    console.log('Quiet mode reuses daily TOPIK words, shares read progress and does not play audio or mark tests as passed.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
