const clock=v=>Number.isSafeInteger(v)&&v>1500000000000&&v<8640000000000000;
const compactRetries=r=>tidy(r,hash,x=>clock(x)?x:null);
const compactStamps=r=>tidy(r,dayKey,x=>clock(x)?x:null);
const sprintIds=values=>Array.isArray(values)&&values.length<=40&&values.every(x=>typeof x==='string'&&/^[a-zA-Z0-9:_-]{1,100}$/.test(x))?values.slice():null;
function compactSprintRow(z,key){
  const r=obj(z),ids=sprintIds(r.ids);
  if(!ids||!ids.length||new Set(ids).size!==ids.length||r.total!==ids.length||!Number.isInteger(r.correct)||
     r.correct<0||r.correct>r.total||!clock(r.finishedAt)||(key==='reading'&&r.timed!==true))return null;
  return {ids,correct:r.correct,total:r.total,finishedAt:r.finishedAt,...(key==='reading'?{timed:true}:{})};
}
const sprintKeys=['dictation','reading','weak'];
const compactSprints=map=>tidy(map,dayKey,rows=>{
  const packet=tidy(rows,key=>sprintKeys.includes(key),compactSprintRow);
  return Object.keys(packet).length?packet:null;
});
const chooseProof=(a,b)=>a.correct!==b.correct?(a.correct>b.correct?a:b):
  a.finishedAt!==b.finishedAt?(a.finishedAt<b.finishedAt?a:b):JSON.stringify(a)<=JSON.stringify(b)?a:b;
