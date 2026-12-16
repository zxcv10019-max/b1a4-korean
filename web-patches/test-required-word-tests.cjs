const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {chromium}=require('playwright');
const url='http://127.0.0.1:49319/index.html';
const html=readFileSync(process.argv[2]||'index.html');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const p=await browser.newPage();
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
  await p.goto(url,{waitUntil:'domcontentloaded'});
  assert.deepEqual(await p.evaluate(()=>[window.banaDailyMustRequiredFocus(),window.banaTopikRequiredFocus()]),[0,false]);
  const ref=Date.parse('2026-12-20T00:00:00Z'),day=ref/86400000;
  const checks=async (when,submitted=false)=> {
    await p.clock.setFixedTime(new Date(when));
    return p.evaluate(({day,ref,submitted})=>{
      const readRows=(n=150)=>Array.from({length:n},(_,i)=>({ko:String.fromCharCode(44032+i),zh:'中文 '+i,day:day-1}));
      if(submitted){
        const id=String(ref)+'-100000000000';
        const rows=readRows(100).map(r=>[r.ko,r.zh]);
        const answers=Object.fromEntries(rows.map(([ko],i)=>[i,{at:ref,value:ko}]));
        localStorage.setItem('bana_weekly_dictation_v1',JSON.stringify({guest:{[id]:{id,kind:'daily',sunday:day,rows,answers,started:ref,submitted:ref}}}));
      }
      const w=window.banaWeeklyDictation;
      return {daily:w.required('daily',readRows),topik:w.required('topik',readRows),short:w.required('daily',()=>readRows(149))};
    },{day,ref,submitted});
  };
  let states=await checks(ref-9*3600000);
  assert.equal(states.daily.state,'waiting','Saturday night in Taipei is not due');
  states=await checks(ref);
  assert.equal(states.daily.state,'due');assert.equal(states.daily.anchor,day);assert.equal(states.daily.amount,150);
  assert.equal(states.topik.state,'due');assert.equal(states.topik.amount,100);assert.equal(states.short.state,'waiting');
  states=await checks(ref+8*86400000);
  assert.equal(states.daily.anchor,day,'an unstarted eligible round remains due next week');
  states=await checks(ref,true);
  assert.equal(states.daily.state,'complete');
  assert.equal(states.topik.state,'due','submitting daily cannot finish TOPIK');
  states=await checks(ref+8*86400000);
  assert.equal(states.daily.anchor,day+7);
  console.log('PASS: Taipei Sunday, eligible pool, overdue recovery, submission and independent weekly rounds.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
