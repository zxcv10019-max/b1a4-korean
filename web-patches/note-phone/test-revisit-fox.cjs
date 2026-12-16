const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const content=readFileSync(process.argv[2]||'index.html');
const url='http://127.0.0.1:49317/index.html', key='bana_topik_april_17week_v1', folder='b1a4_green_study_empty_v3';
const now=Date.parse('2026-12-14T02:00:00Z'), yesterday=now-86400000, at=ms=>Math.floor((ms+8*3600000)/86400000);
const rows=[['가족','家人'],['부모님','父母'],['아침','早上'],['저녁','晚上']];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:393,height:823},isMobile:true,hasTouch:true});
  const err=[];p.on('pageerror',e=>err.push(e.message));
  await p.clock.setFixedTime(new Date(now));
  await p.addInitScript(({key,folder,day,prev,rows})=>{
    const bank='space-fixture', wrap=data=>({keys:data,passed:data,missed:[],quiz:false});
    if(!localStorage.getItem(folder))localStorage.setItem(folder,JSON.stringify([{name:'間隔測試',languageFolderId:bank,content:rows.map(x=>x.join('\t')).join('\n')}]));
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({banks:['id:'+bank],days:{},wordDays:{[prev]:wrap(rows.slice(0,2).map(r=>r[0])),[day]:wrap([rows[2][0]])}}));
  },{key,folder,day:at(now),prev:at(yesterday),rows});
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:content,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
  await p.goto(url,{waitUntil:'domcontentloaded'});
  const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const open=()=>p.locator('.bottom-nav button[data-tab=topik]').click();
  const tp=act=>p.locator('#tpBody [data-tp="'+act+'"]');
  const count=()=>p.locator('#tp17Daily .tp-space-summary');
  await open();
  const seed=(await state()).wordDays;
  assert.match(await (await count()).textContent(),/今日到期 2 字/);
  await tp('tp-space-open').click();
  const word=p.locator('.tp-space-word h4');
  const saved={};
  for(const ok of [false,true]){
    const ko=await word.textContent(),zh=new Map(rows).get(ko);assert.ok(zh);
    saved[ko]=ok;
    const choose=ok?tp('tp-space-answer').filter({hasText:zh}):tp('tp-space-answer').filter({hasNotText:zh}).first();
    await choose.click();
    const message=await p.locator('.tp-space-feedback').textContent();
    assert.match(message,ok?/下次回訪：12\/17/:/下次回訪：12\/15/);
    const icon=p.locator('.tp-space-feedback .bfv-revisit-fox');
    await icon.waitFor();
    assert.equal(await icon.evaluate(x=>{const cover=document.querySelector('.tp-space-cover > span');return getComputedStyle(x).backgroundImage===getComputedStyle(cover).backgroundImage&&getComputedStyle(x).backgroundImage!=='none';}),true);
    assert.equal(await p.locator('.tp-space-feedback .bfv-custom').count(),0);
    await tp('tp-space-next').click();
  }
  assert.match(await p.locator('.tp-space-summary').textContent(),/熟悉 1 字，明天再見 1 字/);
  assert.deepEqual((await state()).wordDays,seed);
  assert.deepEqual((await state()).srsReviewDays[at(now)],saved);
  await p.locator('#tpMask [data-tp=close]').click();
  await p.clock.setFixedTime(new Date(now+86400000));
  await p.reload({waitUntil:'domcontentloaded'});
  await open();
  assert.match(await (await count()).textContent(),/今日到期 2 字/);
  await tp('tp-space-open').click();
  assert.equal(await word.textContent(),Object.entries(saved).find(([,isRight])=>!isRight)[0]);
  await tp('home').click();
  await p.locator('#tpStudyMore > summary').click();
  const reset=p.locator('.tp-reset-day');await reset.locator('summary').click();
  await reset.locator('input[type=date]').fill('2026-12-14');
  p.once('dialog',d=>d.accept());
  await reset.locator('[data-reset-confirm]').click();
  assert.equal((await state()).srsReviewDays[at(now)],undefined);
  assert.deepEqual((await state()).wordDays[at(yesterday)],seed[at(yesterday)]);
  await reset.locator('[data-reset-undo]').click();
  assert.deepEqual((await state()).srsReviewDays[at(now)],saved);
  assert.deepEqual((await state()).wordDays,seed);
  assert.deepEqual(err,[]);
  console.log('Two due words, one correct and one missed, Taipei-specific scheduling, old/new words separate, date reset and undo passed.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

