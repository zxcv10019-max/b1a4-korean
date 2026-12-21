const a=require('node:assert/strict'),fs=require('fs'),{chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/tmp/chromium',args:['--no-sandbox']});
for(const width of [390,1100]){
 const p=await b.newPage({viewport:{width,height:820},hasTouch:width===390,isMobile:width===390,timezoneId:'Asia/Taipei'});
 await p.clock.setFixedTime(new Date('2026-12-21T01:49:00Z'));
 const src=fs.readFileSync(process.env.STORY_HTML||'preview.html','utf8')
 .replace('function tpGroupDeck(day,index){',`window.__seedTopikStory=()=>{const keys=['얼굴','눈','코','입','비','우산'];muse17Store.wordDays||={};muse17Store.wordDays[muse17Day()]={keys,passed:[],passesByMode:{dictation:[],recognition:[]},missed:[],pos:0,quiz:false,topikSyncRowsV1:keys.map(k=>[k,'測試意思'])};};\nfunction tpGroupDeck(day,index){`)
 .replace("const accountGate=Boolean(auth.uid||!auth.resolved);","const accountGate=false; // isolated test fake, never part of app");
 await p.route('**/*',r=>r.request().url()==='http://localhost:3146/index.html'?r.fulfill({contentType:'text/html; charset=utf-8',body:src}):r.request().url().endsWith('/bana-forest-sprites-v1.png')?r.fulfill({contentType:'image/png',path:process.env.STORY_SPRITE||'../BANA-1182-word-card-fit/bana-forest-sprites-v1.png'}):r.abort());
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('http://localhost:3146/index.html',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.BanaIntegratedStories && window.__seedTopikStory);
 const baseline=await p.evaluate(()=>{
   const d=Math.floor((Date.now()+8*3600000)/86400000);
   localStorage.setItem('bana_course_p1_plan_v1',JSON.stringify({start:d}));window.__seedTopikStory();
   goBottomTab('forest');window.banaCourseP1.render();
   return Object.keys(localStorage);
 });
 await p.locator('#banaCourseP1Home [data-word-task=daily-word-study]').click();
 await p.locator('[data-bana-story-entry=daily]').waitFor({timeout:7000});
 await p.locator('#banaDailyWordsPage').getByRole('button',{name:'‹ 回備考森林'}).click();
 await p.locator('#banaCourseP1Home [data-word-task=topik-word]').click();
 await p.locator('#tpBody [data-bana-story-entry=topik]').waitFor({timeout:7000});
 await p.evaluate(()=>{
 const old=window.banaWordStories.tokens('{{0|코}}를 만졌어요.',[{term:'얼굴',definition:'臉'},{term:'코',definition:'鼻子'}]);
 if(old.used.has(0)||!old.used.has(1))throw Error('marker did not use correct headword');
 window.banaTopikPlayer.play=(word,b,opts)=>{opts.status.textContent='播放完畢，可以再聽一次。';return true;};
 window.BanaIntegratedStories.launchDemo(document.body);
 });
 const dlg=p.locator('#banaStoryFlowDialog');
 await dlg.locator('mark').first().waitFor();
 a.equal(await dlg.locator('mark').count(),6);a.equal(await dlg.locator('.bws-zh').count(),0);
 a.equal(await dlg.locator('.bsf-trail li').count(),7);a.equal(await dlg.locator('.bsf-trail [aria-current=step]').innerText(),'1');
 const mascot=dlg.locator('.bsf-forest-word-fox');
 a.equal(await mascot.count(),1);a.match(await mascot.evaluate(x=>getComputedStyle(x).backgroundImage),/bana-forest-sprites-v1\.png/);
 await p.evaluate(async()=>{const i=new Image();i.src='bana-forest-sprites-v1.png';await i.decode();if(i.naturalWidth!==1536)throw Error('forest sprite missing');});
 if(width===390)await dlg.screenshot({path:'green-story-pink-fox.png'});
 await dlg.getByRole('button',{name:'取消高亮，開始作答'}).click();
 a.equal(await dlg.locator('mark').count(),0);a.equal(await dlg.locator('.bws-zh').count(),0);
 await dlg.getByRole('button',{name:'交卷後看中文'}).click();
 a.equal(await dlg.locator('.bws-zh').count(),0);
 const header=await dlg.locator('.bws-head').evaluate(e=>({b:getComputedStyle(e.querySelector('button')).whiteSpace,h:e.querySelector('h2').getBoundingClientRect().height,l:parseFloat(getComputedStyle(e.querySelector('h2')).lineHeight)}));
 a.equal(header.b,'nowrap'); a.ok(header.h<=header.l+1,'header unexpectedly wrapped');
 a.equal(await dlg.locator('.bsf-choice input:checked').count(),0);
 const palette=await dlg.locator('.bsf-choice').evaluateAll(rows=>new Set(rows.map(r=>getComputedStyle(r).backgroundColor+'|'+getComputedStyle(r).borderColor)).size);
 a.equal(palette,1,'all unselected choices visually identical');
 if(width===390)await dlg.screenshot({path:'green-story-no-hints.png'});
 const option=dlg.locator('.bsf-choice').first();
 const layout=await option.evaluate(e=>({text:getComputedStyle(e.querySelector('span')).textAlign,flow:getComputedStyle(e).writingMode,width:e.getBoundingClientRect().width, available:e.parentElement.getBoundingClientRect().width}));
 a.equal(layout.text,'left');a.equal(layout.flow,'horizontal-tb');a.ok(layout.width>layout.available*.85);
 await option.click({position:{x:layout.width-8,y:10}});a.equal(await option.locator('input').isChecked(),true);
 if(width===390)await dlg.screenshot({path:'preview-1183-story-choices.png'});
 for(const phase of ['D1','D2','D3','D7']){
   if(phase!=='D1')await dlg.locator('[data-stage=quiz]').waitFor();
   const story=await p.evaluate(x=>window.BanaStoryDemo.story(x,x==='D2'?window.BanaStoryDemo.story('D1'):null),phase);
   if(width===390&&phase==='D2')await dlg.screenshot({path:'demo-day2.png'});
   if(width===390&&phase==='D7')await dlg.screenshot({path:'green-story-day7.png'});
   for(const [i,q] of story.questions.entries())await dlg.locator('fieldset').nth(i).locator('input').nth(q.answer).check();
   await dlg.getByRole('button',{name:'交卷後看中文'}).click();
   for(let i=0;i<18&&!await dlg.getByRole('button',{name:'完成這個階段'}).count();i++){
     const field=dlg.locator('form input');let val=await dlg.locator('.bsf-prompt').textContent({timeout:300}).catch(()=>null);
     if(val===null){
       const heard=await p.evaluate(()=>{let next=null;const old=window.banaTopikPlayer.play;window.banaTopikPlayer.play=(w,b,o)=>{window.__heard=w;return old(w,b,o);};return next;});
       await dlg.getByRole('button',{name:'播放韓文'}).click();val=await p.evaluate(()=>window.__heard);
     }
     const answer=await p.evaluate(v=>{const row=window.BanaStoryDemo.rows.find(r=>r.includes(v));return row[0]===v?row[1]:row[0];},val);
     await field.fill(answer);await dlg.locator('form button').click();
   }
   await dlg.getByRole('button',{name:'完成這個階段'}).click();
   const next=dlg.getByRole('button',{name:/^示範 第/});
   if(phase!=='D7')await next.click();
 }
 a.match(await dlg.innerText(),/示範進度不計入/);
 a.equal(errors.filter(x=>/Story|bws|banaStory/i.test(x)).length,0,errors.join('\n'));
 console.log(width,'PASS: both live routes, validated legacy markers, demo phases and delayed hints');
 await p.close();
}
await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
