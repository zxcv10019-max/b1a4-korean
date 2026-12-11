const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const html=readFileSync(process.argv[2]||'index.html'),url='http://127.0.0.1:49125/index.html';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await page.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.evaluate(()=>{
      window.typoPrompt='';
      window.typoMock='[]';
      window.runAiAssist=async(_button,prompt,receive)=>{window.typoPrompt=prompt;receive(window.typoMock);};
      localStorage.setItem('b1a4OpenAiKey','not-a-real-key');
      const id=folders.push({
        name:'韓中校對測試',content:'곡기\t肉\n곡기\t穀氣\n고기\t肉類\n고기 / 곡기\t肉\n사과\t香蕉\n곡기\t這句在說肉，不是單字'
      })-1;
      goPage('library');editFolderFromCard(id);
    });
    const entry=page.locator('button[onclick="aiCheckFolderTypos(this)"]:visible').first();
    await entry.click();
    const modal=page.locator('#typoCheckMask'), result=modal.locator('.sen-grammar-card');
    assert.equal(await modal.isVisible(),true);
    assert.equal(await result.count(),2,'A model miss still yields local known findings without false positives');
    assert.match(await result.first().textContent(),/곡기 → 고기.*詞義不符/s);
    assert.equal(await result.first().getByRole('button',{name:/套用修正/}).count(),1);
    assert.match(await result.nth(1).textContent(),/同張卡已包含 고기/);
    assert.equal(await result.nth(1).getByRole('button',{name:/套用修正/}).count(),0);
    const before=await page.evaluate(()=>editorCards.map(c=>[c.term,c.definition]));
    assert.deepEqual(before,[['곡기','肉'],['곡기','穀氣'],['고기','肉類'],['고기 / 곡기','肉'],['사과','香蕉'],['곡기','這句在說肉，不是單字']]);
    const prompt=await page.evaluate(()=>window.typoPrompt);
    assert.match(prompt,/關聯|詞義/);
    assert.match(prompt,/"kr":"사과","zh":"香蕉"/);
    assert.doesNotMatch(prompt,/"zh":"穀氣"/);
    await result.first().getByRole('button',{name:/套用修正/}).click();
    assert.deepEqual(await page.evaluate(()=>editorCards.map(c=>[c.term,c.definition])),[['고기','肉'],...before.slice(1)]);
    await modal.getByRole('button',{name:'關閉',exact:true}).click();
    await page.evaluate(()=>{
      const cards=JSON.parse(window.typoPrompt.split('\n').find(line=>line.startsWith('[{')));
      const index=cards.find(card=>card.kr==='사과').index;
      window.typoMock=JSON.stringify([{index,kind:'meaning',issue:'韓中詞義不符，需確認原意',suggestion:''},{index,kind:'meaning',issue:'重複項目',suggestion:'바나나'}]);});

    await entry.click();
    assert.equal(await result.count(),2);
    const uncertain=result.filter({hasText:'需確認原意'});
    assert.equal(await uncertain.getByRole('button',{name:/套用修正/}).count(),0);
    await modal.getByRole('button',{name:'關閉',exact:true}).click();
    // A later card edit must invalidate an old bilingual suggestion.
    await page.evaluate(()=>{editorCards[0].term='곡기';window.typoMock='[]';});
    await entry.click();
    await page.evaluate(()=>{editorCards[0].definition='穀氣';});
    await result.first().getByRole('button',{name:/套用修正/}).click();
    assert.deepEqual(await page.evaluate(()=>[editorCards[0].term,editorCards[0].definition]),['곡기','穀氣']);
    assert.match(await modal.locator('#banaTypoNotice').textContent(),/未套用/);
    await modal.getByRole('button',{name:'關閉',exact:true}).click();
    await page.evaluate(()=>{editorCards[0].definition='肉';localStorage.removeItem('b1a4OpenAiKey');window.typoPrompt='';});
    await entry.click();
    assert.equal(await result.count(),2);
    assert.equal(await modal.getByRole('button',{name:/繼續用 AI/}).count(),1);
    assert.equal(await page.evaluate(()=>window.typoPrompt),'','offline known checks never send a request by themselves');
    assert.ok(await modal.locator('.hero-modal').evaluate(m=>m.scrollWidth<=m.clientWidth+2));
    console.log('AI typo check: exact meat/grain mismatch caught with empty AI output or without a key, valid similar words retained, suggestions only, stale-safe.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
