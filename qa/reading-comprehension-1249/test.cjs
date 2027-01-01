const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const s=fs.readFileSync(process.argv[2],'utf8');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
const storage=new Map(),ctx=vm.createContext({console,structuredClone,URL,AbortController,setTimeout:()=>0,clearTimeout:()=>{},TextEncoder,crypto:require('node:crypto').webcrypto,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),get length(){return storage.size},key:i=>[...storage.keys()][i]},banaDailyMustCloud:{uid:()=> 'qa'},getOpenAiKey:()=>null,BanaDesktopWide:{active:()=>true}});ctx.window=ctx;ctx.addEventListener=()=>{};ctx.document={addEventListener:()=>{}};
for(const m of ['root.BANAStoryModel=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.Bana2027Season=Object.freeze','root.BanaStoryLibrary=Object.freeze'])vm.runInContext(scriptFor(s,m),ctx);
vm.runInContext(scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={storyTemplate1227,naturalPack1228,reviewCanonical,authoredStory1228,idolBridge1231,ensureStory,jan1Story1247,storyTargets,load,write,allSenseMatch1222,reviewedContext1221,reviewedContext1223,reviewedDailyLexicon,sourceCatalog1221,stockAliasContext1222,stockContext1221,reviewCategory,readingOnly1249,knownStoryGrammar1249,upgradeReading1249,historyEntries,restoreLibrary1230,calendarPass1234,setView:v=>view=v,setLibraryCache:c=>libraryCache=c};root.BanaIntegratedStories=Object.freeze'),ctx);
const M=ctx.Bana2027Season;
const parse=x=>x.split('|').map(z=>z.split('/'));
const daily=parse('오/五|오이/小黃瓜|아이/孩子|우유/牛奶|여우/狐狸|나무/樹|누나/男生叫的姐姐|나라/國家|라디오/收音機|오리/鴨子|우리/我們|어머니/母親|오후/下午|하루/一天|바나나/香蕉|나비/蝴蝶|두부/豆腐|야구/棒球|고기/肉|구두/皮鞋|모자/帽子|씨앗/種子|가수/歌手|주스/果汁|사자/獅子|꼬마/小孩、小鬼|꼬리/尾巴|카드/卡片|코끼리/大象|머리띠/髮箍|토마토/番茄|오토바이/摩托車');
const topik=parse('가족/家人|부모님/父母|아버지/父親|어머니/母親|형/哥哥（男性稱呼）|오빠/哥哥（女性稱呼）|누나/姊姊（男性稱呼）|언니/姊姊（女性稱呼）|동생/弟弟；妹妹|친구/朋友|학생/學生|선생님/老師|회사원/公司職員|의사/醫師|이름/名字|나라/國家|한국/韓國|대만/臺灣|집/家；房子|방/房間|학교/學校|회사/公司|책/書|공책/筆記本|연필/鉛筆|가방/包包|옷/衣服|신발/鞋子|전화/電話|사진/照片');
const plan=M.schedule({start:M.START,daily,topik},'2027-01-01')[M.START];assert.equal(plan.daily.length,30);assert.equal(plan.topik.length,30);assert(plan.daily.every(a=>!plan.topik.some(b=>a[0]===b[0]&&a[1]===b[1])));
(async()=>{
 const M=ctx.BANAStoryModel,D=ctx.Bana2027Season.START,state=M.empty();storage.set('banaSyncOwner','qa');storage.set('legacy-score-239-5638',JSON.stringify({banks:239,words:5638,otherAnswers:[1,2]}));
 const preserved=storage.get('legacy-score-239-5638');state.answers={legacy:{[D-1]:{ko:true,zh:true}}};
 for(const track of ['daily','topik'])M.registerLocked(state,{day:D,source:track,rows:plan[track].map(([ko,zh])=>({ko,zh}))});
 assert(ctx.qa.write('qa',state));ctx.Bana2027UI={ready:()=>true,cards:(source,d)=>d===D?plan[source]:null};ctx.banaStoryLibraryAccount={active:id=>id==='qa'};
 let savedOriginal,firstReading;
 for(const source of ['daily','topik'])for(let n=0;n<5;n++){
   let batch=ctx.qa.load('qa').batches[D][source][n],story=await ctx.qa.ensureStory('qa',{batch,phase:'D1'},{onlyMissing:true,localOnly:true});
   batch=ctx.qa.load('qa').batches[D][source][n];const old=structuredClone(story),view={id:'qa',source,job:{batch,phase:'D1'},stage:'study'};ctx.qa.setView(view);
   const next=ctx.qa.upgradeReading1249(view,story);
   assert.equal(JSON.stringify(next.paragraphs),JSON.stringify(old.paragraphs));assert.equal(next.title,old.title);assert.equal(next.questions.filter(q=>!q.prompt.startsWith('主要文法｜')).length,3);
   assert(next.questions.every(q=>q.kind==='comprehension'&&q.choices.length===4&&new Set(q.choices).size===4&&Number.isInteger(q.answer)&&q.choices[q.answer]));
   assert(!next.questions.some(q=>/中文意思|中文釋義/.test(q.prompt)));
   assert.equal(JSON.stringify(ctx.qa.readingOnly1249(next)),JSON.stringify(next));
   assert.equal(JSON.stringify(ctx.qa.load('qa').batches[D][source][n].targets),JSON.stringify(batch.targets));
   if(source==='daily'&&n===0){savedOriginal=old;firstReading=structuredClone(next);}
   if(source==='daily'&&n===2)assert(!next.questions.some(q=>q.prompt==='아이는 카드에 무엇을 그렸어요?'));
   console.log('PASS exact passage',source,n+1,next.questions.length,next.questions.map(q=>q.prompt).join(' | '));
   for(const phase of ['D2','D3','D7']){
     const b=ctx.qa.load('qa').batches[D][source][n];
     const s=await ctx.qa.ensureStory('qa',{batch:b,phase},{onlyMissing:true,localOnly:true});
     assert.equal(new Set(s.questions.filter(q=>q.kind===(phase==='D3'?'blank':'context')).map(q=>q.id)).size,6);
   }
 }
 // Complete new three-question attempt; archive retains old untouched question set and exact new receipt.
 let data=ctx.qa.load('qa'),b=data.batches[D].daily[0];
 b.answered.D1={submitted:true,responses:Object.fromEntries(b.stories.D1.questions.map((q,i)=>[i,q.answer]))};b.complete.D1=D;
 ctx.qa.write('qa',data);
 const rows=ctx.qa.historyEntries('qa','daily',{localOnly:true}),records=rows.filter(r=>r.batchId===b.id&&r.phase==='D1');assert.equal(records.length,2);
 assert.equal(records.filter(r=>ctx.qa.calendarPass1234(r)).length,1);
 const lib=ctx.BanaStoryLibrary;const {archive,skipped}=await lib.collect(rows);assert.equal(skipped,0);await lib.validate(archive);
 const firstReceipt=Object.values(archive.receipts).find(r=>archive.stories[r.storyId].batchId===b.id);
 assert.equal(firstReceipt.responses.length,3);assert.equal(firstReceipt.completedDay,D);
 // Second device has old, untouched question set; safely restore the uniquely
 // answered reading-only version without changing any score or other track.
 const installed=ctx.qa.load('qa');const topikBefore=JSON.stringify(installed.batches[D].topik);
 const local=installed.batches[D].daily[0];local.stories.D1=savedOriginal;local.answered.D1={};local.complete={};ctx.qa.write('qa',installed);
 const restored=ctx.qa.restoreLibrary1230('qa',archive);assert.equal(restored.changed,true);assert.equal(restored.conflicts,0);
 data=ctx.qa.load('qa');assert.equal(data.batches[D].daily[0].complete.D1,D);const stable=x=>Array.isArray(x)?'['+x.map(stable).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}':JSON.stringify(x);assert.equal(stable(data.batches[D].daily[0].stories.D1),stable(firstReading));
 assert.equal(JSON.stringify(data.batches[D].topik),topikBefore);
 // Previously submitted legacy 7/7 receipt never changes, even when its
 // original narrative exactly matches the newly curated lesson.
 const oldBatch=data.batches[D].daily[0];oldBatch.stories.D1=savedOriginal;oldBatch.answered.D1={submitted:true,responses:Object.fromEntries(savedOriginal.questions.map((q,i)=>[i,q.answer]))};oldBatch.complete.D1=D;
 ctx.qa.write('qa',data);const before=JSON.stringify(ctx.qa.load('qa'));
 const v={id:'qa',source:'daily',job:{batch:oldBatch,phase:'D1'},stage:'practice'};ctx.qa.setView(v);assert.equal(JSON.stringify(ctx.qa.upgradeReading1249(v,savedOriginal)),JSON.stringify(savedOriginal));assert.equal(JSON.stringify(ctx.qa.load('qa')),before);
 const out=ctx.qa.restoreLibrary1230('qa',archive);assert.equal(JSON.stringify(ctx.qa.load('qa')),before);
 // Genuine conflict: two different submitted question sets with the same narrative
 // must not overwrite an untouched second-device record.
 const oldRows=ctx.qa.historyEntries('qa','daily',{localOnly:true}),oldLib=await lib.collect(oldRows);
 const both=lib.merge(archive,oldLib.archive);
 const untouched=ctx.qa.load('qa');untouched.batches[D].daily[0].answered.D1={};untouched.batches[D].daily[0].complete={};ctx.qa.write('qa',untouched);
 const frozen=JSON.stringify(ctx.qa.load('qa')),conflict=ctx.qa.restoreLibrary1230('qa',both);
 assert(conflict.conflicts>0);assert.equal(JSON.stringify(ctx.qa.load('qa')),frozen);
 
 assert.equal(storage.get('legacy-score-239-5638'),preserved);assert.equal(JSON.stringify(ctx.qa.load('qa').answers),JSON.stringify(state.answers));
 const gram={kind:'comprehension',id:null,prompt:'主要文法｜課本練習',choices:['第 3 課｜은/는','第 5 課｜에','第 6 課｜을/를','第 7 課｜에서'],answer:0,explanation:'原課本說明'};
 const gstory={...firstReading,questions:[...firstReading.questions,gram]};
 const gs=ctx.qa.load('qa'),gb=gs.batches[D].daily[0];gb.stories.D1=gstory;gb.answered.D1={submitted:true,responses:{[gstory.questions.length-1]:0}};ctx.qa.write('qa',gs);
 const known=ctx.qa.knownStoryGrammar1249('qa');assert(known.has('第 3 課｜은/는'));assert(!known.has('第 5 課｜에'));
 const only=ctx.qa.readingOnly1249(gstory,known);assert.equal(only.questions.length,3);assert.equal(JSON.stringify(only.paragraphs),JSON.stringify(gstory.paragraphs));
 assert.equal(ctx.qa.load('qa').batches[D].daily[0].stories.D1.questions.length,4);
 console.log('PASS exact passed grammar question skipped in untouched new set only, original scored question and paragraph markers unchanged');
 console.log('PASS immutable old 7/7 receipt, exact 3/3 reading receipt, cloud readback of unique question-only variant, other track and 239/5638 fixture untouched');
})().catch(e=>{console.error(e);process.exitCode=1})
