const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const date='2026-12-16';
const src=readFileSync(process.argv[2]||'index.html','utf8');
const end=src.lastIndexOf('})();',src.indexOf('</script>',src.indexOf('<script id="bana-topik-script">')));
const html=src.slice(0,end)+`
window.poolFixture = {
 setup(words){
   const pool=new Map(words.map((ko,i)=>[ko,{ko,zh:'測試詞'+i,bank:'測試'}]));
   muse17WordPool=()=>pool;
 },
 topik(){return muse17Store.wordDays?.[muse17Day()]||null}
};
`+src.slice(end);
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 const dailyKey='bana_daily_word_pocket_v1';
 try{
 for(const order of ['daily-first','topik-first']){
  const p=await b.newPage({viewport:{width:995,height:800}});
  await p.clock.setFixedTime(new Date(date+'T19:00:00+08:00'));
  await p.route('**/*',r=>r.request().url()==='http://bana-pools.test/'?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
  await p.goto('http://bana-pools.test/',{waitUntil:'domcontentloaded'});
  const reserve=await p.evaluate(date=>window.banaDailyWords.reservedKeys(date),date);
  assert.equal(reserve.length,40);
  assert.equal(await p.evaluate(k=>!!JSON.parse(localStorage.getItem(k)||'{}').days?.['2026-12-16'],dailyKey),false,'planning must not save a Daily Must deck');
  const other=Array.from({length:44},(_,i)=>'별도'+String.fromCodePoint(0xAC00+i));
  await p.evaluate(w=>window.poolFixture.setup(w),[...reserve,...other]);
  const readDaily=()=>p.evaluate(({dailyKey,date})=>JSON.parse(localStorage.getItem(dailyKey)||'{}').days?.[date],{dailyKey,date});
  const startDaily=async()=>{
    const daily=p.locator('#banaTopikToday [data-bwp-entry=home]');
    await daily.click();
    const lesson=p.locator('#banaDailyWordsPage.active');
    await lesson.locator('[data-bwp=start]').click();
    const rec=await readDaily();
    const input=lesson.locator('#bwpResponse');
    await input.fill(rec.queues[0][0]);
    await input.press('Enter');
    await lesson.getByText('答對了！',{exact:true}).waitFor();
    await lesson.locator('.bwp-back').click();
  };
  const startTopik=async()=>{
    await p.locator('#banaTopikToday [data-prep-home=prep-words]').click();
    await p.waitForFunction(()=>window.poolFixture.topik()?.keys?.length===30);
    const row=await p.evaluate(()=>window.poolFixture.topik());
    assert.equal(row.keys.length,30);
    assert.ok(row.keys.every(w=>other.includes(w)));
    await p.keyboard.press('Escape');
    const mask=p.locator('#tpMask');
    if(await mask.isVisible()){
      await p.evaluate(()=>window.banaTopik.close());
    }
  };
  if(order==='daily-first'){await startDaily();await startTopik();}
  else {await startTopik();await startDaily();}
  const fixed=await readDaily();
  assert.equal(fixed.passed.length,1);
  assert.equal(fixed.ids.length,30);
  const all=await p.evaluate(d=>window.banaDailyWords.reservedKeys(d),date);
  assert.equal(all.length,40);
  assert.deepEqual(all.slice(0,30),fixed.ids);
  const assigned=await p.evaluate(()=>window.poolFixture.topik().keys);
  assert.ok(assigned.every(w=>!all.includes(w)));
  await p.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual((await readDaily()).passed,fixed.passed);
  await p.close();
  console.log('Passed',order);
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
