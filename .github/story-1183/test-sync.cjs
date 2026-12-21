const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{webcrypto}=require('node:crypto');
const app=fs.readFileSync(process.env.STORY_HTML||'preview.html','utf8');const sdk=app.split('<script id="bana-sync-v2-shards-client">')[1].split('</script>')[0];
const scripts=['model.js','generator.js','demo.js','sync.js'].map(f=>fs.readFileSync(f,'utf8'));
const uid='isolated-preview-test',head='banaSyncV2/'+uid+'/pointers/active',docs=new Map();
function context(){
 const c=vm.createContext({crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,console});
 for(const s of [sdk,...scripts])vm.runInContext(s,c);
 return c;
}
const baseline={folders:Array.from({length:239},(_,i)=>({id:'bank-'+i,words:Array.from({length:i<141?24:23},(_,j)=>'Synthetic-'+i+':'+j)})),
 grammarPoints:Array.from({length:72},(_,i)=>({id:'g'+i})),dialogues:Array.from({length:18},(_,i)=>({id:'d'+i})),
 stats:{attempts:238},_banaCourseP1V1:'original-course',_banaDailyMustProgressV1:'original-vocab',_banaTopikCompactV2:'topik-progress',_legacyOpaque:'unchanged'};
a.equal(baseline.folders.reduce((n,x)=>n+x.words.length,0),5638);
let writes=0;
for(const id in baseline)Object.freeze(baseline[id]);
function make(c){
 let user=uid; c.flag=false;
 const driver={uid:()=>user,read:async p=>docs.get(p)||null,watch:()=>()=>{},
  async createMissing(rows,compare){for(const {path,data} of rows){if(docs.has(path))a.ok(compare(docs.get(path),data));else{docs.set(path,data);writes++;}}},
  async transaction(fn){const next=await fn({read:async p=>docs.get(p)||null,put:(p,v)=>{a.equal(p,head);docs.set(p,v);}});return next;}
 };
 c.driver=driver;c.uid=uid;
 vm.runInContext('globalThis.v2Store=BanaContentStore.buildStore({uid,driver,lanePlan:BanaLanePlan,canonical:BanaShardPlan.canonical});globalThis.logical=BanaV2Logical.logical({uid,currentUid:driver.uid,store:v2Store,canonical:BanaShardPlan.canonical});globalThis.bridge=BanaStorySync.transport({uidNow:driver.uid,refFor:logical.refs,transaction:logical.transaction,storage:{getItem:()=>uid},writeAllowed:()=>globalThis.flag})',c);
 return {signOut(){user=null;}};
}
(async()=>{
 const p=context(),w=context(),old=context();make(p);const pc=make(w);make(old);
 p.basePayload=JSON.stringify(baseline);
 const typed=vm.runInContext('Object.fromEntries(Object.entries(JSON.parse(basePayload)).map(([k,v])=>[k,BanaV2Logical.encode(v)]))',p);
 const origin=await p.v2Store.stage(typed,{});
 docs.set(head,{schema:2,revision:origin.revision,base:origin.revision});
 for(const x of [p,w,old])await x.logical.initialize(()=>{});
 const d=20810;
 p.d=d;w.d=d;
 vm.runInContext(`globalThis.state=BANAStoryModel.empty();
  globalThis.batch=BANAStoryModel.register(state,{day:d,week:d,source:'daily',rows:BanaStoryDemo.rows.map(([ko,zh])=>({ko,zh})),dailyBudget:12})[0];
  batch.targets=BanaStoryDemo.rows.map(([ko,zh],i)=>({...batch.targets.find(x=>x.ko===ko),ko,zh,id:BANAStoryModel.key(ko),track:i<2?'core':'recognition'}));
  batch.stories.D1=BanaStoryDemo.story('D1');
  batch.complete.D1=d;batch.answered.D1={submitted:true,responses:{0:0,1:3},practice:{}};
  for(const x of batch.targets.slice(0,2)){BANAStoryModel.record(state,x,'zh',d,true);BANAStoryModel.record(state,x,'ko',d,true);}
 `,p);
 const beforeWrites=writes;
 const initialHead=docs.get(head).revision;
 await a.rejects(p.bridge.submit(uid,p.state),/story-progress-writes-off/);
 a.equal(writes,beforeWrites);a.equal(docs.get(head).revision,initialHead);
 a.equal(Object.keys((await w.bridge.read(uid)).batches).length,0);
 p.flag=true;
 const receipt=await p.bridge.submit(uid,p.state);
 a.equal(receipt.batches[d].daily[0].complete.D1,d);
 const after=await w.bridge.read(uid);w.payload=w.BanaStorySync.canonical(after);
 vm.runInContext('globalThis.remote=BanaStorySync.withLocal(BANAStoryModel.empty(),BanaStorySync.decode(payload));',w);
 a.equal(w.BANAStoryModel.due(w.remote,d,'daily').length,0);
 const [second]=w.BANAStoryModel.due(w.remote,d+1,'daily');
 a.equal(second.phase,'D2');a.equal(second.batch.targets.length,6);
 a.equal(second.batch.answered.D1.responses[1],3);
 a.equal(w.BANAStoryModel.status(w.remote,second.batch.targets[0]).dates.length,1);
 a.equal(w.BANAStoryModel.status(w.remote,second.batch.targets[0]).mastered,false);
 const b=w.BanaStoryDemo.story('D2',second.batch.variants.D1);a.notEqual(b.scene,second.batch.variants.D1.scene);
 a.notEqual(b.order.join(),second.batch.variants.D1.order.join());
 const restored=(await old.v2Store.active()).fields,field=p.BanaStorySync.FIELD;
 const oldFields=Object.fromEntries(Object.entries(restored).filter(([k])=>k!==field));
 a.equal(p.BanaStorySync.canonical(oldFields),p.BanaStorySync.canonical(typed));
 const afterRoot=docs.get('banaSyncV2/'+uid+'/versions/'+docs.get(head).revision);
 const beforeRoot=docs.get('banaSyncV2/'+uid+'/versions/'+origin.revision);
 for(const [name,revision] of Object.entries(beforeRoot.laneRevisions))if(name!=='legacy-extra')a.equal(afterRoot.laneRevisions[name],revision);
 const prevWrites=writes;
 await p.bridge.submit(uid,p.state);a.equal(writes,prevWrites,'duplicate answer creates no extra writes');
 const conflict=vm.runInContext('JSON.parse(JSON.stringify(state))',p);conflict.batches[d].daily[0].targets[0].zh='不相容的同一組';
 await a.rejects(p.bridge.submit(uid,conflict),/assignment-conflict/);a.equal(writes,prevWrites);
 p.flag=false;const disableWriteCount=writes;const disableRev=docs.get(head).revision;
 const p2=vm.runInContext('JSON.parse(JSON.stringify(state))',p);
 p2.answers['비'][d+1]={ko:true,zh:true};
 await a.rejects(p.bridge.submit(uid,p2),/story-progress-writes-off/);
 a.equal(writes,disableWriteCount);a.equal(docs.get(head).revision,disableRev);
 a.equal((await w.bridge.read(uid)).answers['비'][d+1],undefined);
 console.log('PASS off → on → off: disabled writes zero shard/pointer changes; on only changes story field; blocked pending phase remains unsent');
 pc.signOut();await a.rejects(w.bridge.read(uid),/story-progress-owner/);
 console.log('PASS isolated actual shard encoder/readback; account A-phone → account A-Windows day 2, same six, answer receipt, old fields byte-equal; duplicate and conflict safe');
})().catch(e=>{console.error(e);process.exit(1);});
