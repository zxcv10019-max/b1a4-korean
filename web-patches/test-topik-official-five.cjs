const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {chromium}=require('playwright');
(async()=>{
 const html=readFileSync(process.argv[2]||'index.html','utf8');
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.clock.setFixedTime(new Date('2026-12-15T19:00:00+08:00'));
 await p.route('**/*',r=>r.request().url()==='http://bana-listen.test/'?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
 await p.goto('http://bana-listen.test/',{waitUntil:'domcontentloaded'});
 await p.evaluate(()=>window.banaTopik.open());
 await p.locator('[data-tp="muse17-listen"]').first().click();
 assert.match(await p.locator('#tpFiveTitle').innerText(),/官方聽力.*5 題/);
 assert.match(await p.locator('#tpFiveAudio').getAttribute('src'),/^https:\/\/topiknepal\.com\/.+-listening\.mp3#t=/);
 const first=p.locator('section:has(#tpFiveTitle) p b').first();
 const original=await first.innerText();
 assert.match(original,/83 屆.*1[–—-]5 題/);
 await p.locator('[data-tp=tp-five-next]').click();
 assert.notEqual(await first.innerText(),original);
 const fill=async()=>{for(const i of [1,2,3,4,5])await p.locator('input[name=tpFiveQ'+i+'][value="0"]').check();};
 await p.locator('#tpFiveForm button').click();
 assert.equal(await p.locator('#tpFiveResults').count(),0);
 await fill();
 await p.locator('#tpFiveForm button').click();
 assert.match(await p.locator('#tpFiveResults').innerText(),/91 屆.*2\/5/);
 const history=await p.evaluate(()=>Object.keys(localStorage).flatMap(key=>{
   try{return JSON.parse(localStorage.getItem(key))?.history||[];}catch{return [];}
 }));
 const result=history.find(x=>x?.ids?.includes('listen131'));
 assert.equal(result.mode,'muse17-listen');
 assert.deepEqual(result.answers,{listen131:0,listen132:0,listen133:0,listen134:0,listen135:0});
 assert.equal(result.score.correct,2);
 if(process.env.BANA_LISTEN_RESULT_PATH)require('node:fs').writeFileSync(process.env.BANA_LISTEN_RESULT_PATH,JSON.stringify(result));
 const synced=await p.evaluate(exam=>{
   const sync=window.BanaTopikPracticeMerge;
   return sync.decode(sync.encode({history:[exam]})).history[0];
 },result);
 assert.deepEqual(synced.ids,result.ids);
 assert.deepEqual(synced.answers,result.answers);
 await p.locator('[data-tp=tp-five-back]').click();
 assert.match(await p.locator('[data-forest-subject=listen]').innerText(),/今天已完成/);
 await p.locator('[data-tp=split-listen]').first().click();
 assert.equal(await p.locator('#tpFiveTitle').isVisible(),true);
 await fill();
 await p.locator('#tpFiveForm button').click();
 assert.match(await p.locator('#tpFiveResults').innerText(),/83 屆.*1\/5/);
 await p.locator('[data-tp=tp-five-back]').click();
 assert.match(await p.locator('#tpSplitStatus').innerText(),/聽力已完成/);
 assert.deepEqual(errors,[]);
 console.log('Passed official listening five practice entries, alternate selection, and completion');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
