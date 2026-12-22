'use strict';
const a=require('node:assert/strict'),{plan,verifiedFront3}=require('./daily-fresh-candidate.js');
const uid='synthetic-owner',day='2026-12-22',req={uid,day,todayTaipei:day};
const proof={uid,day,revision:'a'.repeat(64),serverVerified:true,historyComplete:true,poolFromVerifiedSource:true,fromCache:false,pendingWrites:false};
const pair=(prefix,i)=>[prefix+String.fromCharCode(0xac00+i),prefix+'-中文-'+i];
const prior=Array.from({length:21},(_,i)=>pair('지난',i));
const shared=['간호사','護士'],other=['간호사','護理工作者'],manual=['가정주부','家庭主婦'];
const currentTopik=[shared,...Array.from({length:29},(_,i)=>pair('시험',i))];
const fallback=Array.from({length:50},(_,i)=>pair('새',i));
const before=[...prior,manual,shared,...fallback.slice(0,7)];
const history=[{day:'2026-12-21',variants:[{ids:prior.map(x=>x[0]),passed:prior.slice(0,8).map(x=>x[0]),
  recognition:prior.slice(8,14).map(x=>x[0]),missed:prior.slice(14,18).map(x=>x[0]),
  check15:{answers:prior.slice(18).map((x,i)=>[x[0],i!==0,1797820000000+i])}}]}];
const oldDatedReceipt={uid,day:'2026-12-21',id:'do-not-change',words:before,answers:{ko:[prior[0][0]],zh:[manual[0]],missed:[prior[4][0]]}};
const originalToday={uid,day,words:before,answers:{ko:[before[0][0]],zh:[manual[0]],missed:[shared[0]]},check60:{answer:[shared[0],false,1797900000000]}};
const data={topik:[{day,rows:currentTopik}],dailyHistory:history,
 topikMastered:[],explicitExcludedPairs:[manual],pool:[...prior,manual,shared,other,...fallback],originalToday,oldDatedReceipt};
const pristine=JSON.stringify({data,proof,req});
const x=plan(req,proof,data);
a.equal(x.status,'prepared-not-committed');
a.equal(x.activationAllowed,false);
a.deepEqual(x.replaced,{'daily-prior-attempt':21,'owner-confirmed-revisit':1,'topik-exact-pair':1});
a.equal(x.words.length,30);
a(x.words.every(r=>!prior.some(w=>w[0]===r[0])&&r[0]!==manual[0]&&JSON.stringify(r)!==JSON.stringify(shared)));
a(x.words.some(r=>JSON.stringify(r)===JSON.stringify(other)));
a.deepEqual(x.words.slice(0,7),fallback.slice(0,7));
a.deepEqual(x.originalRetained,originalToday);a.deepEqual(x.oldDatedReceiptRetained,oldDatedReceipt);
a.deepEqual(x.topik,currentTopik);a.equal(JSON.stringify({data,proof,req}),pristine);
a.deepEqual(plan(req,proof,data),x);
a.equal(plan({...req,todayTaipei:'2026-12-23'},proof,data).status,'daily-authority-unverified');
a.equal(plan(req,{...proof,fromCache:true},data).status,'daily-authority-unverified');
a.equal(plan(req,{...proof,historyComplete:false},data).status,'daily-authority-unverified');
a.equal(plan(req,proof,{...data,topik:[...data.topik,{day,rows:currentTopik.slice().reverse()}]}).status,'daily-topik-authority-unverified');
const thin=plan(req,proof,{...data,pool:[manual,shared,...prior]});
a.equal(thin.status,'daily-not-enough-unpracticed');a.equal(thin.shownAsNew,0);a.equal(thin.words,undefined);
const confirmed={...x,revision:'b'.repeat(64),status:'committed',serverVerified:true,fromCache:false,pendingWrites:false};
a.deepEqual(verifiedFront3(req,confirmed,x),fallback.slice(0,3));
for(const edit of [{pendingWrites:true},{revision:proof.revision},{status:'preview'},{uid:'unexpected-owner'},
 {day:'2026-12-21'},{words:x.words.slice().reverse()},{topik:currentTopik.slice().reverse()}])
 a.equal(verifiedFront3(req,{...confirmed,...edit},x),null);
a.equal(plan(req,proof,{...data,existingFresh:confirmed}).status,'verified-lock-unchanged');
a.equal(plan(req,proof,{...data,existingFresh:{...confirmed,words:before}}).status,'daily-locked-list-needs-review');
console.log('PASS verified 12/22 synthetic 30 fresh, excludes 21 proven rehearsals + 가정주부 + exact 간호사 TOPIK pair, different meaning survives.');
console.log('PASS date/UID/cloud authority/shortage hold; original Daily and TOPIK exact unchanged; equal locks reuse, conflicting locks held.');
console.log('PASS front three available ONLY on same-day server-ack new revision matching exact 30+TOPIK; no synthetic preview is presented as production.');
