const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p));}
const s=fs.readFileSync(process.argv[2],'utf8'),storage=new Map(),ctx=vm.createContext({console,structuredClone,URL,AbortController,setTimeout,clearTimeout,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),get length(){return storage.size},key:i=>[...storage.keys()][i]},banaDailyMustCloud:{uid:()=> 'qa'},getOpenAiKey:()=>null,BanaDesktopWide:{active:()=>true}});ctx.window=ctx;ctx.addEventListener=()=>{};ctx.document={addEventListener:()=>{}};
vm.runInContext(scriptFor(s,'root.BANAStoryModel=Object.freeze'),ctx);
vm.runInContext(scriptFor(s,'root.BanaOfflineLockedStory=Object.freeze'),ctx);
vm.runInContext(scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={createReview,reviewLoad,reviewSave,reviewKey,visibleStoryRows1227,storyTemplate1227,authoredStory1228,reviewCanonical,naturalPack1228,storyRegenPlan1228};root.BanaIntegratedStories=Object.freeze'),ctx);

(async()=>{
 const scenes=JSON.parse(fs.readFileSync('qa/story-nine-1229/scenes.json','utf8'));
 const raw=scenes.map((p,i)=>{const rows=p.words.map(w=>({ko:w.ko==='운전기사'?'은전기가':w.ko,zh:w.zh[0]}));return {id:'actual-old-'+i,key:ctx.qa.reviewKey('daily',20810+i,rows),scope:'daily',day:20810+i,rows,createdAt:20810+i,story:{title:'例句串讀・舊',scene:'카페에서 만난 친구들',phase:'D1',paragraphs:[{plain:'친구들은 카페에서 만나서 각자의 일상을 이야기했어요.',zh:'舊故事'}],questions:[{kind:'comprehension',prompt:'어디에서?',choices:['카페','은행','학교'],answer:0,explanation:'咖啡店'}],order:rows.map((_,i)=>i)},answers:[0]};});
 ctx.qa.reviewSave('qa',raw);
 const plan=ctx.qa.storyRegenPlan1228('qa',[],20830);
 assert.equal(plan.jobs.length,9);
 for(const item of plan.jobs){const a=await ctx.qa.createReview('qa',item,item.rows,{localOnly:true,previousOverride:item.previous});assert(a.story.title.startsWith('生活故事・'));assert.equal(a.story.order.length,item.rows.length);assert(a.story.questions.every(q=>q.choices.length===4&&new Set(q.choices).size===4));console.log('PASS exact actual remaining group:',a.story.title);}
 const after=ctx.qa.reviewLoad('qa');
 assert.equal(after.length,18);assert.equal(JSON.stringify(after.slice(0,9)),JSON.stringify(raw));
 const retry=ctx.qa.storyRegenPlan1228('qa',[],20830);assert.equal(retry.jobs.length,0);assert.equal(retry.modern.length,9);
 console.log('PASS 9 actual remaining groups; originals and answers unchanged, retry skips all modern.');
})().catch(e=>{console.error(e);process.exit(1)});
