const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
async function run(file){
const s=fs.readFileSync(file,'utf8'),storage=new Map(),ctx=vm.createContext({console,structuredClone,URL,AbortController,setTimeout,clearTimeout,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),get length(){return storage.size},key:i=>[...storage.keys()][i]},banaDailyMustCloud:{uid:()=> 'qa'},getOpenAiKey:()=>null,BanaDesktopWide:{active:()=>true}});ctx.window=ctx;ctx.addEventListener=()=>{};ctx.document={addEventListener:()=>{}};
for(const m of ['root.BANAStoryModel=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.Bana2027Season=Object.freeze'])vm.runInContext(scriptFor(s,m),ctx);
vm.runInContext(scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={idolBridge1231,idolIs1231,idolReady1231,idolEligible1231,idolArt1231,createIdolReview1231,storyRegenPlan1228,authoredStory1228,naturalPack1228,reviewLoad,reviewSave,reviewKey,visibleStoryRows1227,storyGrammarIndex1230,storyTemplate1227};root.BanaIntegratedStories=Object.freeze'),ctx);
assert(ctx.qa.idolArt1231.startsWith('data:image/webp;base64,UklGR'));
let raw=[],pass=0,fail=[];
for(const [i,p] of ctx.qa.naturalPack1228.entries()){
 const scope=i%2?'daily':'topik',day=20700+Math.floor(i/8),targets=p.words.map(w=>({term:w.ko,definition:w.zh[0]})),rows=targets.map(w=>({ko:w.term,zh:w.definition}));
 try{const base=ctx.qa.authoredStory1228({source:scope,scope,day},rows,targets,'D7',null,true,1);
 assert(base&&base.paragraphs.length===3);
 const adapted=ctx.qa.idolBridge1231(base,targets,{episode:i%5+1,seed:String(i),review:true});
 assert.equal(adapted.paragraphs.length,5);assert.equal(adapted.order.length,targets.length);
 assert(adapted.paragraphs.some(p=>/공연|콘서트|팬미팅|무대/u.test(p.plain)));
 assert(!ctx.qa.storyTemplate1227(adapted));assert(adapted.questions.every(q=>new Set(q.choices).size===q.choices.length));
 assert.equal(JSON.stringify(base.questions),JSON.stringify(adapted.questions));
 const id='old-'+i,key=ctx.qa.reviewKey(scope,day,rows);
 raw.push({id,key,scope,day,rows,createdAt:day,story:base,answers:base.questions.map(q=>q.answer)});pass++;
 }catch(e){fail.push({i,title:p.title,error:e.message});}
}
console.log(file,'known sources converted',pass,'of',ctx.qa.naturalPack1228.length,JSON.stringify(fail));assert.equal(fail.length,0);
ctx.qa.reviewSave('qa',raw);let plan=ctx.qa.storyRegenPlan1228('qa',[],20815,{idol:true});assert.equal(plan.jobs.length,raw.length);
for(const item of plan.jobs)await ctx.qa.createIdolReview1231('qa',item,item.episode);
const after=ctx.qa.reviewLoad('qa');assert.equal(JSON.stringify(after.slice(0,raw.length)),JSON.stringify(raw));assert.equal(after.length,raw.length*2);
plan=ctx.qa.storyRegenPlan1228('qa',[],20815,{idol:true});assert.equal(plan.jobs.length,0);assert.equal(plan.modern.length,raw.length);
const S=ctx.Bana2027Season,first=S.day('2027-01-04'),slots=Array.from({length:5},(_,i)=>({id:first+':daily:locked:'+i,first,source:'daily',complete:{},stories:{},targets:[{id:'x'+i}]}));const state={batches:{[first]:{daily:slots}}};let jobs=slots.map(batch=>({batch,phase:'D1'}));assert.equal(ctx.qa.idolEligible1231(jobs,state).length,1);slots[0].complete.D1=first;jobs=jobs.slice(1);assert.equal(ctx.qa.idolEligible1231(jobs,state)[0].batch.id,slots[1].id);assert.equal(ctx.qa.idolEligible1231(jobs,state).length,1);console.log(file,'PASS: original scores byte-identical; all old groups converted and skipped on retry; next episode waits for D1 pass');
}
(async()=>{for(const f of process.argv.slice(2))await run(f)})().catch(e=>{console.error(e);process.exit(1)});
