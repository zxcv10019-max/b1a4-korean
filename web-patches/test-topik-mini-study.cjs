const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const url='http://127.0.0.1:49812/b1a4-korean/desktop.html?desktopOpacity=1';
const html=readFileSync(process.argv[2]||'index.html');
const skin=readFileSync('desktop-transparent/skin.js','utf8');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{
    const p=await browser.newPage({viewport:{width:388,height:580}});
    p.on('pageerror', e=>console.error('Page error:',e.message));
    await p.clock.setFixedTime(new Date('2026-12-12T02:00:00Z'));
    await p.addInitScript(()=>{
      window.opEvents=[];
      window.foxPlayed=[];
      window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
      Object.defineProperty(window,'speechSynthesis',{value:{
        getVoices:()=>[{lang:'ko-KR'}],cancel(){},
        speak:u=>{window.foxPlayed.push({text:u.text,lang:u.lang,rate:u.rate});},
      }});
      window.banaDesktop={
        pin:()=>window.opEvents.push('pin'),autoHide:()=>window.opEvents.push('autoHide'),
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
    assert.equal(await study.getByRole('heading',{name:'狐狸的單字練習本'}).isVisible(),true);
    assert.equal(await study.getByRole('button',{name:'背單字'}).isVisible(),true);
    const rows=study.locator('#banaMiniFoxRows li'), group=study.locator('#banaMiniFoxGroup');
    assert.equal(await rows.count(),10);
    assert.equal(await group.locator('button[data-mini-fox-group]').count(),3);
    assert.equal(await study.locator('select#banaMiniFoxGroup').count(),0);
    assert.equal(await group.locator('[aria-pressed="true"]').innerText(),'第 1 組\n1–10');
    assert.ok(await group.locator('button').evaluateAll(items=>items.every(x=>x.getBoundingClientRect().right<=innerWidth&&x.getBoundingClientRect().top===items[0].getBoundingClientRect().top)));
    assert.equal(await rows.first().locator('[lang="ko"]').textContent(),first);
    assert.notEqual(await rows.first().evaluate(e=>getComputedStyle(e).backgroundColor),await rows.nth(1).evaluate(e=>getComputedStyle(e).backgroundColor));
    assert.equal(await rows.last().evaluate(e=>e.getBoundingClientRect().right<=innerWidth),true);
    const bubble=group.getByRole('button',{name:/泡泡/});
    assert.equal(await group.locator('button').count(),4);
    assert.ok(await group.locator('button').evaluateAll(items=>items.every(x=>x.getBoundingClientRect().right<=innerWidth&&x.getBoundingClientRect().top===items[0].getBoundingClientRect().top)));
    await bubble.click();
    const bubbleHost=study.locator('#banaMiniFoxBubbleHost');
    assert.equal(await bubble.getAttribute('aria-pressed'),'true');
    assert.equal(await bubbleHost.locator('.bwp-tab').first().isVisible(),false);
    assert.equal(await bubbleHost.locator('.bwp-word').count(),10);
    await bubbleHost.getByRole('button',{name:'開始泡泡默寫'}).click();
    await bubbleHost.locator('#bwpBubbleAnswer').waitFor();
    await group.locator('[data-mini-fox-group="1"]').click();
    assert.equal(await rows.count(),10);
    await bubble.click();
    await bubbleHost.locator('#bwpBubbleAnswer').waitFor();
    await group.locator('[data-mini-fox-group="0"]').click();
    assert.equal(await rows.first().locator('[lang="ko"]').textContent(),first);
    assert.equal(await study.locator('#tpQuietProgress').textContent(),'已讀 0/30');
    await rows.first().locator('[data-mini-fox-play]').click();
    assert.deepEqual(await p.evaluate(()=>window.foxPlayed),[{text:first,lang:'ko-KR',rate:.85}]);
    await study.getByRole('button',{name:'遮住韓文',exact:true}).click();
    assert.equal(await rows.first().locator('[lang="ko"]').isVisible(),false);
    assert.equal(await rows.first().locator('.bana-mini-fox-zh').isVisible(),true);
    await study.getByRole('button',{name:'遮住中文',exact:true}).click();
    assert.equal(await rows.first().locator('[lang="ko"]').isVisible(),true);
    assert.equal(await rows.first().locator('.bana-mini-fox-zh').isVisible(),false);
    await study.getByRole('button',{name:'顯示中文',exact:true}).click();
    const before=await p.evaluate(()=>localStorage.getItem('bana_fox_workbook_v2'));
    await study.locator('[data-mini-fox-i="0"]').click();
    assert.equal(await study.locator('#tpQuietProgress').textContent(),'已讀 1/30');
    await group.locator('[data-mini-fox-group="1"]').click();
    assert.equal(await group.locator('[data-mini-fox-group="1"]').getAttribute('aria-pressed'),'true');
    assert.notEqual(await rows.first().locator('[lang="ko"]').textContent(),first);
    await group.locator('[data-mini-fox-group="2"]').click();
    assert.equal(await group.locator('[data-mini-fox-group="2"]').getAttribute('aria-pressed'),'true');
    assert.equal(await rows.count(),10);
    await group.locator('[data-mini-fox-group="0"]').click();
    assert.equal(await group.locator('[data-mini-fox-group="0"]').getAttribute('aria-pressed'),'true');
    assert.equal(await study.locator('[data-mini-fox-i="0"]').getAttribute('aria-pressed'),'true');
    assert.equal(await p.evaluate(()=>localStorage.getItem('bana_fox_workbook_v2')),before);
    if(process.env.MINI_SCREENSHOT)await p.screenshot({path:process.env.MINI_SCREENSHOT});
    const range=bar.locator('input');
    assert.equal(await range.getAttribute('min'),'10');
    await range.evaluate(e=>{e.value='65';e.dispatchEvent(new Event('input',{bubbles:true}));});
    await bar.getByRole('button',{name:'恢復 100% 不透明度'}).click();
    assert.deepEqual(await p.evaluate(()=>window.opEvents),[65,100]);
    assert.equal(await bar.locator('[data-action="autoHide"]').isVisible(),true);
    assert.equal(await bar.locator('[data-action="pin"]').isVisible(),true);
    assert.equal(await bar.locator('[data-action="collapse"]').isVisible(),true);
    await bar.locator('[data-action="autoHide"]').click();
    await bar.locator('[data-action="pin"]').click();
    assert.deepEqual(await p.evaluate(()=>window.opEvents),[65,100,'autoHide','pin']);
    const groupScope=await rows.evaluateAll(elements=>Object.fromEntries(elements.map(row=>[
      row.querySelector('.bana-mini-fox-zh')?.textContent,row.querySelector('[lang="ko"]')?.textContent
    ])));
    assert.equal(Object.keys(groupScope).length,10);
    await study.getByRole('button',{name:'默寫',exact:true}).click();
    assert.match(await study.locator('.tp-grouped-dictation h3').textContent(),/第 1 組/);
    const question=await study.locator('.tp-grouped-dictation h4').textContent();
    const current=groupScope[question];
    assert.ok(current,'mini dictation must use a word from the selected group');
    await study.locator('#tp17DictationInput').fill(current);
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
    // Both directions are visible on the toolbar, without using the tray menu.
    const miniButton=bar.getByRole('button',{name:'開啟讀書小窗',exact:true});
    assert.equal(await miniButton.isVisible(),true);
    await miniButton.click();
    assert.equal(await study.isVisible(),true);
    assert.equal(await study.locator('#tpQuietProgress').textContent(),'已讀 1/30');
    assert.equal(await miniButton.isVisible(),false);
    await bar.getByRole('button',{name:'回到完整版',exact:true}).click();
    assert.equal(await study.count(),0);
    // The same previous DOM node is resumed, and re-opening reading shows latest data.
    await p.getByRole('button',{name:'‹ 備考計畫',exact:true}).click();
    assert.match(await p.locator('#tp17Daily').textContent(),/已讀 1\/30；認讀 0\/30，默寫 1\/30/);
    assert.match(await p.locator('#tp17Daily').textContent(),/文法已讀/);
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('b1a4GrammarPoints')).length),grammarLength);
    await p.reload({waitUntil:'domcontentloaded'});
    await p.evaluate(()=>window.banaTopik.setMiniStudy(true));
    assert.equal(await p.locator('#tpQuietProgress').textContent(),'已讀 1/30');
    console.log('PASS: Fox workbook layout, groups of ten, covers, Korean heart, native-slider IPC contract, dictation and grammar, full mode reads same progress, and reload retains progress');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

