'use strict';
const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('assert/strict');
const to=x=>JSON.parse(JSON.stringify(x));
function scriptFor(s,n){const p=s.indexOf(n),i=s.lastIndexOf('<script',p);assert(p>=0,n);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p));}
const parts=['root.BanaWordArchive1238=Object.freeze','root.BanaStoryLibrary=Object.freeze','root.BANAStoryModel=Object.freeze','root.BanaStoryGenerator=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.Bana2027Season=Object.freeze','root.BanaSourceSpellingFix=Object.freeze'];
async function run(file){
 const s=fs.readFileSync(file,'utf8'),storage=new Map([['banaSyncOwner','qa'],['legacyFixture',JSON.stringify({banks:239,words:5638,answers:[9]})]]),legacyFixture=storage.get('legacyFixture'),network=[];
 class FixedDate extends Date{static now(){return Date.parse('2026-12-31T04:00:00Z');}}
 const ctx=vm.createContext({console,structuredClone,TextEncoder,TextDecoder,crypto:crypto.webcrypto,URL,AbortController,setTimeout,clearTimeout,Date:FixedDate,fetch:(...x)=>{network.push(x);throw Error('network forbidden');},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),get length(){return storage.size},key:i=>[...storage.keys()][i]},uid:'qa',getOpenAiKey:()=>null,BanaDesktopWide:{active:()=>true}});
 ctx.window=ctx;ctx.addEventListener=()=>{};ctx.document={addEventListener:()=>{}};ctx.banaDailyMustCloud={uid:()=>ctx.uid};
 for(const n of parts)vm.runInContext(scriptFor(s,n),ctx);
 vm.runInContext(scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={historicalSource1242,historicalPlan1241,historicalGenerate1242,historicalBulkGenerate1242,reviewLoad,reviewSave,reviewKey,historyEntries,storage,load,bulkGroups,bulkCollect};root.BanaIntegratedStories=Object.freeze'),ctx);
 const a=ctx.qa,rt=x=>vm.runInContext('JSON.parse('+JSON.stringify(JSON.stringify(x))+')',ctx),from=x=>x.split('|').map(v=>{const i=v.indexOf(':');return{ko:v.slice(0,i),zh:v.slice(i+1)};});
 // Artificial grouping made from stock public sample words only; no account records or personal dates.
 const groups=[from('가족:家人|부모님:父母|아버지:父親|어머니:母親|형:哥哥（男性稱呼）|오빠:哥哥（女性稱呼）'),from('과일:水果|사과:蘋果|바나나:香蕉|고기:肉|생선:魚（食材）|야채:蔬菜')];
 const d=20800,now=20818,r=rt({source:'daily',scope:'daily',day:d,rows:groups.flat()});
 const legacy=[groups[0].slice(0,3).concat(groups[1].slice(0,3)),groups[0].slice(3).concat(groups[1].slice(3))];
 const key=a.storage('qa|makeup|daily|'+d),old={v:1,weeks:{},answers:{},reading:{},batches:{[now]:{daily:legacy.map((targets,i)=>({id:now+':daily:locked:'+i,targets,first:now,source:'daily',stories:{},complete:{},answered:{}}))}}};
 const before=JSON.stringify(old);storage.set(key,before);
 assert(legacy.some(g=>!a.historicalSource1242('qa',rt({...r,rows:g}))));
 const data=rt({accepted:[r],conflicts:[],warnings:[]});
 const plan=a.historicalPlan1241('qa','daily',d,data),bulk=a.bulkCollect('qa',[r],d);
 assert.deepEqual(to(plan.jobs.map(j=>j.rows)),groups);assert.deepEqual(to(bulk.jobs.map(j=>j.rows)),groups);
 const first=[];for(const j of plan.jobs){
  const x=await a.historicalGenerate1242('qa',j);assert(x.attempt?.story);first.push(x.attempt.id);
  assert.equal(new Set(x.attempt.story.paragraphs.flatMap(p=>p.marks||[]).map(m=>m.id)).size,j.rows.length);
  assert(x.attempt.story.questions.every(q=>q.choices.length===4&&new Set(q.choices).size===4));
 }
 assert.equal(storage.get(key),before);a.reviewSave('qa',rt([]));
 const second=[];for(const j of bulk.jobs){const x=await a.historicalBulkGenerate1242('qa',j);assert(x.attempt?.story);second.push(x.attempt.id);}
 assert.deepEqual(first,second);assert.equal(storage.get(key),before);
 // Existing answer is immutable; only previously uncovered targets get new supplemental reading.
 const subset=groups[1].slice(-1),item=rt({...r,rows:subset});item.key=a.reviewKey(item.scope,item.day,item.rows);
 const x=await a.historicalGenerate1242('qa',item),saved=to({...x.attempt,answers:x.attempt.story.questions.map(q=>q.answer)});
 a.reviewSave('qa',rt([saved]));
 const partial=a.historicalPlan1241('qa','daily',d,data),bulkPartial=a.bulkCollect('qa',[r],d),left=to(r.rows.filter(w=>w.ko!==subset[0].ko)).map(w=>w.ko).sort();
 for(const p of [partial,bulkPartial])assert.deepEqual(to(p.jobs.flatMap(j=>j.rows.map(w=>w.ko)).sort()),left);
 for(const j of partial.jobs)await a.historicalGenerate1242('qa',j);
 assert.deepEqual(to(a.reviewLoad('qa')[0]),saved);assert.equal(storage.get(key),before);
 // No generation behind conflict, and an unknown term remains explicit without fabricated examples.
 const conflict=rt({accepted:[],conflicts:['daily'],warnings:[]});assert.equal(a.historicalPlan1241('qa','daily',d,conflict).jobs.length,0);
 assert.equal(a.bulkCollect('qa',[],d,[{scope:'daily',day:d,code:'STORY_HISTORICAL_DECK_CONFLICT'}]).jobs.length,0);
 const unknown=rt({...r,rows:[{ko:'쀍',zh:'未知造詞'}]});unknown.key=a.reviewKey(unknown.scope,unknown.day,unknown.rows);
 await assert.rejects(()=>a.historicalGenerate1242('qa',unknown),e=>e.code==='STORY_HISTORICAL_CONTEXT_UNAVAILABLE');
 assert.equal(storage.get(key),before);assert.equal(storage.get('legacyFixture'),legacyFixture);assert.equal(network.length,0);
 const storyScript=scriptFor(s,'root.BanaIntegratedStories=Object.freeze');assert(storyScript.includes('if(historicalDate1241(d))return historicalMakeup1241(source,trigger,d);'));assert(storyScript.includes('if(historicalDate1241(calendarDate))return historicalMakeup1241(source,trigger,calendarDate);'));
 console.log(file,'PASS verified old date reconstruction, batch and answer immutability, same bulk identities, conflict and unknown context, no network, legacy route guards');
}
(async()=>{for(const f of process.argv.slice(2))await run(f);})().catch(e=>{console.error(e);process.exit(1);});
