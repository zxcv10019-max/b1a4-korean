const assert=require('node:assert/strict');
const { readFileSync }=require('node:fs');
const { chromium }=require('playwright');
const html=readFileSync(process.argv[2]||'index.html');
const entry='http://127.0.0.1:49363/index.html';
const daily='https://www.topik.go.kr/TWSTDY/TWSTDY0010.do?todayTopik=7';
const paper=n=>'https://www.topik.go.kr/TWSTDY/TWSTDY0090.do?sGrade=1&sNo='+n+'&sType=h';
const original=n=>'https://www.topik.go.kr/asset/exam/exam'+n+'/mp3/'+n+'_1.mp3';
const rounds=[102,96,91,83,64,60,52,47,41,37,36,35];
const scoreKey='bana_topik_weekly_past_v1';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
   const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
   const context=page.context();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.clock.setFixedTime(new Date('2026-12-13T08:00:00+08:00'));
   await context.route('**/*',req=>{
     const url=req.request().url();
     if(url===entry)return req.fulfill({body:html,contentType:'text/html; charset=utf-8'});
     if(url===daily||rounds.some(n=>url===original(n)||url===paper(n)))return req.fulfill({status:200,body:'Official external route fixture'});
     return req.fulfill({status:200,body:''});
   });
   await page.goto(entry,{waitUntil:'domcontentloaded'});
   await page.locator('#banaTopikBottomNav').click();
   await page.locator('#tpStudyOfficial > summary').click();
   const panel=page.locator('#tpWeeklyPast');
   await panel.waitFor();
   const dailyCard=panel.locator('#tpOfficialToday');
   const officialDaily=dailyCard.getByRole('link',{name:'開啟今日 TOPIK ↗',exact:true});
   const currentAudio=panel.locator('#tpWeeklyOfficialAudio a');
   const currentPaper=panel.getByRole('link',{name:'開啟官方聽力 ↗',exact:true});
   const saved=()=>page.evaluate(k=>localStorage.getItem(k),scoreKey);
   const toNewTab=async (link,expected)=>{
     assert.equal(await link.getAttribute('href'),expected);
     assert.equal(await link.getAttribute('target'),'_blank');
     assert.match(await link.getAttribute('rel'),/noopener/);
     const [popup]=await Promise.all([page.waitForEvent('popup'),link.click()]);
     await popup.waitForLoadState();
     assert.equal(popup.url(),expected);
     await popup.close();
   };
   assert.match(await dailyCard.innerText(),/官網每日 5 題/);
   assert.match(await dailyCard.innerText(),/不計入每週模考分數/);
   const first=await saved();
   await toNewTab(officialDaily,daily);
   assert.equal(await saved(),first,'opening the official mini quiz does not modify the selected paper or score');
   assert.equal(await currentPaper.getAttribute('href'),paper(35));
   assert.equal(await currentAudio.getAttribute('href'),original(35));
   await panel.getByText('切換本週試卷',{exact:true}).click();
   await panel.locator('#tpWeeklyPastEdition').selectOption('83');
   await panel.getByRole('button',{name:'選這一屆',exact:true}).click();
   assert.equal(await currentPaper.getAttribute('href'),paper(83));
   assert.match(await currentAudio.innerText(),/第 83 屆/);
   const afterSelection=await saved();
   await toNewTab(currentAudio,original(83));
   assert.equal(await saved(),afterSelection);
   await panel.getByText('全部已驗證歷屆題（12 屆）',{exact:true}).click();
   for(const n of rounds){
     const row=panel.locator('#tpPastCatalog [data-edition="'+n+'"]');
     assert.equal(await row.getByRole('link',{name:'第 '+n+' 屆原音 MP3 ↗',exact:true}).getAttribute('href'),original(n));
     assert.equal(await row.getByRole('link',{name:'第 '+n+' 屆聽力 ↗',exact:true}).getAttribute('href'),paper(n));
   }
   await toNewTab(panel.locator('[data-edition="102"]').getByRole('link',{name:'第 102 屆原音 MP3 ↗',exact:true}),original(102));
   assert.equal(await saved(),afterSelection,'even a different catalog recording leaves the weekly selection at 83');
   assert.equal(await currentAudio.getAttribute('href'),original(83));
   await page.setViewportSize({width:320,height:780});
   assert.equal(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+2),true);
   assert.equal(await dailyCard.evaluate(e=>e.scrollWidth<=e.clientWidth+2),true);
   assert.deepEqual(errors,[]);
   console.log('Verified the official five-question entry and all 12 exact same-edition recording links, including 83, mobile layout and preservation of scores.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
