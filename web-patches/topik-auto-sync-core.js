/* TOPIK progress only. The account's notes, decks and backup payload are untouched. */
((root)=>{
'use strict';
const obj=x=>x&&Object.getPrototypeOf(x)===Object.prototype?x:{};
const arr=x=>Array.isArray(x)?x:[];
const str=(v,n=200)=>typeof v==='string'&&v.length<=n?v:'';
const count=(v,m)=>Number.isInteger(v)&&v>=0&&v<=m?v:0;
const clock=v=>Number.isSafeInteger(v)&&v>=946684800000&&v<=8640000000000000?v:0;
const dayKey=k=>/^\d{5}$/.test(k)&&+k>=19000&&+k<=50000;
const weekKey=k=>/^(?:[1-9]|1[0-7])$/.test(k);
const topicKey=k=>/^[a-z][a-z-]{0,40}$/.test(k);
const qKey=k=>/^(?:read|listen)\d{1,2}$/.test(k);
const idKey=k=>/^tp_\d{10,13}(?:-[a-z0-9]{1,20}){0,3}$/.test(k);
const sides=['read','listen'];
const modes=new Set(['full','read','short','wrong','short-read','short-listen','prep-read','prep-listen','muse17-read','muse17-listen','muse17-check']);
const historyLimit=60, maxBytes=420000;
const bytes=s=>new TextEncoder().encode(s).length;
const json=x=>JSON.stringify(x);
const keys=(a,b)=>[...new Set([...Object.keys(obj(a)),...Object.keys(obj(b))])].sort();
const dict=(a,b,keep,value)=>Object.fromEntries(keys(a,b).filter(keep).flatMap(k=>{
  const v=value(a?.[k],b?.[k],k);return v===undefined||v===null?[]:[[k,v]];
}));
const union=(a,b)=>[...new Set([...arr(a),...arr(b)])].sort();
function exam(raw,done){
  const r=obj(raw),mode=r.mode,started=clock(r.started);
  if(!idKey(str(r.id,80))||!modes.has(mode)||!started||!Array.isArray(r.ids)||r.ids.length<1||r.ids.length>70||
     new Set(r.ids).size!==r.ids.length||!r.ids.every(id=>qKey(str(id,12)))||!sides.includes(r.section)||
     !Number.isInteger(r.pos)||r.pos<0||r.pos>=r.ids.length||!clock(r.deadline))return null;
  const answers=dict(r.answers,null,k=>r.ids.includes(k),x=>Number.isInteger(x)&&x>=0&&x<=3?x:null);
  const flags=union(r.flags,[]).filter(k=>r.ids.includes(k));
  const out={id:r.id,mode,ids:r.ids.slice(),answers,flags,pos:r.pos,section:r.section,started,deadline:r.deadline};
  for(const k of ['shortSectionAnswered','shortRoundComplete'])if(typeof r[k]==='boolean')out[k]=r[k];
  if(!done)return out;
  const finished=clock(r.finished);
  if(!finished)return null;
  const read=arr(r.ids).filter(x=>x.startsWith('read')).length, listen=r.ids.length-read;
  const checks=dict(r.banaUnderstandingV1,null,k=>r.ids.includes(k),(x)=>{
    const row=dict(x,null,k=>k==='prompt'||k==='answer',v=>typeof v?.ok==='boolean'&&str(v.selected,500)?{ok:v.ok,selected:v.selected}:null);
    return Object.keys(row).length?row:null;
  });
  return {...out,finished,score:{listening:{correct:count(r.score?.listening?.correct,listen),total:listen},
     reading:{correct:count(r.score?.reading?.correct,read),total:read},correct:count(r.score?.correct,r.ids.length),total:r.ids.length},
     ...(Object.keys(checks).length?{banaUnderstandingV1:checks}:{})};
}
function result(a,b){
  // Original submitted answers are immutable. Do not blend two submissions.
  if(a.finished!==b.finished||a.mode!==b.mode||json(a.ids)!==json(b.ids)||json(a.answers)!==json(b.answers))
    return a.finished>b.finished?a:b.finished>a.finished?b:json(a)<=json(b)?a:b;
  const checks=dict(a.banaUnderstandingV1,b.banaUnderstandingV1,qKey,(x,y)=>dict(x,y,()=>true,(m,n)=>{
    if(!m||!n)return m||n;
    // A conflicting comprehension answer must not silently become a pass.
    return m.ok!==n.ok?(m.ok?n:m):m.selected<=n.selected?m:n;
  }));
  return {...a,...(Object.keys(checks).length?{banaUnderstandingV1:checks}:{})};
}
function history(x,y){
  const map=new Map();
  for(const raw of [...arr(x),...arr(y)]){
    const r=exam(raw,true);if(!r)continue;
    map.set(r.id,map.has(r.id)?result(map.get(r.id),r):r);
  }
  return [...map.values()].sort((a,b)=>b.finished-a.finished||a.id.localeCompare(b.id)).slice(0,historyLimit);
}
function held(raw,side){
  const attempt=exam(raw?.attempt,false),millis=count(raw?.millis,12*60000);
  return attempt&&attempt.mode==='short-'+side&&attempt.section===side&&millis?
    {millis,attempt,parkedAt:clock(raw.parkedAt)||attempt.started}:null;
}
function split(x,y,doneHistory){
  const a=obj(x),b=obj(y),roundAt=Math.max(clock(a.roundAt),clock(b.roundAt));
  const current=[a,b].filter(r=>clock(r.roundAt)===roundAt);
  const submitted=new Set(doneHistory.map(r=>r.id));
  const done={},paused={};
  for(const side of sides){
    const finished=current.map(r=>r.done?.[side]).filter(id=>idKey(str(id,80))).sort();
    if(finished.length)done[side]=finished.at(-1);
    else{
      const byId=new Map();
      for(const round of current){
        const list=Array.isArray(round.paused?.[side])?round.paused[side]:[round.paused?.[side]];
        for(const raw of list){
          const v=held(raw,side);
          if(!v||submitted.has(v.attempt.id))continue;
          const prev=byId.get(v.attempt.id);
          if(!prev||v.parkedAt>prev.parkedAt||v.parkedAt===prev.parkedAt&&json(v)<json(prev))byId.set(v.attempt.id,v);
        }
      }
      if(byId.size)paused[side]=[...byId.values()].sort((a,b)=>Object.keys(b.attempt.answers).length-Object.keys(a.attempt.answers).length||
        b.parkedAt-a.parkedAt||a.attempt.id.localeCompare(b.attempt.id)).slice(0,6);
    }
  }
  return {roundAt,done,paused};
}
function grammar(raw){
  const s=obj(raw),records=Array.from({length:5},(_,i)=>arr(s.records?.[i]).filter(x=>
    Number.isInteger(x?.context)&&x.context>=0&&x.context<6&&typeof x.ok==='boolean').slice(0,6).map(x=>({context:x.context,ok:x.ok})));
  const ledger=arr(s.ledger).filter(x=>Number.isInteger(x?.skill)&&x.skill>=0&&x.skill<5&&Number.isInteger(x.context)&&x.context>=0&&x.context<6&&typeof x.missed==='boolean')
    .map(x=>({skill:x.skill,context:x.context,missed:x.missed,lastWrongDay:Number.isInteger(x.lastWrongDay)&&dayKey(String(x.lastWrongDay))?x.lastWrongDay:null})).slice(0,30);
  const ctxt=x=>Number.isInteger(x)&&x>=0&&x<6?x:-1;
  return {read:s.read===true,records,ledger,cycle:count(s.cycle,10000),
    usedBefore:Array.from({length:5},(_,i)=>ctxt(s.usedBefore?.[i])),lastContext:ctxt(s.lastContext)};
}
function joinGrammar(x,y){
  const a=grammar(x),b=grammar(y),cycle=Math.max(a.cycle,b.cycle);
  const ledger=new Map();
  for(const r of [...a.ledger,...b.ledger]){
    const key=r.skill+':'+r.context, old=ledger.get(key),d=Math.max(r.lastWrongDay||0,old?.lastWrongDay||0);
    ledger.set(key,{...r,missed:r.missed||old?.missed===true,lastWrongDay:d||null});
  }
  const records=a.records.map((rows,i)=>{
    const byContext=new Map();
    for(const [list,c] of [[rows,a.cycle],[b.records[i],b.cycle]]){
      for(const r of list)if(r.ok||c===cycle)byContext.set(r.context,{context:r.context,ok:r.ok||byContext.get(r.context)?.ok===true});
    }
    return [...byContext.values()].sort((a,b)=>a.context-b.context);
  });
  const usedBefore=a.usedBefore.map((v,i)=>a.cycle===b.cycle?Math.max(v,b.usedBefore[i]):a.cycle>b.cycle?v:b.usedBefore[i]);
  const lastContext=a.cycle===b.cycle?Math.max(a.lastContext,b.lastContext):a.cycle>b.cycle?a.lastContext:b.lastContext;
  return {read:a.read||b.read,records,ledger:[...ledger].sort(([a],[b])=>a.localeCompare(b)).map(([,r])=>r),cycle,usedBefore,lastContext};
}
function priorGrammar(a,b){
  const x=obj(a),y=obj(b),newer=!a?y:!b?x:x.attempts!==y.attempts?(count(x.attempts,1000000)>count(y.attempts,1000000)?x:y):
    arr(x.answers).length>arr(y.answers).length?x:arr(x.answers).length<arr(y.answers).length?y:json(x)<=json(y)?x:y;
  const choices=r=>arr(r).slice(0,5).map(s=>str(s,200));
  const read=union(x.read,y.read).filter(k=>topicKey(str(k,41)));
  const latest=choices(newer.last);
  return {read,answers:choices(newer.answers),last:latest.length===5?latest:null,active:!!newer.active,
    attempts:Math.max(count(x.attempts,1000000),count(y.attempts,1000000)),best:Math.max(count(x.best,5),count(y.best,5))};
}
function grade(x,y,weekly){
  const fields=level=>level===2?['listen','read','write']:['listen','read'];
  const withTotal=(state)=>{
    const keys=fields(state.level);
    return {...state,total:keys.every(k=>Number.isInteger(state[k]))?keys.reduce((s,k)=>s+state[k],0):null};
  };
  const normal=a=>{
    if(!Number.isInteger(a?.edition)||a.edition<1||a.edition>300||!clock(a.saved))return null;
    const part=(k,max=100)=>Number.isInteger(a[k])&&a[k]>=0&&a[k]<=max?a[k]:null;
    if(weekly)return {edition:a.edition,read:part('read'),listen:part('listen'),saved:a.saved};
    if(![1,2].includes(a.level))return null;
    const item={edition:a.edition,level:a.level,listen:part('listen'),read:part('read'),
      write:a.level===2?part('write'):null,saved:a.saved,scoreTimes:{}};
    for(const k of fields(a.level)){
      const at=clock(a.scoreTimes?.[k])||(item[k]!==null?a.saved:0);
      if(at)item.scoreTimes[k]=at;
    }
    return withTotal(item);
  };
  const a=normal(x),b=normal(y);
  if(!a||!b)return a||b;
  const [fresh,old]=a.saved>b.saved||a.saved===b.saved&&json(a)<=json(b)?[a,b]:[b,a];
  if(a.edition!==b.edition)return fresh;
  if(weekly)return {...fresh,read:fresh.read??old.read,listen:fresh.listen??old.listen};
  if(a.level!==b.level)return fresh;
  const item={...fresh,scoreTimes:{}};
  for(const k of fields(fresh.level)){
    const first=a.scoreTimes[k]||0,second=b.scoreTimes[k]||0;
    const from=first>second?a:second>first?b:first>0&&a[k]===null?a:first>0&&b[k]===null?b:fresh;
    item[k]=from[k];
    if(from.scoreTimes[k])item.scoreTimes[k]=from.scoreTimes[k];
  }
  return withTotal(item);
}
function join(a,b){
  const h=history(a?.history,b?.history);
  const flags=dict(a?.flags,b?.flags,dayKey,(x,y)=>{
    const row={};
    for(const k of sides){
      const mark=v=>v===true?{on:true,at:0}:typeof v?.on==='boolean'&&
        (v.at===0||clock(v.at))?{on:v.on,at:v.at}:null;
      const p=mark(x?.[k]),q=mark(y?.[k]);
      if(p||q)row[k]=!p?q:!q?p:p.at>q.at?p:q.at>p.at?q:p.on?p:q;
    }
    return Object.keys(row).length?row:null;
  });
  return {v:1,history:h,split:split(a?.split,b?.split,h),flags,
    grammar:dict(a?.grammar,b?.grammar,dayKey,(x,y)=>dict(x,y,topicKey,joinGrammar)),
    weeklyGrammar:dict(a?.weeklyGrammar,b?.weeklyGrammar,weekKey,priorGrammar),
    past:dict(a?.past,b?.past,weekKey,(x,y)=>grade(x,y,true)),
    records:dict(a?.records,b?.records,k=>/^[12]:\d{1,3}$/.test(k),(x,y)=>grade(x,y,false))};
}
const encode=x=>{const s=json(join(x));if(bytes(s)>maxBytes)throw Error('limit');return s;};
const decode=raw=>{
  if(raw==null)return join();
  if(typeof raw!=='string'||bytes(raw)>maxBytes)throw Error('format');
  const value=JSON.parse(raw);
  if(value?.v!==1)throw Error('format');
  return join(value);
};
const api={join,encode,decode,bytes,historyLimit,idKey};
root.BanaTopikPracticeMerge=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
