const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),{chromium}=require('playwright');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
const day=Date.UTC(2026,11,22)/86400000;
async function run(browser,file){
 const s=fs.readFileSync(file,'utf8'),m=['root.BANAStoryModel=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.Bana2027Season=Object.freeze'];
 const integrated=scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={idolBridge1231,authoredStory1228,naturalPack1228,history:(v,row)=>{view=v;drawStoryHistory(v,row);}};root.BanaIntegratedStories=Object.freeze');
 const ctx=vm.createContext({console,structuredClone,URL,AbortController,setTimeout,clearTimeout,localStorage:{getItem:()=>null,setItem:()=>{throw Error('unexpected write')},removeItem:()=>{throw Error('unexpected removal')}},banaDailyMustCloud:{uid:()=> 'qa'},getOpenAiKey:()=>null,BanaDesktopWide:{active:()=>true}});ctx.window=ctx;ctx.addEventListener=()=>{};ctx.document={addEventListener:()=>{}};
 for(const a of m)vm.runInContext(scriptFor(s,a),ctx);
 vm.runInContext(integrated,ctx);
 vm.runInContext(scriptFor(s,'root.BanaStoryVerb1242=Object.freeze'),ctx);
 const cases=[];
 for(const [i,p] of ctx.qa.naturalPack1228.entries()){
  const words=p.words.map(w=>w.ko),scope=words.join('|')==='시계|은행원|의사|간호사|회계사|비서'?'daily':words.join('|')==='입|배|배탈|상처|콧물|약'?'topik':null;
  if(!scope)continue;
  const rows=p.words.map(w=>({ko:w.ko,zh:w.zh[0]})),targets=rows.map(w=>({term:w.ko,definition:w.zh}));
  const base=ctx.qa.authoredStory1228({source:scope,scope,day},rows,targets,'D7',null,true,1);assert(base);
  const story=ctx.qa.idolBridge1231(base,targets,{episode:i%5+1,seed:String(i),review:true});
  const q=ctx.BanaStoryVerb1242.qForStory(story,rows,null);assert(q);assert(!rows.some(r=>r.ko===q.base));
  cases.push({scope,story,rows,q});
 }
 assert.equal(cases.length,2);
 const page=await browser.newPage({viewport:file.includes('android')?{width:393,height:900}:{width:1440,height:900}});
 await page.route('**/*',r=>r.fulfill({status:200,body:'<body><main id="host"></main></body>',contentType:'text/html'}));
 await page.goto('https://qa.invalid/');
 await page.evaluate(()=>{
   window.banaDailyMustCloud={uid:()=> 'qa'};
   window.getOpenAiKey=()=>null;window.BanaDesktopWide={active:()=>true};
   localStorage.setItem('banaSyncOwner','qa');
   localStorage.setItem('untouchedQA','existing scores');
   window.storageBaseline=JSON.stringify(Object.entries(localStorage).sort());
   window.qaWrites=0;
   Storage.prototype.setItem=function(){window.qaWrites++;throw Error('unexpected storage write')};
   Storage.prototype.removeItem=function(){window.qaWrites++;throw Error('unexpected storage removal')};
 });
 for(const a of m)await page.addScriptTag({content:scriptFor(s,a)});
 await page.addScriptTag({content:integrated});
 for(const a of ['root.BanaStoryVerb1242=Object.freeze','root.BanaLanguageLabData1239=Object.freeze','root.BanaStoryPractice1240=Object.freeze'])await page.addScriptTag({content:scriptFor(s,a)});
 for(const c of cases){
  const old=await page.evaluate(c=>{
   window.rowQA={scope:c.scope,day:20809,kind:'回訪故事',phase:'D1',rows:c.rows,story:c.story,score:1,answerReceipts:[{responses:c.story.questions.map(x=>x.answer),completedDay:20809}]};
   window.savedRowJSON=JSON.stringify(window.rowQA);
   const v={id:'qa',source:c.scope,stage:'history'};
   window.qa.history(v,window.rowQA);
   return window.savedRowJSON;
  },c);
  const history=page.locator('#banaStoryFlowDialog');
  assert.equal(await history.locator('.idol-perch-1231').count(),1);
  assert.equal(await history.getByLabel('故事動詞默寫').count(),1);assert(!(await history.getByLabel('故事動詞默寫').isVisible()));
  assert(await history.locator('.bws-story').isVisible());
  assert((await history.innerText()).includes('保留原分數'));
  await history.getByRole('button',{name:'練習這篇動詞（不計分）'}).click();
  const input=history.getByLabel('故事動詞默寫');assert(await input.isVisible());
  assert(!(await history.locator('.bws-story').isVisible()));assert((await history.innerText()).includes('不是本組單字'));
  await input.fill(c.q.answer);await history.getByRole('button',{name:'核對答案'}).click();assert.equal(await history.locator('[data-correct=true]').count(),1);
  await history.getByRole('button',{name:'收起動詞練習'}).click();assert(await history.locator('.bws-story').isVisible());assert(!(await input.isVisible()));
  assert.equal(await page.evaluate(()=>JSON.stringify(rowQA)),old);assert.equal(await page.evaluate(()=>qaWrites),0);
  assert.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())===storageBaseline),true);
  console.log(file,c.scope,'generated replay',c.q.base,c.q.answer,'same actual drawStoryHistory entry + typed input + correction, scores intact');
 }
 await page.close();
}
(async()=>{const b=await chromium.launch({headless:true,args:['--no-sandbox']});try{for(const f of process.argv.slice(2))await run(b,f);}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
