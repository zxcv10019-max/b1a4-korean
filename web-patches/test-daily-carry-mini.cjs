const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||'index.html');
const key='bana_daily_word_pocket_v1', now='2026-12-16', prev='2026-12-15', url='http://bana-mini-carry.test/';
const words='설레다 소식 답장 바쁘다 기다리다 퇴근하다 출근하다 피곤하다 쉬다 늦다 기대하다 응원하다 반갑다 아쉽다 산책 동네 골목 도착하다 챙기다 깜빡하다 가끔 갑자기 아까 벌써 간식 따뜻하다 매콤하다 고소하다 포장하다 손님'.split(' ');
const bubble='오랜만 괜찮다 다행이다 귀엽다 장난 웃기다 농담 진심 궁금하다 근황'.split(' ');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  for(const fresh of [false,true]){
  const p=await b.newPage({viewport:{width:320,height:710}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.clock.setFixedTime(new Date(now+'T09:35:00+08:00'));
  await p.addInitScript(({key,prev,words,bubble,fresh})=>localStorage.setItem(key,JSON.stringify({
   days:{[prev]:{ids:words,passed:words,missed:[],redo:[],queues:[[],[],[]],started:[true,true,true],group:0,custom:{}}},
   bubbleDays:fresh?{[prev]:{ids:bubble,passed:[],started:false,queue:[],shownAt:Date.parse(prev+'T15:00:00+08:00')}}:{[prev]:{ids:bubble,passed:bubble.slice(0,9),started:true,queue:bubble.slice(9)}}
  })),{key,prev,words,bubble,fresh});
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>window.banaTopik.setMiniStudy(true));
  await p.locator('.bana-mini-head').getByRole('button',{name:'每日必背'}).click();
  const mini=p.locator('#tpBody[data-bwp-mini]');
  const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const todayBefore=(await state()).days[now];
  const go=mini.locator('[data-bwp-mini-carry]');
  assert.match(await go.textContent(),new RegExp(fresh?'補昨天・剩 10 字':'補昨天・剩 1 字'));
  const dictation=mini.locator('[data-bwp-mini-bubble-carry]');
  if(fresh){
   await go.click();
   assert.equal(await mini.locator('[data-bwp-bubble] .bwp-primary').first().textContent(),'開始泡泡默寫');
   await mini.getByRole('button',{name:'回今天的每日必背'}).click();
   await dictation.click();
  }else await dictation.click();
  await mini.getByRole('heading',{name:/補做 12\/15/,level:1}).waitFor();
  assert.equal(await mini.locator('[data-bwp-bubble-tab]').getAttribute('aria-pressed'),'true');
  assert.equal(await mini.locator('.bwp-shell').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  const selected=(await state()).bubbleDays[prev];
  await mini.getByRole('heading',{name:'補做 12/15 的泡泡默寫'}).waitFor();
  assert.equal(selected.queue.length,fresh?10:1);
  const field=mini.locator('#bwpBubbleAnswer'), next=mini.getByRole('button',{name:'繼續 ›'});
  await field.fill('틀린 답');
  await p.keyboard.press('Enter');
  assert.equal(await next.evaluate(el=>el===document.activeElement),true);
  await p.keyboard.press('Enter');
  assert.equal(await field.evaluate(el=>el===document.activeElement),true);
  await field.fill((await state()).bubbleDays[prev].queue[0]);
  await p.keyboard.press('Enter');
  assert.equal(await next.evaluate(el=>el===document.activeElement),true);
  await p.keyboard.press('Enter');
  assert.equal((await state()).bubbleDays[prev].passed.length,fresh?1:10);
  if(!fresh)assert.deepEqual((await state()).bubbleDays[prev].passed,bubble);
  assert.deepEqual((await state()).days[now],todayBefore);
  await mini.getByRole('button',{name:'回今天的每日必背'}).click();
  await mini.getByRole('heading',{name:'小狐狸的每日必背'}).waitFor();
  assert.equal(await go.count(),fresh?1:0);
  assert.equal(await dictation.count(),fresh?1:0);
  assert.deepEqual(errors,[]);
  await p.close();
  }
  console.log('Mini carryover completes only the remaining Bubble word; today is unchanged, all actions stay inside the compact window.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
