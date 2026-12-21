const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox']});
for(const file of process.argv.slice(2)){
const p=await browser.newPage({viewport:{width:390,height:800},timezoneId:'Asia/Taipei',hasTouch:!file.includes('desktop'),isMobile:!file.includes('desktop')});
await p.clock.setFixedTime(new Date('2026-12-21T00:44:00Z'));
const url='http://localhost:3148/index.html';
const raw=fs.readFileSync(file,'utf8');
const src=raw.replace('  window.banaDailyWords = {',`  window.__seedDaily=()=>{const [d,r]=model(true);r.passed=[...r.ids];r.started=[true,true,true];r.queues=[[],[],[]];const ids=bubbleWords.slice(0,10);d.bubbleDays={...d.bubbleDays,[date()]:{ids,passed:ids.slice(0,2),started:true,queue:ids.slice(2)}};save(d);};\n  window.banaDailyWords = {`)
.replace('function tpGroupDeck(day,index){',`window.__seedTopik=()=>{const keys=['얼굴','눈','코','입',...Array.from({length:26},(_,i)=>'단어'+i)];muse17Store.wordDays||={};muse17Store.wordDays[muse17Day()]={keys,passed:keys.slice(0,29),passesByMode:{dictation:keys.slice(0,29),recognition:[]},missed:[],pos:0,quiz:false,topikSyncRowsV1:keys.map(k=>[k,'測試意思'])};};\nfunction tpGroupDeck(day,index){`);
await p.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html; charset=utf-8',body:src}):r.request().url().endsWith('/bana-forest-sprites-v1.png')&&fs.existsSync('bana-forest-sprites-v1.png')?r.fulfill({path:'bana-forest-sprites-v1.png'}):r.abort());
await p.goto(url);
await p.evaluate(()=>{
 const day=Math.floor((Date.now()+8*3600000)/86400000);
 localStorage.setItem('bana_course_p1_plan_v1',JSON.stringify({start:day}));
 window.__seedDaily();window.__seedTopik();goBottomTab('forest');window.banaCourseP1.render();
});
const card=p.locator('#banaCourseP1Home .bfs-word-pair');
await card.waitFor({timeout:5000});
const grid=p.locator('#banaCourseP1Home .bfs-grid');
assert.equal(await grid.locator(':scope > .bfs-task').count(),6);
const daily=card.getByRole('button',{name:/每日單字/}),topik=card.getByRole('button',{name:/TOPIK 單字/});
assert.match(await daily.textContent(),/32\/40/);
assert.match(await topik.textContent(),/29\/30/);
assert.equal(await daily.locator('progress').evaluate(x=>x.value/x.max),0.8);
assert.equal(await topik.locator('progress').evaluate(x=>x.value/x.max),29/30);
for (const width of [320,360,390,410,411,428,460,534,780,1100]) {
 await p.setViewportSize({width,height:800});
 assert(Math.abs((await grid.locator('[data-kind=grammar]').boundingBox()).width-(await card.boundingBox()).width)<=2);
 assert.deepEqual(await grid.locator(':scope > .bfs-task').evaluateAll(xs=>xs.map(x=>x.getBoundingClientRect().height)),[65,65,65,65,65,65]);
 assert((await topik.boundingBox()).y>(await daily.boundingBox()).y);
 for(const row of [daily,topik]){
  const b=await row.boundingBox();assert(b.width>=60&&b.height>=19);
  await card.scrollIntoViewIfNeeded();
  const visible=await row.evaluate(el=>{
   const r=el.getBoundingClientRect(),c=el.closest('.bfs-word-pair').getBoundingClientRect();
   const inside=(x,y)=>x.top>=y.top-.5 && x.bottom<=y.bottom+.5 && x.left>=y.left-.5 && x.right<=y.right+.5;
   return inside(r,c)&&['b','small','progress','.bfs-word-arrow'].every(s=>inside(el.querySelector(s).getBoundingClientRect(),r));
  });assert(visible,`full row, tally, bar and arrow must be visible and tappable at ${width}px`);
  assert.equal(await row.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  assert.equal(await row.locator('.bfs-word-arrow').isVisible(),true);
  const fit=await row.evaluate(el=>{
    const title=el.querySelector('b'), arrow=el.querySelector('.bfs-word-arrow'), r=document.createRange();
    r.selectNodeContents(title);return r.getBoundingClientRect().right<=el.getBoundingClientRect().right+0.25;
  });assert(fit,`title overflows at ${width}px`);
  assert.equal(await row.evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');
 }
}
await p.setViewportSize({width:428,height:800});
if(process.env.PREVIEW&&file.includes('android'))await grid.screenshot({path:'phone-preview.png'});
await p.setViewportSize({width:540,height:800});
if(process.env.PREVIEW&&file.includes('desktop'))await grid.screenshot({path:'windows-preview.png'});
await p.setViewportSize({width:360,height:800});
await daily.click({position:{x:6,y:5}});
await p.locator('#bwpTitle').waitFor({timeout:5000});
assert.equal(await p.locator('#bwpTitle').textContent(),'小狐狸的每日必背');
assert.equal(await p.locator('[data-bwp-bubble-tab]').isVisible(),true);
assert.equal(await p.getByRole('button',{name:'開始抽考 15 字'}).isVisible(),false);
await p.getByRole('button',{name:'‹ 回備考森林',exact:true}).click();
await topik.click({position:{x:6,y:18}});
await p.locator('#tpMask').waitFor({timeout:5000});
assert.equal(await p.locator('#bwpTitle').isVisible(),false);
console.log(file,'PASS: regular-width card, separate real counts and bars, whole rows route correctly');
await p.close();
}
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
