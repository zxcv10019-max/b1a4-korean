(function(root){
'use strict';
const FIELD='_banaDailyReallocationV1', REQUIRED=['web','windows','android'];
const copy=x=>structuredClone(x);
const fail=x=>{throw Error(x);};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const cleanRow=([ko,zh])=>[ko.normalize('NFC').trim(),zh.normalize('NFC').trim()];
const key=w=>JSON.stringify(cleanRow(w));
const legit=w=>Array.isArray(w)&&w.length===2&&w.every(s=>typeof s==='string'&&s.trim()&&s.length<=120)&&w[1]!=='中文資料尚未同步';
const whole=w=>Array.isArray(w)&&w.length===30&&w.every(legit)&&new Set(w.map(x=>cleanRow(x)[0])).size===30;
function choose(pool,topik,mastered){
 if(!whole(topik)||!Array.isArray(pool)||!Array.isArray(mastered)||!mastered.every(legit))fail('daily-proof-incomplete');
 const blocked=new Set([...topik,...mastered,['은전기가','司機']].map(key)), used=new Set(), chosen=[];
 for(const w of pool){if(!legit(w))continue; const row=cleanRow(w); if(blocked.has(key(row))||used.has(row[0]))continue; used.add(row[0]); chosen.push(row); if(chosen.length===30)break;}
 if(!whole(chosen))fail('daily-new-word-shortage');return chosen;
}
function reduce({kind,uid,day,proof,source,answer},snapshot){
 if(!uid||snapshot.uid!==uid||snapshot.date!==day||snapshot.server!==true||snapshot.pending!==false)fail('daily-cloud-proof-required');
 const old=snapshot.receipt;
 if(kind==='rollback'){
   if(!old||old.uid!==uid||old.day!==day||!proof?.id||old.id!==proof.id)fail('daily-rollback-mismatch');
   return old.status==='rolled-back'?null:{...old,status:'rolled-back'};
 }
 if(!whole(snapshot.topik)||!snapshot.topikStamp)fail('daily-topik-incomplete');
 if(kind==='prepare'){
  if(old){if(old.uid!==uid||old.day!==day||old.topikStamp!==snapshot.topikStamp||!whole(old.words))fail('daily-existing-receipt-conflict');return null;}
  if(!source?.id||!snapshot.archive||!Array.isArray(snapshot.archive.variants)||!snapshot.archive.variants.length||source.archiveStamp!==snapshot.archiveStamp)fail('daily-archive-incomplete');
  if(!Array.isArray(snapshot.mastered)||!Array.isArray(source.mastered))fail('daily-mastery-not-verified');
  const words=choose(source.pool,snapshot.topik,[...snapshot.mastered,...source.mastered]);
  const pending={v:1,uid,day,id:source.id,topikStamp:snapshot.topikStamp,topik:copy(snapshot.topik),archive:copy(snapshot.archive),words,readbacks:{},answers:{ko:[],zh:[],missed:[]},status:'pending'};
  if(new TextEncoder().encode(JSON.stringify(pending)).length>95000)fail('daily-archive-size');
  return pending;
 }
 if(!old||old.uid!==uid||old.day!==day||old.id!==proof?.id||old.topikStamp!==snapshot.topikStamp||!same(old.topik,snapshot.topik))fail('daily-receipt-or-topik-changed');
 if(kind==='readback'){
  if(old.status!=='pending'||!REQUIRED.includes(proof.platform)||!proof.version||!same(old.words,proof.words))fail('daily-readback-mismatch');
  return old.readbacks[proof.platform]===proof.version?null:{...old,readbacks:{...old.readbacks,[proof.platform]:proof.version}};
 }
 if(kind==='activate'){
  if(old.status!=='pending'||!proof.version||!REQUIRED.every(k=>old.readbacks[k]===proof.version))fail('daily-three-platforms-not-verified');
  return {...old,status:'active'};
 }
 if(kind==='answer'){
  if(old.status!=='active'||!['ko','zh'].includes(answer?.mode)||typeof answer.correct!=='boolean'||!old.words.some(w=>w[0]===answer.word))fail('daily-answer-inactive');
  const k=answer.correct?answer.mode:'missed';
  if(old.answers[k].includes(answer.word))return null;
  return {...old,answers:{...old.answers,[k]:[...old.answers[k],answer.word]}};
 }
 fail('daily-operation-unknown');
}
root.BanaDailyReleaseCore=Object.freeze({FIELD,choose,reduce,whole});
})(globalThis);
