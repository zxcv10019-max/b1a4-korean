const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {chromium}=require('playwright');
const url='http://127.0.0.1:49625/index.html';
const html=readFileSync(process.argv[2]||'index.html');
const keys={banks:'b1a4_green_study_empty_v3',words:'bana_topik_april_17week_v1',
  grammar:'bana_topik_daily_grammar_v1',legacy:'bana_topik_weekly_grammar_v1',review:'bana_topik_biweekly_mistakes_v1'};
const time=date=>Math.floor((Date.parse(date+'T12:00:00+08:00')+8*3600000)/86400000);
const day1='2026-12-12';
const fixture={name:'舊錯題測試',languageFolderId:'prior-missed-words',content:Array.from({length:10},(_,i)=>'문자'+(i+1)+'\t歷史單字'+(i+1)).join('\n')};
const seed=(past)=>({banks:['id:'+fixture.languageFolderId],days:{[time(day1)]:{read:true}},
  wordDays:{
    [time(day1)]:{keys:['문자1','문자2','문자3','문자4','문자5','문자6','문자7','문자8','不在銀行'],
      missed:past?['문자1','문자2','문자3','문자4','문자5','문자6','不在銀行']:[],
      passed:['문자7','문자8'],dictationRetestV1:{wrong:past?['문자7']:[],seen:['문자7','문자8'],retrySeen:['문자7']},
      passesByMode:{recognition:['문자8'],dictation:['문자7','문자8']}},
    [time('2026-12-26')]:{keys:['문자9'],missed:['문자9'],passed:[],passesByMode:{dictation:[]}}
  }});
