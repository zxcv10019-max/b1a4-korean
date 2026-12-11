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
        Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices(){return [{lang:'ko-KR',name:'Test Korean'}]},cancel(){},addEventListener(){},removeEventListener(){},speak(x){window.testDailySpoken.push(x.text)}}});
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
    console.log('TOPIK daily forest: 4 real tasks, Home sprite, official links, checks, persisted route and silent entry, study vs review, no overflow at 320/390/1150.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
