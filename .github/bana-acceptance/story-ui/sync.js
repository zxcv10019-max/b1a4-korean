/* Account story progress only. No source-bank, score, rule or legacy migration. */
(function(root){'use strict';
const FIELD='_banaStoryProgressV1';
const copy=x=>JSON.parse(JSON.stringify(x));
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)?x:{};
const safe=x=>typeof x==='string'&&x.length<=260&&!['__proto__','constructor','prototype'].includes(x);
const day=x=>Number.isSafeInteger(+x)&&+x>0&&+x<100000;
const phases=['D1','D2','D3','D7'];
const tracks=['core','recognition'], sources=['daily','topik','reading'];
function project(data){
 const m=root.BANAStoryModel.empty();
 for(const [k,v] of Object.entries(obj(data?.weeks)))if(day(k))
   m.weeks[k]=Object.fromEntries(Object.entries(obj(v)).filter(([id,w])=>safe(id)&&w?.id===id).map(([id,w])=>[id,selectWord(w)]).filter(([,w])=>w));
 for(const [k,slot] of Object.entries(obj(data?.batches)))if(day(k)){
  const clean={};
  for(const source of sources)if(Array.isArray(slot?.[source])){
   clean[source]=slot[source].slice(0,12).flatMap(b=>{
    if(!b||b.demo||b.first!==+k||b.source!==source||!safe(b.id)||!b.id.startsWith(k+':'+source+':')||!Array.isArray(b.targets)||!b.targets.length||b.targets.length>6)return [];
    const targets=b.targets.map(selectWord);if(targets.some(x=>!x)||new Set(targets.map(x=>x.id)).size!==targets.length)return [];
    const complete={},receipts={},variants={};
    for(const p of phases){
     if(!day(b.complete?.[p])||b.complete[p]<b.first+root.BANAStoryModel.offsets[p])continue;
     complete[p]=b.complete[p];
     const r=b.answered?.[p],items=obj(r?.responses);
     if(r?.submitted===true)receipts[p]={submitted:true,responses:Object.fromEntries(Object.entries(items).filter(([i,j])=>/^(?:[0-9]|1[0-3])$/.test(i)&&Number.isInteger(j)&&j>=0&&j<4)),practice:Object.fromEntries(Object.entries(obj(r.practice)).filter(([id,x])=>safe(id)&&x===true)),errors:Object.fromEntries(Object.entries(obj(r.errors)).filter(([id,x])=>safe(id)&&['zh','listen','ko','mix'].includes(x)))};
     const outline=b.stories?.[p]||b.variants?.[p];
     if(safe(outline?.scene)&&Array.isArray(outline.order)&&outline.order.length===targets.length&&new Set(outline.order).size===targets.length&&outline.order.every(i=>Number.isInteger(i)&&i>=0&&i<targets.length))
       variants[p]={scene:outline.scene,order:[...outline.order]};
    }
    return [{id:b.id,first:b.first,source,targets,complete,answered:receipts,variants,stories:{}}];
   });
  }
  m.batches[k]=clean;
 }
 for(const [id,byDay] of Object.entries(obj(data?.answers)))if(safe(id)){
  const days={};for(const [d,x] of Object.entries(obj(byDay)))if(day(d)){
   const y=Object.fromEntries(['zh','ko','listen','context'].filter(k=>x?.[k]===true).map(k=>[k,true]));if(Object.keys(y).length)days[d]=y;
  }
  if(Object.keys(days).length)m.answers[id]=days;
 }
 for(const [id,row] of Object.entries(obj(data?.assessments))){
   const n=id.startsWith('cycle60:')?60:id.startsWith('week150:')?150:0;
   if(!n||!safe(id)||!Array.isArray(row?.grades)||row.grades.length>n)continue;
   if(row.grades.some(q=>!q||!safe(q.word)||!['zh','listen','ko'].includes(q.mode)||typeof q.correct!=='boolean'))continue;
   m.assessments[id]={grades:row.grades.map(q=>({word:q.word,mode:q.mode,correct:q.correct}))};
 }
 // Queue remains local. The active, assigned six-word batch is stored with its progress.
 return m;
}
function selectWord(w){
 if(!safe(w?.id)||!safe(w.ko)||!safe(w.zh)||!tracks.includes(w.track)||!sources.includes(w.source)||!day(w.first)||root.BANAStoryModel.key(w.ko)!==w.id)return null;
 return {id:w.id,ko:w.ko,zh:w.zh,track:w.track,source:w.source,first:w.first};
}
function decode(v){
 if(v==null)return root.BANAStoryModel.empty();
 if(typeof v!=='string'||v.length>1000000)throw Error('story-progress-format');
 const data=JSON.parse(v);
 if(data?.v!==1||!data.batches||!data.answers||!data.weeks)throw Error('story-progress-format');
 const p=project(data);
 if(canonical(p)!==canonical({assessments:{},...data}))throw Error('story-progress-format');
 return p;
}
function merge(remote,local){
 const a=project(remote),b=project(local),same=(x,y)=>canonical(x)===canonical(y);
 for(const [k,week] of Object.entries(b.weeks)){
  const dst=a.weeks[k]??={};
  for(const [id,row] of Object.entries(week)){if(dst[id]&&!same(dst[id],row))throw Error('story-assignment-conflict');dst[id]=row;}
 }
 for(const [k,slot] of Object.entries(b.batches)){
  const dst=a.batches[k]??={};
  for(const [source,list] of Object.entries(slot)){
   if(!Object.hasOwn(dst,source)){dst[source]=copy(list);continue;}
   if(!same(dst[source].map(x=>[x.id,x.targets]),list.map(x=>[x.id,x.targets])))throw Error('story-assignment-conflict');
   list.forEach((incoming,i)=>{
    const row=dst[source][i];
    for(const p of phases)if(incoming.complete[p]){
      if(!row.complete[p]||incoming.complete[p]<row.complete[p]){
       row.complete[p]=incoming.complete[p];
       if(incoming.answered[p])row.answered[p]=incoming.answered[p];
       if(incoming.variants[p])row.variants[p]=incoming.variants[p];
      }else if(incoming.complete[p]===row.complete[p]){
       if(!row.answered[p]&&incoming.answered[p])row.answered[p]=incoming.answered[p];
       if(!row.variants[p]&&incoming.variants[p])row.variants[p]=incoming.variants[p];
      }
    }
   });
  }
 }
 for(const [id,days] of Object.entries(b.answers)){
   const dst=a.answers[id]??={};
   for(const [d,fields] of Object.entries(days))Object.assign(dst[d]??={},fields);
 }
 for(const [id,row] of Object.entries(b.assessments)){
   const old=a.assessments[id]; if(!old){a.assessments[id]=row;continue;}
   const n=Math.min(old.grades.length,row.grades.length);
   if(!same(old.grades.slice(0,n),row.grades.slice(0,n)))throw Error('story-assessment-conflict');
   if(row.grades.length>n)a.assessments[id]=row;
 }
 return a;
}
function withLocal(local,cloud){
 const merged=merge(cloud,local);
 merged.reading=local.reading||{};
 for(const [d,slot] of Object.entries(merged.batches))for(const [source,list] of Object.entries(slot))for(const b of list){
   const orig=local.batches?.[d]?.[source]?.find(x=>x.id===b.id);
   if(!orig)continue;
   b.stories=orig.stories||{};
   for(const p of phases)if(!b.complete[p]&&orig.answered?.[p])b.answered[p]=orig.answered[p];
 }
 return merged;
}
function patch(before,local){
 const merged=merge(decode(before),local), out=canonical(merged);
 if(new TextEncoder().encode(out).length>900000)throw Error('story-progress-limit');
 return before===out?before:out;
}
function transport({uidNow,refFor,transaction,storage,writeAllowed=()=>false}){
 const active=id=>uidNow()===id&&storage.getItem('banaSyncOwner')===id;
 function check(id){if(!active(id))throw Error('story-progress-owner');}
 async function checkWrite(id){
   check(id);if(await writeAllowed()!==true)throw Error('story-progress-writes-off');check(id);
 }
 return Object.freeze({uid:()=>uidNow(),active,
  async read(id){check(id);const s=await refFor(id).get();check(id);
   if(!s.exists||s.metadata?.fromCache||s.metadata?.hasPendingWrites||s.isCurrent?.()===false)throw Error('story-progress-unverified');
   return decode(s.data()?.[FIELD]);
  },
  async submit(id,state){
   await checkWrite(id);
   const saved=await transaction(async tx=>{
    check(id);const ref=refFor(id),s=await tx.get(ref);check(id);
    if(!s.exists)throw Error('story-progress-unverified');
    const before=s.data()?.[FIELD]??null,next=patch(before,state);
    if(next!==before){await checkWrite(id);tx.set(ref,{[FIELD]:next},{mergeFields:[FIELD]});}
    return next;
   });check(id);return decode(saved);
  }
 });
}
root.BanaStorySync=Object.freeze({FIELD,project,merge,decode,canonical,patch,transport,withLocal});
})(globalThis);
