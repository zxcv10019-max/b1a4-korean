const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{chromium}=require('playwright');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p));}
const rows=[{ko:'엘리베리터',zh:'電梯'}],forms={old:rows[0].ko,correct:'엘리베이터'};
const oldStory={title:'엘리베리터 이야기',scene:'학교',paragraphs:[{kr:'{{0|엘리베리터}}를 타요.',plain:'엘리베리터를 타요.',zh:'搭電梯。',marks:[{id:0,start:0,end:5,form:'엘리베리터'}]},{kr:'친구는 학교에 가요.',plain:'친구는 학교에 가요.',zh:'朋友去學校。',marks:[]}],questions:[{kind:'context',id:0,prompt:'엘리베리터는 무엇이에요?',choices:['엘리베리터','계단','문','창문'],answer:0,explanation:'엘리베리터는 電梯。'}]};
function unit(s){
 const ctx=vm.createContext({structuredClone});ctx.globalThis=ctx;
 vm.runInContext(scriptFor(s,'root.BanaSourceSpellingFix=Object.freeze'),ctx);
 const F=ctx.BanaSourceSpellingFix, before=JSON.stringify(oldStory);
 assert.equal(F.canonical(forms.old,'電梯'),forms.correct);assert.equal(F.canonical(forms.old,'門'),forms.old);
 const q=F.story(oldStory,rows);assert.equal(q.title,forms.correct+' 이야기');assert.equal(q.paragraphs[0].kr,'{{0|엘리베이터}}를 타요.');assert.equal(q.paragraphs[0].plain,'엘리베이터를 타요.');assert.equal(q.paragraphs[0].marks[0].form,forms.correct);assert.equal(q.paragraphs[0].marks[0].end,5);assert.equal(q.questions[0].choices[0],forms.correct);assert.equal(q.questions[0].answer,0);assert.equal(q.questions[0].choices.length,oldStory.questions[0].choices.length);
 assert.equal(q.questions[0].prompt,'엘리베이터는 무엇이에요?');assert.equal(JSON.stringify(oldStory),before);
 assert.strictEqual(F.story(oldStory,[{ko:forms.old,zh:'門'}]),oldStory);
 assert.equal(F.story(oldStory,[{term:forms.correct,definition:'電梯'}]).paragraphs[0].plain,q.paragraphs[0].plain);
 assert.equal(F.text('다른 단어',rows),'다른 단어');
 // The original gated source plan still corrects only a uniquely verified row and preserves metadata/receipt.
 const doc={_banaDailyFreshDec22V1:{uid:'qa',day:'2026-12-22',status:'active',words:[[forms.old,'電梯'],...Array.from({length:29},(_,i)=>['fixture'+i,'字'])]},folders:[{id:'qa-src',content:forms.old+'\t電梯\n학교\t學校',cardMeta:{[forms.old]:{note:'old metadata'}}}]};
 const d=JSON.stringify(doc),plan=F.plan(doc,'qa');assert.equal(plan.status,'candidate');assert.equal(plan.folders[0].content,'엘리베이터\t電梯\n학교\t學校');assert.equal(plan.audit.before,forms.old+'\t電梯');assert.equal(plan.audit.after,forms.correct+'\t電梯');assert.equal(JSON.stringify(doc),d);assert.equal(plan.folders[0].cardMeta[forms.old].note,'old metadata');assert.equal(plan.folders[0].cardMeta[forms.correct].note,'old metadata');assert.equal(F.plan(doc,'not-owner').status,'not-applicable');
}
async function run(browser,file){
 const s=fs.readFileSync(file,'utf8');unit(s);
 const m=['root.BANAStoryModel=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.Bana2027Season=Object.freeze','root.BanaSourceSpellingFix=Object.freeze'];
 const integrated=scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qaSpell={history:(v,row)=>{view=v;drawStoryHistory(v,row);},paragraph:readableParagraph,storyTargets};root.BanaIntegratedStories=Object.freeze');
 const page=await browser.newPage({viewport:file.includes('android')?{width:393,height:900}:{width:1440,height:900}});
 await page.route('**/*',r=>r.fulfill({status:200,body:'<body><main id="host"></main></body>',contentType:'text/html'}));
 await page.goto('https://qa.invalid/');
 await page.evaluate(()=>{window.banaDailyMustCloud={uid:()=> 'qa'};window.getOpenAiKey=()=>null;window.BanaDesktopWide={active:()=>true};localStorage.setItem('banaSyncOwner','qa');localStorage.setItem('qaReceipt','original');window.beforeStorage=JSON.stringify(Object.entries(localStorage).sort());window.qaWrites=0;Storage.prototype.setItem=function(){window.qaWrites++;throw Error('unexpected write')};Storage.prototype.removeItem=function(){window.qaWrites++;throw Error('unexpected remove')};});
 for(const a of m)await page.addScriptTag({content:scriptFor(s,a)});
 await page.addScriptTag({content:integrated});
 for(const a of ['root.BanaStoryVerb1242=Object.freeze','root.BanaLanguageLabData1239=Object.freeze','root.BanaStoryPractice1240=Object.freeze'])await page.addScriptTag({content:scriptFor(s,a)});
 const retained=await page.evaluate(({oldStory,rows})=>{
  window.rowQA={scope:'daily',day:20809,kind:'回訪故事',phase:'D1',rows,story:oldStory,score:1,answerReceipts:[{responses:[0],completedDay:20809}]};
  window.rowBefore=JSON.stringify(rowQA);
  const target=qaSpell.storyTargets({targets:rows});if(target[0].term!=='엘리베이터')throw Error('new generation target uncorrected');
  const p=qaSpell.paragraph(oldStory.paragraphs[0],rows);if(p.plain!=='엘리베이터를 타요.'||p.marks[0].form!=='엘리베이터'||p.marks[0].end!==5)throw Error('offset incorrect');
  qaSpell.history({id:'qa',source:'daily',stage:'history'},rowQA);return rowBefore;
 },{oldStory,rows});
 const d=page.locator('#banaStoryFlowDialog');assert(await d.locator('.bws-story').count());assert((await d.textContent()).includes('엘리베이터'));assert(!(await d.textContent()).includes('엘리베리터'));
 assert((await d.textContent()).includes('保留原分數'));
 assert.equal(await page.evaluate(()=>JSON.stringify(rowQA)),retained);assert.equal(await page.evaluate(()=>qaWrites),0);assert.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())===beforeStorage),true);
 await page.close();console.log(file,'elevator exact pair, new target, saved Korean passage and mark, choice, original answer/record unchanged PASS');
}
(async()=>{const b=await chromium.launch({headless:true,args:['--no-sandbox']});try{for(const f of process.argv.slice(2))await run(b,f);}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
