const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {chromium}=require('playwright');
const content=readFileSync(process.argv[2]||'index.html'), url='http://127.0.0.1:49643/index.html';
const day='2026-12-12T02:00:00Z',review='2026-12-18T02:00:00Z';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
  try{
    for(const size of [{width:390,height:844},{width:320,height:750},{width:1150,height:900}]){
      const p=await browser.newPage({viewport:size,isMobile:size.width<500,hasTouch:size.width<500});
      await p.clock.setFixedTime(new Date(day));
      await p.addInitScript(()=>{window.testDailySpoken=[];
        Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text}}});
        Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices(){return [{lang:'ko-KR',name:'Test Korean'}]},cancel(){},addEventListener(){},removeEventListener(){},speak(x){window.testDailySpoken.push(x.text);window.testDailyLast=x}}});
      });
      await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:content,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
      p.on('dialog',x=>x.accept());
      await p.goto(url,{waitUntil:'domcontentloaded'});
      await p.locator('#banaTopikToday [data-prep-home="plan"]').click();
      const g=p.locator('.tp-daily-forest-grid'), task=name=>g.locator('[data-forest-subject="'+name+'"]');
      assert.deepEqual(await g.locator('article header b').allTextContents(),['單字','文法','聽力','閱讀']);
      assert.deepEqual(await g.locator('article header span').allTextContents(),['15 分鐘','20 分鐘','15 分鐘','10 分鐘']);
      assert.deepEqual(await g.locator('.tp-daily-forest-friend-name').allTextContents(),
        ['狐狸的小書房','熊熊的句型筆記','鴨鴨的悄悄話','恐龍的故事角']);
      assert.deepEqual(await g.locator('.tp-daily-forest-icon').evaluateAll(els=>els.map(e=>Number.parseFloat(getComputedStyle(e,'::before').backgroundPositionX).toFixed(1))),
        ['0.0','33.3','66.7','100.0']);
      assert.deepEqual(await g.locator('article .tp-daily-forest-go').evaluateAll(x=>x.map(a=>a.dataset.tp)),['muse17-vocab','tpdg-open','muse17-listen','muse17-read']);
      assert.match(await task('word').textContent(),/已讀 0\/30/);
      assert.match(await task('grammar').textContent(),/已掌握 0\/2/);
      assert.match(await task('listen').getByRole('link',{name:'官方聽力'}).getAttribute('href'),/sType=h/);
      assert.match(await task('read').getByRole('link',{name:'官方閱讀'}).getAttribute('href'),/sType=r/);
      const actual=await g.evaluate(e=>({cols:getComputedStyle(e).gridTemplateColumns.split(' ').length,overflow:e.scrollWidth>e.clientWidth+2,
        same:getComputedStyle(document.querySelector('.tp-daily-forest-mascot')).backgroundImage===getComputedStyle(document.querySelector('.hero-topbar-logo'),'::before').backgroundImage}));
      assert.deepEqual(actual,{cols:size.width>730?2:1,overflow:false,same:true});
      if(size.width===390&&process.env.FOREST_PLAN_PREVIEW){
        await p.evaluate(()=>{
          const pane=document.querySelector('#tpMask .tp-dialog'), card=document.querySelector('.tp-daily-forest-cover');
          const header=document.querySelector('#tpMask .tp-head');
          pane.scrollTop+=card.getBoundingClientRect().top-header.getBoundingClientRect().bottom-6;
        });
        await p.screenshot({path:process.env.FOREST_PLAN_PREVIEW});
      }
      const pocket=p.locator('#tpDailyForestPocket');
      assert.equal(await pocket.count(),1);
      assert.equal(await p.locator('[data-forest-pocket=warm] a').count(),2);
      assert.match(await p.locator('[data-forest-pocket=warm] a').first().getAttribute('href'),/sNo=83.*sType=h/);
      assert.match(await p.locator('[data-forest-pocket=warm] a').last().getAttribute('href'),/sNo=83.*sType=r/);
      assert.equal(await p.locator('[data-forest-pocket=warm] [data-tp=muse17-record]').count(),1);
      assert.equal(await p.locator('#tp17Sources[data-forest-pocket=banks]>summary').count(),1);
      assert.equal(await p.locator('#tp17Whole[data-forest-pocket=weeks]>summary').count(),1);
      if(size.width===390&&process.env.FOREST_POCKET_PREVIEW){
        await p.evaluate(()=>{
          const pane=document.querySelector('#tpMask .tp-dialog'), card=document.querySelector('#tpDailyForestPocket');
          const header=document.querySelector('#tpMask .tp-head');
          pane.scrollTop+=card.getBoundingClientRect().top-header.getBoundingClientRect().bottom-6;
        });
        await p.screenshot({path:process.env.FOREST_POCKET_PREVIEW});
      }
      await p.locator('#tp17Sources>summary').click();
      assert.equal(await p.locator('#tp17Sources').evaluate(x=>x.open),true);
      await p.locator('#tp17Sources>summary').click();
      await p.locator('#tpStudySchedule > summary').click();
      await p.locator('#tp17Whole>summary').click();
      assert.equal(await p.locator('#tp17Outline li').count(),17);
      await p.locator('#tp17Whole>summary').click();
      const guide=p.locator('.tp-daily-forest-guide');
      await guide.locator('summary').click();
      assert.equal(await guide.locator('[data-forest-tip=grammar] p').isVisible(),true);
      await task('listen').getByRole('checkbox',{name:'已完成今天聽力'}).check();
      assert.equal(await task('listen').getByRole('checkbox',{name:'已完成今天聽力'}).isChecked(),true);
      assert.match(await task('listen').textContent(),/今天已完成/);
      assert.equal(await guide.locator('[data-forest-tip=grammar] p').isVisible(),true,'guide survives a progress redraw');
      await task('listen').getByRole('checkbox',{name:'已完成今天聽力'}).uncheck();
      assert.equal(await task('listen').getByRole('checkbox',{name:'已完成今天聽力'}).isChecked(),false);
      await task('grammar').locator('[data-tp=tpdg-open]').click();
      assert.equal(await p.locator('.tpdg-cards li').count(),2);
      await p.locator('[data-tp=tpdg-back]').click();
      await task('word').locator('[data-tp=muse17-vocab]').click();
      assert.equal(await p.locator('#tpFoxRows li').count(),10);
      assert.deepEqual(await p.evaluate(()=>window.testDailySpoken),[]);
      await p.locator('#tpMask [data-tp=close]').click();
      await p.locator('#banaTopikToday [data-prep-home="plan"]').click();
      const exam=p.getByRole('region',{name:'模考與閱讀加練'});
      const full=exam.locator('[data-forest-ticket=full]'), read=exam.locator('[data-forest-ticket=read]');
      assert.deepEqual(await exam.locator('article h4').allTextContents(),['完整模考','閱讀加練']);
      assert.deepEqual(await full.locator('p span').allTextContents(),['聽力 30 題 · 40 分','閱讀 40 題 · 60 分']);
      assert.match(await read.textContent(),/不用開聲音.*閱讀 40 題 · 60 分/);
      assert.equal(await exam.locator('#tpAudioStatus').count(),1);
      assert.equal(await exam.locator('.tp-forest-tickets').evaluate(x=>getComputedStyle(x).gridTemplateColumns.split(' ').length),2);
      assert.equal(await p.locator('#tpStudyMock').evaluate(x=>x.scrollWidth<=x.clientWidth+2),true);
      assert.equal(await exam.evaluate(x=>x.scrollWidth>x.clientWidth+2),false,'exam desk fits without horizontal scrolling');
      assert.equal(await exam.locator('article').evaluateAll(xs=>xs.every(x=>x.scrollWidth<=x.clientWidth+1&&x.querySelector('button').offsetHeight>=44)),true);
      if(size.width===390&&process.env.FOREST_EXAM_PREVIEW){
        await p.evaluate(()=>{
          const pane=document.querySelector('#tpMask .tp-dialog'), legacy=document.querySelector('.tp-legacy-course');
          const header=document.querySelector('#tpMask .tp-head');
          pane.scrollTop+=legacy.getBoundingClientRect().top-header.getBoundingClientRect().bottom-7;
        });
        await p.screenshot({path:process.env.FOREST_EXAM_PREVIEW,animations:'disabled'});
      }
      if(size.width===390){
        await p.evaluate(()=>{const s=window.speechSynthesis;s.getVoices=()=>[];window.testDailyVoice=s;});
        await full.getByRole('button',{name:'開始模考'}).click();
        assert.match(await exam.locator('#tpForestExamWarning').textContent(),/找不到韓語語音/);
        assert.equal(await exam.locator('#tpForestExamWarning').isVisible(),true);
        await read.getByRole('button',{name:'開始閱讀'}).click();
        assert.equal(await p.locator('.tp-exam-top b').textContent(),'閱讀 · 1/40');
        assert.equal(await p.locator('#tpTimer').textContent(),'60:00');
        assert.deepEqual(await p.evaluate(()=>window.testDailySpoken),[]);
        await p.locator('.tp-exam-top [data-tp=home]').click();
        await exam.getByRole('button',{name:'繼續作答'}).click();
        assert.equal(await p.locator('.tp-exam-top b').textContent(),'閱讀 · 1/40');
        await p.locator('.tp-exam-top [data-tp=home]').click();
        await p.evaluate(()=>{window.testDailyVoice.getVoices=()=>[{lang:'ko-KR',name:'Test Korean'}];});
        await exam.getByRole('button',{name:'試播韓語'}).click();
        assert.deepEqual(await p.evaluate(()=>window.testDailySpoken),['안녕하세요.']);
        assert.equal(await p.evaluate(()=>window.testDailyLast.rate),.72);
        await p.evaluate(()=>window.testDailyLast.onend());
        await p.waitForFunction(()=>window.testDailySpoken.length===2);
        await p.evaluate(()=>window.testDailyLast.onend());
        assert.deepEqual(await p.evaluate(()=>window.testDailySpoken),['안녕하세요.','오늘은 한국어를 공부해요.']);
        await full.getByRole('button',{name:'開始模考'}).click();
        assert.equal(await p.locator('.tp-exam-top b').textContent(),'聽力 · 1/30');
        assert.equal(await p.locator('#tpTimer').textContent(),'40:00');
        assert.deepEqual(await p.evaluate(()=>window.testDailySpoken),['안녕하세요.','오늘은 한국어를 공부해요.'],'full does not autoplay');
        await p.locator('[data-tp=submit]').click();
        assert.equal(await p.locator('.tp-exam-top b').textContent(),'閱讀 · 1/40');
        assert.equal(await p.locator('#tpTimer').textContent(),'60:00');
        await p.locator('[data-tp=submit]').click();
        assert.match(await p.locator('.tp-result').textContent(),/聽力 0\/30 · 閱讀 0\/40/);
        await p.locator('[data-tp=home]').click();
        assert.equal(await p.locator('.tp-history [data-tp=history]').count(),1);
      }
      await p.close();
    }
    const day7=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await day7.clock.setFixedTime(new Date(review));
    await day7.route('**/*',r=>r.request().url()===url?r.fulfill({body:content,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
    await day7.goto(url,{waitUntil:'domcontentloaded'});
    await day7.locator('#banaTopikToday [data-prep-home="plan"]').click();
    assert.equal(await day7.locator('.tp-daily-forest-grid').count(),0);
    assert.equal(await day7.locator('#tpDailyForestPocket').count(),1);
    assert.equal(await day7.locator('[data-forest-pocket=warm]').count(),0);
    assert.match(await day7.locator('#tp17Daily').textContent(),/複習這週/);
    console.log('TOPIK daily forest: 4 real tasks, Home sprite, official links, checks, persisted route and silent entry, study vs review, exam tickets, audio/resume, full timing and scoring, no overflow at 320/390/1150.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
