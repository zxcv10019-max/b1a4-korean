const assert=require('node:assert/strict'), fs=require('node:fs'), {chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]),URL='http://127.0.0.1:49383/index.html';
const PLAN='bana_topik_april_17week_v1', FOX='bana_fox_workbook_v2', BANK='b1a4_green_study_empty_v3';
const now=Date.parse('2026-12-14T02:00:00Z'), day=Math.floor((now+8*3600000)/86400000),prev=day-1;
const rows=[['화장실','廁所'],['택시','計程車']];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const p=await b.newPage({viewport:{width:390,height:800},isMobile:true,hasTouch:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4500);
 await p.route('**/*',r=>r.request().url()===URL?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
 await p.clock.setFixedTime(new Date(now));
 await p.addInitScript(({PLAN,FOX,BANK,prev,rows})=>{
  const stack=rows.map(r=>r[0]);
  localStorage.setItem(BANK,JSON.stringify([{name:'測試題庫',languageFolderId:'words-fixture',content:rows.map(r=>r.join('\t')).join('\n')}]));
  localStorage.setItem(PLAN,JSON.stringify({banks:['id:words-fixture'],days:{},wordDays:{[prev]:{keys:stack,passed:stack,missed:[],quiz:false}}}));
  localStorage.setItem(FOX,JSON.stringify({sessions:{},last:null,mistakeBookIntroduced:true,mistakes:{'old-choice':{id:'old-choice',kind:'translate',label:'舊題',prompt:'화장실',answer:'廁所',options:['廁所','電腦'],times:1,lastWrong:1,reviewed:false}}}));
  window.speechSynthesis.getVoices=()=>[];
  window.speechSynthesis.speak=u=>setTimeout(()=>u.onend?.(),20);
 },{PLAN,FOX,BANK,prev,rows});
 await p.goto(URL,{waitUntil:'domcontentloaded'});
 const state=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
 const formFor=s=>{const input=p.locator(s),form=input.locator('xpath=ancestor::form');return {input,form,label:form.locator('label'),submit:form.locator('[type=submit]'),hint:form.locator('[role=status]')}};
 const equivalent=ko=>ko==='화장실'?'洗手間':'出租車';
 const open=()=>p.locator('.bottom-nav button[data-tab=topik]').click();
 const tp=act=>p.locator('#tpBody [data-tp="'+act+'"]');

 await open(); await tp('tp-space-open').click();
 const s=formFor('#tpSpaceChineseAnswer'), first=await s.label.innerText(), seed=(await state(PLAN)).wordDays;
 await s.input.fill(equivalent(first)); await s.input.evaluate(el=>el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));
 await s.input.press('Enter');assert.equal((await state(PLAN)).srsReviewDays,undefined);
 await s.input.evaluate(el=>el.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));
 await s.input.press('Enter');assert.equal(await s.hint.innerText(),'正確。');assert.equal((await state(PLAN)).srsReviewDays[day][first],true);
 await s.input.press('Enter');const second=await s.label.innerText();assert.notEqual(second,first);
 await s.input.fill('電腦');await s.input.press('Enter');assert.match(await s.hint.innerText(),/參考答案/);assert.equal((await state(PLAN)).srsReviewDays[day][second],undefined);
 await s.input.press('Enter');assert.match(await s.hint.innerText(),/^不正確。 參考答案：/);
 assert.equal((await state(PLAN)).srsReviewDays[day][second],false); assert.deepEqual((await state(PLAN)).wordDays,seed);
 await s.input.press('Enter');assert.match(await p.locator('.tp-space-summary').innerText(),/熟悉 1 字，明天再見 1 字/);
 await p.locator('#tpMask [data-tp=close]').click();
 console.log('PASS spaced review: synonym, IME confirmation, disjoint progress, one wrong, same schedule and counts');

 await p.evaluate(()=>{current=folders.findIndex(f=>f.languageFolderId==='words-fixture');goPage('flash');banaStartFoxNotebook();});
 await p.locator('#foxQuiz').click();
 await p.locator('#foxPlay').click();await p.locator('#foxStage form button[type=submit]:enabled').waitFor();
 const raw=await state(FOX), pending=raw.sessions[raw.last], idx=pending.round[pending.pos].i;
 await p.locator('#foxStage form input').fill(rows[idx][0]);await p.locator('#foxStage form button[type=submit]').click();
 const f=formFor('#foxChineseAnswer'), term=await f.label.innerText();
 await f.input.fill(equivalent(term));await f.input.press('Enter');assert.equal(await f.hint.innerText(),'正確。');
 const progress=await state(FOX);assert.equal(progress.sessions[progress.last].passed[idx].translate,true);
 await f.input.press('Enter');assert.ok(await p.locator('#foxPlay').isVisible());
 await p.locator('#foxMistakes').click();
 await p.locator('#foxMistakeBook').getByRole('button',{name:'重做',exact:true}).click();
 const review=formFor('#foxReviewChineseAnswer');
 await review.input.fill('洗手間');await review.submit.click();assert.equal(await review.hint.innerText(),'正確。');
 assert.equal((await state(FOX)).mistakes['old-choice'].reviewed,true);
 console.log('PASS fox quiz and old wrong-book choices: typed synonym and saved progress, spelling step still plays');

 await p.evaluate(()=>{current=folders.findIndex(f=>f.languageFolderId==='words-fixture');goPage('test');setTestMode('ko');makeTest();});
 const g=formFor('#singleChineseAnswer');const q=await g.label.innerText();
 await g.input.fill(equivalent(q));await g.input.press('Enter');assert.equal(await g.hint.innerText(),'正確。');
 assert.match(await p.locator('#score').innerText(),/正確：1/);
 await g.input.press('Enter');assert.notEqual(await g.label.innerText(),q);
 await g.input.fill('電腦');await g.input.press('Enter');assert.match(await g.hint.innerText(),/參考答案/);
 await g.input.press('Enter');assert.match(await p.locator('#score').innerText(),/已作答 2/);
 await g.input.press('Enter');assert.match(await p.locator('#score').innerText(),/錯誤：1 題/);
 assert.deepEqual(errors,[]);
 console.log('PASS generic single-mode: synonym, explicit wrong, counters and results');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
