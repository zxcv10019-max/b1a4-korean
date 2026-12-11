const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { chromium } = require('playwright');

const file = resolve(process.argv[2] || 'index.html');
const root = 'http://127.0.0.1:49607/';
const pageURL=root+'entry.html';
const source=readFileSync(file);
const nativeScript=process.env.TOPIK_NATIVE_BOOT?readFileSync(process.env.TOPIK_NATIVE_BOOT):null;
const pause=(page,selector)=>page.locator(selector).waitFor();
const shown=(page,selector)=>page.locator(selector).isVisible();

async function seed(page, weekday, fixtures) {
  await page.clock.setFixedTime(new Date(weekday));
  await page.addInitScript(native => {
    const spoken=[];
    window.topikAudioTest=spoken;
    if(native){
      window.BanaAndroid={readLocalState:()=> '{}',saveLocalState:()=>{},stopSpeech:()=>{},
        speak:(t,rate,id)=>{spoken.push(t);setTimeout(()=>window.__banaSpeechDone(id,false),10);}};
      return;
    }
    Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,writable:true,value:class {constructor(text){this.text=text}}});
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
      getVoices:()=>[{lang:'ko-KR',name:'Test Korean voice'}],
      cancel:()=>{},
      addEventListener:()=>{},
      removeEventListener:()=>{},
      speak:u=>{spoken.push(u.text);setTimeout(()=>u.onend?.(),10);}
    }});
  },Boolean(nativeScript));
  if(fixtures)await page.addInitScript(initial=>{
    for(const [key,value] of Object.entries(initial))if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(value));
  },fixtures);
  await page.route('**/*',r=>r.request().url()===pageURL
    ?r.fulfill({body:source,contentType:'text/html; charset=utf-8'})
    :nativeScript&&r.request().url()===root+'android-boot.js'
      ?r.fulfill({body:nativeScript,contentType:'application/javascript'})
      :r.fulfill({status:404,body:''}));
  page.on('dialog', d=>d.accept());
  await page.goto(pageURL,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.banaFoxTodayStats&&document.querySelector('#banaTopikToday img')?.getAttribute('src'));
}

async function fillMock(page, edition, l, r, w){
  const form=page.locator('#tpPrepScoreForm');
  await form.locator('#tpPrepEdition').fill(String(edition));
  await form.locator('#tpPrepSL').fill(String(l));
  await form.locator('#tpPrepSR').fill(String(r));
  if(w!==undefined)await form.locator('#tpPrepSW').fill(String(w));
  await form.getByRole('button',{name:'儲存分數'}).click();
}

