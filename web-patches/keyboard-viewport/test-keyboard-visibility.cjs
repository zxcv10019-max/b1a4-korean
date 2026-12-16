const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {chromium}=require('playwright');
const html=readFileSync(process.argv[2]||resolve(__dirname,'index.html'));
const baseUrl='http://127.0.0.1:49398/';
const day='2026-12-16',days=['2026-12-14','2026-12-15',day];
const now=Date.parse(day+'T20:45:00+08:00'),key='bana_daily_word_pocket_v1';
const words=Array.from({length:90},(_,i)=>['테'+String.fromCharCode(0xac00+i),'測試中文 '+(i+1)]);
const prior=(rows,n)=>rows.slice(0,n).map(([ko])=>[ko,true,now-60000]);
const seed={days:Object.fromEntries(days.map((d,i)=>{
 const group=words.slice(i*30,i*30+30),ids=group.map(r=>r[0]);
 return [d,{ids,passed:ids,missed:[],redo:[],custom:Object.fromEntries(group.map(([ko,zh])=>[ko,[ko,zh,'','']])),
   queues:[[],[],[]],started:[true,true,true],group:0,...(d===day?{
    check60:{days,rows:words,run:{round:1,ids:words.slice(0,60).map(r=>r[0]),answers:prior(words,1)}},
    check15:{round:1,ids:group.slice(0,15).map(r=>r[0]),answers:prior(group,1)}
   }:{})}];
}))};
const field=p=>p.locator('#banaDailyWordsPage.active #bwpCheckAnswer');
const form=p=>p.locator('#banaDailyWordsPage.active .bwp-check-quiz');
const submit=p=>form(p).locator('button[type=submit]');
const prompt=p=>form(p).locator('.bwp-prompt');
const skip=p=>form(p).getByRole('button',{name:'想不起來',exact:true});
const step=p=>p.locator('#banaDailyWordsPage.active .bwp-check-step');
async function saved(p,kind){
 return p.evaluate(({key,day,kind})=>{
  const row=JSON.parse(localStorage.getItem(key)).days[day][kind];
  return (row.run||row).answers;
 },{key,day,kind});
}
async function testedPage(browser,{mock=true,width=393,desktop=false}={}){
 const p=await browser.newPage({viewport:{width,height:753},deviceScaleFactor:desktop?1:2.5,
    isMobile:!desktop,hasTouch:!desktop,
    userAgent:desktop?undefined:'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.clock.setFixedTime(new Date(now));
 await p.addInitScript(({key,seed,mock,desktop})=>{
  localStorage.setItem(key,JSON.stringify(seed));
  if(desktop)return;
  if(!mock){
   Object.defineProperty(window,'visualViewport',{value:null,configurable:true});
   return;
  }
  const fake=new EventTarget();
  Object.assign(fake,{width:innerWidth,height:innerHeight,offsetTop:0,offsetLeft:0,scale:1,pageTop:0,pageLeft:0});
  Object.defineProperty(window,'visualViewport',{value:fake,configurable:true});
  window.fakeKeyboard=(height,top=0)=>{
   const open=height!=null;
   Object.assign(fake,{width:innerWidth,height:open?height:innerHeight,offsetTop:open?top:0});
   let keyboard=document.querySelector('#fakeAndroidKeyboard');
   if(open&&!keyboard){keyboard=document.createElement('div');keyboard.id='fakeAndroidKeyboard';document.body.append(keyboard);}
   if(open){
    Object.assign(keyboard.style,{position:'fixed',zIndex:2147483647,left:'0',right:'0',
      top:(height+top)+'px',bottom:'0',background:'#303033'});
   }else keyboard?.remove();
   fake.dispatchEvent(new Event('resize'));fake.dispatchEvent(new Event('scroll'));
  };
 },{key,seed,mock,desktop});
 await p.route('**/*',r=>r.request().url()===baseUrl?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
 await p.goto(baseUrl,{waitUntil:'domcontentloaded'});
 await p.locator('#home .bwp-entry').click();
 return {p,errors};
}
async function visibleAndClickable(p,bottom,top=0){
 await p.waitForFunction(({bottom,top})=>{
  const form=document.querySelector('#bwpCheckAnswer')?.form;
  if(!form?.hasAttribute('data-bwp-docked'))return false;
  return [...form.querySelectorAll('input,button,.bwp-prompt')].every(el=>{
   const rect=el.getBoundingClientRect();
   return rect.top>=top+2&&rect.bottom<bottom-2&&el.contains(document.elementFromPoint((rect.left+rect.right)/2,(rect.top+rect.bottom)/2));
  });
 },{bottom,top},{timeout:3500});
}
async function touchWithoutScroll(p,locator){
 const {x,y,width,height}=await locator.boundingBox();
 await p.touchscreen.tap(Math.round(x+width/2),Math.round(y+height/2));
}
async function record(p){await field(p).evaluate(el=>{
 window.beforeField=el;window.blurs=0;
 el.addEventListener('blur',()=>window.blurs++);
});}
async function persistent(p,value=''){
 assert.deepEqual(await p.evaluate(()=>{
  const el=document.querySelector('#bwpCheckAnswer');
  return {same:window.beforeField===el,focused:document.activeElement===el,blurs:window.blurs,value:el.value};
 }),{same:true,focused:true,blurs:0,value});
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const normal=await testedPage(browser);
  const p=normal.p;
  await p.getByRole('button',{name:'三天 60 字抽考',exact:true}).click();
  assert.match(await step(p).innerText(),/2 \/ 60/);
  await field(p).tap();await record(p);
  // Real layout viewport stays 753; keyboard covers everything below CSS y=323.
  await p.evaluate(()=>fakeKeyboard(310,13));
  await visibleAndClickable(p,323,13);
  await field(p).fill(words[1][0]);
  await field(p).evaluate(el=>el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));
  await touchWithoutScroll(p,submit(p));
  assert.equal((await saved(p,'check60')).length,1);
  await persistent(p,words[1][0]);
  // A candidate-confirming IME Enter must not be canceled or count an answer.
  const notCanceled=await field(p).evaluate(el=>{
   const e=new KeyboardEvent('keydown',{key:'Enter',code:'Enter',isComposing:true,bubbles:true,cancelable:true});
   const notCanceled=el.dispatchEvent(e);
   el.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}));
   el.form.requestSubmit(); // same IME tick, not an intentional Next
   return notCanceled;
  });
  assert.equal(notCanceled,true);
  assert.equal((await saved(p,'check60')).length,1);
  await touchWithoutScroll(p,submit(p));
  assert.match(await step(p).innerText(),/3 \/ 60/);
  assert.equal((await saved(p,'check60'))[1][1],true);
  await persistent(p);
  await visibleAndClickable(p,323,13);
  await touchWithoutScroll(p,skip(p));
  assert.match(await step(p).innerText(),/4 \/ 60/);
  assert.equal((await saved(p,'check60'))[2][1],false);
  await persistent(p);
  await p.evaluate(()=>fakeKeyboard(null));
  await p.waitForFunction(()=>!document.querySelector('#bwpCheckAnswer').form.hasAttribute('data-bwp-docked'));
  await persistent(p);
  await p.getByRole('button',{name:'返回今日單字',exact:true}).click();
  assert.equal(await p.locator('[data-bwp-docked]').count(),0);
  assert.deepEqual(normal.errors,[]);

  // Old Android adjustResize: unavailable VisualViewport API, but innerHeight is resized.
  const fallback=await testedPage(browser,{mock:false,width:320});
  const f=fallback.p;
  await f.getByRole('button',{name:'繼續今日 15 字抽考',exact:true}).click();
  await field(f).tap();await record(f);
  await f.setViewportSize({width:320,height:219});
  await visibleAndClickable(f,219);
  assert.notEqual(await form(f).getAttribute('data-bwp-short'),null);
  const fieldBox=await field(f).boundingBox(), nextBox=await submit(f).boundingBox();
  assert.ok(Math.abs(fieldBox.y-nextBox.y)<12);
  await field(f).fill(words[61][0]);
  await touchWithoutScroll(f,submit(f));
  assert.match(await step(f).innerText(),/3 \/ 15/);
  assert.equal((await saved(f,'check15'))[1][1],true);
  await persistent(f);
  await f.setViewportSize({width:320,height:753});
  await f.waitForFunction(()=>!document.querySelector('#bwpCheckAnswer').form.hasAttribute('data-bwp-docked'));
  assert.deepEqual(fallback.errors,[]);

  const desktop=await testedPage(browser,{desktop:true,width:780});
  const d=desktop.p;
  await d.getByRole('button',{name:'三天 60 字抽考',exact:true}).click();
  await field(d).fill(words[1][0]);
  await d.setViewportSize({width:780,height:330});
  await field(d).press('Enter');
  assert.match(await step(d).innerText(),/3 \/ 60/);
  assert.equal(await form(d).getAttribute('data-bwp-docked'),null);
  assert.deepEqual(desktop.errors,[]);
  console.log('PASS: VisualViewport offset + blocking keyboard overlay, physical-coordinate Next / Skip, accepted saved data, no input blur; 320px innerHeight-only short keyboard fallback; IME confirmation and desktop Enter guarded');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
