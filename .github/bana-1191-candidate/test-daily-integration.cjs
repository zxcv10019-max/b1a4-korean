const vm=require('node:vm');const fs=require('node:fs');const assert=require('node:assert/strict');
const clock=Date.parse('2026-12-22T01:01:00Z'),day='2026-12-22',prev='2026-12-21', dn=Date.parse(day)/864e5;
const owner='one-owner',fields={topikPackedField:'compact',topikTodayField:'today',dailyMustCloudField:'core',dailyMustCheck15Field:'checks',dailyMustCheckMissesField:'misses',dailyMustCheck60Field:'cycle',dailyMustBubbleField:'bubble',dailyMustCheck60WrongField:'wrong',topikWeekly150Field:'weekly',topikWeeklyDictationField:'weeklyOld'};
const ko=i=>String.fromCodePoint(0xac00+i), pair=(i,z)=>[ko(i),z||'釋義'+i];
const daily=Array.from({length:68},(_,i)=>pair(i)),oldWords=Array.from({length:30},(_,i)=>pair(i)),topik=[['간호사','護士'],...Array.from({length:29},(_,i)=>pair(i+200))];
const prevRow={ids:oldWords.map(r=>r[0]),passed:oldWords.slice(0,20).map(w=>w[0]),recognition:[],missed:[ko(20)],custom:Object.fromEntries(oldWords.map(([k,z])=>[k,[k,z]]))};
const current={ids:oldWords.map(w=>w[0]),passed:[],recognition:[],missed:[],custom:prevRow.custom};
const seed={
 folders:[{name:'大家的韓國語',content:[['가정주부','家庭主婦'],['주부','家庭主婦'],['간호사','護士'],['간호사','護理師'],['은전기가','司機'],...daily].map(w=>w.join('\t')).join('\n')}],
 groups:[],categories:[],subfolders:[],
 core:{days:{[prev]:[prevRow],[day]:[current]}},checks:{},misses:{},cycle:{},bubble:{},wrong:{rows:[]},weekly:{},weeklyOld:{},
 _banaDailyReallocationV1:{uid:owner,day:prev,id:'yesterday-kept-as-is',words:oldWords},
 unrelated:{stuff:['preserve']},
 compact:{words:{day:dn,rows:topik}},today:{day:dn,rows:structuredClone(topik),recognition:[]}
};
async function test(){
 let db=structuredClone(seed), revision='a'.repeat(64),uid=owner,pending=false,cached=false,live=true,hideAck=false,sets=0;
 const ref={get:async()=>snap(hideAck),onSnapshot(cb){cb(snap());return ()=>{};}};
 const snap=(hide=false)=>{const copy=structuredClone(db);if(hide)delete copy._banaDailyFreshDec22V1;return {exists:true,revision,isCurrent:()=>true,metadata:{fromCache:cached,hasPendingWrites:pending},data:()=>copy};};
 const window={
  BanaTopikTodaySync:{decodeStored:x=>x,same:(a,b)=>JSON.stringify(a.rows)===JSON.stringify(b.rows),merge:(day,a,b)=>({...a,recognition:[...new Set([...(a.recognition||[]),...(b.recognition||[])])]})},
  BanaTopikWordReady:{answered:r=>!!r.recognition?.length},
  BanaCrossVocabulary:{gather:(r)=>r.flatMap(a=>a.rows.filter(w=>(a.recognition||[]).includes(w[0])).map(([ko,zh])=>({ko,zh})))}
 };
 const sandbox={...fields,window,structuredClone,TextEncoder,Date:class extends Date{static now(){return clock;}},setTimeout,
   v2Uid:()=>uid,refs:id=>{assert.equal(id,owner);return ref},topikUnpack:async x=>x,topikWordArchiveRead:async()=>[],topikReviewUnpack:async x=>structuredClone(x||{}),
   bwpCloudCheckAttach:(p)=>p,parseCards:s=>s.split('\n').map(l=>l.split('\t')).map(([term,definition])=>({term,definition})),
   v2Transaction:async fn=>{let changes;
    const r=await fn({get:async target=>{assert.equal(target,ref);return snap()},set:(target,patch,mode)=>{assert.equal(target,ref);assert.equal(mode.merge,true);assert.deepEqual(Object.keys(patch),['_banaDailyFreshDec22V1']);changes=patch;}});
    if(changes){sets++;Object.assign(db,JSON.parse(JSON.stringify(changes)));revision='b'.repeat(64);}
    return r;
   }
 };
 sandbox.globalThis=window;vm.createContext(sandbox);
 for(const f of ['daily-fresh-candidate.js','daily-fresh-cloud.js'])vm.runInContext(fs.readFileSync(f,'utf8'),sandbox);
 const api=window.banaDailyFreshCloud;
 const copy=x=>JSON.parse(JSON.stringify(x));
 const source={stock:[],local:{days:{[prev]:[prevRow],[day]:[current]},bubbleDays:{},wrong:[]}};
 const prep=(s=source)=>api.run(owner,day,'prepare',null,s,null,()=>live);
 assert.equal(await api.read(owner,day),null);
 await assert.rejects(api.read(owner,prev),/owner-or-date/);
 cached=true;await assert.rejects(prep(),/server-snapshot/);cached=false;
 pending=true;await assert.rejects(prep(),/server-snapshot/);pending=false;
 uid='another';await assert.rejects(prep(),/owner-or-date/);uid=owner;
 live=false;await assert.rejects(prep(),/workspace/);live=true;
 db.today.rows[0]=['의사','醫師'];db.today.recognition=['의사'];
 await assert.rejects(prep({...source,visibleTopik:topik}),/topik-device-cloud-disagree/);
 db.today=structuredClone(seed.today);
 db.today.day=dn-1;db.compact.words.day=dn-1;
 await assert.rejects(prep(),/topik-day-not-authoritative/);
 db.today=structuredClone(seed.today);db.compact=structuredClone(seed.compact);
 const divergent=structuredClone(source);divergent.local.days[day][0].passed=[ko(9)];
 await assert.rejects(prep(divergent),/device-history/);
 db.folders[0].content='간호사\t護士\n'+daily.slice(0,25).map(w=>w.join('\t')).join('\n');
 await assert.rejects(prep(),/shortage/);db.folders=structuredClone(seed.folders);
 assert.equal(sets,0);
 hideAck=true;await assert.rejects(prep(),/confirmation-pending/);assert.equal(sets,1);hideAck=false;
 const a=await api.read(owner,day), b=await prep();
 assert.equal(sets,1);assert.deepEqual(copy(a),copy(b));
 assert.equal(a.words.length,30);assert.equal(a.words.slice(0,3).map(w=>w[0]).join(','),['주부','간호사',ko(21)].join(','));
 assert.equal(a.words[1][1],'護理師');assert.equal(a.words.some(w=>w[0]==='가정주부'||w[0]==='은전기가'||oldWords.slice(0,21).some(ow=>ow[0]===w[0])),false);
 assert.equal(a.heldHistoryCount,0);assert.equal(a.provenReviewSlots,21);assert.deepEqual(copy(a.topik),topik);assert.deepEqual(copy(a.archive.core),seed.core.days[day]);
 const input={mode:'ko',word:a.words[0][0],correct:true};
 await assert.rejects(api.run(owner,day,'answer',{id:'foreign'},null,input,()=>true),/receipt-changed/);
 assert.equal(sets,1);
 const scored=await api.run(owner,day,'answer',{id:a.id},null,input,()=>true);
 assert.equal(sets,2);assert.equal(scored.answers.ko[0],input.word);
 const remote2=await api.read(owner,day);assert.deepEqual(copy(remote2),copy(scored));
 await api.run(owner,day,'answer',{id:a.id},null,input,()=>true);assert.equal(sets,2);
 const { _banaDailyFreshDec22V1, ...unchanged }=db;assert.deepEqual(unchanged,seed);
 // With no same-day legacy record, a transient blank (not submitted) is harmless;
 // genuine unmatched answers still veto. Missing old sense holds only that headword.
 db=structuredClone(seed);delete db.core.days[day];
 delete db.core.days[prev][0].custom[ko(1)];
 db.folders[0].content+='\n'+ko(1)+'\t另義';
 const realPrior=structuredClone(db.core.days[prev][0]);
 const newSource={...source,visibleTopik:topik,local:{days:{[prev]:[realPrior],[day]:[current]},bubbleDays:{},wrong:[]}};
 await assert.rejects(prep({...newSource,local:{...newSource.local,days:{...newSource.local.days,[day]:[{...current,passed:[ko(9)]}]}}}),/device-history/);
 db.today.rows[0]=['의사','醫師']; // unmatched untouched alternative does not change canonical compact
 const ready=await prep(newSource);
 assert.equal(ready.archive.source,'server-no-day-row');assert.equal(ready.archive.core.length,0);assert.equal(ready.heldHistoryCount,1);assert.equal(ready.provenReviewSlots,null);
 assert.equal(ready.words.some(w=>w[0]===ko(1)),false);assert.equal(ready.topik[0][0],'간호사');
 console.log('PASS same UID/date, pending/cached, TOPIK conflict, local hold, shortage, no premature receipt, immutable originals, 21 proof revisits, exact cross-track, strict per-receipt answer, idempotent two clients');
}
test().catch(e=>{console.error(e);process.exit(1)});
