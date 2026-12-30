const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto'),{chromium}=require('playwright');
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function idScript(s,id){const o=s.indexOf('<script id="'+id+'">');assert(o>=0,id);const p=s.indexOf('>',o)+1;return s.slice(p,s.indexOf('</script>',p));}
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return s.slice(i,j);}
// Synthetic source-bank records only; not a copy of the owner's private bank.
const BOOK='大家的韓國語',m=(id,n=2)=>({id,sourceBook:BOOK,sourceLesson:n}),v=(id,term,definition,n=2)=>({...m(id,n),term,definition,bankId:'fixture-bank-'+n,bankName:'隔離假資料'}),l=(id,role,kr,zh)=>({id,role,kr,zh});
const g={...m('fixture-g-topic'),title:'은/는',groupId:'source:fixture-g-topic',raw:{meaning:'主題助詞',rule:'收音有無決定 은/는。',examples:[{kr:'저는 오늘 집에서 공부해요.',zh:'我今天在家學習。'}],contentBlocksVersion:1,notebookBlocks:[{type:'text',text:'原始假資料筆記'}]}};
const gObj={...m('fixture-g-object'),title:'을/를',groupId:'source:fixture-g-object',raw:{meaning:'受詞助詞',examples:[{kr:'커피를 마셔요.',zh:'喝咖啡。'}]}};
const dialogue={...m('fixture-d'),title:'假資料對話',grammarIds:[g.id,gObj.id],vocabIds:['k','h','c','o','me'],raw:{lines:[l('r1','A','저는 오늘 집에서 공부해요.','我今天在家學習。'),l('r2','B','지금 커피를 마셔요.','現在喝咖啡。'),l('r3','A','친구는 학교에 가요.','朋友去學校。'),l('r4','B','저는 집에서 집에서 쉬어요.','我在家，在家休息。')]}};
const sourceFixture={grammar:[g,gObj],dialogue:[dialogue],vocabulary:[v('k','집','家'),v('h','오늘','今天'),v('c','커피','咖啡'),v('o','공부하다','學習'),v('me','저','我'),v('v1','가다','去'),v('v2','먹다','吃'),v('v3','마시다','喝水（非精確）'),v('v10','쓰다','寫；使用'),v('false','가다','以前',3)]};

