const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const html=readFileSync(process.argv[2]||'index.html');
const baseline=process.env.COMPACT_BASELINE&&readFileSync(process.env.COMPACT_BASELINE);
const url='http://127.0.0.1:49119/index.html';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{
    for(const [width,height,mobile] of [[393,823,true],[320,660,true],[1100,850,false]]){
      const snapshots=[];
      for(const [data,prior] of [[baseline,true],[html,false]]){
        if(!data)continue;
        const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
        await p.clock.setFixedTime(new Date('2026-12-12T02:00:00Z'));
        await p.addInitScript(()=>window.testSpoken=[]);
        await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:data,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
        await p.goto(url,{waitUntil:'domcontentloaded'});
        await p.locator('#home.bt-home').waitFor();
        const sizes=async sels=>p.evaluate(sels=>sels.map(s=>{
          const e=document.querySelector(s);
          const c=getComputedStyle(e);
          return {height:Math.round(e.getBoundingClientRect().height),padding:c.padding,columns:c.gridTemplateColumns};
        }),sels);
        const snap={home:await sizes(['#home','.bottom-nav','.hero'])};
        if(mobile&&width===393){
          const errors=[];
          p.on('pageerror',e=>errors.push(e.message));
          for(const [page,selector] of [
            ['library','#library>.studio-heading'],['grammar','#grammar>.bl-page-heading'],
            ['listen','#listen .listening-card'],['profile','#profile>.card']]){
            await p.evaluate(page=>goPage(page),page);
            await p.locator(selector).first().waitFor();
            snap[page]=(await sizes([selector]))[0];
            const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
            assert.equal(overflow,false,page+' page should not extend horizontally');
            if(page==='library'&&!prior&&process.env.COMPACT_LIBRARY_PREVIEW)await p.screenshot({path:process.env.COMPACT_LIBRARY_PREVIEW});
          }
          await p.evaluate(()=>goPage('flash'));
          await p.locator('#foxNotebook').waitFor();
          snap.flash=(await sizes(['#foxNotebook .fox-head']))[0];
          await p.evaluate(()=>goPage('test'));
          await p.evaluate(()=>makeTestFromCards([{term:'글',definition:'文章'},{term:'물',definition:'水'}]));
          await p.locator('#test #questions .q').first().waitFor();
          snap.test=(await sizes(['#test #questions .q']))[0];
          assert.deepEqual(errors,[]);
          await p.evaluate(()=>goPage('home'));
        }
        await p.locator('.bottom-nav button[data-tab=topik]').click();
        const pane=p.locator('#tpMask .tp-dialog');
        if(mobile&&width===393&&!prior&&process.env.COMPACT_FOREST_PREVIEW)await p.screenshot({path:process.env.COMPACT_FOREST_PREVIEW});
        const tp=name=>p.locator('#tpMask [data-tp="'+name+'"]');
        await tp('read').click(); // enter from near the bottom of the plan.
        if(mobile&&!prior)assert.equal(await pane.evaluate(x=>x.scrollTop),0,'new exam starts at the header');
        await p.locator('#tpMask .tp-map summary').click();
        await tp('jump').nth(23).click();
        assert.equal(await p.locator('#tpQuestionTitle').textContent(),'버스로 회사까지 얼마나 걸립니까?');
        if(prior||!mobile)await pane.evaluate(x=>x.scrollTop=0);
        assert.match(await p.locator('.tp-exam-top b').textContent(),/閱讀 · 24\/40/);
        assert.equal(await p.locator('#tpTimer').textContent(),'60:00');
        assert.deepEqual(await tp('answer').allTextContents(),['①2시간','②30분','③10분','④1시간']);
        snap.exam=await sizes(['#tpMask .tp-head','.tp-question','.tp-stimulus','.tp-question .tp-options','.tp-options button']);
        if(mobile&&!prior){
          const boxes=await p.locator('.tp-question').evaluate(card=>{
            const opts=[...card.querySelectorAll('[data-tp=answer]')];
            const last=opts.at(-1).getBoundingClientRect(), foot=card.querySelector('.tp-actions').getBoundingClientRect();
            return {buttonMin:Math.min(...opts.map(x=>x.getBoundingClientRect().height)),
              lastBottom:last.bottom,footBottom:foot.bottom,innerHeight:window.innerHeight,cardOverflow:card.scrollWidth>card.clientWidth+2};
          });
          assert.equal(boxes.cardOverflow,false);
          assert.ok(boxes.buttonMin>=44);
          assert.ok(boxes.lastBottom<boxes.innerHeight && boxes.footBottom<boxes.innerHeight,JSON.stringify(boxes));
          assert.equal((await p.locator('.tp-options').evaluate(e=>getComputedStyle(e).gridTemplateColumns)).split(' ').length,width>=350?2:1);
        }
        if(mobile&&width===393&&process.env.COMPACT_QUESTION_PREVIEW)
          await p.screenshot({path:prior?process.env.COMPACT_QUESTION_BEFORE:process.env.COMPACT_QUESTION_PREVIEW});
        await tp('answer').nth(1).click();
        assert.equal(await tp('answer').nth(1).getAttribute('aria-pressed'),'true');
        await tp('next').click();
        assert.match(await p.locator('.tp-exam-top b').textContent(),/閱讀 · 25\/40/);
        await tp('home').click();
        await tp('resume').click();
        assert.match(await p.locator('.tp-exam-top b').textContent(),/閱讀 · 25\/40/);
        await tp('prev').click();
        assert.equal(await tp('answer').nth(1).getAttribute('aria-pressed'),'true');
        assert.deepEqual(await p.evaluate(()=>window.testSpoken),[]);
        snapshots.push(snap);
        await p.close();
      }
      if(baseline){
        assert.deepEqual(snapshots[0].home,snapshots[1].home,'do not compact the Home or bottom navbar');
        if(mobile){
          assert.ok(snapshots[1].exam[1].height<snapshots[0].exam[1].height*.77,JSON.stringify(snapshots));
          for(const k of ['library','grammar','listen','profile','flash'])if(snapshots[0][k])
            assert.ok(snapshots[1][k].height<snapshots[0][k].height,k+' should be more compact');
        }else assert.deepEqual(snapshots[0].exam,snapshots[1].exam,'desktop stays unchanged');
      }
      console.log(JSON.stringify({width,phone:mobile,baseline:baseline?snapshots[0].exam[1].height:null,compact:snapshots.at(-1).exam[1].height}));
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