async function walkthrough(browser){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await seed(page,'2026-12-08T01:00:00Z'); // Tuesday in Taiwan.
  const home=page.locator('#banaTopikToday');
  assert.equal(await home.locator('h2').textContent(),'今天練 TOPIK');
  assert.match(await home.textContent(),/45–50 分鐘/);
  assert.match(await home.locator('[data-prep-home="prep-words"]').textContent(),/背 20 個新字.*0\/20 字/);
  assert.match(await home.locator('[data-prep-home="skill"]').textContent(),/練閱讀.*0\/4/);
  assert.equal(await home.evaluate(el=>el.scrollWidth>el.clientWidth+2),false,'Home card overflows phone');
  if(process.env.TOPIK_HOME_SCREENSHOT)await home.screenshot({path:process.env.TOPIK_HOME_SCREENSHOT});
  await home.locator('[data-prep-home="prep-words"]').click();
  await pause(page,'#foxRows li:first-child');
  assert.match(await page.locator('#foxBank').textContent(),/TOPIK I/);
  assert.equal(await page.locator('#foxRows li').count(),10);
  assert.equal(await shown(page,'#foxCoverChinese'),true);
  assert.equal(await shown(page,'#foxRows li:first-child .fox-heart-play'),true);
  await page.locator('#foxBack').click();
  await home.locator('[data-prep-home="prep-wrong"]').click();
  await pause(page,'#foxMistakeBook');
  assert.match(await page.locator('#foxMistakeBook').textContent(),/沒有待複習/);
  await page.locator('#foxBack').click();
  await page.locator('#foxBack').click();
  await home.locator('[data-prep-home="skill"]').click();
  assert.match(await page.locator('.tp-exam-top b').textContent(),/閱讀 · 1\/4/);
  for(let i=0;i<4;i++){
    await page.locator('[data-tp="answer"][data-i="0"]').click();
    if(i<3)await page.locator('[data-tp="next"]').click();
  }
  await page.locator('[data-tp="submit"]').click();
  await pause(page,'.tp-result');
  await page.locator('[data-tp="close"]').click();
  assert.match(await home.locator('[data-prep-home="skill"]').textContent(),/4\/4/);
  await home.locator('[data-prep-home="plan"]').click();
  assert.equal(await shown(page,'#tpPrepTrack1'),true);
  assert.equal(await shown(page,'#tpPrepTrack2'),false);
  assert.equal(await page.locator('#tpPrep2027 a[href*="cID=2"]').count(),1);
  assert.equal(await page.locator('#tpPrep2027 a[href*="sGrade=1"][href*="sNo=91"]').count(),2);
  if(process.env.TOPIK_PLAN_SCREENSHOT)await page.locator('#tpMask .tp-dialog').screenshot({path:process.env.TOPIK_PLAN_SCREENSHOT});
  await page.getByText('限時模考紀錄',{exact:true}).click();
  await fillMock(page,91,78,82);
  await fillMock(page,91,81,82);
  assert.equal(await page.locator('#tpPrepScores li').count(),1);
  assert.match(await page.locator('#tpPrepScoreProgress').textContent(),/1\/2/);
  await fillMock(page,96,80,79);
  assert.match(await page.locator('#tpPrepScoreProgress').textContent(),/近兩份不同屆次已到練習目標/);
  await page.locator('[data-tp="prep-level"][data-i="2"]').click();
  assert.equal(await shown(page,'#tpPrepTrack2'),true);
  assert.equal(await page.locator('#tpPrepSW').getAttribute('required'),'');
  assert.equal(await page.locator('#tpPrepScores li').count(),0);
  await fillMock(page,91,55,58,25);
  assert.match(await page.locator('#tpPrepScoreProgress').textContent(),/135\/300/);
  assert.match(await page.locator('#tpPrepScores').textContent(),/138\/300/);
  await page.locator('#tpPrepIIDone').click();
  await page.locator('#tpPrepTrack2 [data-tp="prep-writing"]').click();
  await page.locator('#tpPrepAnswer0').fill('읽으려고 합니다.');
  await page.locator('#tpPrepAnswer1').fill('보내 주시기 바랍니다.');
  assert.match(await page.locator('#tpPrepSave').textContent(),/已存草稿/);
  await page.locator('[data-tp="prep-writing"][data-i="53"]').click();
  assert.equal(await page.locator('.tp-writer table tbody tr').count(),3);
  await page.locator('#tpPrepAnswer0').fill('조사를 하였다.');
  await page.locator('[data-tp="prep-writing"][data-i="51"]').click();
  assert.equal(await page.locator('#tpPrepAnswer0').inputValue(),'읽으려고 합니다.');
  await page.locator('[data-tp="close"]').click();
  assert.match(await home.textContent(),/3 級路線/);
  assert.match(await home.locator('[data-prep-home="skill"]').textContent(),/已完成/);
  await page.reload({waitUntil:'domcontentloaded'});
  await pause(page,'#banaTopikToday');
  assert.match(await home.textContent(),/3 級路線/);
  assert.match(await home.locator('[data-prep-home="skill"]').textContent(),/已完成/);
  await page.close();
}

