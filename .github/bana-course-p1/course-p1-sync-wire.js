/* BANA_COURSE_P1_SYNC_WIRE_V1: independent authenticated sidecar. */
(function(root){
'use strict';
const MAX=96000, MIN=19000, MAXDAY=50000;
const obj=x=>x&&!Array.isArray(x)&&Object.prototype.toString.call(x)==='[object Object]'?x:{};
const day=x=>Number.isSafeInteger(x)&&x>=MIN&&x<=MAXDAY;
const numKey=x=>/^[1-9]\d{0,2}$/.test(x);
const dayKey=x=>/^\d{5}$/.test(x)&&day(Number(x));
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const examId=x=>/^tp_\d{10,13}(?:-[a-z0-9]{1,20}){0,3}$/.test(x);
const tidy=(x,check,project)=>Object.fromEntries(Object.keys(obj(x)).sort().filter(check).flatMap(k=>{
  const v=project(x[k],k);
  return v==null?[]:[[k,v]];
}));
const empty=()=>({v:1,start:null,days:{},grades:{},refs:{}});
function normalized(raw){
  const r=obj(raw);
  const start=day(r.start)?r.start:null;
  if(start===null)return empty();
  const days=tidy(r.days,k=>dayKey(k)&&+k>=start,v=>{
    if(v==='!')return v;
    if(!Array.isArray(v)||v.length!==2||!Number.isSafeInteger(v[0])||!numKey(String(v[0]))||
      !(v[1]===null||hash(v[1])))return null;
    return [v[0],v[1]];
  });
  const grades=tidy(r.grades,numKey,v=>{
    const grades=tidy(v,hash,flag=>flag==='correct'||flag==='miss'?flag:null);
    return Object.keys(grades).length?grades:null;
  });
  const refs=tidy(r.refs,examId,v=>{
    if(v==='!')return v;
    if(!Array.isArray(v)||v.length!==3||!day(v[0])||v[0]<start||
       !['listen','read'].includes(v[1])||!hash(v[2]))return null;
    return [v[0],v[1],v[2]];
  });
  return {v:1,start,days,grades,refs};
}
function decode(raw){
  if(raw==null)return empty();
  if(typeof raw!=='string'||!raw.length||new TextEncoder().encode(raw).length>MAX)throw Error('p1-limit');
  let value;
  try{value=JSON.parse(raw);}catch{throw Error('p1-format');}
  if(value?.v!==1)throw Error('p1-version');
  // Refuse suspect malformed packets rather than silently dropping their records.
  const canonical=normalized(value);
  if(JSON.stringify(canonical)!==raw)throw Error('p1-format');
  return canonical;
}
function encode(r){
  const value=JSON.stringify(normalized(r));
  if(new TextEncoder().encode(value).length>MAX)throw Error('p1-limit');
  return value;
}
function merge(a,b){
  const x=normalized(a),y=normalized(b);
  const join=(p,q,reduce)=>tidy({...p,...q},()=>true,(_,k)=>{
    if(!Object.hasOwn(p,k)||!Object.hasOwn(q,k))return p[k]??q[k];
    return reduce(p[k],q[k]);
  });
  const equalOrConflict=(p,q)=>JSON.stringify(p)===JSON.stringify(q)?p:'!';
  return normalized({start:x.start===null?y.start:y.start===null?x.start:Math.min(x.start,y.start),
    days:join(x.days,y.days,equalOrConflict),
    grades:join(x.grades,y.grades,(p,q)=>join(p,q,(j,k)=>j==='correct'||k==='correct'?'correct':'miss')),
    refs:join(x.refs,y.refs,equalOrConflict)});
}
const api=Object.freeze({empty,encode,decode,merge,normalized,hash,examId});
root.BanaCourseP1SyncWire=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
