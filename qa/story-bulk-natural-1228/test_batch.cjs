const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p));}
const s=fs.readFileSync(process.argv[2],'utf8'),storage=new Map(),ctx=vm.createContext({console,structuredClone,URL,AbortController,setTimeout,clearTimeout,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),get length(){return storage.size},key:i=>[...storage.keys()][i]},banaDailyMustCloud:{uid:()=> 'qa'},getOpenAiKey:()=>null,BanaDesktopWide:{active:()=>true}});ctx.window=ctx;ctx.addEventListener=()=>{};ctx.document={addEventListener:()=>{}};
vm.runInContext(scriptFor(s,'root.BANAStoryModel=Object.freeze'),ctx);
vm.runInContext(scriptFor(s,'root.BanaOfflineLockedStory=Object.freeze'),ctx);
vm.runInContext(scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={createReview,reviewLoad,reviewSave,reviewKey,visibleStoryRows1227,storyTemplate1227,authoredStory1228,reviewCanonical,naturalPack1228,storyRegenPlan1228};root.BanaIntegratedStories=Object.freeze'),ctx);
let ok=0,fail=[];for(const [i,p] of ctx.qa.naturalPack1228.entries()){
 let targets=p.words.map(w=>({term:w.ko,definition:w.zh[0]})),rows=targets.map(w=>({ko:w.term,zh:w.definition}));try{
 const a=ctx.qa.authoredStory1228({source:'daily',scope:'daily',day:20815},rows,targets,'D7',null,true,1);
 assert(a&&a.questions.every(q=>q.choices.length===4&&new Set(q.choices).size===4));assert(a.order.length===targets.length);
 ok++;
 }catch(e){fail.push({i,title:p.title,terms:targets.map(x=>x.term),err:e.message});}
}console.log(JSON.stringify({ok,failed:fail.length,fail},null,2));if(fail.length)process.exit(1);

(async()=>{
 const raw=[];
 for(let i=0;i<225;i++){
   const p=ctx.qa.naturalPack1228[i%ctx.qa.naturalPack1228.length],scope=i%2?'daily':'topik',day=20700+Math.floor(i/8);
   const rows=p.words.map(w=>({ko:w.ko,zh:w.zh.at(-1)}));
   raw.push({id:'old-'+i,key:ctx.qa.reviewKey(scope,day,rows),scope,day,rows,createdAt:day,story:{title:'例句串讀・舊',scene:'카페에서 만난 친구들',phase:'D1',paragraphs:[{plain:'친구들은 카페에서 만나서 각자의 일상을 이야기했어요.',zh:'舊故事'}],questions:[{kind:'comprehension',prompt:'어디에서?',choices:['카페','은행','학교'],answer:0,explanation:'咖啡店'}],order:rows.map((_,i)=>i)},answers:[0]});
 }
 const unknown={...raw[0],id:'unknown',day:20799,rows:[{ko:'가방',zh:'完全不同且未核對的詞義'}]};unknown.key=ctx.qa.reviewKey(unknown.scope,unknown.day,unknown.rows);
 ctx.qa.reviewSave('qa',[...raw,unknown]);const plan=ctx.qa.storyRegenPlan1228('qa',[],20815);
 assert.equal(plan.jobs.length,226);
 let pass=0,errors=0;for(const item of plan.jobs){try{const a=await ctx.qa.createReview('qa',item,item.rows,{localOnly:true,previousOverride:item.previous});assert(a.story.title.startsWith('生活故事・'));pass++;}catch(e){if(item.rows[0].zh!=='完全不同且未核對的詞義')throw e;errors++;}}
 const after=ctx.qa.reviewLoad('qa');assert.equal(pass,225);assert.equal(errors,1);assert.equal(after.length,451);
 assert.equal(JSON.stringify(after.slice(0,226)),JSON.stringify([...raw,unknown]));
 const hs=after.map(x=>({...x,reviewId:x.id}));assert.equal(ctx.qa.visibleStoryRows1227(hs).length,226);
 console.log('PASS 225 known older entries regenerated, 1 unknown fails safely, every original answer byte-identical, latest view only');
})().catch(e=>{console.error(e);process.exit(1)});
