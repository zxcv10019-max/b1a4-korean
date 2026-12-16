const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {chromium}=require('playwright');
const url='http://127.0.0.1:49607/index.html';
const source=readFileSync(process.argv[2]||'index.html');
const native=process.env.TOPIK_NATIVE_BOOT?readFileSync(process.env.TOPIK_NATIVE_BOOT):null;
const shown=(p,s)=>p.locator(s).isVisible();
const wait=(p,s)=>p.locator(s).first().waitFor();
const lesson='bana_fox_workbook_v2', folderKey='b1a4_green_study_empty_v3', planKey='bana_topik_april_17week_v1';
const fixture={
  name:'自備詞庫：旅行',
  languageFolderId:'muse-private-test-vocab',
  content:[
    ['기차','火車'],['버스','公車'],['정류장','站牌'],['공항','機場'],['공원','公園'],
    ['사진','照片'],['시장','市場'],['가게','店家'],['호텔','飯店'],['식당','餐廳'],
    ['바다','大海'],['산','山'],['길','路'],['표','票'],['지하철','地鐵'],
    ['도착','抵達'],['출발','出發'],['여행','旅行'],['지도','地圖'],['친구','朋友']
  ].map(w=>w.join('\t')).join('\n'),
  direction:'termToDefinition',practice:0,groupId:'',subfolderId:''
};
async function pageAt(browser,iso,{mobile=true,storage={}}={}){
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1300,height:900},isMobile:mobile,hasTouch:mobile});
  await p.clock.setFixedTime(new Date(iso));
  await p.addInitScript(({native,storage})=>{
    for(const [k,v] of Object.entries(storage))if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));
    const spoken=[];window.topik17Spoken=spoken;
    if(native){
      window.BanaAndroid={readLocalState:()=> '{}',saveLocalState:()=>{},stopSpeech:()=>{},speak:(t,rate,id)=>{spoken.push(t);setTimeout(()=>window.__banaSpeechDone(id,false),10)}};
      return;
    }
    Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text}}});
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
      getVoices:()=>[{lang:'ko-KR',name:'Test Korean voice'}],cancel(){},addEventListener(){},removeEventListener(){},
      speak:u=>{spoken.push(u.text);setTimeout(()=>u.onend?.(),10)}
    }});
  },{native:Boolean(native),storage});
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:source,contentType:'text/html; charset=utf-8'}):
    native&&r.request().url().endsWith('/android-boot.js')?r.fulfill({body:native,contentType:'application/javascript'}):r.fulfill({status:404,body:''}));
  p.on('dialog',d=>d.accept());
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await wait(p,'#banaTopikToday');
  return p;
}
const openPlan=p=>p.locator('#banaTopikToday [data-prep-home="plan"]').click();
async function personalFlow(browser){
  const start='2026-12-12T02:00:00Z';
  const oldMistake={id:'old',kind:'translate',prompt:'천천히',answer:'慢慢地',label:'舊錯題',reviewed:false,times:1,lastWrong:0};
  const p=await pageAt(browser,start,{storage:{[folderKey]:[fixture],[lesson]:{sessions:{},last:null,mistakeBookIntroduced:true,mistakes:{old:oldMistake}}}});
  const home=p.locator('#banaTopikToday');
  await p.waitForFunction(()=>document.querySelector('#home>.bt-today[data-replaced-by-topik="true"]'));
  assert.equal(await p.locator('#dailyChallengeCard').count(),1,'legacy progress UI was not deleted');
  assert.equal(await p.locator('#dailyChallengeCard').isVisible(),false);
  assert.equal(await p.locator('#home>.bt-today').evaluate(el=>el.previousElementSibling.id),'banaTopikToday');
  assert.equal(await p.locator('#home .bt-shortcuts').getByRole('button',{name:'今日 TOPIK',exact:true}).count(),1);
  assert.match(await home.locator('.btp-hint').textContent(),/第 1 \/ 17 週 · 約 60 分鐘 · 每週 6 天/);
  assert.match(await home.locator('[data-prep-home="prep-words"]').textContent(),/30 個新字/);
  await openPlan(p);
  await wait(p,'#topik17Plan');
  assert.match(await p.locator('#tp17WeekSummary').textContent(),/12\/12～12\/18/);
  assert.deepEqual(await p.locator('#tp17Daily article header span').allTextContents(),['15 分鐘','20 分鐘','15 分鐘','10 分鐘']);
  assert.equal(await p.locator('#topik17Plan').evaluate(el=>el.scrollWidth>el.clientWidth+2),false);
  if(process.env.TOPIK17_SCREENSHOT)await p.locator('#topik17Plan').screenshot({path:process.env.TOPIK17_SCREENSHOT});
  await p.getByText('加進我的現有題庫',{exact:true}).click();
  await p.locator('#tp17Banks').getByRole('checkbox',{name:/自備詞庫：旅行/}).check();
  assert.match(await p.locator('#tp17BanksStatus').textContent(),/已連接 1 本/);
  await p.locator('#tpStudySchedule > summary').click();
  await p.locator('#tp17Week').selectOption('16');
  assert.match(await p.locator('#tp17Daily').textContent(),/150 分以上/);
  assert.equal(await p.locator('#tp17Daily a[href*="sNo=96"]').count(),2);
  await p.locator('[data-tp="muse17-today"]').click();
  const grammar=p.locator('#tpdgDailyCard [data-tp="tpdg-open"]');
  await grammar.click();
  assert.equal(await p.locator('.tpdg-cards li').count(),2);
  await p.locator('.tpdg-cards li:first-child [data-tp="tpdg-read"]').click();
  assert.match(await p.locator('#tpdgProgress').textContent(),/已掌握 0\/2/);
  assert.equal(await p.locator('.tpdg-cards li:first-child [data-tp="tpdg-start"]').isEnabled(),true);
  await p.locator('[data-tp="tpdg-back"]').click();
  await p.locator('.tp17-task [data-tp="muse17-vocab"]').click();
  await wait(p,'#tpFoxRows li');
  assert.equal(await p.locator('#tpFoxRows li').count(),10);
  assert.equal(await p.locator('#tpFoxGroup').getByRole('tab').count(),3);
  assert.equal(await p.locator('#tpFoxRows li:first-child b').textContent(),'기차');
  assert.equal(await p.locator('#tpFoxGroup').getByRole('tab',{selected:true}).getAttribute('id'),'tpFoxGroupTab0');
  assert.equal(await p.locator('[data-mode="dictation"]').getAttribute('aria-pressed'),'true');
  await p.locator('[data-tp="muse17-vocab-start"]').click();
  const dict=p.locator('#tp17DictationInput');
  const currentKey=()=>p.evaluate(k=>{const x=Object.values(JSON.parse(localStorage.getItem(k)).wordDays).at(-1);return x.keys[x.pos]},planKey);
  const missedWord=await currentKey();
  await dict.fill('정답아님테스트');
  await p.locator('#tp17DictationForm button').click();
  assert.equal((await p.locator('#tpBody [role="status"]').textContent()).includes(missedWord),true);
  await p.locator('[data-mode="recognition"]').click();
  if(source.includes('BANA_CHINESE_MEANING_DICTATION_V1')){
    assert.equal(await p.locator('#tp17ChineseMeaningInput').getAttribute('lang'),'zh-Hant');
    assert.equal(await p.locator('[data-tp="muse17-vocab-answer"]').count(),0);
  }else{
    assert.equal(await p.locator('#tpBody input[type="text"]').count(),0);
    assert.equal(await p.locator('[data-tp="muse17-vocab-answer"]').count(),4);
  }
  await p.locator('[data-mode="dictation"]').click();
  assert.equal(await p.locator('#tp17DictationInput').getAttribute('lang'),'ko');
  await p.locator('#tp17DictationInput').fill((await currentKey()).normalize('NFD'));
  await p.locator('#tp17DictationForm button').click();
  await wait(p,'[data-tp="muse17-vocab-next"]');
  assert.match(await p.locator('#tpBody [role="status"]').textContent(),/正確/);
  await p.locator('[data-tp="close"]').click();
  assert.match(await home.locator('[data-prep-home="prep-words"]').textContent(),/認讀 0\/30 · 默寫 1\/30/);
  await p.reload({waitUntil:'domcontentloaded'});
  await wait(p,'#banaTopikToday');
  assert.match(await home.locator('[data-prep-home="prep-words"]').textContent(),/認讀 0\/30 · 默寫 1\/30/);
  await openPlan(p);
  await p.locator('[data-tp="muse17-review"]').click();
  assert.equal(await p.locator('.tp17-review details').count(),2);
  assert.match(await p.locator('.tp17-review details:first-child').textContent(),/這週答錯過/);
  assert.equal(await shown(p,'.tp17-review details:first-child p'),false);
  await p.locator('.tp17-review details:first-child summary').click();
  assert.equal(await p.locator('.tp17-review details:first-child p').textContent(),missedWord);
  await p.locator('[data-tp="home"]').click();
  await grammar.click();
  assert.equal(await p.locator('.tpdg-cards li:first-child [data-tp="tpdg-start"]').isEnabled(),true);
  assert.equal(await p.locator('.tpdg-cards li:last-child [data-tp="tpdg-start"]').isDisabled(),true);
  await p.locator('[data-tp="tpdg-back"]').click();
  await p.locator('#tpStudyMore > summary').click();
  await p.locator('[data-tp="prep-level"][data-i="2"]').click();
  assert.equal(await shown(p,'#topik17Plan'),false);
  assert.equal(await shown(p,'#tpPrepTrack2'),true);
  await p.locator('#tpPrepTrack2 [data-tp="prep-writing"]').click();
  assert.equal(await shown(p,'#tpPrepAnswer0'),true);
  assert.equal(await p.evaluate(({fixture,folderKey,lesson})=>{
    const folders=JSON.parse(localStorage.getItem(folderKey)),old=JSON.parse(localStorage.getItem(lesson)).mistakes.old;
    return folders.find(f=>f.name===fixture.name).content===fixture.content&&old.answer==='慢慢地';
  },{fixture,folderKey,lesson}),true);
  await p.close();
}
async function recognitionMigration(browser){
  const iso='2026-12-12T02:00:00Z',day=Math.floor((Date.parse(iso)+8*3600000)/86400000);
  const p=await pageAt(browser,iso,{storage:{
    [folderKey]:[fixture],
    [planKey]:{banks:['id:'+fixture.languageFolderId],days:{},wordDays:{[day]:{keys:['기차'],passed:['기차'],missed:[],pos:0,quiz:true}}}
  }});
  await p.locator('#banaTopikToday [data-prep-home="prep-words"]').click();
  assert.equal(await p.locator('[data-mode="dictation"]').getAttribute('aria-pressed'),'true');
  const active=await p.evaluate(({planKey,day})=>{const d=JSON.parse(localStorage.getItem(planKey)).wordDays[day];return d.keys[d.pos]},{planKey,day});
  await p.locator('#tp17DictationInput').fill(active);
  await p.locator('#tp17DictationForm button').click();
  const result=await p.evaluate(({planKey,day})=>JSON.parse(localStorage.getItem(planKey)).wordDays[day],{planKey,day});
  assert.deepEqual(result.passed,[...new Set(['기차',active])]);
  assert.deepEqual(result.passesByMode,{recognition:['기차'],dictation:[active]});
  await p.locator('[data-tp="muse17-vocab-next"]').click();
  assert.match(await p.locator('#tpBody').textContent(),/(?:本模式|默寫中文) 1\/30/);
  await p.locator('[data-mode="recognition"]').click();
  assert.match(await p.locator('#tpBody').textContent(),/(?:本模式|默寫中文) 1\/30/);
  await p.close();
}
async function studyAndCalendar(browser){
  const p=await pageAt(browser,'2027-01-23T02:00:00Z',{mobile:false});
  await openPlan(p);
  assert.match(await p.locator('#tp17WeekSummary').textContent(),/第 7 週/);
  await p.locator('[data-tp="muse17-listen"]').click();
  assert.match(await p.locator('#tpFiveTitle').textContent(),/官方聽力.*5 題/);
  assert.equal(await p.locator('#tpFiveAudio').count(),1);
  assert.equal(await p.evaluate(()=>window.topik17Spoken.length),0);
  for(const input of await p.locator('#tpFiveForm input[type="radio"][value="0"]').all())await input.check();
  await p.locator('#tpFiveForm button').click();
  await wait(p,'#tpFiveResults');
  await p.locator('[data-tp="tp-five-back"]').click();
  assert.match(await p.locator('#tp17WeekSummary').textContent(),/聽力 1\/2/);
  await p.locator('[data-tp="muse17-read"]').click();
  assert.match(await p.locator('.tp-exam-top b').textContent(),/閱讀 · 1\/10/);
  assert.match(await p.locator('#tpTimer').textContent(),/10:00/);
  await p.locator('[data-tp="home"]').click();
  await p.locator('[data-tp="muse17-listen"]').click();
  assert.match(await p.locator('#tp17Notice').textContent(),/未交卷/);
  await p.locator('[data-tp="resume"]').click();
  assert.match(await p.locator('.tp-exam-top b').textContent(),/閱讀/);
  await p.close();
  for(const [date,text] of [['2027-01-29T02:00:00Z','複習 60 分鐘'],['2027-04-04T02:00:00Z','考前收尾'],['2027-04-08T02:00:00Z','考前收尾'],['2027-04-11T02:00:00Z','今天應考']]){
    const x=await pageAt(browser,date);
    assert.match(await x.locator('#banaTopikToday .btp-hint').textContent(),new RegExp(text));
    await openPlan(x);
    assert.equal(await shown(x,'.tp17-task [data-tp="muse17-vocab"]'),false);
    await x.close();
  }
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{await personalFlow(browser);await recognitionMigration(browser);await studyAndCalendar(browser);console.log('TOPIK dictation and recognition, shared progress, existing banks and 17-week schedule passed.');}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
