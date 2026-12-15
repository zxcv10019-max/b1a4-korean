const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const url='http://127.0.0.1:49809/index.html',html=readFileSync(process.argv[2]||'index.html');
const native=process.env.TOPIK_NATIVE_BOOT?readFileSync(process.env.TOPIK_NATIVE_BOOT):null;
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{
    const p=await browser.newPage({viewport:{width:430,height:860}});
    // Keep coverage for the Korean TTS player used by older listening attempts.
    await p.clock.setFixedTime(new Date("2026-12-13T05:00:00Z"));
    await p.addInitScript(isNative=>{
      localStorage.setItem('b1a4_green_study_empty_v3',JSON.stringify([{
        name:'測試單字庫',languageFolderId:'speech-audio-test',
        direction:'termToDefinition',content:'가족\t家人\n친구\t朋友',
        cardMeta:{'가족':{pronunciation:'가족',examples:[{kr:'가족과 밥을 먹어요.',zh:'和家人吃飯。'}]}}
      }]));
      const spoken=[];window.banaPlayerMock=spoken;
      if(isNative){
        window.BanaAndroid={readLocalState:()=> '{}',saveLocalState(){},stopSpeech(){},speak(text,rate,id){spoken.push({text,rate,lang:'ko-KR',id});}};
      }else{
        Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text}}});
        Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
          getVoices:()=>[{lang:'en-US',name:'Test English'},{lang:'ko-KR',name:'Test Korean'}],cancel(){},addEventListener(){},removeEventListener(){},
          speak(u){spoken.push({text:u.text,rate:u.rate,lang:u.voice?.lang,utterance:u});}
        }});
      }
    },Boolean(native));
    await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):
      native&&r.request().url().endsWith('/android-boot.js')?r.fulfill({body:native,contentType:'application/javascript'}):r.fulfill({status:404,body:''}));
    p.on('dialog',dialog=>dialog.accept());
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.banaTopikPlayer&&window.banaStartFoxNotebook);
    await p.evaluate(()=>{goPage('library');openWordList(folders.findIndex(f=>f.name==='測試單字庫'));});
    const row=p.locator('#wlBody > .word-card').first();
    const read=row.getByRole('button',{name:'播放單字',exact:true});
    await read.click();
    assert.equal(await read.getAttribute('aria-busy'),'true');
    const first=await p.evaluate(()=>{const x=window.banaPlayerMock.at(-1);return [x.text,x.rate,x.lang]});
    assert.deepEqual(first,['가족',.85,'ko-KR']);
    await p.evaluate(()=>{const x=window.banaPlayerMock.at(-1);if(x.id)window.__banaSpeechDone(x.id,false);else x.utterance.onend()});
    assert.equal(await read.getAttribute('aria-busy'),null);
    await row.locator('.bn-open-word').click();
    const bear=p.locator('#bnWordMask');
    await bear.getByRole('button',{name:'播放單字',exact:true}).click();
    const a=await p.evaluate(()=>{const x=window.banaPlayerMock.at(-1);return [x.text,x.rate,x.lang]});
    assert.deepEqual(a,first);
    const example=bear.getByRole('button',{name:'播放例句',exact:true}).first();
    assert.equal(await example.isVisible(),true);
    await example.click();
    assert.equal(await p.evaluate(()=>window.banaPlayerMock.at(-1).text),'가족과 밥을 먹어요.');
    await bear.getByRole('button',{name:'播放發音提示',exact:true}).click();
    assert.equal(await p.evaluate(()=>window.banaPlayerMock.at(-1).text),'가족');
    await bear.getByRole('button',{name:'關閉',exact:true}).click();
    await p.evaluate(()=>{window.banaTopikPlayer.stop();closeWordList();goPage('home');});
    await p.locator('#banaTopikToday [data-prep-home="plan"]').click();
    await p.locator('[data-tp="muse17-listen"]').click();
    const quiz=p.getByRole('button',{name:/播放題目/});
    await quiz.click();
    const result=await p.evaluate(()=>{const x=window.banaPlayerMock.at(-1);return [x.text,x.rate,x.lang]});
    assert.equal(result[1],.72); // TOPIK listening uses the same player at an exam-practice pace.
    assert.equal(result[2],first[2]);
    assert.ok(result[0]&&result[0]!==first[0]);
    await p.locator('[data-tp="close"]').click();
    await p.evaluate(()=>{goPage('home');quickStartFlash(folders.findIndex(f=>f.name==='測試單字庫'));});
    const heart=p.locator('#foxRows .fox-heart-play').first();
    await heart.click();
    assert.equal(await heart.locator('svg').count(),1);
    assert.deepEqual(await p.evaluate(()=>{const x=window.banaPlayerMock.at(-1);return [x.text,x.rate,x.lang]}),first);
    await p.close();
    console.log('Word-bank row, bear notes, Fox heart and TOPIK quiz use the same Korean player with separate speeds.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
