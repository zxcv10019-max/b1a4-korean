const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {chromium}=require('playwright');
const html=readFileSync(process.argv[2]||resolve(__dirname,'../index.html'));
const url='http://127.0.0.1:49398/';
const day='2026-12-16', days=['2026-12-14','2026-12-15',day], now=Date.parse(day+'T19:50:00+08:00');
const key='bana_daily_word_pocket_v1';
const rows=Array.from({length:90},(_,i)=>['테'+String.fromCharCode(0xac00+i),'測試中文 '+(i+1)]);
const correct=(words,n)=>words.slice(0,n).map(([ko])=>[ko,true,now-60000]);
const seed={days:Object.fromEntries(days.map((d,i)=>{
  const group=rows.slice(i*30,i*30+30),ids=group.map(r=>r[0]);
  return [d,{ids,passed:ids,missed:[],redo:[],custom:Object.fromEntries(group.map(([ko,zh])=>[ko,[ko,zh,'','']])),
    queues:[[],[],[]],started:[true,true,true],group:0,...(d===day?{
      check60:{days,rows,run:{round:1,ids:rows.slice(0,60).map(r=>r[0]),answers:correct(rows,57)}},
      check15:{round:1,ids:group.slice(0,15).map(r=>r[0]),answers:correct(group,12)}
    }:{})}];
}))};
async function checkState(page,k,index){
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  assert.equal((k==='check60'?saved.days[day][k].run:saved.days[day][k]).answers.length,index);
}
async function focusState(page,expectedValue=''){
  assert.deepEqual(await page.evaluate(()=>{
    const current=document.getElementById('bwpCheckAnswer');
    return {same:current===window.savedAnswer,active:document.activeElement===current,blur:window.answerBlur,value:current?.value};
  }),{same:true,active:true,blur:0,value:expectedValue});
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox']});
 try{
  const errors=[];
  const phone=await b.newPage({viewport:{width:393,height:753},deviceScaleFactor:2.75,isMobile:true,hasTouch:true,
    userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36'});
  phone.on('pageerror',e=>errors.push(e.message));
  await phone.clock.setFixedTime(new Date(now));
  await phone.addInitScript(({key,seed})=>localStorage.setItem(key,JSON.stringify(seed)),{key,seed});
  await phone.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
  await phone.goto(url,{waitUntil:'domcontentloaded'});
  await phone.locator('#home .bwp-entry').tap();
  const host=phone.locator('#banaDailyWordsPage.active');
  await host.getByRole('button',{name:'三天 60 字抽考',exact:true}).tap();
  const step=host.locator('.bwp-check-step'), field=host.locator('#bwpCheckAnswer'), submit=host.locator('.bwp-check-quiz button[type=submit]');
  await field.tap();await field.fill(rows[57][0]);
  await field.evaluate(el=>{
    window.savedAnswer=el;window.answerBlur=0;
    el.addEventListener('blur',()=>window.answerBlur++);
    el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
  });
  await field.press('Enter');
  assert.match(await step.innerText(),/58 \/ 60/);
  await submit.tap();
  await checkState(phone,'check60',57);
  await focusState(phone,rows[57][0]);
  await field.evaluate(el=>el.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));
  await submit.tap();
  assert.match(await step.innerText(),/59 \/ 60/);
  await focusState(phone);
  await checkState(phone,'check60',58);
  await field.fill(rows[58][0]);await field.press('Enter');
  assert.match(await step.innerText(),/60 \/ 60/);
  assert.equal(await submit.innerText(),'交卷');
  await focusState(phone);
  await checkState(phone,'check60',59);
  await field.fill(rows[59][0]);await submit.tap();
  await host.getByText('答對 60 / 60 字',{exact:true}).waitFor();
  await checkState(phone,'check60',60);
  assert.deepEqual(await phone.evaluate(()=>({
    removed:!window.savedAnswer.isConnected,blur:window.answerBlur,active:document.activeElement===window.savedAnswer
  })),{removed:true,blur:1,active:false});
  await host.getByRole('button',{name:'返回今日單字',exact:true}).tap();
  await host.getByRole('button',{name:'繼續今日 15 字抽考',exact:true}).tap();
  await field.tap();await field.fill(rows[72][0]);
  await field.evaluate(el=>{
    window.savedAnswer=el;window.answerBlur=0;
    el.addEventListener('blur',()=>window.answerBlur++);
  });
  await submit.tap();
  assert.match(await step.innerText(),/14 \/ 15/);
  await focusState(phone);
  await host.getByRole('button',{name:'想不起來',exact:true}).tap();
  assert.match(await step.innerText(),/15 \/ 15/);
  await focusState(phone);
  await checkState(phone,'check15',14);
  await host.getByRole('button',{name:'返回今日單字',exact:true}).tap();
  assert.deepEqual(await phone.evaluate(()=>({
    removed:!window.savedAnswer.isConnected,blur:window.answerBlur,active:document.activeElement===window.savedAnswer
  })),{removed:true,blur:1,active:false});
  assert.deepEqual(errors,[]);
  console.log('PASS: Android viewport/touch - 15/60 share stable focused input, IME protected, NEXT/ENTER/SKIP work, final and exit blur');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
