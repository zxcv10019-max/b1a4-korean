const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const html=readFileSync(process.argv[2]||'index.html');
const url='http://127.0.0.1:49638/index.html';
const date=Date.parse('2026-12-12T02:00:00Z');
const day=Math.floor((date+8*3600000)/86400000);
const plan='bana_topik_april_17week_v1';
const pairs=[
 ['가족','家人'],['부모님','父母'],['아버지','父親'],['어머니','母親'],['형','哥哥（男性稱呼）'],['오빠','哥哥（女性稱呼）'],
 ['누나','姊姊（男性稱呼）'],['언니','姊姊（女性稱呼）'],['동생','弟弟、妹妹'],['친구','朋友'],
 ['학생','學生'],['선생님','老師'],['회사원','公司職員'],['학교','學校'],['집','家'],['도서관','圖書館'],
 ['식당','餐廳'],['가게','商店'],['병원','醫院'],['공원','公園'],['우유','牛奶'],['고기','肉'],['사과','蘋果'],
 ['오리','鴨子'],['여우','狐狸'],['나무','樹'],['나라','國家'],['라디오','收音機'],['오이','小黃瓜'],['아이','孩子'],
];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  for(const vp of [{width:390,height:844},{width:320,height:720},{width:1100,height:900}]){
   const page=await browser.newPage({viewport:vp,isMobile:vp.width<500,hasTouch:vp.width<500});
   await page.clock.setFixedTime(new Date(date));
   await page.addInitScript(({pairs,plan})=>{
     const bank='b1a4_green_study_empty_v3';
     if(!localStorage.getItem(bank))localStorage.setItem(bank,JSON.stringify([{name:'我的單字',languageFolderId:'test-notebook',content:pairs.map(x=>x.join('\t')).join('\n')}]));
     if(!localStorage.getItem(plan))localStorage.setItem(plan,JSON.stringify({days:{},wordDays:{},banks:['id:test-notebook']}));
     window.said=[];
     Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[],cancel(){},addEventListener(){},removeEventListener(){},speak:u=>window.said.push(u.text)}});
   },{pairs,plan});
   await page.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const book=page.locator('.tp-fox-notebook'), row=book.locator('#tpFoxRows li');
   const launch=()=>page.locator('#banaTopikToday [data-prep-home="prep-words"]').click();
   const mode=x=>book.locator('[data-mode="'+x+'"]');
   const start=()=>book.locator('[data-tp="muse17-vocab-start"]').click();
   const read=()=>page.evaluate(({plan,day})=>JSON.parse(localStorage.getItem(plan)).wordDays[day],{plan,day});
   if(vp.width===1100){
    await page.locator('#banaTopikBottomNav').click();
    assert.equal(await page.locator('.tp-fox-brand .tp-fox-brand-mascot').count(),1);
    await page.locator('#tpMask [data-tp="close"]').click();
   }
   await launch();
   assert.equal(await page.locator('#tpTodayVocabTitle').textContent(),'狐狸的單字練習本');
   const sprites=await page.evaluate(()=>{
    const fox=getComputedStyle(document.querySelector('.tp-fox-home-mascot'));
    const home=getComputedStyle(document.querySelector('.hero-topbar-logo'),'::before');
    return {same:fox.backgroundImage===home.backgroundImage&&fox.backgroundImage!=='none'&&fox.backgroundPosition===home.backgroundPosition&&fox.backgroundSize===home.backgroundSize,box:document.querySelector('.tp-fox-home-mascot').getBoundingClientRect().width};
   });
   assert.ok(sprites.same&&sprites.box>=64,'TOPIK uses precisely the Home header fox crop');
   assert.equal(await book.locator('.tp-fox-story-art,.tp-fox-sticker').count(),0);
   const modern=html.includes('BANA_CHINESE_MEANING_DICTATION_V1');
   const counters=async()=> (await book.locator('[data-progress-mode]').allTextContents()).map(x=>x.replace(/^默寫中文 /,'認讀 '));
   assert.deepEqual(await counters(),['認讀 0/30','默寫 0/30']);
   const tabs=book.getByRole('tablist',{name:'今日單字組別'}).getByRole('tab');
   assert.equal(await tabs.count(),3);
   assert.deepEqual(await tabs.allTextContents(),['第 1 組01–10','第 2 組11–20','第 3 組21–30']);
   assert.equal(await tabs.nth(0).getAttribute('aria-selected'),'true');
   assert.equal(await tabs.nth(0).getAttribute('tabindex'),'0');
   assert.equal(await tabs.nth(1).getAttribute('tabindex'),'-1');
   assert.equal(await book.getByRole('tabpanel').getAttribute('aria-labelledby'),'tpFoxGroupTab0');
   assert.deepEqual(await row.locator('b').allTextContents(),pairs.slice(0,10).map(x=>x[0]));
   assert.equal(await row.first().locator('.tp-fox-zh').textContent(),'家人');
   const measure=await book.evaluate(el=>({overflow:el.scrollWidth-el.clientWidth,gap:el.querySelector('.tp-fox-zh').getBoundingClientRect().x-el.querySelector('.tp-fox-ko').getBoundingClientRect().x}));
   assert.ok(measure.overflow<=2&&measure.gap>=75,JSON.stringify(measure));
   assert.ok(await book.locator('[data-tp="muse17-vocab-start"]').evaluate(b=>b.getBoundingClientRect().top<window.innerHeight-12));
   if(vp.width===390&&process.env.FOX_PREVIEW)await page.screenshot({path:process.env.FOX_PREVIEW});
   const pre=await read();
   assert.deepEqual(await page.evaluate(()=>window.said),[]);
   await book.getByRole('button',{name:'播放 가족',exact:true}).click();
   assert.deepEqual(await page.evaluate(()=>window.said),['가족']);
   await book.getByRole('button',{name:'遮住韓文',exact:true}).click();
   assert.equal(await row.locator('[lang=ko],button').count(),0);
   assert.equal(await row.first().locator('.tp-fox-zh').textContent(),'家人');
   await book.getByRole('button',{name:'遮住中文',exact:true}).click();
   assert.equal(await row.locator('.tp-fox-zh').count(),0);
   await book.getByRole('button',{name:'顯示中文',exact:true}).click();
   for(let g=1;g<3;g++){
    await tabs.nth(g).click();
    assert.equal(await tabs.nth(g).getAttribute('aria-selected'),'true');
    assert.equal(await book.getByRole('tabpanel').getAttribute('aria-labelledby'),'tpFoxGroupTab'+g);
    assert.deepEqual(await row.locator('b').allTextContents(),pairs.slice(g*10,g*10+10).map(x=>x[0]));
   }
   // Arrow navigation wraps; Home/End and re-rendered controls retain focus.
   await tabs.nth(2).press('ArrowRight');
   assert.equal(await tabs.nth(0).evaluate(el=>el===document.activeElement),true);
   assert.deepEqual(await row.locator('b').allTextContents(),pairs.slice(0,10).map(x=>x[0]));
   await tabs.nth(0).press('ArrowLeft');
   assert.equal(await tabs.nth(2).evaluate(el=>el===document.activeElement),true);
   await tabs.nth(2).press('Home');
   assert.equal(await tabs.nth(0).evaluate(el=>el===document.activeElement),true);
   await tabs.nth(0).press('End');
   assert.equal(await tabs.nth(2).evaluate(el=>el===document.activeElement),true);
   const post=await read();
   assert.deepEqual(post,pre,'reading, playing and hiding must not change quiz or bank progress');
   await mode('recognition').click();
   assert.equal(await tabs.nth(2).getAttribute('aria-selected'),'true');
   await start();
   assert.equal(await page.locator('#tpBody [data-tp="muse17-vocab-answer"]').count(),modern?0:4);
   assert.equal(await page.locator('.tp-sticker-quiz-cover').getAttribute('data-sticker-quiz'),'recognition');
   assert.deepEqual(await page.locator('.tp-sticker-answer-tag').evaluateAll(xs=>xs.map(x=>x.dataset.letter)),modern?[]:['A','B','C','D']);
   assert.equal(await page.locator('.tp-sticker-quiz-card').evaluate(x=>x.scrollWidth>x.clientWidth+2),false);
   if(vp.width===390&&process.env.STICKER_QUIZ_PREVIEW)
     await page.locator('#tpMask .tp-dialog').screenshot({path:process.env.STICKER_QUIZ_PREVIEW+'/認讀作答.png'});

   const rec=await page.locator(modern?'#tpBody .bana-meaning-word':'#tpBody .tp17-box h3').textContent();
   const translations=new Map(pairs),korean=new Map(pairs.map(([ko,zh])=>[zh,ko]));
   if(modern){const f=page.locator('#tpBody [data-chinese-meaning-form]');await f.locator('input').fill(translations.get(rec));await f.locator('[type=submit]').click();}
   else await page.getByRole('button',{name:translations.get(rec),exact:true}).click();
   assert.deepEqual((await read()).passesByMode,{recognition:[rec],dictation:[]});
   await page.locator('#tpBody [data-tp="muse17-vocab-list"]').click();
   assert.deepEqual(await counters(),['認讀 1/30','默寫 0/30']);
   await mode('dictation').click();
   assert.equal(await tabs.nth(2).getAttribute('aria-selected'),'true');
   await start();
   const firstDictation=korean.get(await page.locator('#tpBody .tp17-box h3').textContent());
   assert.equal(await page.locator('.tp-sticker-quiz-cover').getAttribute('data-sticker-quiz'),'dictation');
   assert.deepEqual(await page.locator('.tp-sticker-quiz-counts span').allTextContents(),['認讀 1/30','默寫 0/30']);
   assert.equal(await page.locator('.tp-sticker-quiz-card').evaluate(x=>x.scrollWidth>x.clientWidth+2),false);
   if(vp.width===390&&process.env.STICKER_QUIZ_PREVIEW)
     await page.locator('#tpMask .tp-dialog').screenshot({path:process.env.STICKER_QUIZ_PREVIEW+'/默寫作答.png'});

   await page.locator('#tp17DictationInput').fill(firstDictation);
   await page.locator('#tp17DictationForm button').click();
   assert.deepEqual((await read()).passed,[...new Set([rec,firstDictation])]);
   assert.deepEqual((await read()).passesByMode,{recognition:[rec],dictation:[firstDictation]});
   await page.locator('#tpBody [data-tp="muse17-vocab-list"]').click();
   assert.deepEqual(await counters(),['認讀 1/30','默寫 1/30']);
   await start();
   await page.locator('[data-tp="muse17-vocab-next"]').click();
   await page.locator('#tp17DictationInput').fill(korean.get(await page.locator('#tpBody .tp17-box h3').textContent()));
   await page.locator('#tp17DictationForm button').click();
   await page.locator('#tpBody [data-tp="muse17-vocab-list"]').click();
   assert.deepEqual(await counters(),['認讀 1/30','默寫 2/30']);
   if(vp.width===390&&process.env.MODE_PROGRESS_PREVIEW){
     await page.evaluate(()=>{document.querySelector('#tpMask .tp-dialog').scrollTop=0;});
     await page.screenshot({path:process.env.MODE_PROGRESS_PREVIEW});
   }
   await page.reload({waitUntil:'domcontentloaded'});
   await launch();
   await page.locator('#tpBody [data-tp="muse17-vocab-list"]').click();
   assert.deepEqual(await counters(),['認讀 1/30','默寫 2/30']);
   await book.getByRole('button',{name:'回備考頁'}).click();
   const task=page.locator('[data-forest-subject=word]');
   assert.deepEqual(await task.locator('.tp-daily-forest-chip').allTextContents(),['已讀 0/30','認讀 1/30','默寫 2/30']);
   assert.match(await page.locator('#banaTopikToday [data-prep-home="prep-words"] small').textContent(),/認讀 1\/30 · 默寫 2\/30/);
   await page.close();
  }
  console.log('TOPIK Fox: real mobile and desktop routes, mascot, all 30 across three groups, covers, click-only audio, mode switching and preserved quiz progress.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
