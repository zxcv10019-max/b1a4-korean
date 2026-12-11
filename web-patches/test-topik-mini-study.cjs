const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const url='http://127.0.0.1:49812/b1a4-korean/desktop.html?desktopOpacity=1';
const html=readFileSync(process.argv[2]||'index.html');
const skin=readFileSync('desktop-transparent/skin.js','utf8');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{
    const p=await browser.newPage({viewport:{width:460,height:580}});
    p.on('pageerror', e=>console.error('Page error:',e.message));
    await p.clock.setFixedTime(new Date('2026-12-12T02:00:00Z'));
    await p.addInitScript(()=>{
      window.opEvents=[];
      window.banaDesktop={
        opacity:async()=>100,setOpacity:async n=>window.opEvents.push(n),
        onOpacity(){},onStudyMode(fn){window.testStudyMode=fn;},studyMode:async()=>false,onStudyUnavailable(){},
        selectStudy:async b=>{window.banaTopik.setMiniStudy(b);window.testStudyMode(b);},
      };
      localStorage.setItem('b1a4GrammarPoints',JSON.stringify([{id:'fixture',title:'我的試讀句型',meaning:'這筆是測試用資料',examples:[{kr:'안녕하세요.',zh:'您好。'}]}]));
    });
    await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.addScriptTag({content:skin});
    const home=p.locator('#banaTopikToday');
    await home.getByRole('button',{name:'安靜讀',exact:true}).click();
    assert.equal(await p.locator('#tpQuietProgress').textContent(),'已讀 0/30');
    const first=await p.locator('.tp-quiet-words li:first-child b').textContent();
    const grammarLength=await p.evaluate(()=>JSON.parse(localStorage.getItem('b1a4GrammarPoints')).length);
    await p.evaluate(()=>window.banaDesktop.selectStudy(true));
    const study=p.locator('.bana-mini-dialog'),bar=p.locator('#bana-desktop-tools');
    assert.equal(await study.getByRole('heading',{name:'小狐狸讀書窗'}).isVisible(),true);
    assert.equal(await study.getByRole('button',{name:'背單字'}).isVisible(),true);
    assert.equal(await study.locator('.tp-quiet-words li').count(),30);
    await study.locator('[data-quiet-i="0"]').check();
    assert.equal(await study.locator('#tpQuietProgress').textContent(),'已讀 1/30');
    const range=bar.locator('input');
    assert.equal(await range.getAttribute('min'),'10');
    await range.evaluate(e=>{e.value='65';e.dispatchEvent(new Event('input',{bubbles:true}));});
    await bar.getByRole('button',{name:'恢復 100% 不透明度'}).click();
    assert.deepEqual(await p.evaluate(()=>window.opEvents),[65,100]);
    assert.equal(await bar.locator('[data-action="autoHide"]').isVisible(),false);
    assert.equal(await bar.locator('[data-action="pin"]').isVisible(),false);
    assert.equal(await bar.locator('[data-action="collapse"]').isVisible(),false);
    await study.getByRole('button',{name:'默寫',exact:true}).click();
    await study.locator('#tp17DictationInput').fill(first);
    await study.getByRole('button',{name:'確認',exact:true}).click();
    assert.match(await study.locator('#tpBody [role="status"]').textContent(),/^正確/);
    await study.getByRole('button',{name:'下一題',exact:true}).click();
    await study.getByRole('button',{name:'文法',exact:true}).click();
    await study.getByRole('button',{name:'標記文法已讀',exact:true}).click();
    assert.equal(await study.locator('#tpQuietGrammar').getAttribute('aria-pressed'),'true');
    await study.getByText('我的文法（'+grammarLength+'）',{exact:true}).click();
    await study.getByText('我的試讀句型',{exact:true}).click();
    assert.equal(await study.getByText('這筆是測試用資料',{exact:true}).isVisible(),true);
    await bar.getByRole('button',{name:'回到完整版',exact:true}).click();
    assert.equal(await study.count(),0);
    // The same previous DOM node is resumed, and re-opening reading shows latest data.
    await p.getByRole('button',{name:'‹ 備考計畫',exact:true}).click();
    assert.match(await p.locator('#tp17Daily').textContent(),/已讀 1\/30；已通過 1\/30/);
    assert.match(await p.locator('#tp17Daily').textContent(),/文法已讀/);
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('b1a4GrammarPoints')).length),grammarLength);
    await p.reload({waitUntil:'domcontentloaded'});
    await p.evaluate(()=>window.banaTopik.setMiniStudy(true));
    assert.equal(await p.locator('#tpQuietProgress').textContent(),'已讀 1/30');
    console.log('PASS: compact study, native-slider IPC contract, dictation and grammar, full mode reads same progress, and reload retains progress');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
