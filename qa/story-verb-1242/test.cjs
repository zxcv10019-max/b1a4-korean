const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),{chromium}=require('playwright');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
const day=Date.UTC(2026,11,22)/86400000;
async function run(browser,file){
 const s=fs.readFileSync(file,'utf8'),storage=new Map(),ctx=vm.createContext({console,structuredClone,URL,AbortController,setTimeout,clearTimeout,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),get length(){return storage.size},key:i=>[...storage.keys()][i]},banaDailyMustCloud:{uid:()=> 'qa'},getOpenAiKey:()=>null,BanaDesktopWide:{active:()=>true}});ctx.window=ctx;ctx.addEventListener=()=>{};ctx.document={addEventListener:()=>{}};
 for(const m of ['root.BANAStoryModel=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.Bana2027Season=Object.freeze'])vm.runInContext(scriptFor(s,m),ctx);
 vm.runInContext(scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={idolBridge1231,authoredStory1228,naturalPack1228};root.BanaIntegratedStories=Object.freeze'),ctx);
 vm.runInContext(scriptFor(s,'root.BanaStoryVerb1242=Object.freeze'),ctx);
 let cases=[],pass=0,fail=[];
 for(const [i,p] of ctx.qa.naturalPack1228.entries()){
  const words=p.words.map(w=>w.ko),daily=words.join('|')==='시계|은행원|의사|간호사|회계사|비서',topik=words.join('|')==='입|배|배탈|상처|콧물|약',scope=daily?'daily':topik?'topik':i%2?'daily':'topik';
  const targets=p.words.map(w=>({term:w.ko,definition:w.zh[0]})),rows=targets.map(w=>({ko:w.term,zh:w.definition}));
  try{const base=ctx.qa.authoredStory1228({source:scope,scope,day},rows,targets,'D7',null,true,1);assert(base);
   const story=ctx.qa.idolBridge1231(base,targets,{episode:i%5+1,seed:String(i),review:true});
   const q=ctx.BanaStoryVerb1242.qForStory(story,rows,{vocabulary:[]});
   assert(q,'no verb');assert(story.paragraphs.some(x=>x.plain===q.sentence));if(q.tenseProof==='STORY_MARKED_TARGET_VETTED_STANDARD_FORM'){assert(rows.some(r=>r.ko===q.base));assert.equal(q.before,'');assert.equal(q.after,'');}else assert(q.before+q.answer+q.after===q.sentence);pass++;
   if(daily||topik)cases.push({scope,story,targets:rows,q});
  }catch(e){fail.push({i,words,error:e.message});}
 }
 assert.equal(fail.length,0,JSON.stringify(fail));assert.equal(pass,140);assert.equal(cases.length,2);
 // Actual 2026/12/22 historical source groups from user diagnostic, deterministic
 // authored story generator replay, not a claim about the user's saved account.
 const src=scriptFor(s,'root.BanaStoryVerb1242=Object.freeze'),ui=scriptFor(s,'root.BanaStoryPractice1240=Object.freeze'),data=scriptFor(s,'root.BanaLanguageLabData1239=Object.freeze');
 const p=await browser.newPage({viewport:file.includes('android')?{width:393,height:900}:{width:1440,height:900}});
 await p.setContent('<body><main id="host"><section class="bws-story">原故事</section></main></body>');
 await p.addScriptTag({content:src});await p.addScriptTag({content:ui});await p.addScriptTag({content:data});
 for(const c of cases){
  const before=JSON.stringify(c);
  const result=await p.evaluate(c=>{
   const host=document.getElementById('host');host.replaceChildren(Object.assign(document.createElement('section'),{className:'bws-story',textContent:'原故事'}));
   window.V={};const section=window.BanaStoryPractice1240.mount(host,V,{story:c.story,targets:c.targets,phase:'D1',snapshot:{vocabulary:[],grammar:[]},guard:()=>true});host.append(section);
   return {model:V.contextPractice1240.model.verb,heading:section.innerText,old:JSON.stringify(c)};
  },c);assert.equal(result.old,before);assert(result.model);
  const input=p.getByLabel('故事動詞默寫');assert.equal(await input.count(),1);assert(await input.isVisible());assert.equal(await input.inputValue(),'');
  assert.equal(result.model.answer,c.q.answer);assert.equal(result.model.base,c.q.base);
  await input.fill(c.q.answer);
  assert(await p.evaluate(()=>{BanaStoryPractice1240.submitted(V);let panel=BanaStoryPractice1240.correction(V);return panel.querySelector('[data-correct=true]')!==null;}));
  console.log(file,'2026-12-22',c.scope,c.q.base,'=>',c.q.answer,'PASS actual source replay + real typed UI');
 }
 await p.close();console.log(file,'PASS',pass,'of',ctx.qa.naturalPack1228.length,'author scenes, all exact story spans, real typed input');
 const extra={paragraphs:[{kr:'친구에게 연락하고 공연장에 도착했어요.',zh:'聯絡朋友後抵達演出場地。'}]};let q=ctx.BanaStoryVerb1242.qForStory(extra,[{ko:'연락하다',zh:'聯絡'}],null);assert.equal(q.answer,'연락하고');
 const userExample={paragraphs:[{kr:'여행을 가기 전에 옷과 편한 신발을 준비했어요.',zh:'旅行前準備衣服和舒適的鞋子。'},{kr:'가방에 작은 수첩과 연필을 넣었어요.',zh:'把小手冊和鉛筆放進包包。'},{kr:'친구에게 전화를 걸어 만나기로 하고 여행지에서 사진을 찍었어요.',zh:'打電話給朋友約好見面，在旅遊地拍了照片。'}]};
 q=ctx.BanaStoryVerb1242.qForStory(userExample,[{ko:'준비하다',zh:'準備'}],null);assert.equal(q.answer,'준비했어요');
 q=ctx.BanaStoryVerb1242.qForStory(userExample,[{ko:'가다',zh:'去'}],null);assert.equal(q.answer,'가기 전에');
 assert.equal(ctx.BanaStoryVerb1242.qForStory(extra,[{ko:'연락하다',zh:'跳舞'}],null),null);
 const marked={paragraphs:[{kr:'내일 공연장에 {{0|가겠습니다}}.',zh:'明天我要去演出場地。'}]};q=ctx.BanaStoryVerb1242.qForStory(marked,[{ko:'가다',zh:'去'}],null);assert.equal(q.answer,'가요');assert.equal(q.tenseProof,'STORY_MARKED_TARGET_VETTED_STANDARD_FORM');assert.equal(q.before,'');assert.equal(q.after,'');
 assert.equal(ctx.BanaStoryVerb1242.diagnostic([{ko:'삐다',zh:'扭傷'}]),'STORY_TARGET_VERB_FORM_UNSUPPORTED');
}
(async()=>{const b=await chromium.launch({headless:true,args:['--no-sandbox']});try{for(const f of process.argv.slice(2))await run(b,f);}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
