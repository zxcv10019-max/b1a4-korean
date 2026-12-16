const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const src=readFileSync(process.argv[2]||'index.html','utf8');
const close=src.lastIndexOf('})();',src.indexOf('</script>',src.indexOf('<script id="bana-topik-script">')));
const hook=`window.grammarPlanFixture={ids:tpdgIds,legacy:tpdgLegacyIds,review:tpdgIsReview};`;
const fixture=src.slice(0,close)+hook+src.slice(close);
const today=Math.floor(Date.UTC(2026,11,16)/86400000);
const done=(n)=>({version:n===10?2:1,read:true,records:Array.from({length:n},()=>[{context:0,ok:true}])});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true}), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-16T15:30:00+08:00'));
  await p.addInitScript(({today,old,complete})=>{
    if(!localStorage.getItem('bana_topik_daily_grammar_v1'))localStorage.setItem('bana_topik_daily_grammar_v1', JSON.stringify({[today-2]:{exists:old,topic:old},[today]:{subject:complete}}));
  },{today,old:done(5),complete:done(10)});
  await p.route('https://bana-new-first.test/',r=>r.fulfill({body:fixture,contentType:'text/html; charset=utf-8'}));
  await p.route(url=>url.hostname!=='bana-new-first.test',r=>r.abort());
  await p.goto('https://bana-new-first.test/');
  const open=async()=>{await p.locator('#banaTopikBottomNav').click();await p.locator('[data-tp="tpdg-open"]').click();};
  await open();
  const cards=p.locator('.tpdg-cards > li'), first=cards.nth(0), second=cards.nth(1);
  assert.match(await first.innerText(),/已掌握/);
  assert.match(await second.innerText(),/初練/);
  assert.doesNotMatch(await second.innerText(),/있어요 \/ 없어요/);
  assert.match(await p.locator('#tpdgProgress').innerText(),/1\/2/);
  const plan=await p.evaluate(()=>{
    const {ids,legacy,review}=window.grammarPlanFixture, seen=new Set();
    for(let i=0;i<4;i++)for(const id of legacy(1,i))seen.add(id);
    const future=[];
    for(let w=1;w<=17;w++)for(let d=w===1?4:0;d<6;d++)for(const id of ids(w,d))future.push([w,d,id,review(w,d,id)]);
    return {before:[...seen],future};
  });
  assert.deepEqual(plan.future[0],[1,4,'subject',true]);
  assert.equal(new Set(plan.future.slice(1).map(x=>x[2])).size,plan.future.length-1);
  assert.ok(plan.future.slice(1).every(x=>!plan.before.includes(x[2])&&!x[3]));
  await p.locator('[data-tp="tpdg-read"][data-id="1"]').click();
  assert.equal(await p.locator('[data-tp="tpdg-start"][data-id="1"]').innerText(),'開始 10 題');
  const skill=await second.locator('h4').innerText();
  await p.reload();await open();
  assert.equal(await second.locator('h4').innerText(),skill);
  await p.getByRole('button',{name:'回看本週',exact:true}).click();
  assert.match(await p.locator('#tpdgTitle').innerText(),/課程回顧/);
  await p.getByRole('button',{name:'回看第 3 天',exact:true}).click();
  assert.match(await cards.nth(0).innerText(),/있어요 \/ 없어요/);
  assert.match(await p.locator('#tpdgProgress').innerText(),/2\/2/);
  assert.deepEqual(errors,[]);
  console.log('New-first grammar across all weeks, day-five migration, old progress, ten-question practice, and review entry verified.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
