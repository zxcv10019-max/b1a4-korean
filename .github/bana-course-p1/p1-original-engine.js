/* BANA_P1_ORIGINAL_LISTENING_ENGINE_V1
 * No state or network calls. Calendar, content verification, assignment &
 * scoring. Verified fixture bank for tests is not promoted automatically.
 */
(function(root){
'use strict';
const TYPES=Object.freeze(['response','images','place','topic','conversation-detail','announcement-detail']);
const LEVELS=Object.freeze(['entry','mid','late']);
const ko=x=>typeof x==='string'&&/[가-힣]/u.test(x);
const normalized=x=>String(x??'').normalize('NFC').trim().replace(/\s+/gu,' ');
const validID=x=>typeof x==='string'&&/^bana-original-listen-[a-z0-9-]{1,59}$/.test(x);
const pathOK=(p,ext)=>typeof p==='string'&&p.length<=200&&!p.split('/').includes('..')&&
  new RegExp('^(?:\\./)?[a-z0-9_-]+(?:/[a-z0-9_-]+)*/[a-z0-9_.-]+\\.(?:'+ext+')$','i').test(p);
const audOK=a=>a?.verified===true&&pathOK(a.src,'mp3|ogg|wav')&&typeof a.sha256==='string'&&
  /^[a-f0-9]{64}$/.test(a.sha256)&&Number.isFinite(a.seconds)&&a.seconds>=0.65&&a.seconds<=180;
const imageOK=o=>pathOK(o?.visual?.src??o?.visual?.path,'svg|png|webp');
const levelFor=w=>w<=5?'entry':w<=11?'mid':'late';
const seal=x=>Object.freeze(x);
function prepare(manifest){
  if(!manifest||manifest.schema!==1||!Number.isInteger(manifest.activeFromDay)||!Array.isArray(manifest.questions))throw Error('ol-manifest');
  const rows=manifest.questions, seen=new Set(), scripts=new Set(), audio=new Set();
  const bank=new Map();
  for(const source of rows){
    const q=source;
    if(!q||!validID(q.id)||seen.has(q.id)||!TYPES.includes(q.type)||!LEVELS.includes(q.level)||!ko(q.promptKo)||!q.promptZh||
       !Array.isArray(q.turns)||!q.turns.length||!q.turns.every(t=>['F','M'].includes(t.speaker)&&ko(t.ko)&&t.zh)||
       !Array.isArray(q.options)||q.options.length!==4||new Set(q.options.map(o=>normalized(o.ko))).size!==4||
       !q.options.every(o=>ko(o.ko)&&o.zh&&(q.type!=='images'||imageOK(o)))||
       !Number.isInteger(q.answerIndex)||q.answerIndex<0||q.answerIndex>3||!ko(q.clueKo)||!q.whyZh||!audOK(q.audio))throw Error('ol-unverified-item:'+q?.id);
    const script=q.turns.map(t=>normalized(t.ko).replace(/[\s\p{P}]/gu,'')).join('|');
    if(scripts.has(script)||audio.has(q.audio.sha256))throw Error('ol-duplicate:'+q.id);
    scripts.add(script);audio.add(q.audio.sha256);seen.add(q.id);
    bank.set(q.id,seal({...q,audio:seal({...q.audio}),turns:seal(q.turns.map(t=>seal({...t}))),
      options:seal(q.options.map(o=>seal({...o,visual:o.visual?seal({...o.visual}):undefined}))),
      lexemes:seal(Array.isArray(q.lexemes)?[...new Set(q.lexemes.map(normalized).filter(ko))]:[])}));
  }
  const counts=LEVELS.flatMap(level=>TYPES.map(type=>({level,type,minimum:level==='entry'?25:30,
    actual:rows.filter(q=>q.type===type&&q.level===level).length})));
  if(manifest.releaseApproved!==true||counts.some(v=>v.actual<v.minimum))throw Error('ol-insufficient-verified-inventory');
  function plan(start,d){
    if(!Number.isInteger(start)||!Number.isInteger(d)||d<Math.max(start,manifest.activeFromDay))return null;
    // Difficulty follows the course start week. Study weeks have Mon–Sat slots; Sunday is review.
    const weekday=((d+4)%7+7)%7;
    if(weekday===0)return null;
    const from=start-(((start+3)%7+7)%7),week=1+Math.floor((d-from)/7);
    if(week<1||week>17)return null;
    return {level:levelFor(week),needed:TYPES.filter((_,i)=>i!==(week+weekday-2)%6),week};
  }
  function compatible(ids,slot){
    return !!slot&&Array.isArray(ids)&&ids.length===5&&new Set(ids).size===5&&ids.every((id,i)=>{
      const q=bank.get(id);return q?.type===slot.needed[i]&&q.level===slot.level;
    });
  }
  function assign(slot,used,current,learned){
    if(!slot)return null;
    const known=new Set(Array.from(learned||[],normalized)), fresh=new Set(Array.from(current||[],normalized));
    const points=q=>q.lexemes.reduce((a,w)=>a+(fresh.has(w)?5:known.has(w)?1:0),0)/Math.max(1,q.lexemes.length);
    const ids=slot.needed.map(type=>[...bank.values()].filter(x=>x.type===type&&x.level===slot.level&&!used.has(x.id))
      .sort((a,b)=>points(b)-points(a)||a.id.localeCompare(b.id))[0]?.id);
    return compatible(ids,slot)?ids:null;
  }
  function score(row){
    if(!row||row==='!'||!row[7])return null;
    const [ids,,,,,answers,plays]=row;
    if(!ids.every(id=>bank.has(id)))return null;
    const missed=ids.filter((id,i)=>bank.get(id).answerIndex!==answers[i]);
    return {correct:5-missed.length,total:5,missed,plays:[...plays],retryDue:missed.length>1};
  }
  return seal({plan,compatible,assign,score,get:id=>bank.get(id),version:manifest.catalogVersion});
}
root.BanaOriginalListeningEngine=seal({prepare,pathOK});
if(typeof module!=='undefined')module.exports=root.BanaOriginalListeningEngine;
})(typeof window==='undefined'?globalThis:window);
