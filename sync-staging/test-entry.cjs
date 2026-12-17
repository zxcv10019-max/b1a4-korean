const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {chromium}=require(process.env.PLAYWRIGHT||'/opt/codex/cua_node/lib/node_modules/playwright');
const origin='http://127.0.0.1:49840',uid='syntheticBanaV2Owner',owner='synthetic@example.invalid';
const date='2026-12-16';
const P=require(fs.existsSync(__dirname+'/shard-plan.js')?'./shard-plan.js':'../sync-audit/shard-plan.js');
const ctr=vm.createContext({TextEncoder,TextDecoder,crypto,Uint8Array,BanaShardPlan:P});
vm.runInContext(fs.readFileSync('shared-lane-prototype.js','utf8'),ctr);
const planner=ctr.BanaLanePlan;
async function fixture(){
 const fields={folders:{arrayValue:{values:[]}},grammarPoints:{arrayValue:{values:[]}},
  _banaTopikWeeklyOfficialV1:{mapValue:{fields:{fixture:{stringValue:'cloud-only record'}}}},
  _opaque:{timestampValue:'2026-12-17T05:00:04.019Z'}};
 const initial=await planner.plan(uid,fields);
 const docs={...Object.fromEntries(initial.docs.map(d=>[d.path,Object.fromEntries(Object.entries(d.data).map(([k,v])=>[k,v instanceof Uint8Array?{bytes:[...v]}:v]))])),
  [initial.rootPath]:initial.doc,['banaSyncV2/'+uid+'/pointers/active']:{schema:2,revision:initial.revision,base:initial.revision}};
 return {docs,seed:initial.revision};
}
function mockSDK({docs,uid,owner,secret,kind,active}){
 class FBBlob{
  constructor(bytes){this.data=Array.from(bytes);}
  static fromUint8Array(bytes){return new FBBlob(bytes);}
  toUint8Array(){return Uint8Array.from(this.data);}
 }
 const json=JSON.stringify;
 const diskKey='__fixtureDb',statsKey='__fixtureDbStats';
 let listeners=new Map(),user={uid,email:owner,emailVerified:true};
 const app={options:{projectId:'b1a4-cc0af'}};
 const getAll=()=>JSON.parse(sessionStorage.getItem(diskKey)||'{}');
 const saveAll=x=>sessionStorage.setItem(diskKey,json(x));
 const stats=()=>JSON.parse(sessionStorage.getItem(statsKey)||'{"writes":[],"reads":[]}');
 const note=(what,path)=>{const s=stats();s[what].push(path);sessionStorage.setItem(statsKey,json(s));};
 if(!sessionStorage.getItem(diskKey)){
  if(!active)delete docs['banaSyncV2/'+uid+'/pointers/active'];
  saveAll(docs);
  localStorage.setItem('banaSyncOwner',uid);
  localStorage.setItem('banaSyncJournal:'+uid,json({pending:true,base:null}));
  localStorage.setItem('bana_daily_word_pocket_v1:'+uid,json({days:{'2026-12-16':{secret}}}));
  localStorage.setItem('banaTopikPracticeLocalResetV1',json({stale:'must not replay'}));
  localStorage.setItem('bana_legacy_exact_keep','opaque unrelated');
  localStorage.setItem('bana_topik_official_packs_v1',json({['account:'+uid]:{current:'current bucket'},'account:syntheticOther':{other:'foreign bucket'},guest:{guest:'guest bucket'}}));
 }
 function decode(v){return Object.fromEntries(Object.entries(v||{}).map(([k,x])=>[k,x?.bytes?new FBBlob(x.bytes):x]));}
 function encode(v){return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,x instanceof FBBlob?{bytes:x.data}:x]));}
 function snap(path){
  const d=getAll()[path];
  return {exists:!!d,data:()=>decode(d),metadata:{fromCache:false,hasPendingWrites:false}};
 }
 const db={
  // This catches any fallback to the V1 collection in the exact entry point.
  collection(){note('writes','ERR-legacy-collection');throw Error('legacy transport intercepted');},
  doc(path){return {path,get:({source})=>{if(source!=='server')throw Error('not-server');note('reads',path);return Promise.resolve(snap(path));},
   onSnapshot(_opts,next){const old=listeners.get(path)||[];listeners.set(path,[...old,next]);queueMicrotask(()=>next(snap(path)));return ()=>{listeners.set(path,(listeners.get(path)||[]).filter(f=>f!==next));};}};},
  async runTransaction(fn){
   const sets=[];
   const value=await fn({get:ref=>Promise.resolve(snap(ref.path)),set:(ref,x)=>sets.push([ref.path,x]),update:(ref,x)=>sets.push([ref.path,x])});
   const map=getAll();
   if(sets.length){for(const [path,value] of sets){note('writes',path);map[path]=encode(value);}saveAll(map);
    for(const [path] of sets)for(const cb of (listeners.get(path)||[]))queueMicrotask(()=>cb(snap(path)));
   }
   return value;
  }
 };
 const authObj={get currentUser(){return user;},onAuthStateChanged(fn){queueMicrotask(()=>fn(user));return ()=>{};}};
 const firebase={apps:[app],app:()=>app,auth:()=>authObj,firestore:()=>db};
 firebase.firestore.Blob=FBBlob;firebase.firestore.FieldValue={delete:()=>{throw Error('use V2 DELETE sentinel');}};
 window.firebase=firebase;
 window.__fixtureStats=stats;
 window.__fixtureDB=getAll;
 window.__fixtureSeed=()=>{saveAll(docs);};
 if(kind==='android'){
  window.BanaAndroid={googleConfig:()=>json({ready:true}),webUpdateStatus:()=>json({}),focusStatus:()=>json({}),webUpdateReady:()=>{},readLocalState:()=>json({})};
 }
}
(async()=>{
 const {docs,seed}=await fixture(), exact=fs.readFileSync(process.argv[2]||'index-v2.html','utf8').replace('if(!same())return;\n   v2AppReady=false;', 'if(!same())return;\n   window.__v2FixtureFailure=String(e?.code||e?.message||e);v2AppReady=false;');
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/workspace/scratch/8ba178a890c5/BANA-Forest-20261211-weekly-grammar/browser/chromium',args:['--no-sandbox']});
 try{
  for(const [kind,active] of [['web',true],['android',true],['windows',true],['no-active',false]]){
   const ctx=await browser.newContext({viewport:kind==='android'?{width:385,height:800}:{width:1000,height:900}});
   const page=await ctx.newPage(), bad=[], errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error'||e.type()==='warning')bad.push(e.text());});
   const syntheticSecret='private daily 60 input';
   await page.addInitScript(mockSDK,{docs,uid,owner,secret:syntheticSecret,kind,active});
   await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin!==origin)return r.abort();
    if(u.pathname==='/')return r.fulfill({body:exact,contentType:'text/html; charset=utf-8'});
    return r.fulfill({status:404,body:''});
   });
   await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:90000});
   if(!active){
    await page.waitForFunction(()=>document.getElementById('banaSyncText')?.textContent.includes('尚未啟用'),{},{timeout:15000});
    const observed=await page.evaluate(async uid=>({probe:await window.banaSyncV2Readback(),legacy:localStorage.getItem('bana_daily_word_pocket_v1:'+uid),writes:__fixtureStats().writes}),uid);
    assert.equal(observed.probe.serverVerified,false);assert(observed.legacy.includes(syntheticSecret));assert.deepEqual(observed.writes,[]);
    console.log('PASS missing pointer: fails closed with local data and journal unchanged');
    await ctx.close();continue;
   }
   await page.waitForFunction(()=>document.getElementById('banaSyncText')?.textContent.includes('資料已同步'),{},{timeout:9000}).catch(async e=>{const dump=await page.evaluate(uid=>({url:location.href,status:document.getElementById('banaSyncText')?.textContent,api:typeof BanaV2Logical,failure:window.__v2FixtureFailure,install:typeof banaSyncInstall,marker:localStorage.getItem('banaSyncV2Primary:'+uid),db:__fixtureStats()}),uid);throw Error(kind+': '+e.message+' '+JSON.stringify(dump)+' errors='+errors.slice(0,8).join('; ')+' / '+bad.slice(-10).join('; '));});
   const first=await page.evaluate(async ({uid,s})=>{
    const db=await new Promise((ok,no)=>{const q=indexedDB.open('BanaForestV2LocalQuarantine',1);q.onsuccess=()=>ok(q.result);q.onerror=no;});
    const all=await new Promise((ok,no)=>{const q=db.transaction('snapshots').objectStore('snapshots').getAll();q.onsuccess=()=>ok(q.result);q.onerror=no;});
    db.close();
    return {probe:await window.banaSyncV2Readback(),saved:all.length,
     archiveMatches:all.some(x=>x.raw['bana_daily_word_pocket_v1:'+uid]?.includes(s)),
     pending:JSON.parse(localStorage.getItem('banaSyncJournal:'+uid)).pending,
     marker:localStorage.getItem('banaSyncV2Primary:'+uid),unrelated:localStorage.getItem('bana_legacy_exact_keep'),
     foreignPreserved:JSON.parse(localStorage.getItem('bana_topik_official_packs_v1'))['account:syntheticOther']?.other==='foreign bucket',
     guestPreserved:JSON.parse(localStorage.getItem('bana_topik_official_packs_v1')).guest?.guest==='guest bucket',
     noForeignQuarantined:!JSON.stringify(all).includes('foreign bucket')&&!JSON.stringify(all).includes('guest bucket'),
     ownQuarantined:all.some(x=>x.raw.bana_topik_official_packs_v1?.includes('current bucket')),
     noStaleReset:!localStorage.getItem('banaTopikPracticeLocalResetV1'),oldQueueSynced:__fixtureStats().writes.some(w=>w==='ERR-legacy-collection')};
   },{uid,s:syntheticSecret});
   assert.equal(first.probe.serverVerified,true);assert.equal(first.probe.revision,seed);
   assert(first.saved>=1&&first.saved<=4);assert.equal(first.archiveMatches,true);assert.equal(first.pending,true);
   assert.equal(first.marker,'verified');assert.equal(first.unrelated,'opaque unrelated');assert.equal(first.noStaleReset,true);assert(first.foreignPreserved&&first.guestPreserved&&first.noForeignQuarantined&&first.ownQuarantined);assert.equal(first.oldQueueSynced,false);
   const result=await page.evaluate(async uid=>{
    let observed=await window.banaWeeklyOfficialCloud.run(uid,()=>true,prev=>({...prev,logicalProbe:'new fixture bookkeeping marker'}));
    const second=await window.banaSyncV2Readback(),w=__fixtureStats().writes;
    const docs=__fixtureDB();
    return {observed,second,w,unique:w.slice(-4),types:docs['banaSyncV2/'+uid+'/pointers/active'],wrong:await window.banaWeeklyOfficialCloud.run('notOwner',()=>true,()=>null).then(()=>false,()=>true)};
   },uid);
   assert.equal(result.observed.fixture,'cloud-only record');assert.equal(result.observed.logicalProbe,'new fixture bookkeeping marker');
   assert.notEqual(result.second.revision,seed);assert(result.wrong);assert(result.w.every(p=>p.startsWith('banaSyncV2/'+uid+'/')));
   assert.equal(result.unique.filter(p=>p.includes('/lanes/weekly/')).length,2);
   assert.equal(result.unique.filter(p=>p.endsWith('/pointers/active')).length,1);
   assert.equal(result.types.base,seed);
   console.log('PASS '+kind+' exact entry: same Google session, private quarantine and reload, prior journal not replayed, verified cloud-first, 4 docs for a one-lane edit, foreign UID refused');
   await ctx.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
