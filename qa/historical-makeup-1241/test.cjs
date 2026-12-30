'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto'),F=require('./fixture.cjs');
const j=x=>JSON.parse(JSON.stringify(x)),hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
const parts=['root.BANAStoryModel=Object.freeze','root.BanaStoryGenerator=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.Bana2027Season=Object.freeze','root.BanaSourceSpellingFix=Object.freeze'];
async function run(file){
 const s=fs.readFileSync(file,'utf8'),storage=new Map([['banaSyncOwner','qa'],['legacy',JSON.stringify({banks:239,words:5638,daily:[1,2],topik:[3,4],archive:['old']})]]),original=storage.get('legacy'),network=[];
 class FixedDate extends Date{static now(){return Date.parse('2026-12-30T04:00:00Z');}}
 const ctx=vm.createContext({console,structuredClone,URL,AbortController,setTimeout,clearTimeout,Date:FixedDate,fetch:(...x)=>{network.push(x);throw Error('network forbidden')},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),get length(){return storage.size},key:i=>[...storage.keys()][i]},uid:'qa',getOpenAiKey:()=>null,BanaDesktopWide:{active:()=>true}});ctx.window=ctx;ctx.addEventListener=()=>{};ctx.document={addEventListener:()=>{}};
 ctx.banaDailyMustCloud={uid:()=>ctx.uid};ctx.banaDailyWords={storyAssignedDays:date=>F.source.filter(x=>x.source==='daily'&&(!date||F.day(date)===x.day))};ctx.banaCourseP1Topik={storyAssignedDays:()=>F.source.filter(x=>x.source==='topik')};ctx.banaWordArchiveAccount1238={active:id=>id==='qa',readDay:async(id,d,src)=>{assert.equal(id,'qa');return F.archive.filter(x=>x.day===d&&x.source===src);}};
 for(const n of parts)vm.runInContext(scriptFor(s,n),ctx);
 vm.runInContext(scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa1241={historicalRead1241,historicalResolve1241,historicalPlan1241,historicalOwner1241,createIdolReview1231,createReview,reviewLoad,reviewSave,reviewKey,historyEntries,naturalPack1228,storage,load,reviewCanonical,displayKo,idolIs1231,storyTemplate1227};root.BanaIntegratedStories=Object.freeze'),ctx);
 const a=ctx.qa1241;
 function valid(story,count){assert(story);assert(story.paragraphs.length>=3&&story.paragraphs.length<=5);assert.equal(story.order.length,count);assert(!a.storyTemplate1227(story));for(const q of story.questions){assert(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.choices.length&&new Set(q.choices).size===q.choices.length);}assert.equal(new Set(story.paragraphs.flatMap(p=>p.marks||[]).map(m=>m.id)).size,count);}
 let data=await a.historicalRead1241('qa','daily',F.D21);assert.equal(data.conflicts.length,0);assert.equal(data.accepted[0].rows.length,40);assert.deepEqual(j(data.accepted[0].rows),F.daily40);
 let plan=a.historicalPlan1241('qa','daily',F.D21,data);assert.deepEqual(j(plan.jobs.map(x=>x.rows.length)),[6,6,6,6,6,6,4]);
 const savedBefore=JSON.stringify(a.reviewLoad('qa')),legacyBefore=hash(a.load('qa'));
 // Every verified source group receives an actual historical idol story and exact answer options.
 const actual=[];
 for(const item of plan.jobs){const result=await a.createIdolReview1231('qa',item,item.episode,{historicalMakeup:true});valid(result.story,item.rows.length);assert(result.bulk);assert(a.idolIs1231(result.story));assert.equal(result.day,F.D21);assert.deepEqual(j(result.rows),j(item.rows));actual.push(result);}
 assert.equal(a.historicalPlan1241('qa','daily',F.D21,data).jobs.length,0);
 // Covered groups are retained byte-for-byte; retry does not append another copy.
 const before=JSON.stringify(a.reviewLoad('qa'));await a.createIdolReview1231('qa',plan.jobs[0],1,{historicalMakeup:true});assert.equal(JSON.stringify(a.reviewLoad('qa')),before);
 for(const [d,source,n] of [[F.D25,'daily',5],[F.D25,'topik',3],[F.D28,'daily',1],[F.D28,'topik',2]]){
  const found=await a.historicalRead1241('qa',source,d),p=a.historicalPlan1241('qa',source,d,found);assert.equal(p.jobs.length,1);assert.equal(p.jobs[0].rows.length,n);
  const x=await a.createIdolReview1231('qa',p.jobs[0],1,{historicalMakeup:true});valid(x.story,n);assert.equal(x.day,d);assert.deepEqual(j(x.rows),j(p.jobs[0].rows));assert.equal(a.historicalPlan1241('qa',source,d,found).jobs.length,0);
 }
 // Explicit 12/29 report groups (1–6, partials, old spellings). Actual source pack and validator, not mocks.
 for(const [i,rows] of F.groups.entries()){
  const scope='daily',d=F.D21-i-10,item={scope,source:scope,day:d,rows,key:a.reviewKey(scope,d,rows),episode:1};
  const x=await a.createIdolReview1231('qa',item,1,{historicalMakeup:true});valid(x.story,rows.length);assert.deepEqual(j(x.rows),rows);
 }
 let all=0;
 for(const [i,p] of a.naturalPack1228.entries()){
  const rows=p.words.map(x=>({ko:x.ko,zh:x.zh[0]})),scope=i%2?'daily':'topik',d=20660+i,item={scope,source:scope,day:d,rows,key:a.reviewKey(scope,d,rows),episode:i%5+1};
  const x=await a.createIdolReview1231('qa',item,item.episode,{historicalMakeup:true});valid(x.story,rows.length);assert(a.idolIs1231(x.story));all++;
 }
 // Same day/scope contradictions and owner changes never choose arbitrary words.
 const conflict=a.historicalResolve1241([F.rec('daily',F.D25,F.groups[0]),F.rec('daily',F.D25,F.groups[1])],'daily',F.D25);assert.equal(conflict.accepted.length,0);assert.deepEqual(j(conflict.conflicts),['daily']);
 const bad=a.historicalResolve1241([F.rec('daily',F.D25,F.groups[0]),{...F.rec('daily',F.D25,[]),error:'STORY_DAILY_RECEIPT_MISSING'}],'daily',F.D25);assert.equal(bad.accepted.length,1);
 const wrong=a.historicalResolve1241([F.rec('daily',F.D21,F.groups[0]),F.rec('topik',F.D25,F.groups[0])],'daily',F.D25);assert.equal(wrong.accepted.length,0);
 ctx.uid='other';assert.equal(a.historicalOwner1241('qa'),false);await assert.rejects(()=>a.historicalRead1241('qa','daily',F.D21));
 assert.equal(storage.get('legacy'),original);assert.equal(hash(a.load('qa')),legacyBefore);assert.equal(network.length,0);
 console.log(file,'PASS 2026 selected-date archive+source exact 40/5/3/1/2, 12/29 reported exact groups '+F.groups.length+', authored '+all+', 1–6 target coverage, old spelling source rows, original locked state/239/5638/old responses unchanged, no network writes');
}
(async()=>{for(const f of process.argv.slice(2))await run(f)})().catch(e=>{console.error(e);process.exit(1)});
