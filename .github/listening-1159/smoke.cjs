const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/tmp/bana-listen-check/chrome-headless-shell-linux64/chrome-headless-shell',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
try{
const page=await browser.newPage({viewport:{width:393,height:780},isMobile:true,hasTouch:true});
let external=[];
await page.route('**/*',route=>{
 if(route.request().url().startsWith('http://127.0.0.1:8894/')) return route.continue();
 external.push(route.request().url());return route.abort();
});
await page.addInitScript(()=>{
 const originalPlay=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){this.playbackRate=4;return originalPlay.call(this)};
 const d=Math.floor((Date.now()+8*3600000)/86400000);
 localStorage.setItem('bana_course_p1_plan_v1',JSON.stringify({start:d}));
});
await page.goto('http://127.0.0.1:8894/index.html',{waitUntil:'load',timeout:40000});
assert.equal(await page.locator('meta[name="bana-content-version"]').getAttribute('content'),'1159');
await page.evaluate(()=>window.banaTopik.open());
const entry=page.locator('#tp17Daily [data-tp=muse17-listen]');
await entry.evaluate(b=>b.click());
const host=page.locator('bana-original-listening');
await host.waitFor({timeout:12000});
for(let i=0;i<5;i++){
 const sheet=host.locator('.sheet'),play=host.getByRole('button',{name:'播放本題',exact:true});
 assert.equal(await host.locator('fieldset input').count(),4);
 assert.equal(await host.locator('details.result').count(),0);
 const scene=await host.locator('fieldset').evaluate(x=>({
   cols:new Set([...x.querySelectorAll("label")].map(n=>Math.round(n.getBoundingClientRect().x))).size, grid:getComputedStyle(x).gridTemplateColumns, labels:[...x.querySelectorAll("label")].map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}),
   type:x.className, bottom:x.getBoundingClientRect().bottom,
   clip:x.getRootNode().querySelector('[data-act=play]').getBoundingClientRect().top,
   viewport:innerHeight,
 }));
 if(scene.type==='pictureGrid')assert.equal(scene.cols,2,JSON.stringify(scene));
 assert.ok(scene.bottom<=scene.viewport&&scene.clip>=0,JSON.stringify(scene));
 await play.click();
 await host.locator('fieldset label').first().click();
 const next=host.getByRole('button',{name:i===4?/交卷/:/下一題/});
 await next.click({timeout:35000});
}
await host.getByText('這回做完了！').waitFor({timeout:12000});
assert.equal(await host.locator('details.result').count(),5);
assert.ok(await host.getByText('正確答案：',{exact:true}).count());
const result=await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('bana_course_p1_plan_v1')).sync.ol)[0]);
assert.equal(result[0].length,5);assert.equal(result[8],31);assert.ok(Number.isFinite(result[7]));assert.equal(result[5].length,5);
assert.equal(external.filter(x=>/topik\.go\.kr|topiknepal/.test(x)).length,0);
console.log('5 real one-item audio clips; answer choices, completed receipt, hidden-then-visible explanations & no external required requests passed');
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
