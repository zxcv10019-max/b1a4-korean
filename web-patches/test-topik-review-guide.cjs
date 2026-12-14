const assert=require('node:assert/strict');
const { chromium }=require('playwright');
const {readFileSync}=require('node:fs');
const html=readFileSync(process.argv[2]||'index.html'),url='http://127.0.0.1:49399/index.html';
const key='bana_topik_i_mock_v1',plan='bana_topik_april_17week_v1',grammar='bana_topik_daily_grammar_v1';
const date=Date.parse('2026-12-12T03:00:00Z'),old=Date.parse('2026-12-11T14:00:00Z'),later=Date.parse('2026-12-12T02:00:00Z');
const at=ms=>Math.floor((ms+8*3600000)/86400000), ids=['read1','read5','read24','listen1'];
const rec=(ms,answers)=>({id:'tp_'+ms,mode:'short-read',ids,answers,finished:ms,started:ms-300000,shortSectionAnswered:true,
  score:{correct:2,total:4,listening:{correct:0,total:1},reading:{correct:2,total:3}}});
const first=rec(old,{read1:0,read5:1,read24:1,listen1:1}), recent=rec(later,{read1:0,read5:1,read24:1,listen1:1});
const sample={[key]:{attempt:null,history:[recent,first],shortPractice:{done:{read:first.id,listen:recent.id},paused:{}}},
 [plan]:{days:{[at(old)]:{read:true,quietWords:['가족']},[at(later)]:{listen:true}},
  wordDays:{[at(old)]:{keys:['가족'],passed:['가족']},[at(later)]:{keys:['아버지'],passed:[]}},banks:['keep']},
 [grammar]:{[at(old)]:{topic:{read:true}},[at(later)]:{topic:{read:false}}},
 b1a4_green_study_empty_v3:[{name:'保留題庫',content:'가족\t家人'}]};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:393,height:823},isMobile:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.clock.setFixedTime(new Date(date));
  await p.addInitScript(x=>{
    for(const [k,v] of Object.entries(x))if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));
    window.banaReviewAudio=[];
    window.banaReviewCancels=0;
    const voice={lang:'ko-KR'};
    Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text}}});
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
      getVoices:()=>[voice],addEventListener:()=>{},removeEventListener:()=>{},
      speak(u){window.banaReviewAudio.push(u);},cancel(){window.banaReviewCancels++}
    }});
  },sample);
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
  await p.goto(url,{waitUntil:'domcontentloaded'});
  const topik=async()=>{await p.locator('.bottom-nav button[data-tab=topik]').click();await p.locator('#tpStudyRecords > summary').click();};
  const tp=action=>p.locator('#tpBody [data-tp="'+action+'"]');
  const read=key=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  await topik();
  assert.equal(await p.locator('.tp-understand-cover').count(),0,'before submission no solution');
  await tp('history').nth(1).click();
  const count=p.locator('.tp-understand-totals');
  const card=id=>p.locator('[data-review-guide="'+id+'"]');
  const group=(id,part)=>card(id).locator('[data-meaning-side="'+part+'"]');
  const option=(id,part,text)=>group(id,part).getByRole('button',{name:text,exact:true});
  const open=id=>card(id).locator(':scope > summary').click();
  assert.match(await count.textContent(),/通過 0\/4 · 待加強 2 · 待確認 2/);
  assert.match(await p.locator('.tp-result').textContent(),/原題分數.*2 \/ 4 題/);
  assert.equal(await card('read1').getAttribute('data-understanding'),'pending');
  await open('read1');await card('read1').getByText('考我這題的中文意思（兩小題）').click();
  assert.equal(await card('read1').locator('.tp-understand-explain').evaluate(e=>e.open),false);
  const wrongPrompt=group('read1','prompt').locator('button').filter({hasNotText:'請選出適合填進空格的詞。'}).first();
  await wrongPrompt.click();
  await option('read1','answer','學校').click();
  assert.equal(await card('read1').getAttribute('data-understanding'),'miss','a guessed raw correct answer still needs all three');
  assert.equal(await group('read1','prompt').locator('button:enabled').count(),0,'only first attempt determines the check');
  await open('read24');await card('read24').getByText('考我這題的中文意思（兩小題）').click();
  await option('read24','prompt','搭公車到公司要多久？').click();
  await option('read24','answer','三十分鐘').click();
  assert.equal(await card('read24').getAttribute('data-understanding'),'pass');
  assert.match(await count.textContent(),/通過 1\/4 · 待加強 3 · 待確認 0/);
  await open('read5');await card('read5').getByText('看詳細解析與本題單字').click();
  const guide=card('read5').locator('.tp-understand-explain');
  assert.match(await guide.textContent(),/蘋果一共有幾顆？/);
  assert.match(await guide.textContent(),/兩顆和一顆相加/);
  assert.match(await guide.textContent(),/세 개（三顆）/);
  assert.equal(await guide.locator('dt').filter({hasText:'모두'}).count(),1);
  const spoken=()=>p.evaluate(()=>window.banaReviewAudio.map(u=>[u.text,u.rate,u.lang]));
  assert.deepEqual(await spoken(),[],'opening a detailed review must be quiet');
  const heart=guide.getByRole('button',{name:'播放單字：모두',exact:true});
  assert.equal(await heart.locator('svg').count(),1);
  await heart.click();
  assert.deepEqual(await spoken(),[['모두',.85,'ko-KR']]);
  assert.equal(await heart.getAttribute('aria-busy'),'true');
  await p.evaluate(()=>window.banaReviewAudio.at(-1).onend());
  assert.match(await guide.locator('.tp-guide-word-status').textContent(),/播放完畢/);
  await heart.focus();
  await p.keyboard.press('Enter');
  assert.equal((await spoken()).length,2);
  await guide.locator('summary').click();
  await p.waitForFunction(()=>!document.querySelector('[data-review-guide="read5"] [data-tp-guide-word][aria-busy]'));
  await guide.locator('summary').click();
  const overflow=await guide.locator('.tp-guide-vocab').evaluate(node=>node.scrollWidth>node.clientWidth+1);
  assert.equal(overflow,false,'vocabulary controls must fit on a phone');
  if(process.env.GUIDE_PREVIEW){
    await guide.scrollIntoViewIfNeeded();
    await p.screenshot({path:process.env.GUIDE_PREVIEW});
  }
  await open('listen1');await card('listen1').getByText('看詳細解析與本題單字').click();
  assert.equal(await card('listen1').locator('[data-tp=review-audio]').isVisible(),true);
  assert.equal((await spoken()).length,2,'opening a listening explanation must also be quiet');
  const listenWord=card('listen1').locator('[data-tp-guide-word]').first();
  const expectedListenWord=(await listenWord.getAttribute('aria-label')).replace('播放單字：','');
  await listenWord.click();
  assert.deepEqual((await spoken()).at(-1),[expectedListenWord,.85,'ko-KR']);
  await card('listen1').locator('[data-tp=review-audio]').click();
  assert.equal((await spoken()).at(-1)[1],.72,'full listening review must use the new listening pace, not the single-word pace');
  assert.equal(await listenWord.getAttribute('aria-busy'),null);
  await tp('filter').click();
  assert.equal(await card('read24').count(),0);
  assert.equal(await card('read1').count(),1);
  assert.match(await tp('wrong').textContent(),/3 道待加強題/);
  assert.deepEqual((await read(key)).history[1].answers,first.answers);
  assert.deepEqual((await read(key)).history[1].score,first.score);
  await p.reload({waitUntil:'domcontentloaded'});await topik();await tp('history').nth(1).click();
  assert.match(await count.textContent(),/通過 1\/4 · 待加強 3 · 待確認 0/);
  await tp('home').click();
  await p.locator('#tpStudyMore > summary').click();
  const panel=p.locator('.tp-reset-day');
  const settings=await read(plan),banks=await read('b1a4_green_study_empty_v3'),archive=await read(key);
  await panel.locator('summary').click();
  await panel.locator('input[type=date]').fill('2026-12-11');
  p.once('dialog',d=>d.accept());
  await panel.locator('[data-reset-confirm]').click();
  assert.match(await panel.locator('[role=status]').textContent(),/已清除/);
  assert.deepEqual((await read(key)).history,[archive.history[0]]);
  assert.deepEqual((await read(key)).shortPractice.done,{listen:recent.id});
  let after=await read(plan);
  assert.equal(after.days[at(old)],undefined);assert.equal(after.wordDays[at(old)],undefined);
  assert.deepEqual(after.days[at(later)],settings.days[at(later)]);
  assert.deepEqual(after.banks,settings.banks);
  assert.equal((await read(grammar))[at(old)],undefined);
  assert.deepEqual((await read(grammar))[at(later)],sample[grammar][at(later)]);
  assert.deepEqual(await read('b1a4_green_study_empty_v3'),banks);
  await panel.locator('[data-reset-undo]').click();
  assert.match(await panel.locator('[role=status]').textContent(),/已復原/);
  assert.deepEqual((await read(key)).history,archive.history);
  assert.deepEqual(await read(plan),settings);
  assert.deepEqual(errors,[]);
  console.log('Detailed reading/listening review, tap-only vocabulary pronunciation, cancellation, mastery, score retention, filter, reload and date reset passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
