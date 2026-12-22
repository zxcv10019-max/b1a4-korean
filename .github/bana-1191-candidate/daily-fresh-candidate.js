(function(root){
'use strict';
const DAY='2026-12-22', FIELD='_banaDailyFreshDec22V1';
const obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const norm=s=>typeof s==='string'?s.normalize('NFC').trim():'';
const row=r=>Array.isArray(r)&&r.length===2&&/^[가-힣]+(?: [가-힣]+){0,3}$/u.test(norm(r[0]))&&r[0].length<=30&&typeof r[1]==='string'&&/[㐀-鿿]/u.test(r[1])&&r[1].length<=120&&norm(r[1])!=='中文資料尚未同步';
const clean=r=>[norm(r[0]),norm(r[1])];
const key=r=>JSON.stringify(clean(r));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const whole=rs=>Array.isArray(rs)&&rs.length===30&&rs.every(row)&&new Set(rs.map(r=>norm(r[0]))).size===30;
const fail=code=>{throw Error('daily-'+code)};
const sensitive=x=>new TextEncoder().encode(JSON.stringify(x)).length;
const pairs=x=>new Set(x.map(key));
const safeCount=n=>Number.isSafeInteger(n)&&n>=0;
const archived=a=>obj(a)&&Array.isArray(a.core)&&(a.core.length>0||a.source==='server-no-day-row');

function plan({uid,day,revision,topik,pool,history,archive,heldHistoryCount=0,provenReviewSlots=null}) {
 if(!uid||day!==DAY||!/^[a-f0-9]{64}$/u.test(revision)||!whole(topik)||!Array.isArray(pool)||!pool.every(row)||!Array.isArray(history)||!history.every(row)||!archived(archive)||!safeCount(heldHistoryCount)||!(provenReviewSlots===null||safeCount(provenReviewSlots)&&provenReviewSlots<=30))fail('evidence-insufficient');
 const blocked=pairs([...topik,...history,['가정주부','家庭主婦']]);
 const chosen=[],used=new Set();
 for(const x of pool){
  const [ko,zh]=clean(x);
  if(ko==='은전기가'||blocked.has(key(x))||used.has(ko))continue;
  chosen.push([ko,zh]);used.add(ko);
  if(chosen.length===30)break;
 }
 if(!whole(chosen))fail('new-word-shortage');
 const r={v:1,uid,day,id:revision,topik:structuredClone(topik),words:chosen,archive:structuredClone(archive),heldHistoryCount,provenReviewSlots,answers:{ko:[],zh:[],missed:[]},status:'active'};
 if(sensitive(r)>75000)fail('archive-size');
 return r;
}
function validate(r,uid,day,topik) {
 if(!obj(r)||r.v!==1||r.status!=='active'||r.uid!==uid||r.day!==DAY||day!==DAY||!/^[a-f0-9]{64}$/u.test(r.id)||!whole(r.words)||!whole(r.topik)||!same(r.topik,topik)||
 !archived(r.archive)||!(r.heldHistoryCount==null||safeCount(r.heldHistoryCount))||!(r.provenReviewSlots==null||safeCount(r.provenReviewSlots)&&r.provenReviewSlots<=30)||sensitive(r)>76500||r.words.some(w=>w[0]==='은전기가'||pairs(topik).has(key(w)))||
 !['ko','zh','missed'].every(k=>Array.isArray(r.answers?.[k])&&new Set(r.answers[k]).size===r.answers[k].length&&r.answers[k].every(w=>r.words.some(x=>x[0]===w))))fail('receipt-invalid');
 return r;
}
function acknowledge(proposed,r,answer){
 if(!r||!proposed||proposed.uid!==r.uid||proposed.day!==r.day||proposed.id!==r.id||
 !same(r.words,proposed.words)||!same(r.topik,proposed.topik)||!same(r.archive,proposed.archive)||r.heldHistoryCount!==proposed.heldHistoryCount||r.provenReviewSlots!==proposed.provenReviewSlots)return false;
 return !answer||r.answers[answer.correct?answer.mode:'missed'].includes(answer.word);
}
function grade(r,answer){
 if(!['ko','zh'].includes(answer?.mode)||typeof answer.correct!=='boolean'||!r.words.some(w=>w[0]===answer.word))fail('answer-invalid');
 const k=answer.correct?answer.mode:'missed';
 return r.answers[k].includes(answer.word)?r:{...r,answers:{...r.answers,[k]:[...r.answers[k],answer.word]}};
}
root.BanaDailyFreshCandidate=Object.freeze({DAY,FIELD,row,whole,plan,validate,acknowledge,grade});
})(globalThis);
