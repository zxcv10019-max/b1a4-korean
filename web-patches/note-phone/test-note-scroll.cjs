const assert=require('node:assert/strict'), path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('/opt/codex/cua_node/lib/node_modules/playwright');
const target=pathToFileURL(path.resolve(process.argv[2]||'topik-note-candidate.html')).href;
const title='（名詞）로/으로', root='#banaGrammarNoteMask[data-tppg-original]';
// Strip only async language/font wrappers, keeping all original note headings,
// emphasis, inline text color, translations, and content structure exact.
const rawBody=locator=>locator.evaluate(body=>{
 const clone=body.cloneNode(true);
 for(const span of clone.querySelectorAll('span.bana-reading-zh,span.bana-reading-ko'))span.replaceWith(...span.childNodes);
 return clone.innerHTML;
});

const fixture={
 id:'a-note-fixture',title,level:'beginner',meaning:'用工具、方法或方向', meaningHighlights:[{start:0,end:2,color:'#b64e59'}],
 titleHighlights:[{start:4,end:6,color:'#b64e59'}],
 rule:'LEGACY SUMMARY SHOULD NOT APPEAR\nThe TOPIK page previously compressed this second line.',
 contentBlocksVersion:1,
 notebookBlocks:[
  {id:'fixture-text',type:'text',title:'一、表示工具或方法',titleHighlights:[{start:0,end:2,color:'#b64e59'}],text:'版面示範：這一段是工具用法。\n\n**重點加粗**：保留分段和換行。\n- 使用鉛筆。',highlights:[{start:0,end:3,color:'#b64e59'}]},
  {id:'fixture-re',type:'rules',title:'收尾音規則',ruleSections:[{id:'sub-fixture',subtitle:'小標題：有收尾音',contents:[{id:'unit-fixture',type:'rules',text:'名詞末尾依收尾音決定。',formulas:[{id:'form-fixture',kr:'연필로',zh:'用鉛筆'}]}]}]},
  {id:'fixture-ex-block',type:'examples',title:'二、我整理的例句',exampleIds:['fixture-ex']}
 ],
 examples:[{id:'fixture-ex',kr:'연필로 써요.',zh:'用鉛筆寫。'}]
};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||path.resolve('../BANA-Forest-20261211-weekly-grammar/browser/chromium'),args:['--no-sandbox']});
 try{
 for(const width of process.env.NOTE_VIEWPORT?[Number(process.env.NOTE_VIEWPORT)]:[320,390,1050]){
  const p=await b.newPage({viewport:{width,height:840},hasTouch:width<600,isMobile:width<600,userAgent:width<600?'Mozilla/5.0 (Linux; Android 15; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36':undefined});
  await p.route(/^https?:/,r=>r.abort());
  await p.clock.setFixedTime(new Date('2026-12-16T05:00:00Z'));
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(target,{waitUntil:'load'});
  await p.evaluate(note=>{
   grammarPoints.splice(0,grammarPoints.length,note);
   window.noteBefore=JSON.stringify(note);
   window.banaTopik.open();
  },{...fixture,notebookBlocks:fixture.notebookBlocks.concat(Array.from({length:24},(_,i)=>({id:"long-"+i,type:"text",title:"長筆記練習 "+i,text:"這是原始長文法筆記，從內容中央往上滑才能看到下面的說明。"})))});
  await p.locator('#tppgDaily [data-tp=tppg-open]').click();
  const note=p.locator(root);await note.waitFor();
  assert.equal(await note.locator('[role="dialog"]').count(),0,'one TOPIK dialog, not a new modal inside it');
  assert.equal(await note.locator('#bgnReadTitle').innerText(),title);
  assert.equal(await note.locator('.bana-reader-mode').count(),0,'projection shows the saved note only');
  assert.equal(await note.locator('[data-bgn-action=edit]').isVisible(),false);
  const rich=note.locator('.cb-read-block[data-cb-type=text]').first();
  assert.match(await rich.locator('h3').innerText(),/表示工具或方法/);
  assert.match(await rich.locator('.cb-text').innerText(),/版面示範：這一段是工具用法。\n{2,}重點加粗/);
  assert.equal(await rich.locator('strong').innerText(),'重點加粗');
  assert.match(await rich.locator('span[style*=color]').first().getAttribute('style'),/color:/);
  assert.match(await note.locator('.cb-read-block[data-cb-type=rules]').innerText(),/小標題：有收尾音/);
  assert.equal(await note.locator('.cb-read-block[data-cb-type=examples]').getByText('연필로 써요.',{exact:true}).count(),1);
  assert(!await note.getByText('LEGACY SUMMARY SHOULD NOT APPEAR',{exact:false}).count());
  assert.equal(await p.locator('#tpBody ul.tpdg-cards').count(),0);
  assert.equal(await p.evaluate(()=>[...document.querySelectorAll('#tpMask .tp-dialog,#tpBody,#banaGrammarNoteMask')].every(x=>x.scrollWidth<=x.clientWidth+2)),true);
  if(width<600){
   const dims=()=>p.evaluate(()=>Array.from(document.querySelectorAll('#tpMask .tp-dialog,#tpBody,#tppgSavedNote,#banaGrammarNoteMask,.bgn-reader')).map(x=>{
    const c=getComputedStyle(x);return [x.id||x.className,c.overflowY,c.overscrollBehaviorY,x.clientHeight,x.scrollHeight,x.scrollTop];
   }));
   const before=await dims();console.log('before',before);
   const cd=await p.context().newCDPSession(p);
   const x=145,start=665;
   for(let n=0;n<2;n++){
    await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:start}]});
    for(let y=start-28;y>=290;y-=28){await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]});await new Promise(r=>setTimeout(r,16));}
    await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await new Promise(r=>setTimeout(r,180));
   }
   const after=await dims();console.log('after',after);
   if(process.env.EXPECT_OLD==='1'){assert(after[0][5]<50,'old defect should block scroll');await p.close();continue;}
   assert(after[0][5]>200,'Swiping over the inline note itself must scroll the outer TOPIK page');
   assert.equal(after[3][1],'visible','inline original note is not a nested scroller'); assert.equal(after[3][2],'auto');
   for(let n=0;n<2;n++)await p.locator('#tpMask .tp-dialog').evaluate(e=>e.scrollTop=e.scrollHeight);
   const finalButton=p.locator('[data-tp=tppg-start]');
   assert(await finalButton.evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight),'end of note and practice button reachable');
  }
  const raw=await rawBody(note.locator('.cb-reading'));
  // Android/browser back should go to Today's TOPIK rather than dismiss a nonexistent nested modal.
  assert(await p.evaluate(()=>window.banaReaderReturn.back()));
  await p.locator('#tppgDaily [data-tp=tppg-open]').waitFor();
  assert.equal(await note.count(),0);
  await p.locator('#tppgDaily [data-tp=tppg-open]').click();
  await p.locator('[data-tp=tppg-start]').click();
  assert.equal(await note.count(),0);
  assert.match(await p.locator('#tpBody').innerText(),/第 1／2 題/);
  for(let i=0;i<2;i++){
   await p.locator('[data-tp=tppg-answer]').first().click();
   await p.locator('[data-tp=tppg-next]').click();
  }
  assert.match(await p.locator('#tpBody').innerText(),/我的文法完成/);
  assert.equal(await p.evaluate(()=>window.banaPersonalGrammarDaily.status().done),true);
  assert.equal(await p.evaluate(()=>JSON.stringify(grammarPoints[0])===window.noteBefore),true);
  // The standalone reader still has its normal edit controls / projection switch.
  await p.evaluate(()=>{window.banaTopik.close(false);window.banaOpenGrammarNote('a-note-fixture');});
  const normal=p.locator('#banaGrammarNoteMask:not([data-tppg-original])');
  assert.equal(await normal.locator('[data-bgn-action=edit]').isVisible(),true);
  await normal.getByRole('button',{name:'原始筆記'}).click();
  assert.equal(await rawBody(normal.locator('.cb-reading')),raw);
  await normal.locator('[data-bgn-action=close]').click();
  assert.deepEqual(errors,[]);
  await p.close();
 }
 console.log('320 / 390 / 1050: TOPIK uses same original rich content structure and markup; headings, paragraphs, bold/color, unique examples; Back and two-question quiz unchanged; no note changes.');
 }finally{await b.close();}
})().catch(e=>{console.error(e); process.exitCode=1;});
