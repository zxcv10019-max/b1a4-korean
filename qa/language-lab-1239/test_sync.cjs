const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),crypto=require('node:crypto');
const H=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function script(s,id){const i=s.indexOf('<script id="'+id+'">');assert(i>=0,id);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',i));}
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};}
(async()=>{
 for(const f of process.argv.slice(2)){
 const s=fs.readFileSync(f,'utf8');
 vm.runInThisContext(script(s,'bana-language-lab-1239-data'));
 vm.runInThisContext(script(s,'bana-language-lab-1239-sync'));
 const A=globalThis.BanaLanguageLabSync1239,fields=A.types.map(A.field);
 const prior={folders:Array.from({length:239},(_,id)=>({id,words:id<141?24:23})),wordCount:5638,oldScores:{daily:[30],topik:[24]},_banaWordArchiveV1_2026_12:{immutable:1},_banaDailyMustProgressV1:{a:1},_banaTopikWordHistoryV1:{b:2}};
 const signature=H(prior);let doc=structuredClone(prior),writes=0,allow=false,owner='owner1',cached=false,guardFlip=false,staleReceipt=false;
 const snap=()=>({exists:true,metadata:{fromCache:cached,hasPendingWrites:false},isCurrent:()=>true,data:()=>structuredClone(doc)});
 function device(){
  const storage=memory();storage.setItem('banaSyncOwner','owner1');
  const transport=A.transport({uidNow:()=>owner,storage,refs:()=>({get:async()=>snap()}),writeAllowed:async()=>allow,
   transaction:async(fn,guard)=>{
    let p;const result=await fn({get:async()=>snap(),set:(_ref,patch,opt)=>{assert.deepEqual(Object.keys(patch).sort(),opt.mergeFields.slice().sort());assert(Object.keys(patch).every(k=>fields.includes(k)));p=patch;}});
    if(p){if(guardFlip)allow=false;await guard();writes++;if(!staleReceipt)doc={...doc,...structuredClone(p)};}
    return result;
   }});
  return {storage,transport};
 }
 const a=device(),b=device(),user='owner1',k='uid:owner1';
 const idA='r_'+'a'.repeat(32),idB='r_'+'b'.repeat(32);
 const srcD='s_d_'+'1'.repeat(64)+'-1',srcB='s_b_'+'2'.repeat(64),srcV='s_v_'+'3'.repeat(64)+'-0',srcP='s_p_'+'4'.repeat(64);
 A.localRecord(k,'dialogue',srcD,true,a.storage,()=>idA);A.localRecord(k,'blocks',srcB,false,a.storage,()=>idA);
 assert.throws(()=>A.localRecord(k,'verbs',srcD,true,a.storage,()=>idA),/format/);
 A.localRecord(k,'dialogue','d-cafe-1',false,a.storage,()=>idA);
 A.localRecord(k,'dialogue','d-cafe-1',true,a.storage,()=>idA);
 A.localRecord(k,'dialogue','d-cafe-arrange',true,a.storage,()=>idA);
 A.localRecord(k,'blocks','b1',true,a.storage,()=>idA);
 let aState=A.localRead(k,a.storage);
 const pending=await a.transport.sync(user,aState);assert(pending.pending&&!pending.cloudWrite);assert.equal(writes,0);assert.equal(H(doc),signature);
 allow=true;const first=await a.transport.sync(user,aState);assert(first.cloudWrite&&!first.pending);assert.equal(writes,1);
 assert.deepEqual(Object.keys(doc).filter(k=>fields.includes(k)).sort(),[A.field('dialogue'),A.field('blocks')].sort());
 for(const k of Object.keys(prior))assert.deepEqual(doc[k],prior[k]);
 const again=await a.transport.sync(user,aState);assert.equal(writes,1);assert(!again.pending);
 let pulled=await b.transport.sync(user,A.localRead(k,b.storage));assert(!pulled.pending);assert.equal(writes,1);
 A.localWrite(k,A.combine(A.localRead(k,b.storage),pulled.fields),b.storage);
 // Another device does same question and independent verbs/particles. Counts union without doubling replay.
 A.localRecord(k,'dialogue',srcD,true,b.storage,()=>idB);A.localRecord(k,'verbs',srcV,true,b.storage,()=>idB);A.localRecord(k,'particles',srcP,true,b.storage,()=>idB);
 A.localRecord(k,'dialogue','d-cafe-1',true,b.storage,()=>idB);A.localRecord(k,'verbs','v1-0',true,b.storage,()=>idB);A.localRecord(k,'particles','p1',false,b.storage,()=>idB);
 // First device works while second syncs, then both merge all fields idempotently.
 A.localRecord(k,'blocks','b2',false,a.storage,()=>idA);
 const second=await b.transport.sync(user,A.localRead(k,b.storage));assert(second.cloudWrite);assert.equal(writes,2);
 const third=await a.transport.sync(user,A.localRead(k,a.storage));assert(third.cloudWrite);assert.equal(writes,3);
 A.localWrite(k,third.fields,a.storage);const roundtrip=await b.transport.sync(user,A.localRead(k,b.storage));assert.equal(writes,3);assert(!roundtrip.pending);
 const combined=A.aggregate(roundtrip.fields);
 assert.deepEqual(combined.dialogue['d-cafe-1'],{attempts:3,correct:2});assert.deepEqual(combined.dialogue['d-cafe-arrange'],{attempts:1,correct:1});
 assert.deepEqual(combined.blocks.b1,{attempts:1,correct:1});assert.deepEqual(combined.blocks.b2,{attempts:1,correct:0});
 assert.deepEqual(combined.verbs['v1-0'],{attempts:1,correct:1});assert.deepEqual(combined.particles.p1,{attempts:1,correct:0});
 assert.equal(combined.blocks['d-cafe-arrange'],undefined);assert.deepEqual(combined.dialogue[srcD],{attempts:2,correct:2});assert.deepEqual(combined.blocks[srcB],{attempts:1,correct:0});assert.deepEqual(combined.verbs[srcV],{attempts:1,correct:1});assert.deepEqual(combined.particles[srcP],{attempts:1,correct:1});
 // No current or stale other account can write/read; no cached readback.
 owner='other';await assert.rejects(()=>a.transport.sync(user,aState),/owner/);owner=user;
 a.storage.setItem('banaTopikTodayOwnerV1','other');await assert.rejects(()=>a.transport.sync(user,aState),/owner/);a.storage.removeItem('banaTopikTodayOwnerV1');
 cached=true;await assert.rejects(()=>a.transport.sync(user,aState),/server/);cached=false;
 // Explicit stop immediately before commit denies. No phantom acknowledgement.
 A.localRecord(k,'particles','p2',true,a.storage,()=>idA);guardFlip=true;await assert.rejects(()=>a.transport.sync(user,A.localRead(k,a.storage)),/write-off/);assert.equal(writes,3);guardFlip=false;allow=true;
 staleReceipt=true;await assert.rejects(()=>a.transport.sync(user,A.localRead(k,a.storage)),/readback/);assert.equal(writes,4);staleReceipt=false;
 const verified=await a.transport.sync(user,A.localRead(k,a.storage));assert(verified.cloudWrite);assert.equal(writes,5);
 // Malformed remote / local fields are not silently overwritten.
 const original=structuredClone(doc[A.field('verbs')]);doc[A.field('verbs')]={v:1,replicas:{'bad-id':{}}};
 await assert.rejects(()=>a.transport.sync(user,aState),/format/);assert.equal(writes,5);doc[A.field('verbs')]=original;
 assert.deepEqual(A.aggregate(A.localRead('guest',a.storage)),{dialogue:{},blocks:{},verbs:{},particles:{}});
 for(const k of Object.keys(prior))assert.deepEqual(doc[k],prior[k]);
 assert.equal(H(Object.fromEntries(Object.keys(prior).map(k=>[k,doc[k]]))),signature);
 assert.equal(prior.folders.length,239);assert.equal(prior.folders.reduce((n,x)=>n+x.words,0),5638);
 // Real existing shard planner can partition the additive independent fields.
 const shard=s.match(/<script id="bana-sync-v2-shards-client">([\s\S]*?)<\/script>/)[1];vm.runInThisContext(shard);
 const typed=Object.fromEntries(fields.map(k=>[k,{stringValue:JSON.stringify(doc[k])}]));
 const plan=await BanaShardPlan.build('test_uid',typed);assert(plan.docs.every(x=>x.bytes<=270336));assert(await BanaShardPlan.verify(plan,async p=>plan.docs.find(x=>x.path===p)?.data));
 console.log(f,'PASS independent four field merge, two replicas overlapping and interleaved, no double count, stop at commit, false readback rejected, owner/cache guard, guest separated, old 239/5638 record SHA invariant, shard planner');
 }
})().catch(e=>{console.error(e);process.exit(1);});
