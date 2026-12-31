/* 1244 actual story readers regression; synthetic owned textbook/source/receipts only. No live personal account. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{chromium}=require('playwright');
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const BOOK='大家的韓國語',word=(id,term,definition,lesson=2)=>({id,term,definition,sourceBook:BOOK,sourceLesson:lesson,bankId:'fixture-'+lesson,bankName:'隔離假資料'});
const grammar=(id,title,meaning,lesson=3)=>({id,title,sourceBook:BOOK,sourceLesson:lesson,groupId:'source:'+id,raw:{meaning,rule:'原始假資料規則。',examples:[],notebookBlocks:[{type:'text',text:'隔離文法筆記'}]}});
const snapshot={vocabulary:[word('i','저','我'),word('home','집','家'),word('today','오늘','今天'),word('study','공부하다','學習',4),word('eat','먹다','吃'),word('rice','밥','飯'),word('coffee','커피','咖啡')],grammar:[grammar('top','은/는','主題助詞'),grammar('obj','을/를','受詞助詞'),grammar('pres','아요/어요','現在禮貌式'),grammar('past','았/었어요','過去式')]};
const targets=[{id:'home',ko:'집',zh:'家'},{id:'rice',ko:'밥',zh:'飯'}],story={title:'原故事・學習的一天（隔離假資料）',paragraphs:[{plain:'저는 오늘 집에서 공부해요.',kr:'저는 오늘 {{0|집}}에서 공부해요.',zh:'我今天在家學習。'},{kr:'{{1|밥}}을 먹었어요.',zh:'吃過飯了。'},{kr:'친구는 학교에 가요.',zh:'朋友去學校。'},{kr:'오늘 커피를 마셔요.',zh:'今天喝咖啡。'}],questions:[{kind:'context',id:0,prompt:'故事發生在哪裡？',choices:['家裡','學校','機場','市場'],answer:0,explanation:'집에서'}]};
const legacy={folders:Array.from({length:239},(_,i)=>({id:i,words:i<141?24:23})),wordCount:5638,daily:[30],topik:[24],story:{prior:[1,0]},archive:{fixture:1}},before=hash(legacy),storyBefore=hash(story),sourceBefore=hash(snapshot);
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return s.slice(i,j);}
function script(s,id){const i=s.indexOf('<script id="'+id+'">');assert(i>=0,id);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',i));}
async function run(browser,file,width,height,touch,zoom=1){
 const s=fs.readFileSync(file,'utf8'),base=s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,''),css=[...base.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/gi)].map(x=>x[1]).join('\n');
 const newCSS=base.match(/<style id="bana-story-context-1240-css">([\s\S]*?)<\/style>/)[1],baseCSS=css.replace(newCSS,'');
 const data=script(s,'bana-language-lab-1239-data'),source=script(s,'bana-story-context-1240-source'),ui=script(s,'bana-story-context-1240-ui');
 const art=cut(s,'const idolArt1231=','function idolNumber1231('),frame=cut(s,'function frame(title,desc){','function remember(v,key,value){'),logic=cut(s,'function shortPhase1230(phase){','function drawRecall(b,v,'),review=cut(s,'function drawReview(v){','function mount(host,source,d=today())'),history=cut(s,'function drawStoryHistory(v,row){','function mountReview(host,source){');
 const pathPassages=cut(s,'function passages(body,v,','// BANA_STORY_SHORT_REVIEW_1230');
 const legacyArt=cut(s,'function legacyStoryPerch1240(','function renderArticle(index){');
 const opacity=s.includes('function storyOpacityRow(){')?cut(s,'let storyOpacityView=null,storyOpacitySubscribed=false;','// BANA_CALENDAR_WORD_RETURN_1237'):'';
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
 const p=await ctx.newPage(),external=[],errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{if(r.request().url()==='http://fixture.local/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hant" class="'+(width>=1024?'bana-wide-desktop':touch?'bana-mobile-device':'')+'"><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>'+baseCSS+'</style><style id=compact>'+newCSS+'</style></head><body><dialog id="banaStoryFlowDialog"></dialog></body></html>'});external.push(r.request().url());return r.abort();});
 await p.goto('http://fixture.local/');
 await p.evaluate(({snapshot,targets,story,legacy,zoom,native})=>{
  if(native){window.opacityCalls=[];window.banaDesktop={opacity:async()=>85,setOpacity:async n=>{window.opacityCalls.push(n);return n;},onOpacity:()=>{}};}
  window.root=window;window.activeUID='fixture-owner';window.sourceReads=0;window.sourceBank=snapshot;window.banaDailyMustCloud={uid:()=>activeUID};window.banaCourseP0={snapshot:()=>{sourceReads++;return sourceBank;}};window.owner=()=>activeUID||localStorage.getItem('banaSyncOwner')||'device';window.isStoryOwner=id=>id===owner()||id.startsWith(owner()+'|makeup|');
  localStorage.setItem('banaSyncOwner','fixture-owner');localStorage.setItem('legacyFixture',JSON.stringify(legacy));
  window.currentDay=Date.UTC(2027,0,1)/86400000;window.today=()=>currentDay;window.Bana2027Season={vocabularyWeekend:d=>[0,6].includes(new Date(d*86400000).getUTCDay())};window.iso=d=>new Date(d*86400000).toISOString().slice(0,10);
  window.tag=(n,text='',cls)=>{const e=document.createElement(n);if(text)e.textContent=text;if(cls)e.className=cls;return e};window.button=(label,fn,cls)=>{const e=tag('button',label,cls);e.type='button';e.addEventListener('click',fn);return e};
  window.getDialog=()=>document.getElementById('banaStoryFlowDialog');window.sourceLabel=x=>x==='topik'?'TOPIK':'每日單字';window.returnToWords1237=()=>getDialog().close();window.trail=()=>tag('div','第1天・原則不變','bsf-trail');window.storyName1240=x=>x;window.BanaStoryAudio={stopWithin:()=>{}};window.idolTeaser1231=()=> '接著練習今天的單字。';
  window.readableRows=rows=>rows;window.readableChips=(b,v,rows)=>{const chips=tag('div','','bsf-chips');for(const x of rows)chips.append(button(x.ko,()=>{},'bsf-chip'));b.append(chips);};window.drawWords=(b,v)=>readableChips(b,v,v.job.batch.targets);
  window.renderReadableParagraph=(p,v,t,marked)=>{const out=tag('p','','bws-kr');out.lang='ko';const plain=p.plain||String(p.kr).replace(/\{\{\d+\|([^}]+)\}\}/gu,'$1');if(marked){let at=0;const raw=String(p.kr||plain);for(const m of raw.matchAll(/\{\{\d+\|([^}]+)\}\}/gu)){out.append(document.createTextNode(raw.slice(at,m.index)),button(m[1],()=>{},'bsf-mark'));at=m.index+m[0].length;}out.append(document.createTextNode(raw.slice(at)));}else out.textContent=plain;return out;};
  window.passages=(b,v,{marked=false,zh=false}={})=>{const sheet=tag('section','','bws-story bsf-paper');for(const p of v.story.paragraphs){sheet.append(renderReadableParagraph(p,v,v.job.batch.targets,marked));if(zh)sheet.append(tag('p',p.zh,'bws-zh'));}if(marked)idolPerch1231(b,sheet);else b.append(sheet);};
  window.fixtureStory=story;window.fixtureTargets=targets;window.saved=[];window.finished=0;window.entry={answered:{D1:{},D2:{},D3:{},D7:{}},complete:{}};window.load=()=>({});window.find=()=>entry;window.remember=(v,k,val)=>{saved.push([k,structuredClone(val)]);entry.answered[v.job.phase][k]=structuredClone(val);return true;};window.finish=v=>{finished++;};
  window.errorNames={mix:'混淆'};window.M={offsets:{D1:0,D2:1,D3:2,D7:6}};
  window.makeView=(phase='D1',stage='study',source='daily')=>{const st=structuredClone(fixtureStory);if(phase==='D3')st.questions[0].kind='blank';window.view={id:'fixture-owner',source,job:{phase,batch:{id:'story-fixture',first:currentDay,targets:fixtureTargets,source,stories:{D1:st}}},story:st,stage,responses:{},modeActions:{},demo:false};return view;};
  window.historyPhaseName=x=>x;window.historyScopeName=x=>x;window.idolIs1231=()=>false;window.historyEntries=()=>[];window.openStoryHistory=()=>{};window.launchReview=()=>{};window.openReviewPicker=()=>{};
  window.reviewHistory=[];window.reviewLoad=()=>reviewHistory;window.reviewSave=(id,rows)=>{reviewHistory=structuredClone(rows);return true;};
  window.makeReview=(stage='study')=>{const r={id:'review-fixture',day:currentDay-1,scope:'daily',rows:fixtureTargets,story:structuredClone(fixtureStory)};reviewHistory=[r];window.view={id:'fixture-owner',source:'daily',attempt:r,record:{scope:'daily'},rows:fixtureTargets,reviewStage:stage,responses:{}};return view;};
  document.documentElement.style.zoom=String(zoom);
 },{snapshot,targets,story,legacy,zoom,native:file.includes('desktop')});
 for(const content of [data,source,ui,art,opacity,frame,pathPassages,'const name=x=>x;',logic,review,history,legacyArt].filter(Boolean))await p.addScriptTag({content});
 const dlg=p.locator('#banaStoryFlowDialog'),addon=dlg.locator('[data-bana-story-context1240]'),fileBase=path.basename(file,'.html')+'-'+width+'x'+height+'-z'+zoom;
 const snap=async(label,locator)=>{if(locator)await locator.scrollIntoViewIfNeeded();const bounds=await dlg.evaluate(x=>({w:x.clientWidth,s:x.scrollWidth}));assert(bounds.s<=bounds.w+2,[file,label,bounds]);if(process.env.STORY_SCREENSHOTS)await p.screenshot({path:path.join(process.env.STORY_SCREENSHOTS,fileBase+'-'+label+'.png')});};

 const panel=dlg.locator('[data-bana-reading-practice1244]');
 const assertInline=async(host=dlg,paper='.bws-story')=>{
  let x=host.locator('[data-bana-reading-practice1244]');
  assert.equal(await x.count(),1);
  assert(await host.locator(paper).first().isVisible());
  assert((await x.innerText()).includes('不計分'));
  assert.equal(await x.locator('[data-context-type]').count(),3);
  for(const k of ['block','particle','verb']){const c=x.locator('[data-context-type='+k+']');assert(await c.isVisible());assert.equal(await c.getByRole('button',{name:'核對答案',exact:true}).count(),1);}
  assert.equal(await x.locator('[data-correct]').count(),0);
  assert.equal(await x.getByLabel('故事動詞默寫').inputValue(),'');
  assert.equal(await x.getByRole('button',{name:'練習這篇動詞（不計分）'}).count(),0);
  assert.equal(await x.getByRole('button',{name:'收起動詞練習'}).count(),0);
  return x;
 };
 const exercise=async(host=dlg,paper='.bws-story')=>{
  const x=await assertInline(host,paper);
  const block=x.locator('[data-context-type=block]'),part=x.locator('[data-context-type=particle]'),verb=x.locator('[data-context-type=verb]');
  const bank=block.locator('.supply'),answer=block.locator('.answer');
  await bank.locator('[data-tile="2"]').click();assert.equal(await answer.locator('[data-filled]').count(),0);assert(!await bank.locator('[data-tile="2"]').isDisabled());
  assert(!(await host.locator(paper).first().isVisible()));
  for(const k of [0,1,2,3])await bank.locator('[data-tile="'+k+'"]').click();
  assert.equal(await answer.locator('[data-filled]').count(),4);
  await block.getByRole('button',{name:'核對答案',exact:true}).click();assert.equal(await block.locator('[data-correct=true]').count(),1);
  await part.locator('[data-choice="0"]').click();await part.getByRole('button',{name:'核對答案',exact:true}).click();assert.equal(await part.locator('[data-correct=false]').count(),1);
  await part.locator('[data-choice="1"]').click();await part.getByRole('button',{name:'核對答案',exact:true}).click();assert.equal(await part.locator('[data-correct=true]').count(),1);
  await verb.getByLabel('故事動詞默寫').fill('공부했어요');await verb.getByRole('button',{name:'核對答案',exact:true}).click();assert.equal(await verb.locator('[data-correct=false]').count(),1);
  await verb.getByLabel('故事動詞默寫').fill('공부해요');await verb.getByLabel('故事動詞默寫').press('Enter');assert.equal(await verb.locator('[data-correct=true]').count(),1);
  assert.equal(await x.locator('[data-correct=true]').count(),3);
  await x.getByRole('button',{name:'重看本文',exact:true}).click();assert(await host.locator(paper).first().isVisible());
  return x;
 };
 for(const source of ['daily','topik']){
  await p.evaluate(source=>{makeView('D1','study',source);show(view);},source);await assertInline();assert.equal(await addon.count(),0);
  if(source==='daily'){await exercise();assert.equal(await p.evaluate(()=>saved.length),0);assert.equal(await p.evaluate(()=>Object.hasOwn(view,'contextPractice1240')),false);}
  assert.equal(await dlg.locator('.idol-perch-1231').count(),1);
  // Original required comprehension gate is still reached on the same page;
  // there is no duplicate optional panel in the scored quiz.
  await dlg.getByRole('button',{name:'作答解鎖下一集',exact:true}).click();assert.equal(await addon.count(),1);assert.equal(await panel.count(),0);
 }
 for(const phase of ['D2','D3','D7']){
  await p.evaluate(phase=>{makeView(phase,'remedial');show(view);},phase);await assertInline();
  assert.equal(await dlg.getByRole('button',{name:'已重讀，回到短考',exact:true}).count(),1);
  await dlg.getByRole('button',{name:'已重讀，回到短考',exact:true}).click();assert.equal(await panel.count(),0);assert.equal(await addon.count(),0);assert.equal(await dlg.locator('.bws-story').count(),0);
 }
 await p.evaluate(()=>{makeView('D1','practice');view.responses={0:0};show(view);});await assertInline();assert.equal(await addon.count(),0);
 await p.evaluate(()=>{makeReview('study');drawReview(view);});await exercise();assert.equal(await p.evaluate(()=>reviewHistory[0].answers),undefined);
 await dlg.getByRole('button',{name:'取消高亮，開始作答',exact:true}).click();assert.equal(await panel.count(),0);assert.equal(await addon.count(),1);
 await dlg.locator('.bsf-questions input[type=radio]').first().check();await dlg.getByRole('button',{name:'交卷後看中文',exact:true}).click();await assertInline();assert.deepEqual(await p.evaluate(()=>reviewHistory[0].answers),[0]);
 const prior=await p.evaluate(()=>{window.view={id:'fixture-owner',source:'daily'};window.historicalRowQA={story:fixtureStory,day:currentDay-5,scope:'daily',kind:'回訪故事',phase:'D1',rows:fixtureTargets,score:1,answerReceipts:[{responses:[0]}]};drawStoryHistory(view,historicalRowQA);return JSON.stringify(historicalRowQA)});
 await exercise();assert((await dlg.innerText()).includes('保留原分數'));assert.equal(await p.evaluate(()=>JSON.stringify(historicalRowQA)),prior);
 // Actual legacy reader function (not just its helper), with a synthetic in-memory plan.
 const fullLegacy=cut(s,'function renderArticle(index){','function startQuiz(index){');
 await p.addScriptTag({content:fullLegacy});
 await p.evaluate(()=>{
  getDialog().close();
  const box=tag('div');box.id='bwsMask';const body=tag('div');body.className='bws-body';const content=tag('div');content.id='bwsContent';const settings=tag('details');settings.id='bwsSettings';body.append(settings,content);box.append(body);document.body.append(box);
  window.node=(n,cls='',txt='')=>tag(n,txt,cls);window.$=id=>document.getElementById(id);
  window.coverage=a=>new Set(a.targets.map((_,i)=>i));window.stopAudio=()=>{};window.playArticle=()=>{};window.reading=false;window.storyNotesPanel=()=>tag('div');window.openStoryNote=()=>{};window.storyReadingRows=s=>s.paragraphs.map(p=>({kr:p.plain||p.kr,zh:p.zh}));
  window.appendKr=(n,t)=>{n.textContent=t};window.renderPlan=()=>{};window.speakKorean=()=>{};window.banaSplitWordVariants=t=>[{text:t}];window.norm=x=>x;window.lockBatchControls=()=>{};window.busy=false;window.message=()=>{};window.idleStoryButton=(name,fn,cls)=>button(name,fn,cls);
  window.persist=()=>{throw Error('unexpected original plan write')};window.currentPlan={articles:[{theme:'隔離素材',targets:fixtureTargets.map(w=>({term:w.ko,definition:w.zh})),story:fixtureStory,quizResult:{correct:2,total:2}}]};window.viewIndex=null;window.quiz=null;
  renderArticle(0);
 });
 const legacyPanel=p.locator('#bwsMask');await exercise(legacyPanel,'.bws-reading-paper');assert.deepEqual(await p.evaluate(()=>currentPlan.articles[0].quizResult),{correct:2,total:2});
 assert.equal(await p.locator('#bwsMask .bws-idol-art1240').count(),1);
 await p.evaluate(()=>document.querySelector('#bwsMask').remove());
 // Source unavailable: render the evidence reason, never invent a question.
 await p.evaluate(()=>{sourceBank=null;window.view={id:'fixture-owner',source:'daily'};window.historicalRowQA.story={title:'No source',paragraphs:[{kr:'손수건.',zh:'手帕。'}],questions:[]};drawStoryHistory(view,historicalRowQA);});
 assert.equal(await panel.locator('[data-context-type]').count(),0);assert.equal(await panel.locator('[data-reason]').count(),3);assert((await panel.innerText()).includes('STORY_SENTENCE_VERB_NOT_VERIFIED'));
 // Check guard against switched accounts without copying another owner's textbook.
 await p.evaluate(snapshot=>{sourceBank=snapshot;activeUID='other-owner';sourceReads=0;makeView('D1','study');show(view);},snapshot);assert.equal(await panel.count(),0);assert.equal(await p.evaluate(()=>sourceReads),0);
 await p.evaluate(()=>{activeUID='fixture-owner';makeView();show(view);});
 const oldStoryHash=hash(await p.evaluate(()=>fixtureStory));assert.equal(oldStoryHash,storyBefore);assert.equal(hash(await p.evaluate(()=>sourceBank)),sourceBefore);assert.equal(hash(await p.evaluate(()=>JSON.parse(localStorage.getItem('legacyFixture')))),before);
 assert.equal(await p.evaluate(()=>saved.length),0);assert.equal(errors.length,0,errors.join('\n'));assert.equal(external.filter(x=>/firebase|firestore/i.test(x)).length,0);
 // Actual saved-story list routes to its one integrated page; selected-date
 // navigation remains independent and original score/quiz writes were not added.
 assert(s.includes("box.append(button('開啟故事與練習',()=>{if(owner()!==id)"));
 assert(history.includes("storyContextReading1244(b,v,row.story,targets)")&&!history.includes('reviewSave(')&&!history.includes('remember('));
 console.log(file,width,height,'zoom='+zoom,'PASS all original story reader entrypoints (D1 daily/TOPIK/correction, D2/3/7 remedial, makeup/review, saved history, actual legacy renderArticle): direct 3 visible inline cards, wrong block rejected, grading unscored, owner/no-source guards, receipt/source/239/5638 unchanged, zero network writes. Synthetic account only.');await ctx.close();
}
(async()=>{const browser=await chromium.launch({headless:true,args:['--no-sandbox']});try{for(const f of process.argv.slice(2)){if(f.includes('android'))await run(browser,f,393,900,true);else await run(browser,f,1440,900,false);}}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
