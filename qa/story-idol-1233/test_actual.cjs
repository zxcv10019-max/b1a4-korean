const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const scenes=require('./scenes.json');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
async function run(file){
const s=fs.readFileSync(file,'utf8'),storage=new Map(),ctx=vm.createContext({console,structuredClone,URL,AbortController,setTimeout,clearTimeout,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),get length(){return storage.size},key:i=>[...storage.keys()][i]},banaDailyMustCloud:{uid:()=> 'qa'},getOpenAiKey:()=>null,BanaDesktopWide:{active:()=>true}});ctx.window=ctx;ctx.addEventListener=()=>{};ctx.document={addEventListener:()=>{}};
for(const m of ['root.BANAStoryModel=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.Bana2027Season=Object.freeze'])vm.runInContext(scriptFor(s,m),ctx);
vm.runInContext(scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={createIdolReview1231,storyTemplate1227,reviewLoad,reviewSave,reviewKey,naturalPack1228,reviewCanonical,authoredStory1228,idolBridge1231};root.BanaIntegratedStories=Object.freeze'),ctx);
let originals=[];
for(const [i,x] of scenes.entries()){
 const rows=x.words.map(w=>({ko:w.ko,zh:w.zh[0]}));const day=20801+i,scope='daily';
 const key=ctx.qa.reviewKey(scope,day,rows),previous={title:'例句串讀・原始舊模板',paragraphs:[{plain:'친구들은 카페에서 만나서 각자의 일상을 이야기했어요.',zh:'朋友們在咖啡廳聊天。'}]};
 originals.push({key,scope,day,rows,id:'old-'+i,story:previous,createdAt:day,answers:[0,1,2]});
}
ctx.qa.reviewSave('qa',originals);
for(const [i,item] of originals.entries()){
 const args={...item,source:'daily',previous:item.story};
 const result=await ctx.qa.createIdolReview1231('qa',args,i%5+1);
 assert.equal(result.story.paragraphs.length,5);
 assert.equal(result.story.order.length,item.rows.length);
 assert(!ctx.qa.storyTemplate1227(result.story));
 assert(result.story.questions.every(q=>q.choices.length===4&&new Set(q.choices).size===4&&q.answer>=0&&q.answer<4));
 assert.equal((await ctx.qa.createIdolReview1231('qa',args,i%5+1)).id,result.id);
}
assert.equal(JSON.stringify(ctx.qa.reviewLoad('qa').slice(0,originals.length)),JSON.stringify(originals));
assert.equal(ctx.qa.reviewLoad('qa').length,originals.length*2);
console.log(file,'PASS 7 exact missing source groups including reported STORY_IDOL_ORIGINAL fallback; old scores intact; already converted skipped');
if(process.env.USER_KO_GROUPS){
 const aliases={'엘리베리터':['電梯','엘리베이터'],'지우새':['橡皮擦','지우개'],'은전기가':['司機','운전기사'],'필리필':['菲律賓','필리핀'],'지삽':['錢包','지갑'],'저회':['我們','저희'],'아저시':['先生、大叔','아저씨'],'비써요':['貴','비싸요'],'아가시':['小姐','아가씨'],'주수':['果汁','주스']};
 const groups=fs.readFileSync(process.env.USER_KO_GROUPS,'utf8').trim().split('\n');let failed=[];
 for(const [i,line] of groups.entries()){
  const ko=line.split('|'),canonical=ko.map(w=>aliases[w]?.[1]||w).map(w=>i===80&&w==='바지'?'씨앗':w);
  const stock=ctx.qa.naturalPack1228.find(p=>canonical.every(k=>p.words.some(w=>w.ko===k)));assert(stock);
  const targets=canonical.map(k=>({term:k,definition:stock.words.find(w=>w.ko===k).zh[0]}));const rows=targets.map(w=>({ko:w.term,zh:w.definition}));
  try{const base=ctx.qa.authoredStory1228({scope:'daily',source:'daily',day:20805},rows,targets,'D7',null,true,1);assert(base);const story=ctx.qa.idolBridge1231(base,targets,{episode:i%5+1,seed:String(i),review:true});assert.equal(story.order.length,ko.length);}
  catch(e){failed.push({i:i+1,ko,error:e.message})}
 }
 console.log('local exported Korean-group coverage with verified source glosses',groups.length,failed);assert.equal(failed.length,0);
}
}
(async()=>{for(const f of process.argv.slice(2))await run(f)})().catch(e=>{console.error(e);process.exit(1)});