async function pageFor(browser,date,hasMisses){
  const p=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  await p.clock.setFixedTime(new Date(date));
  await p.addInitScript(({keys,fixture,words})=>{
    const once=(key,data)=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(data));};
    once(keys.banks,[fixture]);once(keys.words,words);
    once(keys.legacy,{1:{read:['topic'],last:['wrong archive selection'],attempts:3}});
    window.biweeklySpeech=[];
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[],cancel(){},addEventListener(){},removeEventListener(){},speak:u=>window.biweeklySpeech.push(u?.text)}});
  },{keys,fixture,words:seed(hasMisses)});
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
  await p.goto(url,{waitUntil:'domcontentloaded'});
  return p;
}
const tp=(p,act,id='')=>p.locator('#tpMask [data-tp="'+act+'"]'+(id===''?'':'[data-id="'+id+'"]'));
const open=async p=>{await p.locator('#banaTopikBottomNav').click();await p.locator('#tpStudySchedule > summary').click();};
const state=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),keys.review);
const mistakes=p=>p.evaluate(()=>window.banaTopikGrammarReviewV1.getMistakes());
const snapshot=p=>p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),[keys.words,keys.grammar,keys.legacy]);
const weekButton=(p,week)=>tp(p,'tpbi-open').and(p.locator('[data-week="'+week+'"]'));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  // Planned second week is presented before due but not accessible until Taipei review day.
  const noMisses=await pageFor(browser,'2026-12-24T23:59:20+08:00',false);
  await open(noMisses);
  assert.match(await noMisses.locator('#tpbiCard').innerText(),/第 2 週 · 12\/25/);
  assert.equal(await weekButton(noMisses,2).count(),0);
  await noMisses.clock.setFixedTime(new Date('2026-12-25T00:00:20+08:00'));
  await noMisses.reload();await open(noMisses);
  await weekButton(noMisses,2).click();
  assert.match(await noMisses.locator('#tpbiTitle').textContent(),/沒有可重考的錯題/);
  assert.deepEqual(await state(noMisses),{});
  await noMisses.close();

  const p=await pageFor(browser,'2026-12-12T10:00:00+08:00',true);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await open(p);
  // Exercise the actual upstream daily grammar UI. One real wrong topic, later
  // corrected, plus one real wrong subject still unresolved.
  const dg=(a,i='')=>tp(p,'tpdg-'+a,i);
  const choose=(v)=>dg('grade').getByText(v,{exact:true}).click();
  const advance=()=>dg('next').click();
  await dg('open').click();await dg('read',0).click();await dg('start',0).click();
  await choose('標記動作的受詞');await advance();
  await choose('이 책은 재미있어요.');await advance();
  await choose('은');await advance();
  await choose('我的名字是有真。');await advance();
  await p.locator('#tpdgAnswer').fill('은');await p.locator('#tpdgTyped button').click();await advance();
  await choose('提出話題或做對比');await advance();
  await dg('read',1).click();await dg('start',1).click();
  const wrongSubject=dg('grade').filter({hasNotText:'指出「誰或什麼」是主語'}).first();
  await wrongSubject.click();
  assert.match(await p.locator('#tpdgFeedback').textContent(),/不正確/);
  const oldMisses=await mistakes(p);
  assert.deepEqual(oldMisses.map(q=>[q.grammarId,q.resolved]),[['topic',true],['subject',false]]);
  const sourceData=await snapshot(p);
  const trueDay=new Date('2026-12-25T12:00:00+08:00');
  await p.clock.setFixedTime(trueDay);await p.reload();await open(p);
  await weekButton(p,2).click();
  const q2=(await state(p))[2];
  assert.equal(q2.items.length,7);
  const wordItems=q2.items.filter(q=>q.kind==='word');
  assert.equal(wordItems.length,5);
  assert.equal(wordItems.at(-1).topic,'문자7','A previously fixed miss should appear for spaced retrieval');
  assert.ok(wordItems.slice(0,4).every(q=>['문자1','문자2','문자3','문자4','문자5','문자6'].includes(q.topic)));
  const grammarItems=q2.items.filter(q=>q.kind==='grammar');
  assert.deepEqual(grammarItems.map(q=>q.topic),['subject','topic']);
  for(const q of grammarItems){
    const origin=oldMisses.find(m=>m.grammarId===q.topic);
    assert.notEqual(q.id,origin.questionId);assert.notEqual(q.context,origin.context);
    assert.ok(!origin.seenQuestionIds.includes(q.id));
  }
  assert.match(await p.locator('#tpbiProgress').innerText(),/第 1 \/ 7 題 · 單字/);
  await p.locator('#tpbiWordAnswer').fill('틀린 답');await p.locator('#tpbiDictation button').click();
  await p.clock.setFixedTime(new Date('2026-12-29T12:00:00+08:00'));
  await p.reload();await open(p);
  assert.match(await p.locator('#tpbiCard').innerText(),/繼續第 2 週重考/);
  await weekButton(p,2).click();
  assert.match(await p.locator('#tpbiProgress').innerText(),/第 2 \/ 7 題 · 單字/);
  for(const q of wordItems.slice(1)){
    assert.equal(await p.locator('.tpbi-prompt').innerText(),q.prompt);
    await p.locator('#tpbiWordAnswer').fill(' '+q.correct.normalize('NFD')+' ');
    await p.locator('#tpbiDictation button').click();
  }
  for(const [i,q] of grammarItems.entries()){
    assert.equal(await p.locator('.tpbi-prompt').innerText(),q.prompt);
    await tp(p,'tpbi-choice').and(p.locator('[data-index="'+(i===0?q.index:(q.index+1)%q.options.length)+'"]')).click();
  }
  assert.match(await p.locator('#tpbiScores').innerText(),/單字：4\/5\s+文法：1\/2\s+合計：5\/7/);
  assert.match(await p.locator('.tpbi-corrections').innerText(),/你的答案：틀린 답/);
  assert.equal(await p.locator('.tpbi-corrections li').count(),2);
  assert.equal(await p.locator('.tpbi-quiz').evaluate(el=>el.scrollWidth<=el.clientWidth+2),true);
  assert.deepEqual(await snapshot(p),sourceData,'Biweekly test must not write regular study history');
  assert.deepEqual(await p.evaluate(()=>window.biweeklySpeech),[]);
  await tp(p,'tpbi-back').click();
  const selector=p.locator('#tp17Week');
  await selector.selectOption('2');await weekButton(p,2).click();
  assert.match(await p.locator('#tpbiScores').innerText(),/合計：5\/7/);
  await p.clock.setFixedTime(new Date('2027-01-08T12:00:00+08:00'));
  await p.reload();await open(p);
  await weekButton(p,4).click();
  const q4=(await state(p))[4];
  assert.equal(q4.items.filter(q=>q.kind==='word').length,5);
  assert.ok(q4.items.some(q=>q.topic==='문자9'),'Mistakes after the first cutoff are eligible in the next period');
  for(const q of grammarItems)assert.ok(!q4.items.map(x=>x.id).includes(q.id),'Prefer a different review question each biweek');
  assert.deepEqual(await snapshot(p),sourceData);
  assert.deepEqual(errors,[]);
  console.log('Biweekly TOPIK review: Taipei date gate, no filler, actual daily vocabulary/grammar mistakes including fixed, fresh contexts, overdue resume, separate grading and unmodified sources.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
