const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||'index.html'),url='http://127.0.0.1:49216/index.html';
const PLAN='bana_topik_april_17week_v1',DAY='2026-12-16',NOW=DAY+'T10:25:00+08:00';
const lesson={name:'認讀測試',languageFolderId:'test-cn-30',content:Array.from({length:30},(_,i)=>'단어'+(i+1)+'\t'+(i%2===0?'廁所':'計程車')).join('\n')};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:390,height:740},isMobile:true,hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.clock.setFixedTime(new Date(NOW));
 await p.addInitScript(({lesson,PLAN})=>{
  localStorage.setItem('b1a4_green_study_empty_v3',JSON.stringify([lesson]));
  localStorage.setItem(PLAN,JSON.stringify({days:{},wordDays:{},banks:['id:'+lesson.languageFolderId]}));
 },{lesson,PLAN});
 await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
 await p.goto(url,{waitUntil:'domcontentloaded'});
 assert.deepEqual(await p.evaluate(()=>[
  ['洗手間','廁所'],['出租車','計程車'],['詢問！','問（動詞）'],['道路','路線、道路'],['霧','下雨'],['不喜歡','喜歡'],['眼睛','眼鏡'],['寒假','學校放假'],['廁所，眼鏡','廁所'],['é','e'],
 ].map(pair=>banaChineseMeaning.compare(...pair))),[true,true,true,true,false,false,false,false,false,false]);
 const state=()=>p.evaluate(p=>Object.values(JSON.parse(localStorage.getItem(p)).wordDays).find(x=>x.keys.length===30),PLAN);
 await p.locator('#banaTopikToday [data-prep-home=prep-words]').tap();
 const body=p.locator('#tpBody');
 await body.locator('[data-tp=muse17-vocab-mode][data-mode=recognition]').tap();
 await body.locator('[data-tp=muse17-vocab-start]').first().tap();
 const form=body.locator('[data-chinese-meaning-form]'),input=form.locator('input'),send=form.locator('[type=submit]');
 assert.equal(await body.locator('.tp-options').count(),0);
 await input.tap();
 await p.evaluate(()=>{window.seedInput=document.activeElement;Object.defineProperty(visualViewport,'height',{get:()=>400,configurable:true});visualViewport.dispatchEvent(new Event('resize'));});
 const alternative=ko=>Number(ko.slice(2))%2===1?'洗手間':'的士';
 const q=await form.locator('label').innerText();assert.match(q,/^단어[0-9]+$/);
 await input.fill(alternative(q));
 await input.evaluate(el=>el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));
 await input.press('Enter');assert.match(await send.innerText(),/確認/);
 await input.evaluate(el=>el.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));
 assert.ok(await send.evaluate(el=>el.getBoundingClientRect().bottom<=401));
 await send.tap();assert.match(await form.locator('[role=status]').innerText(),/^正確/);
 assert.deepEqual((await state()).passesByMode.recognition,[q]);assert.deepEqual((await state()).passesByMode.dictation,[]);
 await send.tap();const q2=await form.locator('label').innerText();assert.notEqual(q2,q);
 assert.equal(await input.evaluate(el=>el===seedInput&&document.activeElement===el),true);
 await input.fill(alternative(q2));await input.press('Enter');assert.match(await form.locator('[role=status]').innerText(),/^正確/);
 await send.tap();
 await input.fill('另一種可接受的翻譯');await send.tap();
 assert.match(await form.locator('[role=status]').innerText(),/參考答案/);
 assert.equal((await state()).passesByMode.recognition.length,2);
 const override=form.getByRole('button',{name:'意思相同，算對'});
 await override.tap();
 await form.getByRole('status').filter({hasText:/^正確/}).waitFor({timeout:5000});
 assert.equal((await state()).passesByMode.recognition.length,3);
 assert.deepEqual((await state()).passesByMode.dictation,[]);
 await form.locator('input').blur();
 await p.locator('#tpMask [data-tp=close]').tap();
 await p.evaluate(()=>window.banaTopik.setMiniStudy(true));
 const mini=p.locator('.bana-mini-head');
 await body.getByRole('button',{name:'默寫中文',exact:true}).tap();
 assert.ok(await body.locator('#tp17ChineseMeaningInput').isVisible());
 assert.equal((await state()).passesByMode.recognition.length,3);
 await body.getByRole('button',{name:'‹ 回單字組別'}).tap();
 await mini.getByRole('button',{name:'每日必背'}).tap();
 const pocket=p.locator('#tpBody[data-bwp-mini]');
 const app=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('bana_daily_word_pocket_v1')));
 const dict=()=>pocket.locator('.bwp-list li').evaluateAll(rows=>Object.fromEntries(rows.map(r=>[r.querySelector('strong').textContent,r.querySelector('.bwp-meaning').textContent])));
 async function answer(){
  const answers=await dict();
  await pocket.getByRole('button',{name:/默寫中文 0\/10/}).tap();
  const card=pocket.locator('[data-bwp-meaning]'),word=await card.locator('label[lang=ko]').innerText();
  await card.locator('input').fill(answers[word]);await card.getByRole('button',{name:'確認'}).tap();
  assert.match(await card.getByRole('status').innerText(),/^正確/);
  await card.locator('input').blur();
  await card.getByRole('button',{name:'‹ 回這組單字'}).tap();return word;
 }
 const before=(await app()).days[DAY].passed;
 const core=await answer();assert.deepEqual((await app()).days[DAY].passed,before);assert.deepEqual((await app()).days[DAY].recognition,[core]);
 await pocket.locator('[data-bwp-bubble-tab]').tap();const bubble=await answer();
 assert.deepEqual((await app()).bubbleDays[DAY].recognition,[bubble]);assert.deepEqual((await app()).bubbleDays[DAY].passed,[]);
 await p.evaluate(()=>window.banaTopik.setMiniStudy(false));
 await p.locator('#home .bwp-entry').tap();
 const full=p.locator('#banaDailyWordsPage.active');
 await full.getByRole('button',{name:/默寫中文 1\/10/}).tap();
 assert.ok(await full.locator('#bwpChineseMeaningInput').isVisible());
 assert.deepEqual((await app()).days[DAY].passed,before);
 assert.deepEqual(errors,[]);
 console.log('PASS Chinese typed recognition in TOPIK full/mini, daily mini and Bubble; equivalents, no false positives, review, IME, stable Next with keyboard viewport, existing Korean mode stays separate.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