async function savedProgress(browser){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const key='bana_fox_workbook_v2', today=Date.parse('2026-12-08T01:00:00Z');
  await seed(page,today,{
    [key]:{sessions:{untouched:{phase:'complete',bankId:'personal',keys:['untouched']}},last:null,
      mistakeBookIntroduced:true,mistakes:{demo:{id:'demo',kind:'translate',prompt:'가족',answer:'家人',label:'練習',options:['家人','朋友','老師','學生'],reviewed:false,times:1,lastWrong:today-60000}}}
  });
  const home=page.locator('#banaTopikToday');
  const mockDaySummary=home.locator('[data-prep-home="prep-wrong"]');
  assert.match(await mockDaySummary.textContent(),/0\/1 題/);
  await mockDaySummary.click();
  await pause(page,'#foxMistakeBook');
  await page.locator('#foxMistakeBook').getByRole('button',{name:'重做',exact:true}).click();
  await page.locator('#foxMistakeBook').getByRole('button',{name:'家人',exact:true}).click();
  assert.equal(await page.locator('.fox-mistake-result').getAttribute('data-correct'),'true');
  await page.locator('#foxBack').click();
  await page.locator('#foxBack').click();
  await page.locator('#foxBack').click();
  assert.match(await mockDaySummary.textContent(),/✓ 1\/1 題/);
  assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).sessions.untouched.keys[0],key),'untouched');
  await page.close();
}
async function twoWordGroups(browser){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await seed(page,'2026-12-08T01:00:00Z');
  const words=page.locator('#banaTopikToday [data-prep-home="prep-words"]');
  await words.click();
  await pause(page,'#foxRows li:first-child');
  assert.equal(await page.locator('#foxGroup').inputValue(),'0');
  const first=await page.locator('#foxRows li:first-child .fox-value').first().textContent();
  await page.locator('#foxBack').click();
  await page.evaluate(()=>{
    const key='bana_fox_workbook_v2',data=JSON.parse(localStorage.getItem(key)),group=data.sessions[data.last];
    group.phase='story';
    group.wordsPassedAt=Date.now();
    group.passed=Object.fromEntries(group.keys.map((_,i)=>[i,{spell:true,translate:true}]));
    localStorage.setItem(key,JSON.stringify(data));
  });
  await page.reload({waitUntil:'domcontentloaded'});
  await pause(page,'#banaTopikToday');
  assert.match(await words.textContent(),/10\/20 字/);
  await words.click();
  await pause(page,'#foxRows li:first-child');
  assert.equal(await page.locator('#foxGroup').inputValue(),'1');
  assert.notEqual(await page.locator('#foxRows li:first-child .fox-value').first().textContent(),first);
  assert.equal(await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('bana_fox_workbook_v2')).sessions).some(g=>g.group===0&&g.phase==='story')),true);
  await page.close();
}
async function desktopAudio(browser){
  const page=await browser.newPage({viewport:{width:1250,height:900}});
  await seed(page,'2026-12-09T01:00:00Z'); // Wednesday.
  await page.locator('#banaTopikToday [data-prep-home="skill"]').click();
  assert.match(await page.locator('.tp-exam-top b').textContent(),/聽力 · 1\/4/);
  assert.equal(await page.locator('.tp-stimulus').count(),0);
  await page.locator('[data-tp="play"]').click();
  assert.equal(await page.evaluate(()=>window.topikAudioTest.length),1);
  if(nativeScript)assert.equal(await page.evaluate(()=>typeof window.__banaSpeechDone),'function');
  await page.locator('[data-tp="answer"][data-i="0"]').click();
  await page.locator('[data-tp="home"]').click();
  await page.locator('[data-tp="prep-read"]').click();
  assert.match(await page.locator('#tpNotice').textContent(),/已有|未交卷/);
  await page.locator('[data-tp="resume"]').click();
  assert.match(await page.locator('.tp-exam-top b').textContent(),/聽力 · 1\/4/);
  assert.equal(await page.locator('[data-tp="answer"][data-i="0"]').getAttribute('aria-pressed'),'true');
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{await walkthrough(browser);await savedProgress(browser);await twoWordGroups(browser);await desktopAudio(browser);console.log('TOPIK mobile and desktop flow passed (voice simulated).');}
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
