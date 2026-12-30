const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto'),{chromium}=require('playwright');
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function idScript(s,id){const o=s.indexOf('<script id="'+id+'">');assert(o>=0,id);const p=s.indexOf('>',o)+1;return s.slice(p,s.indexOf('</script>',p));}
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return s.slice(i,j);}
const summary0={dialogue:{passed:0,total:10,attempts:0,correct:0},blocks:{passed:0,total:15,attempts:0,correct:0},verbs:{passed:0,total:12,attempts:0,correct:0},particles:{passed:0,total:18,attempts:0,correct:0}};
const name={dialogue:'對話句型課',blocks:'積木造句',verbs:'動詞變化',particles:'助詞練習'};
const fixture={folders:Array.from({length:239},(_,i)=>({id:'folder-'+i,words:Array.from({length:i<141?24:23},(_,w)=>'fixture-'+i+'-'+w)})),grades:{daily:[{date:'2026-12-21',correct:30}],topik:[{date:'2026-12-22',correct:28}]},archive:{_banaWordArchiveV1_2026_12:{fixture:'verified'}},today:{date:'2026-12-30',daily:[],topik:[]},story:{id:'old_story',answers:[1,0,2]}};
assert.equal(fixture.folders.reduce((n,x)=>n+x.words.length,0),5638);
const before=hash(fixture);
async function run(browser,file,width,hasTouch){
 const s=fs.readFileSync(file,'utf8');
 const data=idScript(s,'bana-language-lab-1239-data'),sync=idScript(s,'bana-language-lab-1239-sync'),ui=idScript(s,'bana-language-lab-1239-ui');
 const style=s.slice(s.indexOf('<style id="bana-language-lab-1239-css">')+39,s.indexOf('</style>',s.indexOf('<style id="bana-language-lab-1239-css">')));
 const baseMarkup=s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
 const css=[...baseMarkup.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/gi)].map(x=>x[1]).join('\n');
 assert(css.includes('.bl1239-shell'));
 const trioSource=s.match(/const idolArt1231='(data:image\/webp;base64,[A-Za-z0-9+/=]+)'/)[1];
 assert(ui.includes("const trioArt='"+trioSource+"'"));
 const foxSource=css.match(/--bana-friends:url\("([^"]+)"\)/)[1];
 assert(foxSource.startsWith('data:image/webp;base64,')||foxSource==='assets/desktop-media/0d3562f61b4ee73667bb96ca.webp');
 const originalFoxBytes=foxSource.startsWith('data:')?Buffer.from(foxSource.split(',')[1],'base64'):fs.readFileSync(foxSource);
 assert.equal(crypto.createHash('sha256').update(originalFoxBytes).digest('hex'),'0d3562f61b4ee73667bb96cade1c7f3fcb92455171d64cf8b8246d48b07f5f5a');

 assert(s.includes('if(!p.vocabularyWeekend)window.BanaLanguageLab1239?.mountEntry?.(panel,p);'));
 assert(s.includes('if(root.BanaLanguageLab1239?.storyEntry)pane.append(root.BanaLanguageLab1239.storyEntry(m.g,m.form));'));
 // Verify using the actual packaged source code and stylesheet, offline fixture for existing records.
 const context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,hasTouch,isMobile:hasTouch,reducedMotion:'reduce'});
 const page=await context.newPage();const errors=[],external=[];
 page.on('pageerror',x=>errors.push(x.message));
 await page.route('**/*',r=>{if(r.request().url()==='http://fixture.local/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hant" class="'+(width>=1024?'bana-wide-desktop':(hasTouch?'bana-mobile-device ':'')+(width>=700?'bana-tablet-wide':''))+'"><head><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style></head><body><main class="content"><section id="banaCourseP1Home"><h2>小狐狸的備考森林</h2></section><section id="real-story"><p class="bws-kr" lang="ko"></p></section></main></body></html>'});
  if(foxSource.startsWith('assets/')&&r.request().url()==='http://fixture.local/'+foxSource)return r.fulfill({contentType:'image/webp',body:fs.readFileSync(foxSource)});
  external.push(r.request().url());return r.abort();
 });
 await page.goto('http://fixture.local/');
 await page.evaluate(f=>{
  window.root=window;window.activeUID='userA';window.banaDailyMustCloud={uid:()=>activeUID};
  window.calls=[];window.banaTopikPlayer={play:(text,b,{status,rate})=>{calls.push({text,rate});status.textContent='播放測試';return true;},stopWithin:()=>{}};
  window.tag=(n,x='',cls)=>{const e=document.createElement(n);if(x)e.textContent=x;if(cls)e.className=cls;return e};
  window.button=(text,fn,cls)=>{const e=tag('button',text,cls);e.onclick=fn;return e};
  window.banaGrammarNotebook={html:(blocks,examples)=>'<p>'+blocks[0].text+'</p><p>'+examples[0].kr+'｜'+examples[0].zh+'</p>'};
  window.g={id:'contrast',lesson:5,title:'-지만',original:{meaning:'但是',contentBlocksVersion:1,notebookBlocks:[{type:'text',text:'原文法筆記：前後對比'}],examples:[{kr:'작지만 예뻐요.',zh:'小但是漂亮。'}]},rules:[{family:'contrast'}]};
  window.banaCourseP0={snapshot:()=>({grammar:[{sourceBook:'大家的韓國語',sourceLesson:g.lesson,title:g.title,id:g.id,groupId:'alias:contrast',raw:g.original}]})};
  localStorage.setItem('legacyFixture',JSON.stringify(f));localStorage.setItem('banaSyncOwner','userA');
 },fixture);
 for(const content of [data,sync,ui])await page.addScriptTag({content});
 const staticProof=await page.evaluate(()=>{
  const d=BanaLanguageLabData1239;
  const ids=d.dialogues.flatMap(x=>[...x.qs.map(q=>q.id),x.arrange.id]).concat(d.blocks.map(x=>x.id),d.verbs.map(x=>x.id),d.particles.map(x=>x.id));
  const qOk=[...d.dialogues.flatMap(x=>x.qs),...d.particles].every(q=>q.choices.length===new Set(q.choices).size&&q.answer>=0&&q.answer<q.choices.length);
  const vOk=d.verbs.every(v=>v.forms.length===3&&v.wrong.length===3&&v.forms.every((x,i)=>x!==v.wrong[i]));
  return {ids:ids.length,unique:new Set(ids).size,qOk,vOk,counts:[d.dialogues.length,d.blocks.length,d.verbs.length,d.particles.length],cloudWrite:BanaLanguageLab1239.status().cloudWrite};
 });
 assert.equal(staticProof.ids,staticProof.unique);assert(staticProof.qOk&&staticProof.vOk&&!staticProof.cloudWrite);assert.deepEqual(staticProof.counts,[10,15,12,18]);
 const dlg=page.locator('dialog.bl1239-shell'),progress=()=>page.evaluate(()=>BanaLanguageLab1239.summary());
 const openEntry=async()=>{await page.locator('#banaCourseP1Home .bl1239-entry-btn').click();await dlg.waitFor();assert(await dlg.isVisible());};
 const exit=async()=>{await dlg.getByRole('button',{name:'‹ 返回 BANA',exact:true}).click();assert.equal(await dlg.count(),0)};
 const module=async t=>{await dlg.locator('.bl1239-card').filter({hasText:name[t]}).click();await dlg.locator('.bl1239-row').first().click();};
 const tab=async t=>{await dlg.locator('.bl1239-nav').getByRole('button',{name:name[t],exact:true}).click();await dlg.locator('.bl1239-row').first().click();};
 const snap=async label=>{
  const b=await dlg.evaluate(n=>({width:n.clientWidth,scrollWidth:n.scrollWidth,view:innerWidth,box:n.getBoundingClientRect().width}));
  assert(b.scrollWidth<=b.width+2&&b.box<=b.view+2,[file,width,label,b]);
  const art=await dlg.evaluate(async(n,source)=>{const f=n.querySelector('.bl1239-top .bl1239-fox-art'),t=n.querySelector('.bl1239-trio-art');const bg=getComputedStyle(f).backgroundImage;const fox=new Image();fox.src=source;await fox.decode();const a=f.getBoundingClientRect();const info={fox:bg==='url("'+new URL(source,location.href).href+'")',foxSize:[fox.naturalWidth,fox.naturalHeight],size:getComputedStyle(f).backgroundSize,visible:a.width>0&&a.height>0&&a.right<=innerWidth};if(t){await t.decode();const b=t.getBoundingClientRect(),frame=n.querySelector('.bl1239-card-scene').getBoundingClientRect(),first=n.querySelector('.bl1239-card').getBoundingClientRect();const r=n.querySelector('.bl1239-cardtxt').getBoundingClientRect();info.trio=[t.naturalWidth,t.naturalHeight];info.perch=b.width>=Math.min(250,innerWidth*.75)&&b.top<frame.top&&b.bottom>frame.top&&b.bottom<=r.top&&b.left>=0&&b.right<=innerWidth&&getComputedStyle(t).pointerEvents==='none'&&b.bottom<=first.top+10;};return info;},foxSource);
  assert.deepEqual(art,{fox:true,foxSize:[2172,724],size:'400% 100%',visible:true,...(label==='hub'?{trio:[1100,367],perch:true}:{})},[file,width,label]);

  if(process.env.LAB_SCREENSHOTS){
   const fileBase=path.basename(file,'.html');
   await page.screenshot({path:path.join(process.env.LAB_SCREENSHOTS,fileBase+'-'+width+'-'+label+'.png'),fullPage:false});
  }
 };
 const opt=async (index,k)=>{await dlg.locator('.bl1239-question').nth(index).locator('[data-option="'+k+'"]').click();};
 await openEntry();assert.deepEqual(await progress(),summary0);const font=await dlg.locator('h1').evaluate(n=>getComputedStyle(n).fontFamily);assert(font.includes('BanaProvidedKorean'));assert.equal(font.includes('BanaProvidedChinese'),!hasTouch);assert.equal(await dlg.locator('.bl1239-card').count(),4);const paint=await dlg.locator('.bl1239-card').evaluateAll(ns=>ns.map(n=>getComputedStyle(n).backgroundImage));assert(paint[0]!==paint[1]&&paint[0]===paint[2]&&paint[1]===paint[3]);await snap('hub');
 await module('dialogue');assert.equal(await dlg.locator('.bl1239-line').count(),4);
 assert.equal(await dlg.locator('.bl1239-translation').count(),0);
 assert.equal(await dlg.getByRole('button',{name:'🔇 靜音練習'}).getAttribute('aria-pressed'),'true');
 assert.equal(await dlg.locator('[data-lab-audio]:visible').count(),0);
 // Even an attempted direct click of a hidden play control must not emit audio.
 await dlg.locator('.bl1239-line .bl1239-audio-btn').first().evaluate(b=>b.click());assert.deepEqual(await page.evaluate(()=>calls),[]);
 await snap('dialogue-silent');
 await dlg.getByRole('button',{name:'顯示中文翻譯'}).click();assert.equal(await dlg.locator('.bl1239-translation').count(),4);
 await dlg.getByRole('button',{name:'隱藏中文翻譯'}).click();assert.equal(await dlg.locator('.bl1239-translation').count(),0);
 await dlg.getByRole('button',{name:'🔊 聽讀練習'}).click();assert.deepEqual(await page.evaluate(()=>calls),[]);
 await dlg.getByLabel('播放速度').selectOption('0.8');
 await dlg.getByRole('button',{name:'播放韓文：어서 오세요. 무엇을 드릴까요?',exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>calls),[{text:'어서 오세요. 무엇을 드릴까요?',rate:.8}]);
 await dlg.getByRole('button',{name:/播放韓文：어서 오세요.*따뜻한 차/}).click();
 assert.equal((await page.evaluate(()=>calls)).length,2);await snap('dialogue-audio');
 await dlg.getByRole('button',{name:'🔇 靜音練習'}).click();
 const next=()=>dlg.getByRole('button',{name:'下一步 ›',exact:true}).click();
 await next();assert.equal(await dlg.locator('.bl1239-wordcard').count(),5);await snap('dialogue-words');
 await next();assert.equal(await dlg.locator('.bl1239-example mark').count(),1);await snap('dialogue-grammar');
 await next();assert.equal(await dlg.locator('.bl1239-zone.answer [data-slot]').count(),4);
 const da=dlg.locator('.bl1239-zone.answer'),db=dlg.locator('.bl1239-zone.supply');
 await db.locator('[data-tile="3"]').click();assert.equal(await da.locator('[data-filled]').count(),0);
 assert.equal(await db.locator('[data-tile="3"]').getAttribute('data-block-wrong'),'1');assert(!(await db.locator('[data-tile="3"]').isDisabled()));
 for(let id=0;id<4;id++)await db.locator('[data-tile="'+id+'"]').click();
 assert.equal(await da.locator('[data-filled]').count(),4);assert.equal((await progress()).dialogue.passed,0);assert.equal((await progress()).blocks.passed,0);
 await opt(0,1);assert((await dlg.locator('.bl1239-question .bl1239-feedback').first().innerText()).includes('再試一次'));
 assert.equal((await progress()).dialogue.passed,0);assert.equal((await progress()).dialogue.attempts,3);
 await dlg.locator('.bl1239-question').first().getByRole('button',{name:'重做這題'}).click();
 await opt(0,0);assert.equal((await progress()).dialogue.passed,0);await opt(1,0);assert.equal((await progress()).dialogue.passed,1);
 await snap('dialogue-arrange');assert.equal((await page.evaluate(()=>calls)).length,2);
 await dlg.getByRole('button',{name:'完成這堂課'}).click();assert.equal(await dlg.locator('.bl1239-row').count(),10);
 await tab('blocks');const answer=dlg.locator('[data-zone="answer"]'),supply=dlg.locator('[data-zone="supply"]');
 const selected=()=>answer.locator('[data-filled]').evaluateAll(es=>es.map(x=>+x.dataset.filled));
 async function drag(tile,target){
  const locator=supply.locator('[data-tile="'+tile+'"]');await locator.scrollIntoViewIfNeeded();await target.scrollIntoViewIfNeeded();
  const a=await locator.boundingBox(),b=await target.boundingBox();assert(a&&b);
  const fx=a.x+a.width/2,fy=a.y+a.height/2;
  const isZone=await target.getAttribute('data-zone');
  const tx=isZone?b.x+b.width-12:b.x+b.width/2,ty=isZone?b.y+b.height-10:b.y+b.height/2;
  if(hasTouch){
   const c=await context.newCDPSession(page);
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:fx,y:fy}]});
   await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:fx+(tx-fx)*.4,y:fy+(ty-fy)*.4}]});
   await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:tx,y:ty}]});
   assert.equal(await dlg.locator('.bl1239-ghost').count(),1);
   await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();
  }else{
   await page.mouse.move(fx,fy);await page.mouse.down();await page.mouse.move(tx,ty,{steps:8});
   assert.equal(await dlg.locator('.bl1239-ghost').count(),1);
   await page.mouse.up();
  }
  await page.waitForTimeout(150);assert.equal(await dlg.locator('.bl1239-ghost').count(),0);
 }
 // Wrong drag cannot fill a slot; valid alternative time-first sequence may.
 await drag(2,answer.locator('[data-slot="0"]'));assert.deepEqual(await selected(),[]);
 assert.equal(await supply.locator('[data-tile="2"]').getAttribute('data-block-wrong'),'1');
 assert.equal(await supply.locator('[data-tile="2"]').evaluate(n=>getComputedStyle(n).animationName),'none');
 assert(!await supply.locator('[data-tile="2"]').isDisabled());
 await drag(1,answer.locator('[data-slot="0"]'));assert.deepEqual(await selected(),[1]);
 assert(await supply.locator('[data-tile="1"]').isDisabled());
 await drag(0,answer.locator('[data-slot="1"]'));assert.deepEqual(await selected(),[1,0]);
 await supply.locator('[data-tile="4"]').click();assert.deepEqual(await selected(),[1,0]);
 assert.equal(await supply.locator('[data-tile="4"]').getAttribute('data-block-wrong'),'1');await snap('blocks');
 await supply.locator('[data-tile="2"]').press('Enter');
 await supply.locator('[data-tile="3"]').click();await supply.locator('[data-tile="4"]').click();
 assert.deepEqual(await selected(),[1,0,2,3,4]);assert.equal((await progress()).blocks.passed,1);assert.equal((await progress()).dialogue.passed,1);
 assert.equal((await progress()).blocks.attempts,3);
 await dlg.getByRole('button',{name:'‹ 返回 積木造句'}).click();await dlg.locator('.bl1239-row').nth(1).click();
 await dlg.getByText('用打字練習同一個句型',{exact:true}).click();await dlg.getByLabel('輸入韓文句子').fill('물 두 잔 주세요.');await dlg.getByRole('button',{name:'確認輸入'}).click();assert.equal(await dlg.locator('[data-filled]').count(),0);assert.equal((await progress()).blocks.passed,1);
 await dlg.getByLabel('輸入韓文句子').fill('물 한 잔 주세요');await dlg.getByRole('button',{name:'確認輸入'}).click();assert.equal((await progress()).blocks.passed,2);await snap('typing');
 await tab('verbs');assert.equal(await dlg.locator('.bl1239-forms tr').count(),3);await snap('verbs');
 for(let i=0;i<3;i++)await opt(i,0);assert.equal((await progress()).verbs.passed,1);
 await tab('particles');await snap('particles');await opt(0,0);assert.equal((await progress()).particles.passed,1);
 await exit();const saved=await progress();assert.deepEqual(Object.values(saved).map(x=>x.passed),[1,2,1,1]);
 // Reload the actual added scripts and storage. No automatic completion or cross-account sharing.
 await page.reload();
 await page.evaluate(()=>{window.root=window;window.activeUID='userA';window.banaDailyMustCloud={uid:()=>activeUID};window.tag=(n,x='',cls)=>{const e=document.createElement(n);if(x)e.textContent=x;if(cls)e.className=cls;return e};window.button=(s,fn,cls)=>{const e=tag('button',s,cls);e.onclick=fn;return e};window.banaGrammarNotebook={html:(blocks,examples)=>'<p>'+blocks[0].text+'</p><p>'+examples[0].kr+'｜'+examples[0].zh+'</p>'};window.g={id:'contrast',lesson:5,title:'-지만',original:{meaning:'但是',contentBlocksVersion:1,notebookBlocks:[{type:'text',text:'原文法筆記：前後對比'}],examples:[{kr:'작지만 예뻐요.',zh:'小但是漂亮。'}]},rules:[{family:'contrast'}]};});
 for(const content of [data,sync,ui])await page.addScriptTag({content});
 assert.deepEqual(await progress(),saved);await openEntry();assert.equal(await dlg.getByRole('button',{name:'🔇 靜音練習'}).getAttribute('aria-pressed'),'true');await exit();await page.evaluate(()=>activeUID='other-user');assert.deepEqual(await progress(),summary0);
 await page.evaluate(()=>activeUID=null);assert.deepEqual(await progress(),summary0);
 await page.evaluate(()=>activeUID='userA');assert.deepEqual(await progress(),saved);
 // Actual existing story grammar popup adds a lab link; no story markup/notes replacement or grade write.
 const gfn=cut(s,'function grammarButton1230(v,m,caption){','function grammarQuestion1230(story){');
 await page.addScriptTag({content:gfn+';window.storyView={stage:"study"};document.querySelector(".bws-kr").append(grammarButton1230(storyView,{g,form:"예쁘지만"},"예쁘지만"));'});
 await page.locator('.bsf-grammar-mark').click();const note=page.locator('.bsf-grammar-explain');
 assert((await note.innerText()).includes('原文法筆記：前後對比'));await note.getByRole('button',{name:'🌱 練習這個文法'}).click();
 await dlg.waitFor();assert((await dlg.locator('.bl1239-context').innerText()).includes('第 5 課｜-지만'));await dlg.locator('.bl1239-context summary').click();assert((await dlg.locator('.bl1239-context').innerText()).includes('原文法筆記：前後對比'));
 await dlg.locator('.bl1239-card').filter({hasText:name.blocks}).click();assert.equal(await dlg.locator('.bl1239-row').count(),1);assert((await dlg.locator('.bl1239-row').first().innerText()).includes('漂亮'));
 await exit();assert.equal(await page.evaluate(()=>storyView.stage),'study');assert((await note.innerText()).includes('原文法筆記：前後對比'));
 // Simulate a new account during a question: never write to old or new account.
 await openEntry();await module('particles');await page.evaluate(()=>activeUID='other-user');await opt(0,0);
 assert((await dlg.locator('.bl1239-feedback').innerText()).includes('進度未儲存'));await exit();assert.deepEqual(await progress(),summary0);
 await page.evaluate(()=>activeUID='userA');assert.deepEqual(await progress(),saved);
 // On a vocabulary-only weekend, do not insert a scheduled module entry.
 await page.evaluate(()=>{const s=document.createElement('section');s.id='weekend-fixture';document.body.append(s);BanaLanguageLab1239.mountEntry(s,{vocabularyWeekend:true});});
 assert.equal(await page.locator('#weekend-fixture [data-bana-language-lab-1239]').count(),0);
 const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('legacyFixture')));
 assert.equal(hash(stored),before);assert.equal(stored.folders.length,239);assert.equal(stored.folders.reduce((n,x)=>n+x.words.length,0),5638);
 assert.equal(errors.length,0,errors.join('\n'));
 assert.equal(external.filter(x=>/firebase|firestore|googleapis.*firestore/i.test(x)).length,0);
 console.log(file,width,hasTouch?'touch drag':'mouse drag','PASS: 4 independent tracks, correct/wrong, guided reject/tap/keyboard/typing, silent completion, independent dialogue arrangement, actual grammar note bridge, local owner guard/reload, legacy record digest, 239 / 5638, zero cloud writes');
 await context.close();
}
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const file of process.argv.slice(2)){
   if(file.includes('android')){await run(browser,file,393,true);await run(browser,file,800,true);}
   else {await run(browser,file,1440,false);await run(browser,file,393,true);}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
