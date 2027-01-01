const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const s=fs.readFileSync(process.argv[2],'utf8');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
const storage=new Map(),ctx=vm.createContext({console,structuredClone,URL,AbortController,setTimeout,clearTimeout,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),get length(){return storage.size},key:i=>[...storage.keys()][i]},banaDailyMustCloud:{uid:()=> 'qa'},getOpenAiKey:()=>null,BanaDesktopWide:{active:()=>true}});ctx.window=ctx;ctx.addEventListener=()=>{};ctx.document={addEventListener:()=>{}};
for(const m of ['root.BANAStoryModel=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.Bana2027Season=Object.freeze'])vm.runInContext(scriptFor(s,m),ctx);
vm.runInContext(scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={storyTemplate1227,naturalPack1228,reviewCanonical,authoredStory1228,idolBridge1231,ensureStory,jan1Story1247,storyTargets,load,write,allSenseMatch1222,reviewedContext1221,reviewedContext1223,reviewedDailyLexicon,sourceCatalog1221,stockAliasContext1222,stockContext1221,reviewCategory};root.BanaIntegratedStories=Object.freeze'),ctx);
const M=ctx.Bana2027Season;
const parse=x=>x.split('|').map(z=>z.split('/'));
const daily=parse('오/五|오이/小黃瓜|아이/孩子|우유/牛奶|여우/狐狸|나무/樹|누나/男生叫的姐姐|나라/國家|라디오/收音機|오리/鴨子|우리/我們|어머니/母親|오후/下午|하루/一天|바나나/香蕉|나비/蝴蝶|두부/豆腐|야구/棒球|고기/肉|구두/皮鞋|모자/帽子|씨앗/種子|가수/歌手|주스/果汁|사자/獅子|꼬마/小孩、小鬼|꼬리/尾巴|카드/卡片|코끼리/大象|머리띠/髮箍|토마토/番茄|오토바이/摩托車');
const topik=parse('가족/家人|부모님/父母|아버지/父親|어머니/母親|형/哥哥（男性稱呼）|오빠/哥哥（女性稱呼）|누나/姊姊（男性稱呼）|언니/姊姊（女性稱呼）|동생/弟弟；妹妹|친구/朋友|학생/學生|선생님/老師|회사원/公司職員|의사/醫師|이름/名字|나라/國家|한국/韓國|대만/臺灣|집/家；房子|방/房間|학교/學校|회사/公司|책/書|공책/筆記本|연필/鉛筆|가방/包包|옷/衣服|신발/鞋子|전화/電話|사진/照片');
const plan=M.schedule({start:M.START,daily,topik},'2027-01-01')[M.START];assert.equal(plan.daily.length,30);assert.equal(plan.topik.length,30);assert(plan.daily.every(a=>!plan.topik.some(b=>a[0]===b[0]&&a[1]===b[1])));
(async()=>{
 const M=ctx.BANAStoryModel,state=M.empty();storage.set('banaSyncOwner','qa');
 for(const track of ['daily','topik'])M.registerLocked(state,{day:ctx.Bana2027Season.START,source:track,rows:plan[track].map(([ko,zh])=>({ko,zh}))});
 const oldDay=ctx.Bana2027Season.START-1;state.answers={legacy:{[oldDay]:{ko:true,zh:true}}};const prior=JSON.stringify(state.answers);const snapshot=JSON.stringify(Object.values(state.batches[ctx.Bana2027Season.START]).flat().map(x=>({id:x.id,targets:x.targets,complete:x.complete,answered:x.answered})));assert(ctx.qa.write('qa',state));
 for(const track of ['daily','topik'])for(let n=0;n<5;n++){
 let prev=null;
 for(const phase of ['D1','D2','D3','D7']){
   const batch=ctx.qa.load('qa').batches[ctx.Bana2027Season.START][track][n],targets=ctx.qa.storyTargets(batch);
   try{
   const story=await ctx.qa.ensureStory('qa',{batch,phase},{onlyMissing:true,localOnly:true});
   assert.equal(story.phase,phase);assert(story.paragraphs.every(p=>p.plain&&p.zh));assert.equal(new Set(story.order).size,6);assert.equal(JSON.stringify(await ctx.qa.ensureStory('qa',{batch:ctx.qa.load('qa').batches[ctx.Bana2027Season.START][track][n],phase},{onlyMissing:true,localOnly:true})),JSON.stringify(story));console.log('PASS',track,n+1,phase,story.title,story.questions.length);
   assert(story.questions.every(q=>q.choices.length===4&&new Set(q.choices).size===4));
   assert.equal(new Set(story.questions.filter(q=>q.kind===(phase==='D3'?'blank':'context')).map(q=>q.id)).size,6);
   }catch(e){console.log('FAIL',track,n+1,phase,e.stack);process.exitCode=1;break;}
 }
 }
 const saved=ctx.qa.load('qa');assert.equal(JSON.stringify(saved.answers),prior);assert.equal(JSON.stringify(Object.values(saved.batches[ctx.Bana2027Season.START]).flat().map(x=>({id:x.id,targets:x.targets,complete:x.complete,answered:x.answered}))),snapshot);const batch=saved.batches[ctx.Bana2027Season.START].daily[0],changed=ctx.qa.storyTargets(batch);changed[0]={...changed[0],definition:'不符詞義'};assert.equal(ctx.qa.jan1Story1247(batch,changed,'D1',null),null);assert.equal(ctx.qa.jan1Story1247({...batch,first:batch.first+1},ctx.qa.storyTargets(batch),'D1',null),null);console.log('PASS original locked targets, scores, prior answer map; exact day/sense guard; cached stories preserved');
})().catch(e=>{console.error(e);process.exitCode=1})
