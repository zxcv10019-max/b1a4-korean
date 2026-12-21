const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const core=fs.readFileSync('daily-release-core.js','utf8'), edge=fs.readFileSync('daily-release-cloud.js','utf8');
const session='unitfake', day='2026-12-21', dn=Date.parse(day)/864e5, pairs=(x,n)=>Array.from({length:n},(_,i)=>[x+i,'詞義'+i]);
const field='_banaDailyReallocationV1';
function harness(){
 const doc={today:{day:dn,rows:pairs('topik',30)},progress:{days:{[day]:[{ids:['학교'],passed:['학교']}] }},checks:{[day]:{original:['p1']}},misses:{},cycle:{},bubble:{},wrong:{}};
 const writes=[];
 let effect=null;
 const view=()=>({exists:true,metadata:{fromCache:false,hasPendingWrites:false},isCurrent:()=>true,data:()=>structuredClone(doc)});
 class FakeDate extends Date {static now(){return Date.parse(day+'T02:00:00Z');}}
 const ctx=vm.createContext({structuredClone,crypto,TextEncoder,Date:FakeDate,setTimeout:fn=>queueMicrotask(fn)});
 vm.runInContext(`window=globalThis;const v2Uid=()=>'${session}'; const refs=uid=>({uid,get:async()=>take()}); const v2Transaction=async fn=>fn({get:async()=>take(),set:(_,p)=>patch(p)});
const topikPackedField='packed',topikTodayField='today',dailyMustCloudField='progress',dailyMustCheck15Field='checks',dailyMustCheckMissesField='misses',dailyMustCheck60Field='cycle',dailyMustBubbleField='bubble',dailyMustCheck60WrongField='wrong'; const topikUnpack=async x=>x,topikReviewUnpack=async x=>x??{},topikWordArchiveRead=async()=>[];
window.BanaTopikTodaySync={decodeStored:x=>x,same:(a,b)=>JSON.stringify(a.rows)===JSON.stringify(b.rows)};window.BanaCrossVocabulary={gather:()=>[]};`,ctx);
 ctx.take=view;ctx.patch=p=>{writes.push(Object.keys(p)); Object.assign(doc,p);effect?.(p);};
 vm.runInContext(core+'\n'+edge,ctx);
 const make=()=>ctx.banaDailyReleaseCloud;
 const source={stock:new Map([['학교','學校']]),id:'test-r1',oldRows:[{ids:['학교'],passed:['학교']}],pool:[['학교','學校'],...pairs('daily',36)],mastered:[]};
 return {doc,writes,make,source,afterWrite:fn=>effect=fn,served:fn=>ctx.take=()=>({...view(),data:()=>structuredClone(fn(doc))})};
}
test('Actual bundled V2 adapter writes only the new field; two-phase readback and retained rollback',async()=>{
 const {doc,writes,make,source}=harness(), prior=structuredClone(doc);
 const gate=()=>true,A1=make();
 const r=await A1.run(session,day,'prepare',null,source,null,gate);
 A.equal(r.status,'pending');A.equal(r.words.length,30);A.notEqual(r.words[0][0],'학교');A.deepEqual(r.archive.checks,{original:['p1']});
 const proof={id:r.id,version:'1186'};
 await A.rejects(A1.run(session,day,'activate',proof,null,null,gate),/three-platforms/);
 for(const platform of ['web','windows','android']) {
  const client=make(),remote=await client.read(session,day);
  A.deepEqual(remote.words,r.words);
  await client.run(session,day,'readback',{...proof,platform,words:remote.words},null,null,gate);
 }
 A.equal((await A1.run(session,day,'activate',proof,null,null,gate)).status,'active');
 A.equal((await A1.run(session,day,'rollback',proof,null,null,gate)).status,'rolled-back');
 A.ok(writes.every(x=>x.length===1&&x[0]===field));
 for(const k of Object.keys(prior)) A.deepEqual(doc[k],prior[k]);
});
test('Local unsynced old answers and changed TOPIK fail closed, without writing',async()=>{
 const {doc,writes,make,source}=harness();const A1=make();
 await A.rejects(A1.run(session,day,'prepare',null,{...source,oldRows:[{ids:['학교'],passed:[]}]},null,()=>true),/local-archive/);
 await A.rejects(A1.run(session,day,'prepare',null,source,null,()=>false),/not-ready/);
 doc.today.rows.pop();await A.rejects(A1.run(session,day,'prepare',null,source,null,()=>true),/not-authoritative/);
 A.deepEqual(writes,[]);
});
test('New source scripts parse and version/platform markers are explicit on all packed entries',()=>{
 for(const target of ['index','desktop','android']){
   const f=(process.env.BANA_STAGE?process.env.BANA_STAGE+'/'+target+'.html':'candidate-'+target+'.html');
   A.ok(fs.existsSync(f),f);
   const html=fs.readFileSync(f,'utf8');
   A.match(html,/meta name="bana-content-version" content="1187"/);
   A.ok(html.includes(`meta name="bana-content-target" content="${({index:'web',desktop:'windows',android:'android'})[target]}"`));
   for(const js of [core,edge,fs.readFileSync('daily-release-ui.js','utf8')]){A.ok(html.includes(js.trim())); A.doesNotThrow(()=>new vm.Script(js));}
 }
});
test('An Android readback concurrently promoted by web is acknowledged without losing receipt',async()=>{
 const h=harness(), c=h.make(),yes=()=>true;
 const r=await c.run(session,day,'prepare',null,h.source,null,yes);
 const pf={id:r.id,version:'1186',words:r.words};
 for(const platform of ['web','windows'])await c.run(session,day,'readback',{...pf,platform},null,null,yes);
 h.afterWrite(p=>{if(p[field]?.readbacks.android)h.doc[field].status='active';});
 const result=await c.run(session,day,'readback',{...pf,platform:'android'},null,null,yes);
 A.equal(result.status,'active');A.equal(result.readbacks.android,'1186');
 A.equal((await c.run(session,day,'activate',{id:r.id,version:'1187'},null,null,yes)).status,'active');
});
test('A stale first server read is retried read-only; activate never succeeds against rollback',async()=>{
 const h=harness(),c=h.make(),yes=()=>true;
 let stale=null;
 h.served(d=>stale?(stale=false,{...d,[field]:undefined}):d);
 h.afterWrite(()=>{stale=true;});
 const r=await c.run(session,day,'prepare',null,h.source,null,yes);
 A.equal(h.writes.length,1);A.equal(r.status,'pending');
 h.afterWrite(null);h.served(d=>d);
 const pf={id:r.id,version:'1187',words:r.words};
 for(const platform of ['web','windows','android'])await c.run(session,day,'readback',{...pf,platform},null,null,yes);
 h.afterWrite(p=>{if(p[field]?.status==='active')h.doc[field].status='rolled-back';});
 await A.rejects(c.run(session,day,'activate',pf,null,null,yes),/retained-original/);
 A.equal((await c.read(session,day)).status,'rolled-back');
 h.afterWrite(null);
 A.equal((await c.run(session,day,'resume',pf,null,null,yes)).status,'pending');
});
