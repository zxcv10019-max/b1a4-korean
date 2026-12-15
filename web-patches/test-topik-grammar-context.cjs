const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const html=readFileSync(process.argv[2]||'index.html','utf8');
const close=html.lastIndexOf('})();',html.indexOf('</script>',html.indexOf('<script id="bana-topik-script">')));
assert.ok(close>0);
const fixture=html.slice(0,close)+`
window.testContextGrammar={
  question(){const {id,state}=tpdgDomain()[tpdgPoint],p=tpdgNext(state);const q=tpdgQuestion(id,p,state.cycle,state.version);return {answer:q.answer,slot:p.slot,context:p.context}},
  concepts(){return Object.keys(tpdgContextBank)}
};
`+html.slice(close);
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:393,height:852}});
  const errors=[];p.on('pageerror',x=>errors.push(x.message));
  await p.clock.setFixedTime(new Date('2026-12-15T11:40:00Z'));
  await p.route('https://bana-grammar.test/',r=>r.fulfill({body:fixture,contentType:'text/html; charset=utf-8'}));
  await p.route(url=>url.hostname!=='bana-grammar.test',r=>r.abort());
  await p.goto('https://bana-grammar.test/');
  const coverage=await p.evaluate(()=>{
    const ids=window.testContextGrammar.concepts(),api=window.banaTopikGrammarReviewV1;
    return ids.flatMap(id=>api.getReviewQuestions(id,{version:2}));
  });
  assert.equal(coverage.length,47*52);
  for(const q of coverage)assert.ok(q.answerIndex>=0&&q.options.length>=2&&new Set(q.options).size===q.options.length,q.id);
  assert.equal(coverage.filter(q=>q.skill>=6).length,47*16);
  const nav=(name,id)=>p.locator('[data-tp="'+name+'"]'+(id==null?'':'[data-id="'+id+'"]'));
  async function open(){await p.locator('#banaTopikBottomNav').click();await nav('tpdg-open').click();}
  await open();
  assert.equal(await p.locator('.tpdg-cards li').count(),2);
  await nav('tpdg-read',0).click();
  assert.equal(await nav('tpdg-start',0).textContent(),'開始 10 題');
  await nav('tpdg-start',0).click();
  const oldContext={};
  for(let i=0;i<10;i++){
    const q=await p.evaluate(()=>window.testContextGrammar.question());
    assert.equal(q.slot,i);
    const stage=await p.locator('#tpdgQuizProgress').textContent();
    assert.ok(stage.includes(i<2?'暖身':i<6?'易混用法':'語境'),stage);
    if(i>=6){assert.match(await p.locator('#tpdgPrompt').innerText(),/前後文/);oldContext[i]=q.context;}
    if(i===6){const rows=await nav('tpdg-grade').allTextContents();await nav('tpdg-grade',rows.findIndex(s=>s!==q.answer)).click();await p.reload();await open();await nav('tpdg-start',0).click();}
    else {await nav('tpdg-grade').getByText(q.answer,{exact:true}).click();await nav('tpdg-next').click();}
  }
  const retest=await p.evaluate(()=>window.testContextGrammar.question());
  assert.equal(retest.slot,6);assert.notEqual(retest.context,oldContext[6]);
  await nav('tpdg-grade').getByText(retest.answer,{exact:true}).click();
  await nav('tpdg-next').click();
  assert.match(await p.locator('#tpdgProgress').textContent(),/已掌握 1\/2/);
  const state=await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('bana_topik_daily_grammar_v1')))[0].topic);
  assert.equal(state.version,2);assert.equal(state.records.filter(xs=>xs.some(r=>r.ok)).length,10);
  const misses=await p.evaluate(()=>window.banaTopikGrammarReviewV1.getMistakes());
  assert.equal(misses.length,1);assert.equal(misses[0].version,2);assert.match(misses[0].questionId,/^daily-grammar-v2:topic:6:/);
  assert.ok(misses[0].resolved);
  const synced=await p.evaluate(state=>{
    const day=String(Math.floor(Date.UTC(2026,11,15)/86400000)),api=window.BanaTopikPracticeMerge;
    const cloud=api.decode(api.encode({grammar:{[day]:{topic:state}}}));
    return cloud.grammar[day].topic;
  },state);
  assert.equal(synced.version,2);
  assert.equal(synced.records.length,10);
  assert.deepEqual(synced.records[9],state.records[9]);
  assert.equal(synced.ledger.find(r=>r.skill===6&&r.missed).context,oldContext[6]);
  assert.deepEqual(errors,[]);
  console.log('47 lessons; 2/4/4 stages, original wrong answer, reload, new-context retry and mastery verified');
 } finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
