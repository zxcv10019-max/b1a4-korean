const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||'index.html'),url='http://127.0.0.1:49241/index.html';
const clock='2026-12-16T20:00:00+08:00', key='bana_topik_weekly_past_v1', data={}, errors=[], calls=[];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const make=async (mobile=false,legacy=false)=>{
   const p=await browser.newPage({viewport:mobile?{width:390,height:820}:{width:1050,height:800},isMobile:mobile,hasTouch:mobile});
   p.on('pageerror',e=>errors.push(e.message));
   await p.clock.setFixedTime(new Date(clock));
   await p.exposeFunction('fixtureRead',owner=>{calls.push(owner);return data[owner]||{};});
   await p.exposeFunction('fixtureWrite',(owner,map)=>data[owner]=map);
   if(legacy)await p.addInitScript(k=>{if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({1:{edition:35,read:66,listen:null,saved:Date.parse('2026-12-16T10:00:00+08:00')}}));},key);
   await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>{
    window.testOwner='shared-fixture';
    window.banaWeeklyOfficialCloud={uid:()=>window.testOwner,async run(owner,active,merge){
      const old=await window.fixtureRead(owner);if(!active())throw Error('auth');
      return window.fixtureWrite(owner,merge(old));
    }};
    window.dispatchEvent(new Event('bana-topik-cloud-auth'));
   });
   await p.locator('#banaTopikBottomNav').click();
   return p;
  };
  const card=p=>p.locator('#tpRequiredWeeklyMock');
  const panel=p=>p.locator('#tpWeeklyPast'), field=(p,sec)=>p.locator('#tpWeeklyPast-'+sec);
  const state=(p,s)=>card(p).locator(':scope[data-state="'+s+'"]').waitFor();
  const refresh=p=>p.evaluate(()=>window.dispatchEvent(new Event('bana-topik-cloud-auth')));
  const enter=async(p,section,value)=>{
    const record=p.locator('#tpWeeklyPastRecord');
    if(!await record.evaluate(x=>x.open))await record.locator('summary').click();
    await field(p,section).fill(value);
    await panel(p).getByRole('button',{name:'儲存本週分數',exact:true}).click();
  };
  const phone=await make(true,true);
  await state(phone,'pending');
  assert.match(await card(phone).innerText(),/12\/18 截止 · 1\/2 科/);
  await card(phone).getByRole('button',{name:'查看模考'}).click();
  assert.match(await panel(phone).innerText(),/閱讀已完成，聽力待補/);
  assert.equal(await panel(phone).getByRole('link',{name:'開啟官方聽力 ↗',exact:true}).isVisible(),true);
  for(let i=0;i<30&&data['shared-fixture']?.[1]?.read!==66;i++)await new Promise(r=>setTimeout(r,100));
  assert.equal(data['shared-fixture']?.[1]?.read,66);
  await phone.clock.setFixedTime(new Date('2026-12-18T00:00:00+08:00'));await refresh(phone);await state(phone,'due');
  await phone.clock.setFixedTime(new Date('2026-12-19T00:01:00+08:00'));await refresh(phone);await state(phone,'overdue');
  assert.match(await card(phone).innerText(),/第 1 週/);
  await card(phone).getByRole('button',{name:'查看模考'}).click();
  await enter(phone,'listen','0');
  await state(phone,'pending');
  assert.match(await card(phone).innerText(),/第 2 週 · 12\/25 截止 · 0\/2/);
  assert.match(await panel(phone).innerText(),/66 \/ 200/);
  for(let i=0;i<30&&data['shared-fixture']?.[1]?.listen!==0;i++)await new Promise(r=>setTimeout(r,100));
  assert.equal(data['shared-fixture']?.[1]?.listen,0);
  const pc=await make();await state(pc,'complete');
  await card(pc).getByRole('button',{name:'查看模考'}).click();
  assert.match(await panel(pc).innerText(),/66 \/ 200/);
  await pc.evaluate(()=>{window.testOwner='different-fixture';window.dispatchEvent(new Event('bana-topik-cloud-auth'));});
  await state(pc,'pending');
  assert.match(await card(pc).innerText(),/0\/2 科/);
  assert.doesNotMatch(await panel(pc).innerText(),/66 \/ 200/);
  await pc.evaluate(()=>{localStorage.setItem('banaSyncOwner','other-device-owner');window.testOwner='blocked-fixture';window.dispatchEvent(new Event('bana-topik-cloud-auth'));});
  await new Promise(r=>setTimeout(r,750));
  assert.equal(calls.includes('blocked-fixture'),false,'an unrelated device owner is never queried');
  assert.deepEqual(errors,[]);
  console.log('Weekly official mock required card, Taipei due and overdue, split official scores incl. zero, no reset, same-account sync, second-account isolation.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
