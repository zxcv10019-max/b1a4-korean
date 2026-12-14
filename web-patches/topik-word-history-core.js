(function(root){
'use strict';
const days=14, variants=2;
const count=(r)=>r.recognition.length+r.dictation.length+r.seen.length+r.missed.length;
const have=(r)=>count(r)>0;
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const signature=r=>JSON.stringify(r.rows);
function join(today,input=[],extra=[],word=root.BanaTopikTodaySync){
 if(!Number.isInteger(today)||today<19000||today>50000||!Array.isArray(input)||!Array.isArray(extra)||input.length+extra.length>200)throw Error('format');
 const grouped=new Map();
 for(const raw of [...input,...extra]){
  const r=word.normalize(raw);
  if(r.day>=today||r.day<today-days)continue;
  const s=signature(r),perDay=grouped.get(r.day)||new Map(),previous=perDay.get(s);
  // Keep a deterministic quiz cursor and stable display order when snapshots arrive in different orders.
  perDay.set(s,!previous?r:word.merge(r.day,...[r,previous].sort((a,b)=>cmp(word.encode(a),word.encode(b)))));
  grouped.set(r.day,perDay);
 }
 return [...grouped].sort((a,b)=>b[0]-a[0]).flatMap(([,items])=>[...items]
  .sort((a,b)=>count(b[1])-count(a[1])||cmp(a[0],b[0])).slice(0,variants).map(([,value])=>value));
}
const api={join,days,variants,have,signature};
root.BanaTopikWordHistory=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
