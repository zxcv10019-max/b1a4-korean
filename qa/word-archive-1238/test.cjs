const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),crypto=require('node:crypto').webcrypto;
const D=s=>Math.floor(Date.parse(s+'T00:00:00Z')/86400000);
(async()=>{
for(const path of process.argv.slice(2)){
 const html=fs.readFileSync(path,'utf8');
 const script=html.match(/<script id="bana-word-archive-1238">([\s\S]*?)<\/script>/)[1];
 const ctx=globalThis; if(!ctx.crypto)ctx.crypto=crypto; vm.runInThisContext(script);
 const A=ctx.BanaWordArchive1238;
 let now=D('2027-01-01'),uid='test_uid',owner=uid,writes=0,enabled=true,cache=false,otherOwner=null;
 const existing={folders:Array.from({length:239},(_,i)=>({id:i})),count:5638,answers:{a:7},sync:{flag:true},_banaDailyMustProgressV1:'original',_banaTopikWordHistoryV1:'unchanged'};
 let doc=structuredClone(existing);
 const snap=()=>({exists:true,metadata:{fromCache:cache,hasPendingWrites:false},isCurrent:()=>true,data:()=>structuredClone(doc)});
 const opts={uidNow:()=>uid,storage:{getItem:k=>k==='banaSyncOwner'?owner:k==='banaTopikTodayOwnerV1'?otherOwner:null},refs:()=>({get:async()=>snap()}),now:()=>now,cloudRows:async()=>[],writeAllowed:async()=>enabled,transaction:async(fn,guard)=>{
  let patch;const value=await fn({get:async()=>snap(),set:(ref,data,opt)=>{assert.deepEqual(Object.keys(data).sort(),Array.from(opt.mergeFields).sort());assert(Object.keys(data).every(k=>k.startsWith('_banaWordArchiveV1_')));patch=structuredClone(data)}});
  if(patch){await guard();writes++;doc={...doc,...patch};}return value;
 }};
 const T=A.transport(opts),old=D('2026-12-12'),old2=D('2026-10-01');
 const row=(day,source,scope,ko,zh)=>({day,source,scope,rows:[{ko,zh}]});
 const original=[row(old,'daily','daily','가족','家人'),row(old,'topik','topik','책','書'),row(old,'daily','bubble','연락하다','聯絡'),row(old2,'daily','daily','안녕','你好')];
 const result=await T.sync(uid,original);assert.equal(result.verified,4);assert.equal(writes,1);
 for(const [k,v]of Object.entries(existing))assert.deepEqual(doc[k],v);
 assert.equal((await T.sync(uid,original)).verified,4);assert.equal(writes,1);
 now=D('2028-12-01');
 assert.deepEqual(JSON.parse(JSON.stringify(await T.readDay(uid,old,'daily'))).map(r=>r.rows[0].ko).sort(),['가족','연락하다'].sort());
 assert.equal((await T.readDay(uid,old,'topik'))[0].rows[0].ko,'책');
 assert.equal((await T.readDay(uid,old2,'daily'))[0].rows[0].ko,'안녕');
 assert.equal((await T.readDay(uid,old+1,'daily')).length,0);
 const second=A.transport(opts);assert.equal((await second.readDay(uid,old,'topik')).length,1);
 await second.sync(uid,[row(old,'daily','daily','고양이','小貓')]);
 assert.equal((await T.readDay(uid,old,'daily')).length,3);assert.equal(writes,2);
 uid='other';await assert.rejects(()=>T.readDay('test_uid',old,'daily'),/owner/);await assert.rejects(()=>T.sync('test_uid',original),/owner/);uid=owner;otherOwner='other';await assert.rejects(()=>T.readDay(uid,old,'daily'),/owner/);otherOwner=null;
 enabled=false;await assert.rejects(()=>T.sync(uid,[row(old+1,'daily','daily','학교','學校')]),/write-off/);assert.equal(writes,2);enabled=true;
 cache=true;await assert.rejects(()=>T.readDay(uid,old,'daily'),/server/);cache=false;
 const garbage=await T.sync(uid,[row(old+2,'daily','daily','가족','中文資料尚未同步'),row(now+1,'daily','daily','나무','樹')]);assert.equal(garbage.skipped,2);assert.equal(writes,2);
 // Five years of dated assignments plus Sunday review stay under each
 // month budget and never fall out because of a history cutoff.
 let records=[];const start=D('2027-01-01'),end=D('2032-01-01');
 for(let day=start;day<end;day++){const sunday=new Date(day*86400000).getUTCDay()===0;
 for(const source of ['daily','topik'])records.push({day,source,scope:sunday?'review':source,rows:Array.from({length:sunday?150:30},(_,i)=>({ko:'단어'+i,zh:'測試詞義'+i+'（附加意思）'}))});}
 const full=await A.collect(records,end);assert.equal(full.skipped.length,0);assert.equal(Object.keys(full.fields).length,60);
 let max=0,total=0;for(const [f,p]of Object.entries(full.fields)){const v=await A.validate(p,f,end);assert(A.contains(v,p));const b=Buffer.byteLength(JSON.stringify(p));max=Math.max(max,b);total+=b;assert(b<A.MAX_MONTH);}
 // Actual existing shard planner verified for the complete 5-year input.
 const shard=html.match(/<script id="bana-sync-v2-shards-client">([\s\S]*?)<\/script>/)[1];ctx.TextDecoder=TextDecoder;vm.runInThisContext(shard);
 const typed=Object.fromEntries(Object.entries(full.fields).map(([k,v])=>[k,{stringValue:JSON.stringify(v)}]));
 const plan=await ctx.BanaShardPlan.build('test_uid',typed);assert(plan.docs.every(d=>d.bytes<=270336));
 const restored=await ctx.BanaShardPlan.verify(plan,async p=>plan.docs.find(d=>d.path===p)?.data);assert(restored);
 for(const [k,v]of Object.entries(existing))assert.deepEqual(doc[k],v);
 console.log(path,'PASS: UID guard, archived exact date beyond 35/14 days, independent scopes, duplicate idempotence, alternative retention, stopped writes, server readback, existing fields unchanged; months',Object.keys(full.fields).length,'max bytes',max,'total bytes',total,'shard count',plan.docs.length);
}
})().catch(e=>{console.error(e);process.exit(1)});
