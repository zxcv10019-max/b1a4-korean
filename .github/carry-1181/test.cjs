const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
for(const width of [360,1100]){
 const p=await b.newPage({viewport:{width,height:780},hasTouch:width===360,isMobile:width===360,timezoneId:'Asia/Taipei'});
 await p.clock.setFixedTime(new Date('2026-12-20T15:01:00Z'));
 const html=fs.readFileSync(process.argv[2]||'preview.html','utf8')
 .replace('window.banaOpenForestTopikTools=function(control){',`window.__carrySeed=(today)=>{
 const pool=muse17WordPool(), keys=[...pool.keys()].slice(0,30), meanings=keys.map((w,i)=>[w,'專用詞義'+i]);
 const r=(cn,ko)=>({keys:[...keys],topikSyncRowsV1:meanings,mode:'dictation',quiz:true,pos:0,passed:[...keys.slice(0,Math.max(cn,ko))],missed:[],passesByMode:{recognition:keys.slice(0,cn),dictation:keys.slice(0,ko)}});
 muse17Store.wordDays={[today-2]:r(0,30),[today-1]:r(27,30),[today-3]:r(30,29),[today-4]:r(30,30)};
 return keys;
 };
 window.__carryGet=()=>({day:muse17WordDay,mode:muse17Store.wordDays[muse17WordDay]?.mode,word:muse17WordQuestion?.word,data:JSON.parse(JSON.stringify(muse17Store.wordDays))});
 window.banaOpenForestTopikTools=function(control){`)
 .replace('function renderPanel(panel,p){','window.__forestRender=render;\nfunction renderPanel(panel,p){');
 await p.route('**/*',r=>r.request().url()==='http://localhost:3146/preview.html'?r.fulfill({contentType:'text/html',body:html}):r.abort());
 await p.goto('http://localhost:3146/preview.html',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.__carrySeed&&window.__forestRender);
 const today=Math.floor(Date.UTC(2026,11,20)/86400000);
 await p.evaluate(day=>{
   window.__carrySeed(day);
   localStorage.setItem('bana_course_p1_plan_v1',JSON.stringify({start:day-6,days:{}}));
   goBottomTab('forest');window.__forestRender();
 },today);
 const pane=p.locator('#banaCourseP1Home [data-course-p1-carry]');
 const cn=pane.locator('[data-course-p1-action=topik-word-zh]');
 const ko=pane.locator('[data-course-p1-action=topik-word-ko]');
 assert.deepEqual(await cn.allTextContents(),['12/19・TOPIK・默寫中文','12/18・TOPIK・默寫中文']);
 assert.deepEqual(await ko.allTextContents(),['12/17・TOPIK・默寫韓文']);

 await cn.last().click();
 let x=await p.evaluate(()=>window.__carryGet());
 assert.equal(x.day,today-2);assert.equal(x.mode,'recognition');
 const field=p.locator('#tp17ChineseMeaningInput');
 await field.waitFor({timeout:5000});assert.match(await p.locator('[data-meaning-progress]').innerText(),/0\/30/);
 let gloss=x.data[today-2].topikSyncRowsV1.find(([k])=>k===x.word)[1];
 await field.fill(gloss);await field.press('Enter');
 await p.waitForFunction(day=>window.__carryGet().data[day].passesByMode.recognition.length===1,today-2);
 x=await p.evaluate(()=>window.__carryGet());assert.equal(x.data[today-2].passesByMode.dictation.length,30);
 assert.equal(x.data[today-1].passesByMode.recognition.length,27);assert.equal(x.data[today],undefined);
 await p.locator('#tpBody [data-tp=forest-return]').click();
 await p.locator('#banaCourseP1Home [data-course-p1-action=topik-word-ko]').click();
 x=await p.evaluate(()=>window.__carryGet());assert.equal(x.day,today-3);assert.equal(x.mode,'dictation');
 assert.equal(x.data[today-3].passesByMode.recognition.length,30);
 await p.locator('#tp17DictationInput').waitFor({timeout:5000});
 await p.close();
 console.log(width,'PASS bilingual carry, original day meanings and isolated progress');
}
await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
