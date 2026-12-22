/* Stage only: pure owner/date-scoped planning; never sends, saves or activates. */
(function(root){'use strict';
const LIMIT=30, FIELD='_banaDailyFreshByDateCandidateV1';
const id=/^[A-Za-z0-9_-]{1,128}$/, hex=/^[a-f0-9]{64}$/;
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const copy=x=>structuredClone(x);
const arr=x=>Array.isArray(x)?x:[];
const nfc=x=>typeof x==='string'?x.normalize('NFC').trim().replace(/\s+/gu,' '):'';
const koKey=x=>nfc(x).replace(/\s/gu,'');
const validDate=x=>typeof x==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
const valid=w=>Array.isArray(w)&&w.length===2&&nfc(w[0])&&nfc(w[1])&&w[0].length<=120&&w[1].length<=300&&!/^中文資料尚未同步$/u.test(nfc(w[1]));
const rows=xs=>arr(xs).filter(valid).map(w=>w.map(nfc));
const pair=w=>JSON.stringify([koKey(w[0]),nfc(w[1])]);
const whole=xs=>Array.isArray(xs)&&xs.length===LIMIT&&xs.every(valid)&&new Set(xs.map(w=>koKey(w[0]))).size===LIMIT;
const stop=(status,extra)=>({status,...extra,activationAllowed:false});
function check(req,proof){
 return req&&typeof req.uid==='string'&&id.test(req.uid)&&validDate(req.day)&&req.day===req.todayTaipei&&
  proof?.uid===req.uid&&proof.day===req.day&&proof.serverVerified===true&&proof.fromCache===false&&proof.pendingWrites===false&&
  proof.historyComplete===true&&proof.poolFromVerifiedSource===true&&hex.test(proof.revision||'');
}
function historical(history,day){
 const set=new Set();
 for(const on of history){
  if(!validDate(on?.day)||on.day>=day||!Array.isArray(on.variants)||!on.variants.length)throw Error('daily-history-date-or-shape-unverified');
  for(const row of on.variants){
   if(!Array.isArray(row?.ids)||new Set(row.ids.map(koKey)).size!==row.ids.length||row.ids.some(w=>!koKey(w)))throw Error('daily-history-date-or-shape-unverified');
   const allowed=new Set(row.ids);
   const evidence=[...arr(row.passed),...arr(row.recognition),...arr(row.missed),...arr(row.check15?.answers).filter(x=>Array.isArray(x)&&typeof x[1]==='boolean').map(x=>x[0])];
   if(evidence.some(w=>!allowed.has(w)))throw Error('daily-history-record-unmatched');
   for(const w of evidence)set.add(koKey(w));
  }
 }
 return set;
}
function plan(req,proof,data){
 if(!check(req,proof))return stop('daily-authority-unverified');
 if(!data||!Array.isArray(data.topik)||!data.topik.length||data.topik.some(x=>!validDate(x?.day)||x.day>req.day))
   return stop('daily-topik-authority-unverified');
 const thisTopik=data.topik.filter(x=>x.day===req.day).map(t=>t.rows);
 if(!thisTopik.length||thisTopik.some(r=>!whole(r))||thisTopik.some(r=>!eq(r.map(w=>w.map(nfc)),thisTopik[0].map(w=>w.map(nfc)))))
   return stop('daily-topik-authority-unverified');
 if(!Array.isArray(data.dailyHistory)||!Array.isArray(data.topikMastered)||data.topikMastered.some(w=>!valid(w))||
    !Array.isArray(data.pool)||!Array.isArray(data.explicitExcludedPairs)||data.explicitExcludedPairs.some(w=>!valid(w)))
   return stop('daily-history-or-source-unverified');
 const topik=rows(thisTopik[0]),tKeys=new Set(topik.map(pair)),mKeys=new Set(data.topikMastered.map(pair));
 const eKeys=new Set(data.explicitExcludedPairs.map(pair));
 let practiced;
 try{practiced=historical(data.dailyHistory,req.day);}catch(e){return stop(e.message);}
 const perRow=w=>{
  if(tKeys.has(pair(w)))return 'topik-exact-pair';
  if(eKeys.has(pair(w)))return 'owner-confirmed-revisit';
  if(mKeys.has(pair(w)))return 'topik-mastered-exact-pair';
  if(practiced.has(koKey(w[0])))return 'daily-prior-attempt';
  if(koKey(w[0])==='은전기가')return 'typo-source-unverified';
  return null;
 };
 const locked=data.existingFresh??null,original=data.originalToday??null;
 if(locked&&(locked.uid!==req.uid||locked.day!==req.day||!whole(locked.words)||!eq(rows(locked.topik),topik)))return stop('daily-fresh-receipt-conflict');
 if(original&&(original.uid!==req.uid||original.day!==req.day||!whole(original.words)))return stop('daily-original-unverified');
 // A once-committed list never reshuffles on subsequent reads or disputes.
 if(locked&&locked.words.some(perRow))return stop('daily-locked-list-needs-review',{originalPreserved:true});
 const chosen=[],used=new Set(),replaced={};
 for(const w of rows(original?.words||[])){
  const reason=perRow(w);
  if(reason)replaced[reason]=(replaced[reason]||0)+1;
 }
 for(const w of (locked?rows(locked.words):[...rows(original?.words),...rows(data.pool)])){
  const k=koKey(w[0]);if(used.has(k)||perRow(w))continue;
  chosen.push(w);used.add(k);if(chosen.length===LIMIT)break;
 }
 if(!whole(chosen))return stop('daily-not-enough-unpracticed',{freshCandidateCount:chosen.length,shownAsNew:0});
 return stop(locked?'verified-lock-unchanged':'prepared-not-committed',{
  uid:req.uid,day:req.day,basedOn:proof.revision,words:chosen,topik:copy(topik),replaced,
  legacyUntouched:true, originalRetained:original?copy(original):null,
  oldDatedReceiptRetained:data.oldDatedReceipt?copy(data.oldDatedReceipt):null,
  targetField:FIELD, note:'Candidate only. Seal to a separate day-scoped record; never update Daily original, prior date, or TOPIK.'
 });
}
function verifiedFront3(req,readBack,proposed){
 // Both the owner/date and a separate server ack must correspond to the exact
 // proposed 30 words. Preview contents alone do not qualify as final.
 if(!proposed||proposed.status!=='prepared-not-committed'||
  !readBack||readBack.uid!==req.uid||proposed.uid!==req.uid||readBack.day!==req.day||proposed.day!==req.day||req.day!==req.todayTaipei||
  !hex.test(readBack.revision||'')||readBack.revision===proposed.basedOn||
  readBack.status!=='committed' || readBack.serverVerified!==true||readBack.fromCache!==false||readBack.pendingWrites!==false||
  !whole(readBack.words)||!eq(readBack.words,proposed.words)||!eq(readBack.topik,proposed.topik))return null;
 return copy(readBack.words.slice(0,3));
}
root.BanaDailyFreshCandidate=Object.freeze({FIELD,plan,verifiedFront3});
if(typeof module==='object')module.exports=root.BanaDailyFreshCandidate;
})(globalThis);
