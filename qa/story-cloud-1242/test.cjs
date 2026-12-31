'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto'),F=require('../historical-makeup-1241/fixture.cjs');
const j=x=>JSON.parse(JSON.stringify(x)),hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
const parts=['root.BanaWordArchive1238=Object.freeze','root.BanaStoryLibrary=Object.freeze','root.BANAStoryModel=Object.freeze','root.BanaStoryGenerator=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.Bana2027Season=Object.freeze','root.BanaSourceSpellingFix=Object.freeze'];
async function run(file){
 const s=fs.readFileSync(file,'utf8'),storage=new Map([['banaSyncOwner','qa'],['legacy',JSON.stringify({banks:239,words:5638,daily:[1,2],topik:[3,4],archive:['old']})]]),original=storage.get('legacy'),network=[];
 class FixedDate extends Date{static now(){return Date.parse('2026-12-30T04:00:00Z');}}
 const ctx=vm.createContext({console,structuredClone,TextEncoder,TextDecoder,crypto:crypto.webcrypto,URL,AbortController,setTimeout,clearTimeout,Date:FixedDate,fetch:(...x)=>{network.push(x);throw Error('network forbidden')},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),get length(){return storage.size},key:i=>[...storage.keys()][i]},uid:'qa',getOpenAiKey:()=>null,BanaDesktopWide:{active:()=>true}});ctx.window=ctx;ctx.addEventListener=()=>{};ctx.document={addEventListener:()=>{}};
 ctx.banaDailyMustCloud={uid:()=>ctx.uid};ctx.banaDailyWords={storyAssignedDays:date=>F.source.filter(x=>x.source==='daily'&&(!date||F.day(date)===x.day))};ctx.banaCourseP1Topik={storyAssignedDays:()=>F.source.filter(x=>x.source==='topik')};ctx.banaWordArchiveAccount1238={active:id=>id==='qa',readDay:async(id,d,src)=>{assert.equal(id,'qa');return F.archive.filter(x=>x.day===d&&x.source===src);}};
 for(const n of parts)vm.runInContext(scriptFor(s,n),ctx);
 vm.runInContext(scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa1241={bulkSources,bulkCollect,bulkGenerateItem,historicalCloudContext1242,historicalArchiveGroups1242,historicalSource1242,historicalGenerate1242,historicalReadLibrary1242,historicalSaved1242,syncLibrary,historicalRead1241,historicalResolve1241,historicalPlan1241,historicalOwner1241,createIdolReview1231,createReview,reviewLoad,reviewSave,reviewKey,historyEntries,naturalPack1228,storage,load,reviewCanonical,displayKo,idolIs1231,storyTemplate1227};root.BanaIntegratedStories=Object.freeze'),ctx);
 const a=ctx.qa1241;
 function valid(story,count){assert(story);assert(story.paragraphs.length>=3&&story.paragraphs.length<=5);assert.equal(story.order.length,count);assert(!a.storyTemplate1227(story));for(const q of story.questions){assert(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.choices.length&&new Set(q.choices).size===q.choices.length);}assert.equal(new Set(story.paragraphs.flatMap(p=>p.marks||[]).map(m=>m.id)).size,count);}

 const rows=x=>x.split('|').map(v=>{const i=v.indexOf(':');return {ko:v.slice(0,i),zh:v.slice(i+1)};});
 // Only 12/28 day+track from the user's dated 12/28 diagnostic are exact date evidence; 12/21 and 12/25 are isolated archived decks using known user-supplied vocab groups.
 const exact28=[rows('날:日|무슨 날:什麼日子|어버이날:父母節|한글날:韓文日|크리스마스:聖誕節'),rows('추석:中秋節|양력:國曆|음력:農曆'),rows('시험:考試|졸업식:畢業典禮|약속:約會|동창회:同學會|수업:上課')];
 const dates=[[F.D21,'daily',F.daily40],[F.D25,'daily',F.groups[8]],[F.D25,'topik',F.groups[5]],[F.D28,'daily',exact28.flat()]];
 let archive=vm.runInContext('BanaStoryLibrary.empty()',ctx),writes=0;
 const snapshot=()=>({exists:true,metadata:{fromCache:false,hasPendingWrites:false},data:()=>({_banaStoryLibraryV1:archive})});
 const adapter=ctx.BanaStoryLibrary.transport({uidNow:()=>ctx.uid,refFor:()=>({get:async()=>snapshot()}),transaction:async fn=>fn({get:async()=>snapshot(),set:(_ref,value,options)=>{assert.deepEqual(j(options),{mergeFields:['_banaStoryLibraryV1']});writes++;archive=value._banaStoryLibraryV1;}}),storage:ctx.localStorage,writeAllowed:async()=>true});
 ctx.banaStoryLibraryAccount=adapter;
 const localItem=x=>vm.runInContext('JSON.parse('+JSON.stringify(JSON.stringify(x))+')',ctx);
 const fixtureList=dates.map(([d,src,rs])=>F.rec(src,d,rs));
 const collected=await ctx.BanaWordArchive1238.collect(localItem([...fixtureList,F.rec('daily',F.D30,F.groups[0])]),F.D30);
 let archiveReads=0;
 ctx.banaWordArchiveAccount1238=ctx.BanaWordArchive1238.transport({uidNow:()=>ctx.uid,refs:()=>({get:async()=>{archiveReads++;return {exists:true,metadata:{fromCache:false,hasPendingWrites:false},data:()=>collected.fields};}}),transaction:async()=>{throw Error('word archive writes forbidden')},storage:ctx.localStorage,cloudRows:async()=>[],writeAllowed:async()=>false,now:()=>F.D30});
 const oldDecks=await ctx.banaWordArchiveAccount1238.readHistorical('qa',F.D30);
 assert.equal(oldDecks.length,4);assert(oldDecks.every(r=>r.day<F.D30));
 ctx.banaDailyWords.storyAssignedDays=()=>[];ctx.banaCourseP1Topik.storyAssignedDays=()=>[];
 const originalLegacy=hash(a.load('qa'));let n=0;
 const bulk=await a.bulkSources('qa',F.D30);assert.equal(bulk.records.length,4);assert.equal(bulk.errors.length,0);assert(archiveReads>0);
 const bulkPlan=a.bulkCollect('qa',bulk.records,F.D30);const bulkItem=bulkPlan.jobs.find(x=>x.scope==='topik'&&x.day===F.D25);assert(bulkItem);
 const b=await a.bulkGenerateItem('qa',localItem(bulkItem));assert(b.attempt);valid(b.story,3);assert.equal(b.attempt.day,F.D25);assert.equal(b.attempt.scope,'topik');n++;
 let providerCalls=0;ctx.getOpenAiKey=()=>{providerCalls++;return 'configured-fixture-provider';};
 const unknown=localItem({kind:'supplement',scope:'daily',source:'daily',day:F.D25,rows:rows('쀍:看不懂的假詞')});
 unknown.key=a.reviewKey(unknown.scope,unknown.day,unknown.rows);
 await assert.rejects(()=>a.bulkGenerateItem('qa',unknown),e=>e.code==='STORY_HISTORICAL_CONTEXT_UNAVAILABLE');assert.equal(providerCalls,0);
 ctx.getOpenAiKey=()=>null;
 console.log(file,'PASS historical one-click route cloud-only archived dated source; 12/25 TOPIK three input rows; no current-day or word writes and no external provider invocation');
 for(const [d,source,words] of dates){
   let data=await a.historicalRead1241('qa',source,d),plan=a.historicalPlan1241('qa',source,d,data);
   assert.equal(plan.conflicts.length,0);if(d===F.D25&&source==='topik'){assert.equal(plan.jobs.length,0);continue;}assert(plan.jobs.length);
   const cover=plan.jobs.flatMap(x=>x.rows);assert.equal(cover.length,words.length);
   for(const x of plan.jobs){
    const item=localItem(x);const result=await a.historicalGenerate1242('qa',item);assert(result.attempt);
    valid(result.attempt.story,item.rows.length);assert.deepEqual(j(result.attempt.rows),j(item.rows));assert.equal(result.attempt.day,d);
    n++;
   }
   console.log(file,new Date(d*86400000).toISOString().slice(0,10),source,'PASS',plan.jobs.length,'natural source supplement groups,',words.length,'exact input word rows');
 }
 // Persist only isolated account story archive via actual transport; simulate fresh device by removing its supplemental local records.
 const pre=a.historyEntries('qa','daily');const isolatedReview=JSON.stringify(a.reviewLoad('qa'));await a.syncLibrary('qa');assert(writes>0);
 const frozen=JSON.stringify(archive);a.reviewSave('qa',vm.runInContext('[]',ctx));
 await a.historicalReadLibrary1242('qa');
 const restored=a.historyEntries('qa','daily').filter(r=>r.cloudVerified);
 assert(restored.length>=pre.length);assert.equal(JSON.stringify(archive),frozen);
 for(const r of pre){assert(restored.some(x=>x.day===r.day&&x.scope===r.scope&&ctx.BanaStoryLibrary.canonical(x.story)===ctx.BanaStoryLibrary.canonical(r.story)));}
 const one=pre[0],item=localItem({scope:one.scope,source:'daily',day:one.day,rows:one.rows,key:a.reviewKey(one.scope,one.day,one.rows),episode:1});
 const cloudCopy=a.historicalCloudContext1242('qa',item,item.rows);assert(cloudCopy,'Cloud verified source paragraphs should be reusable for same exact target pairs');valid(cloudCopy,item.rows.length);
 const reopened=await a.historicalGenerate1242('qa',item);assert(reopened.row?.cloudVerified);assert.deepEqual(j(reopened.row.story),j(one.story));assert.equal(JSON.stringify(archive),frozen);
 assert.equal(storage.get('legacy'),original);assert.equal(hash(a.load('qa')),originalLegacy);assert.equal(network.length,0);
 // Existing six-target public bulk QA group remains one coherent story (not a fragment collage).
 const coherent6=localItem({scope:'topik',source:'topik',day:F.D25,rows:rows('물:水|먹다:吃|마시다:喝|도서관:圖書館|시장:市場|공부하다:學習'),episode:1});
 assert.equal(a.historicalArchiveGroups1242('qa',coherent6).length,1);valid(a.historicalSource1242('qa',coherent6),6);
 // Explicit test that flat archive rows retain original order, without creating extra learning records.
 const mixed=localItem({scope:'daily',source:'daily',day:F.D28,rows:[F.groups[0][0],F.groups[2][0],F.groups[3][0],F.groups[12][2],F.groups[15][2],F.groups[18][2]],episode:1});
 const split=a.historicalArchiveGroups1242('qa',mixed);
 assert.deepEqual(j(split.flat()),j(mixed.rows));
 ctx.uid='other';await assert.rejects(()=>a.historicalRead1241('qa','daily',F.D21));assert.equal(JSON.stringify(archive),frozen);
 console.log(file,'PASS cloud readback on fresh simulated device, content and receipts immutable, original 239/5638 untouched;',n,'groups; flat historical source ordering unchanged');
}
(async()=>{for(const f of process.argv.slice(2))await run(f)})().catch(e=>{console.error(e);process.exit(1)});
