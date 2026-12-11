const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const html=readFileSync(process.argv[2]||'index.html'), url='http://127.0.0.1:49618/index.html';
const day='2026-12-12T02:00:00Z';
const dayNumber=Math.floor((Date.parse(day)+8*3600000)/86400000);
const plan='bana_topik_april_17week_v1';
const fixture={name:'默寫測試',languageFolderId:'test-today-30',content:Array.from({length:30},(_,i)=>'단어'+(i+1)+'\t詞義'+(i+1)).join('\n')};
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await p.clock.setFixedTime(new Date(day));
    await p.addInitScript(({fixture,plan})=>{
      const bank='b1a4_green_study_empty_v3';
      if(localStorage.getItem(bank)===null)localStorage.setItem(bank,JSON.stringify([fixture]));
      if(localStorage.getItem(plan)===null)localStorage.setItem(plan,JSON.stringify({days:{},wordDays:{},banks:['id:'+fixture.languageFolderId]}));
      window.todayVoiceCalls=[];
      Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
        getVoices:()=>[],cancel(){},addEventListener(){},removeEventListener(){},
        speak:u=>window.todayVoiceCalls.push(u.text),
      }});
    },{fixture,plan});
    p.on('dialog',d=>d.accept());
    await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
    await p.goto(url,{waitUntil:'domcontentloaded'});
    const start=p.locator('#banaTopikToday [data-prep-home="prep-words"]');
    const t=x=>p.locator('#tpBody [data-tp="'+x+'"]');
    const state=()=>p.evaluate(({plan,dayNumber})=>JSON.parse(localStorage.getItem(plan)).wordDays[dayNumber],{plan,dayNumber});
    const words=p.locator('#tpBody .tp17-words li b');
    const preview=p.locator('#tpFoxRows li b'), pick=p.locator('#tpFoxGroup');
    const input=p.locator('#tp17DictationInput');
    const question=p.locator('#tpBody .tp17-box h3');
    const submit=async (inputText)=>{
      await input.fill(inputText);
      await p.locator('#tp17DictationForm button').click();
      await t('muse17-vocab-next').click();
    };
    await start.click();
    assert.equal(await p.locator('#tpTodayVocabTitle').textContent(),'狐狸的單字練習本');
    assert.equal(await pick.getByRole('tab').count(),3);
    for(let g=0;g<3;g++){
      await pick.getByRole('tab').nth(g).click();
      assert.deepEqual(await preview.allTextContents(),Array.from({length:10},(_,i)=>'단어'+(i+g*10+1)));
    }
    await t('muse17-vocab-start').first().click();
    const key=async()=>String(await question.textContent()).replace('詞義','단어');
    const wrong=[await key()];
    await submit('wrong');
    const resume=await key();
    await t('muse17-vocab-list').click();
    assert.equal(await preview.count(),10);
    await t('muse17-vocab-start').first().click();
    assert.equal(await key(),resume);
    for(let i=2;i<=30;i++){
      const word=await key();
      if(i===13)wrong.push(word);
      await submit(i===13?'wrong':word);
    }
    const summary=p.locator('#tp17WeakSummary');
    assert.equal(await summary.getByRole('heading').textContent(),'本輪還不熟');
    assert.deepEqual((await words.allTextContents()).sort(),wrong.sort());
    assert.equal((await state()).passed.length,28);
    await p.locator('#tpMask [data-tp="close"]').click();
    await p.reload();
    await start.click();
    assert.deepEqual((await words.allTextContents()).sort(),wrong.sort());
    await t('muse17-vocab-retest').click();
    const fixed=await key();
    assert.ok(wrong.includes(fixed));
    await submit(fixed);
    await p.locator('#tpMask [data-tp="close"]').click();
    await p.reload();await start.click();
    const left=await key();
    assert.notEqual(left,fixed);
    await submit('wrong');
    assert.equal(await summary.getByRole('heading').textContent(),'重考後還不熟');
    assert.deepEqual(await words.allTextContents(),[left]);
    assert.equal((await state()).passed.length,29);
    assert.deepEqual((await state()).dictationRetestV1.retrySeen,[fixed,left]);
    assert.equal(await t('muse17-vocab-retest').count(),0,'No endless mandatory retests');
    assert.deepEqual(await p.evaluate(()=>window.todayVoiceCalls),[]);
    assert.equal(await summary.evaluate(el=>el.scrollWidth<=el.clientWidth+2),true);
    console.log('TOPIK dictation: actual 30-word preview, all 30 tested once, two weak words retested, persisted across reload, one remains, silent.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