const zero=t=>Object.fromEntries(['dialogue','blocks','verbs','particles'].map(k=>[k,{passed:0,total:t[k]||0,attempts:0,correct:0}]));const summary0=zero({dialogue:1,blocks:2,verbs:4,particles:4}),notReady=zero({});
const name={dialogue:'對話句型課',blocks:'積木造句',verbs:'動詞變化',particles:'助詞練習'};
const fixture={folders:Array.from({length:239},(_,i)=>({id:'folder-'+i,words:Array.from({length:i<141?24:23},(_,w)=>'fixture-'+i+'-'+w)})),grades:{daily:[{date:'2026-12-21',correct:30}],topik:[{date:'2026-12-22',correct:28}]},archive:{_banaWordArchiveV1_2026_12:{fixture:'verified'}},today:{date:'2026-12-30',daily:[],topik:[]},story:{id:'old_story',answers:[1,0,2]}};
assert.equal(fixture.folders.reduce((n,x)=>n+x.words.length,0),5638);
const before=hash(fixture);
async function run(browser,file,width,hasTouch){
 const s=fs.readFileSync(file,'utf8');
 const data=idScript(s,'bana-language-lab-1239-data'),source=idScript(s,'bana-language-lab-1239-source'),sync=idScript(s,'bana-language-lab-1239-sync'),ui=idScript(s,'bana-language-lab-1239-ui');
 const style=s.slice(s.indexOf('<style id="bana-language-lab-1239-css">')+39,s.indexOf('</style>',s.indexOf('<style id="bana-language-lab-1239-css">')));
 const baseMarkup=s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
 const css=[...baseMarkup.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/gi)].map(x=>x[1]).join('\n');
 assert(css.includes('.bl1239-shell'));
 const trioSource=s.match(/const idolArt1231='(data:image\/webp;base64,[A-Za-z0-9+/=]+)'/)[1];
 assert(ui.includes("const trioArt='"+trioSource+"'"));
 const foxSource=css.match(/--bana-friends:url\("([^"]+)"\)/)[1];
 assert(foxSource.startsWith('data:image/webp;base64,')||foxSource==='assets/desktop-media/0d3562f61b4ee73667bb96ca.webp');
 const originalFoxBytes=foxSource.startsWith('data:')?Buffer.from(foxSource.split(',')[1],'base64'):fs.readFileSync(foxSource);
 const subjectSprite=fs.readFileSync('bana-forest-sprites-v1.png');assert.equal(crypto.createHash('sha256').update(subjectSprite).digest('hex'),'3d6d738170594e39d4d24baa31744ac139c91d200915fbe26c57585c18f562e8');
 assert.equal(crypto.createHash('sha256').update(originalFoxBytes).digest('hex'),'0d3562f61b4ee73667bb96cade1c7f3fcb92455171d64cf8b8246d48b07f5f5a');

 assert(s.includes('if(!p.vocabularyWeekend)window.BanaLanguageLab1239?.mountEntry?.(panel,p);'));
 assert(s.includes('if(root.BanaLanguageLab1239?.storyEntry)pane.append(root.BanaLanguageLab1239.storyEntry(m.g,m.form));'));
 // Verify using the actual packaged source code and stylesheet, offline fixture for existing records.
 const context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,hasTouch,isMobile:hasTouch,reducedMotion:'reduce'});
 const page=await context.newPage();const errors=[],external=[];
 page.on('pageerror',x=>errors.push(x.message));
 await page.route('**/*',r=>{if(r.request().url()==='http://fixture.local/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hant" class="'+(width>=1024?'bana-wide-desktop':(hasTouch?'bana-mobile-device ':'')+(width>=700?'bana-tablet-wide':''))+'"><head><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style></head><body><main class="content"><section id="banaCourseP1Home"><h2>小狐狸的備考森林</h2></section><section id="real-story"><p class="bws-kr" lang="ko"></p></section></main></body></html>'});
  if(foxSource.startsWith('assets/')&&r.request().url()==='http://fixture.local/'+foxSource)return r.fulfill({contentType:'image/webp',body:fs.readFileSync(foxSource)});
  if(r.request().url()==='http://fixture.local/bana-forest-sprites-v1.png')return r.fulfill({contentType:'image/png',body:subjectSprite});
  external.push(r.request().url());return r.abort();
 });
 await page.goto('http://fixture.local/');
 await page.evaluate(({legacy,bank})=>{
  window.root=window;window.activeUID='userA';window.banaDailyMustCloud={uid:()=>activeUID};
  window.calls=[];window.banaTopikPlayer={play:(text,b,{status,rate})=>{calls.push({text,rate});status.textContent='播放測試';return true;},stopWithin:()=>{}};
  window.tag=(n,x='',cls)=>{const e=document.createElement(n);if(x)e.textContent=x;if(cls)e.className=cls;return e};
  window.button=(text,fn,cls)=>{const e=tag('button',text,cls);e.onclick=fn;return e};
  window.banaGrammarNotebook={html:(blocks,examples)=>'<p>'+blocks[0].text+'</p><p>'+examples[0].kr+'｜'+examples[0].zh+'</p>'};
  window.sourceBankFixture=bank;window.sourceReads=0;const g0=bank.grammar[0];window.g={id:g0.id,lesson:g0.sourceLesson,title:g0.title,original:g0.raw,rules:[{family:'particle-topic'}]};
  window.banaCourseP0={snapshot:()=>{sourceReads++;return sourceBankFixture;}};
  localStorage.setItem('legacyFixture',JSON.stringify(legacy));localStorage.setItem('banaSyncOwner','userA');
 },{legacy:fixture,bank:sourceFixture});
 for(const content of [data,source,sync,ui])await page.addScriptTag({content});
 const staticProof=await page.evaluate(()=>{const S=BanaLanguageLabSource1239,D=BanaLanguageLabData1239,m=S.build(sourceBankFixture,D);window.fixtureModel=m;const qOk=[...m.dialogues.flatMap(x=>x.qs),...m.particles].every(q=>q.choices.length===new Set(q.choices).size&&q.answer>=0&&q.answer<q.choices.length);return {counts:m.counts,qOk,valid:['dialogue','blocks','verbs','particles'].every(t=>[...S.assessmentIds(m,t)].every(id=>S.validProgressId(t,id))),original:m.dialogues[0].lines.map(x=>x[1]),source:m.dialogues[0].source.dialogueId};});
 assert(staticProof.qOk&&staticProof.valid);assert.deepEqual(staticProof.counts,{dialogue:1,blocks:2,verbs:4,particles:4});assert.deepEqual(staticProof.original,dialogue.raw.lines.map(x=>x.kr));assert.equal(staticProof.source,dialogue.id);
 const sourceBefore=hash(sourceFixture);
 const dlg=page.locator('dialog.bl1239-shell'),progress=()=>page.evaluate(()=>BanaLanguageLab1239.summary());
 const openEntry=async()=>{await page.locator('#banaCourseP1Home .bl1239-entry-btn').click();await dlg.waitFor();assert(await dlg.isVisible());};
 const exit=async()=>{await dlg.getByRole('button',{name:'‹ 返回 BANA',exact:true}).click();assert.equal(await dlg.count(),0)};
 const module=async t=>{await dlg.locator('.bl1239-card').filter({hasText:name[t]}).click();await snap(t+'-list');await dlg.locator('.bl1239-row').first().click();};
 const tab=async t=>{await dlg.locator('.bl1239-nav').getByRole('button',{name:name[t],exact:true}).click();await snap(t+'-list');await dlg.locator('.bl1239-row').first().click();};
 const snap=async label=>{
  const b=await dlg.evaluate(n=>({width:n.clientWidth,scrollWidth:n.scrollWidth,view:innerWidth,box:n.getBoundingClientRect().width}));
  assert(b.scrollWidth<=b.width+2&&b.box<=b.view+2,[file,width,label,b]);
  const art=await dlg.evaluate(async(n,source)=>{const f=n.querySelector('.bl1239-top .bl1239-fox-art'),t=n.querySelector('.bl1239-trio-art');const bg=getComputedStyle(f).backgroundImage;const fox=new Image();fox.src=source;await fox.decode();const a=f.getBoundingClientRect();const scene=n.querySelector('.bl1239-card-scene'),h=n.querySelector('.bl1239-heading');await t.decode();const frame=scene.getBoundingClientRect(),b=t.getBoundingClientRect(),first=[...scene.children].find(x=>x!==t).getBoundingClientRect(),title=h.getBoundingClientRect();return {fox:bg==='url("'+new URL(source,location.href).href+'")',foxSize:[fox.naturalWidth,fox.naturalHeight],size:getComputedStyle(f).backgroundSize,visible:a.width>0&&a.height>0&&a.right<=innerWidth,trio:[t.naturalWidth,t.naturalHeight],perch:b.width>=Math.min(250,innerWidth*.75)&&b.top<frame.top&&b.bottom>frame.top&&b.bottom<=first.top+1&&b.top>=title.bottom-1&&b.left>=0&&b.right<=innerWidth&&getComputedStyle(t).pointerEvents==='none',inner:scene.classList.contains('bl1239-inner-scene')};},foxSource);
  assert.deepEqual(art,{fox:true,foxSize:[2172,724],size:'400% 100%',visible:true,trio:[1100,367],perch:true,inner:label!=='hub'},[file,width,label]);

  if(process.env.LAB_SCREENSHOTS){
   const fileBase=path.basename(file,'.html');
   await page.screenshot({path:path.join(process.env.LAB_SCREENSHOTS,fileBase+'-'+width+'-'+label+'.png'),fullPage:false});
  }
 };
 const opt=async (index,k)=>{await dlg.locator('.bl1239-question').nth(index).locator('[data-option="'+k+'"]').click();};
 await openEntry();assert.deepEqual(await progress(),summary0);const font=await dlg.locator('h1').evaluate(n=>getComputedStyle(n).fontFamily);assert(font.includes('BanaProvidedKorean'));assert.equal(font.includes('BanaProvidedChinese'),!hasTouch);assert.equal(await dlg.locator('.bl1239-card').count(),4);const paint=await dlg.locator('.bl1239-card').evaluateAll(ns=>ns.map(n=>getComputedStyle(n).backgroundImage));assert(paint[0]!==paint[1]&&paint[0]===paint[2]&&paint[1]===paint[3]);
 const mascots=await dlg.evaluate(async n=>{const im=new Image();im.src='bana-forest-sprites-v1.png';await im.decode();const cells=[...n.querySelectorAll('.bl1239-subject-art')].map(x=>{const style=getComputedStyle(x),r=x.getBoundingClientRect(),card=x.closest('.bl1239-card').getBoundingClientRect(),label=x.parentElement.querySelector('.bl1239-cardtxt').getBoundingClientRect();return {subject:x.dataset.subject,asset:style.backgroundImage.includes('bana-forest-sprites-v1.png'),size:style.backgroundSize,pos:style.backgroundPosition,square:r.width===r.height,w:r.width,nonoverlap:r.right<=label.left+1||r.bottom<=label.top+1,inside:r.left>=card.left&&r.right<=card.right&&r.top>=card.top&&r.bottom<=card.bottom,click:style.pointerEvents==='none',text:x.textContent};});return {dims:[im.naturalWidth,im.naturalHeight],cells};});
 assert.deepEqual(mascots.dims,[1536,1024]);assert.deepEqual(mascots.cells.map(x=>[x.subject,x.pos]),[['dialogue','0% 100%'],['blocks','100% 0%'],['verbs','50% 0%'],['particles','50% 100%']]);assert(mascots.cells.every(x=>x.asset&&x.size==='300% 200%'&&x.square&&x.w>=60&&x.nonoverlap&&x.inside&&x.click&&!x.text));await snap('hub');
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
 await dlg.getByRole('button',{name:'播放韓文：저는 오늘 집에서 공부해요.',exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>calls),[{text:'저는 오늘 집에서 공부해요.',rate:.8}]);
 await dlg.getByRole('button',{name:/播放韓文：저는 오늘 집에서 공부해요.*지금 커피를 마셔요/}).click();
 assert.equal((await page.evaluate(()=>calls)).length,2);await snap('dialogue-audio');
 await dlg.getByRole('button',{name:'🔇 靜音練習'}).click();
 const next=()=>dlg.getByRole('button',{name:'下一步 ›',exact:true}).click();
 await next();assert.equal(await dlg.locator('.bl1239-wordcard').count(),4);await snap('dialogue-words');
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
 await dlg.getByRole('button',{name:'完成這堂課'}).click();assert.equal(await dlg.locator('.bl1239-row').count(),1);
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
 // Wrong drag/click cannot fill a slot; source sentence uses recorded order, not arbitrary grammar rejection.
 await drag(2,answer.locator('[data-slot="0"]'));assert.deepEqual(await selected(),[]);
 assert.equal(await supply.locator('[data-tile="2"]').getAttribute('data-block-wrong'),'1');
 assert.equal(await supply.locator('[data-tile="2"]').evaluate(n=>getComputedStyle(n).animationName),'none');
 assert(!await supply.locator('[data-tile="2"]').isDisabled());
 await drag(0,answer.locator('[data-slot="0"]'));assert.deepEqual(await selected(),[0]);
 assert(await supply.locator('[data-tile="0"]').isDisabled());
 await drag(1,answer.locator('[data-slot="1"]'));assert.deepEqual(await selected(),[0,1]);
 await supply.locator('[data-tile="3"]').click();assert.deepEqual(await selected(),[0,1]);
 assert.equal(await supply.locator('[data-tile="3"]').getAttribute('data-block-wrong'),'1');await snap('blocks');
 await supply.locator('[data-tile="2"]').press('Enter');await supply.locator('[data-tile="3"]').click();
 assert.deepEqual(await selected(),[0,1,2,3]);assert.equal((await progress()).blocks.passed,1);assert.equal((await progress()).dialogue.passed,1);assert.equal((await progress()).blocks.attempts,3);
 await dlg.getByRole('button',{name:'‹ 返回 積木造句'}).click();await dlg.locator('.bl1239-row').nth(1).click();
 await dlg.getByText('用打字練習同一個句型',{exact:true}).click();await dlg.getByLabel('輸入韓文句子').fill('지금 커피를 마시지 않아요.');await dlg.getByRole('button',{name:'確認輸入'}).click();assert.equal(await dlg.locator('[data-filled]').count(),0);assert.equal((await progress()).blocks.passed,1);
 await dlg.getByLabel('輸入韓文句子').fill('지금 커피를 마셔요');await dlg.getByRole('button',{name:'確認輸入'}).click();assert.equal((await progress()).blocks.passed,2);await snap('typing');
 await tab('verbs');assert.equal(await dlg.locator('.bl1239-forms tr').count(),3);await snap('verbs-study');
 const startVerb=()=>dlg.getByRole('button',{name:'開始變化測驗 ›',exact:true}).click(),verbHost=dlg.locator('.bl1239-verb-session');
 await startVerb();assert.equal(await dlg.locator('.bl1239-forms').count(),0);assert.equal(await dlg.getByText('先看變化規則',{exact:true}).count(),0);assert(!(await verbHost.innerText()).includes('가요'));assert(!(await verbHost.innerText()).includes('갔어요'));assert(!(await verbHost.innerText()).includes('갈 거예요'));await snap('verbs');
 await dlg.getByRole('button',{name:'看選項（練習）',exact:true}).click();assert.equal(await dlg.locator('.bl1239-verb-practice').count(),1);await opt(0,0);assert.equal((await progress()).verbs.passed,0);assert.equal((await progress()).verbs.attempts,0);assert((await verbHost.innerText()).includes('選項練習不計通過'));
 await dlg.getByRole('button',{name:'返回默寫測驗 ›',exact:true}).click();assert.equal(await dlg.locator('.bl1239-verb-practice').count(),0);assert(!(await verbHost.innerText()).includes('가요'));assert.equal(await dlg.getByLabel('輸入現在禮貌式').inputValue(),'');
 const typeVerb=async(label,value)=>{await dlg.getByLabel('輸入'+label).fill(value);await dlg.getByRole('button',{name:'確認默寫',exact:true}).click();};
 const nextVerb=()=>dlg.getByRole('button',{name:'下一種變化 ›',exact:true}).click();
 await typeVerb('現在禮貌式','가았어요');assert((await verbHost.innerText()).includes('參考答案：가요'));assert.equal((await progress()).verbs.correct,0);assert.equal((await progress()).verbs.passed,0);await dlg.getByRole('button',{name:'重做這題',exact:true}).click();assert.equal(await dlg.getByLabel('輸入現在禮貌式').inputValue(),'');assert(!(await verbHost.innerText()).includes('가요'));
 await typeVerb('現在禮貌式','가요');assert.equal((await progress()).verbs.correct,1);assert.equal((await progress()).verbs.passed,0);
 await nextVerb();assert(!(await verbHost.innerText()).includes('갔어요'));await typeVerb('過去禮貌式','갔어요');assert.equal((await progress()).verbs.correct,2);assert.equal((await progress()).verbs.passed,0);
 await nextVerb();assert(!(await verbHost.innerText()).includes('갈 거예요'));await typeVerb('未來計畫','갈게요');assert.equal((await progress()).verbs.correct,2);assert.equal((await progress()).verbs.passed,0);await dlg.getByRole('button',{name:'重做這題',exact:true}).click();await typeVerb('未來計畫','갈 거예요.');assert.equal((await progress()).verbs.correct,3);assert.equal((await progress()).verbs.passed,1);
 await dlg.getByRole('button',{name:'‹ 返回 動詞變化',exact:true}).click();await dlg.locator('.bl1239-row').filter({hasText:'공부하다'}).click();await startVerb();await typeVerb('現在禮貌式','공부해요');await nextVerb();await typeVerb('過去禮貌式','공부하였어요');assert((await verbHost.innerText()).includes('正確！'));assert.equal((await progress()).verbs.correct,5);assert.equal((await progress()).verbs.passed,1);
 await tab('particles');await snap('particles');await opt(0,await page.evaluate(()=>fixtureModel.particles[0].answer));assert.equal((await progress()).particles.passed,1);
 await exit();const saved=await progress();assert.deepEqual(Object.values(saved).map(x=>x.passed),[1,2,1,1]);
 // Reload the actual added scripts and storage. No automatic completion or cross-account sharing.
 await page.reload();
 await page.evaluate(bank=>{window.root=window;window.activeUID='userA';window.banaDailyMustCloud={uid:()=>activeUID};window.sourceBankFixture=bank;window.sourceReads=0;window.banaCourseP0={snapshot:()=>{sourceReads++;return sourceBankFixture;}};window.tag=(n,x='',cls)=>{const e=document.createElement(n);if(x)e.textContent=x;if(cls)e.className=cls;return e};window.button=(s,fn,cls)=>{const e=tag('button',s,cls);e.onclick=fn;return e};window.banaGrammarNotebook={html:(blocks,examples)=>'<p>'+blocks[0].text+'</p><p>'+examples[0].kr+'｜'+examples[0].zh+'</p>'};const g0=bank.grammar[0];window.g={id:g0.id,lesson:g0.sourceLesson,title:g0.title,original:g0.raw,rules:[{family:'particle-topic'}]};},sourceFixture);
 for(const content of [data,source,sync,ui])await page.addScriptTag({content});
 assert.deepEqual(await progress(),saved);await openEntry();assert.equal(await dlg.getByRole('button',{name:'🔇 靜音練習'}).getAttribute('aria-pressed'),'true');await exit();await page.evaluate(()=>activeUID='other-user');assert.deepEqual(await progress(),notReady);
 await page.evaluate(()=>activeUID=null);assert.deepEqual(await progress(),notReady);
 await page.evaluate(()=>activeUID='userA');assert.deepEqual(await progress(),saved);
 // Actual existing story grammar popup adds a lab link; no story markup/notes replacement or grade write.
 const gfn=cut(s,'function grammarButton1230(v,m,caption){','function grammarQuestion1230(story){');
 await page.addScriptTag({content:gfn+';window.storyView={stage:"study"};document.querySelector(".bws-kr").append(grammarButton1230(storyView,{g,form:"저는"},"저는"));'});
 await page.locator('.bsf-grammar-mark').click();const note=page.locator('.bsf-grammar-explain');
 assert((await note.innerText()).includes('原始假資料筆記'));await note.getByRole('button',{name:'🌱 練習這個文法'}).click();
 await dlg.waitFor();assert((await dlg.locator('.bl1239-context').innerText()).includes('第 2 課｜은/는'));await dlg.locator('.bl1239-context summary').click();assert((await dlg.locator('.bl1239-context').innerText()).includes('原始假資料筆記'));
 await dlg.locator('.bl1239-card').filter({hasText:name.blocks}).click();assert.equal(await dlg.locator('.bl1239-row').count(),2);assert((await dlg.locator('.bl1239-row').first().innerText()).includes('在家學習'));
 await exit();assert.equal(await page.evaluate(()=>storyView.stage),'study');assert((await note.innerText()).includes('原始假資料筆記'));
 // Simulate a new account during a question: never write to old or new account.
 await openEntry();await module('particles');await page.evaluate(()=>activeUID='other-user');await opt(0,0);
 assert((await dlg.locator('.bl1239-feedback').innerText()).includes('進度未儲存'));await exit();assert.deepEqual(await progress(),notReady);
 await page.evaluate(()=>activeUID='userA');assert.deepEqual(await progress(),saved);
 // Changing source content must not credit old answers to a new question identity; original progress stays in storage.
 const localBefore=await page.evaluate(()=>localStorage.getItem('banaLanguageLab1239:local:v1:uid%3AuserA'));
 await page.evaluate(()=>{sourceBankFixture.dialogue[0].raw.lines[0].zh='今天我在家學習。';});const revised=await progress();assert.equal(revised.dialogue.passed,0);assert.equal(revised.blocks.passed,1);assert.equal(revised.verbs.passed,1);assert.equal(revised.particles.passed,1);assert.equal(await page.evaluate(()=>localStorage.getItem('banaLanguageLab1239:local:v1:uid%3AuserA')),localBefore);
 await page.evaluate(bank=>sourceBankFixture=bank,sourceFixture);assert.deepEqual(await progress(),saved);assert.equal(hash(await page.evaluate(()=>sourceBankFixture)),sourceBefore);
 // Signed-out or mismatched owner never reads private bank.
 await page.evaluate(()=>{activeUID='other-user';sourceReads=0;});await openEntry();assert.deepEqual(await progress(),notReady);assert.equal(await page.evaluate(()=>sourceReads),0);await exit();await page.evaluate(()=>activeUID='userA');
 // On a vocabulary-only weekend, do not insert a scheduled module entry.
 await page.evaluate(()=>{const s=document.createElement('section');s.id='weekend-fixture';document.body.append(s);BanaLanguageLab1239.mountEntry(s,{vocabularyWeekend:true});});
 assert.equal(await page.locator('#weekend-fixture [data-bana-language-lab-1239]').count(),0);
 const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('legacyFixture')));
 assert.equal(hash(stored),before);assert.equal(stored.folders.length,239);assert.equal(stored.folders.reduce((n,x)=>n+x.words.length,0),5638);
 assert.equal(errors.length,0,errors.join('\n'));
 assert.equal(external.filter(x=>/firebase|firestore|googleapis.*firestore/i.test(x)).length,0);
 console.log(file,width,hasTouch?'touch drag':'mouse drag','PASS: source-backed 4 independent tracks, source IDs and source mutation isolation, verb study/hidden answer/typed independent tense mastery, correct/wrong, guided reject/tap/keyboard/typing, silent completion, independent dialogue arrangement, actual grammar note bridge, local owner guard/reload, legacy record digest, 239 / 5638, zero cloud writes');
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
