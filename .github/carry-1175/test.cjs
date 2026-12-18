const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/workspace/scratch/8ba178a890c5/BANA-Forest-20261211-weekly-grammar/browser/chromium',headless:true,args:['--no-sandbox']});
for(const file of process.argv.slice(2)){
 const page=await browser.newPage({viewport:{width:393,height:760},hasTouch:true,isMobile:true,timezoneId:'Asia/Taipei'});
 await page.clock.setFixedTime(new Date('2026-12-18T03:00:00Z'));
 await page.route('**/*',route=>route.request().url()==='http://localhost:3146/'+file?route.fulfill({contentType:'text/html',body:fs.readFileSync(file,'utf8').replace('  window.banaDailyWords = {','  window.__fixture={model,load:()=>load(),save,open};\n  window.banaDailyWords = {')}):route.abort());
 await page.goto('http://localhost:3146/'+file);
 await page.evaluate(()=>{
   const d=window.__fixture,[data,today]=d.model(true);
   data.days['2026-12-17']={...today,group:0,passed:[...today.ids],started:[true,true,true],queues:[[],[],[]],missed:[]};
   d.save(data);
   goBottomTab('forest');
   if(!window.banaDailyWords.courseP1Open('2026-12-17'))throw Error('open');
 });
 await page.locator('#bwpTitle').waitFor();
 assert.equal(await page.locator('#bwpTitle').textContent(),'補做 12/17 的每日必背');
 assert.match(await page.locator('.bwp-head .bwp-tag').textContent(), /30\/40/);
 assert.equal(await page.getByRole('button',{name:'開始抽考 15 字'}).isVisible(),true);
 const saved=await page.evaluate(()=>JSON.stringify(window.__fixture.load().days));
 await page.getByRole('button',{name:'‹ 回備考森林',exact:true}).click();
 assert.equal(await page.evaluate(()=>document.querySelector('.page.active')?.id),'forest');
 assert.equal(await page.evaluate(()=>JSON.stringify(window.__fixture.load().days)),saved);
 await page.evaluate(()=>window.__fixture.open('home'));
 await page.locator('.bwp-back').click();
 assert.equal(await page.evaluate(()=>document.querySelector('.page.active')?.id),'home');
 console.log(file,'PASS: screenshot catch-up section returns to forest with progress intact; home entry still returns home');
 await page.close();
}
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
