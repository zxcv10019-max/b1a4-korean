const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const html=readFileSync(process.argv[2]||'index.html','utf8');
const day=Math.floor(Date.UTC(2026,11,16)/86400000);
const bank=[
  {id:'p1',title:'個人題庫・V-아/어 두다',meaning:'事先做好並維持狀態',rule:'動詞接 -아/어 두다',examples:[{kr:'표를 사 두었어요.',zh:'先把票買好了。'},{kr:'문을 열어 두었어요.',zh:'先把門開著。'}],mastery:{correct:4,wrong:1}},
  {id:'p2',title:'個人題庫・V-게 되다',meaning:'變得、結果成為',examples:[{kr:'가게 되었어요.',zh:'結果變成要去了。'}]},
];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try {
  const p=await b.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(({day,bank})=>{
    const s=localStorage;
    if(!s.getItem('b1a4GrammarPoints'))s.setItem('b1a4GrammarPoints',JSON.stringify(bank));
    if(!s.getItem('bana_topik_daily_grammar_v1'))s.setItem('bana_topik_daily_grammar_v1',JSON.stringify({[day]:{subject:{read:true,version:2}}}));
  },{day,bank});
  await p.route('https://bana-my-grammar.test/',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));
  await p.route(url=>url.hostname!=='bana-my-grammar.test',r=>r.abort());
  const open=async date=>{
    await p.clock.setFixedTime(new Date(date));
    await p.goto('https://bana-my-grammar.test/');
    await p.locator('#banaTopikBottomNav').click();
  };
  const act=(id)=>p.locator('[data-tp="tppg-'+id+'"]');
  await open('2026-12-16T17:00:00+08:00');
  const card=p.locator('#tppgDaily');
  assert.match(await card.innerText(),/我的文法.*每日必做.*V-아\/어 두다/s);
  assert.equal(await p.locator('#tpdgDailyCard [data-tp="tpdg-open"]').count(),1,'TOPIK daily grammar remains available');
  const preserved=await p.evaluate(()=>['b1a4GrammarPoints','bana_topik_daily_grammar_v1'].map(key=>localStorage.getItem(key)));
  await act('open').click();
  assert.match(await p.locator('#tpBody').innerText(),/표를 사 두었어요\./);
  await act('start').click();
  const mark=()=>p.evaluate(day=>JSON.parse(localStorage.getItem('bana_topik_april_17week_v1')||'{}').days?.[day]?.personalGrammar,day);
  assert.equal(await mark(),undefined);
  await act('answer').filter({hasText:'事先做好並維持狀態'}).click();
  assert.match(await p.locator('#tpBody [role=status]').first().innerText(),/正確/);
  await act('next').click();
  assert.match(await p.locator('#tpBody').innerText(),/표를 사 두었어요\./);
  await act('answer').filter({hasText:'先把票買好了。'}).click();
  await act('next').click();
  await act('answer').filter({hasText:'先把門開著。'}).click();
  assert.equal(await mark(),undefined,'only finish marks daily completion');
  await act('next').click();
  assert.equal(await mark(),true);
  assert.deepEqual(await p.evaluate(()=>['b1a4GrammarPoints','bana_topik_daily_grammar_v1'].map(key=>localStorage.getItem(key))),preserved);
  const sync=await p.evaluate(day=>{
    const core=window.BanaTopikPracticeMerge, flags=JSON.parse(localStorage.getItem('banaTopikPracticeChecksV1'));
    return core.decode(core.encode(core.join({}, {flags}))).flags[day]?.personalGrammar;
  },day);
  assert.equal(sync?.on,true);
  await act('back').last().click();
  assert.match(await card.innerText(),/今日已完成/);
  await open('2026-12-17T12:00:00+08:00');
  assert.match(await card.innerText(),/待完成.*V-게 되다/);
  await p.evaluate(()=>localStorage.setItem('b1a4GrammarPoints',JSON.stringify([{id:'only',title:'唯一句型',note:'自己留下的解釋',examples:[]}])));
  await open('2026-12-18T12:00:00+08:00');
  assert.match(await card.innerText(),/唯一句型/);
  await act('open').click();
  await act('start').click();
  assert.equal(await act('answer').textContent(),'顯示我存的答案');
  await act('answer').click();
  assert.match(await p.locator('#tpBody').innerText(),/自己留下的解釋/);
  await act('next').click();
  assert.match(await p.locator('#tppgTitle').innerText(),/完成/);
  await p.evaluate(()=>localStorage.setItem('b1a4GrammarPoints','[]'));
  await open('2026-12-19T12:00:00+08:00');
  assert.match(await card.innerText(),/沒有可練/);
  assert.equal(await act('open').count(),0);
  await p.evaluate(bank=>localStorage.setItem('b1a4GrammarPoints',JSON.stringify(bank)),bank);
  await open('2026-12-19T12:00:00+08:00');
  await p.locator('#tpMask [data-tp="close"]').click();
  await p.locator('[data-bwp-entry="home"]').click();
  await p.locator('#banaDailyWordsPage [data-bwp-personal-grammar]').waitFor();
  assert.match(await p.locator('#banaDailyWordsPage #bwpTitle').innerText(),/每日必背/);
  assert.match(await p.locator('#banaDailyWordsPage [data-bwp-personal-grammar]').innerText(),/我的文法/);
  assert.equal(await p.locator('li[data-bwp-personal-slot]').count(),1);
  await p.locator('#banaDailyWordsPage [data-bwp-personal-grammar]').click();
  assert.match(await p.locator('#tppgTitle').innerText(),/個人題庫/);
  await act('back').click();
  assert.equal(await p.locator('#tpMask').count(),0);
  assert.equal(await p.locator('#banaDailyWordsPage').evaluate(el=>el.classList.contains('active')),true);
  assert.deepEqual(errors,[]);

  console.log('Daily personal grammar uses the saved bank, rotates, marks only on submission, keeps TOPIK and notes intact, handles single/empty banks, and sync codec retains daily completion.');
 } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
