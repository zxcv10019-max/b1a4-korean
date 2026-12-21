require('./daily-release-core.js');
const {test}=require('node:test'),A=require('node:assert/strict'),C=globalThis.BanaDailyReleaseCore;
const base={uid:'fixture',day:'2026-12-21'};
const pairs=(label,n)=>Array.from({length:n},(_,i)=>[label+i,label+i]);
const s=()=>({uid:base.uid,date:base.day,server:true,pending:false,topik:[['키','身高'],['점원','店員'],...pairs('TOPIK',28)],topikStamp:'todayDeck',archiveStamp:'old',archive:{variants:[{ids:['舊'],correct:['舊']}],checks:{old:true}},mastered:[['학교','學校']]});
const q={...base,kind:'prepare',source:{id:'r1',archiveStamp:'old',mastered:[['약국','藥局']],pool:[['키','鑰匙'],['점원','店員'],['학교','學校'],['약국','藥局'],['은전기가','司機'],...pairs('새',35)]}};
test('Only exact Korean+Chinese matches and confirmed mastered words excluded; original answers untouched',()=>{
 const doc=s(),before=structuredClone(doc),r=C.reduce(q,doc); A.deepEqual(doc,before); A.equal(r.words.length,30); A.deepEqual(r.words[0],['키','鑰匙']); A.deepEqual(r.archive,before.archive); A.ok(!r.words.some(w=>['점원','학교','약국','은전기가'].includes(w[0])));A.equal(r.status,'pending');
});
test('Three matching platform readbacks required; mismatch retains original; no false activation',()=>{
 const doc=s(); doc.receipt=C.reduce(q,doc);
 const activate={...base,kind:'activate',proof:{id:'r1',version:'1186'}};
 A.throws(()=>C.reduce(activate,doc),/three-platforms/);
 for(const platform of ['web','windows','android']){
  const req={...base,kind:'readback',proof:{id:'r1',platform,version:'1186',words:doc.receipt.words}};
  A.throws(()=>C.reduce({...req,proof:{...req.proof,words:pairs('other',30)}},doc),/readback-mismatch/);
  doc.receipt=C.reduce(req,doc);
 }
 doc.receipt=C.reduce(activate,doc); A.equal(doc.receipt.status,'active');
 doc.receipt=C.reduce({...base,kind:'answer',proof:{id:'r1'},answer:{mode:'ko',word:'키',correct:true}},doc);
 A.deepEqual(doc.receipt.answers,{ko:['키'],zh:[],missed:[]});
 const rolled=C.reduce({...base,kind:'rollback',proof:{id:'r1'}},doc);
 A.equal(rolled.status,'rolled-back');A.deepEqual(rolled.archive,doc.archive);A.deepEqual(rolled.answers,doc.receipt.answers);
});
test('Reject incomplete TOPIK, unmatched archive, stale cache; repeat prepare does not reshuffle',()=>{
 for(const mutate of [d=>d.topik.pop(),d=>d.archiveStamp='changed',d=>d.pending=true]){const d=s();mutate(d);A.throws(()=>C.reduce(q,d));}
 const d=s();d.receipt=C.reduce(q,d);A.equal(C.reduce({...q,source:{...q.source,pool:pairs('other',30)}},d),null);
});
