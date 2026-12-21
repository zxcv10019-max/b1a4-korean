/* BANA_STORY_FLOW_MODEL_V1 – isolated data; never edits a source deck. */
(function(root){'use strict';
const key=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/\s+/gu,'');
const tf=d=>Number.isSafeInteger(d)&&d>0;
const limits={core:50,recognition:100};
const offsets={D1:0,D2:1,D3:2,D7:6};
const map=x=>x&&Object.getPrototypeOf(x)===Object.prototype?x:{};
function canonical(v,source){
 const ko=String(v?.ko??'').normalize('NFC').trim(), zh=String(v?.zh??'').normalize('NFC').trim(), id=key(v?.lemma||ko);
 return ko&&zh&&/^[가-힣][가-힣\s·-]{0,46}$/u.test(ko)&&id?{ko,zh:zh.slice(0,260),id,source}:null;
}
function hash(x){let h=2166136261;for(const c of x)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function ordered(rows,salt){return [...rows].sort((a,b)=>hash(salt+'|'+a.id)-hash(salt+'|'+b.id)||a.id.localeCompare(b.id));}
function empty(){return {v:1,weeks:{},batches:{},answers:{},reading:{},assessments:{}};}
function status(s,w){
 const rows=Object.entries(map(s.answers?.[w.id])).filter(([day])=>tf(Number(day))&&Number(day)>=w.first);
 const dates=rows.filter(([,x])=>x.zh&&x.ko).map(([d])=>Number(d)).sort((a,b)=>a-b);
 const fulfilled=(field,delay)=>rows.some(([d,x])=>Number(d)>=w.first+delay&&x[field]===true);
 const zh=fulfilled('zh',1),listen=fulfilled('listen',1),context=fulfilled('context',6);
 return {dates,zh,listen,context,mastered:w.track==='core'?dates.length>=3:zh&&listen&&context};
}
function record(s,w,mode,day,ok){
 if(!w?.id||!tf(day)||day<w.first||!['zh','ko','listen','context'].includes(mode)||typeof ok!=='boolean')return false;
 if(w.track==='recognition'&&(mode==='ko'||day<w.first+1&&['zh','listen'].includes(mode)||mode==='context'&&day<w.first+6))return false;
 const r=s.answers[w.id]??={},d=r[day]??={};
 d[mode]=d[mode]===true||ok===true;
 return true;
}
function register(s,{day,week,source,rows,blocked=[],reserved=[],dailyBudget=30,frequency={}}){
 if(!tf(day)||!tf(week)||!['daily','topik'].includes(source))return [];
 const active=s.weeks[week]??={};
 const last=s.weeks[week-7]||{};
 const seen=new Set([...blocked,...reserved.map(x=>x.ko??x)].map(key));
 for(const plans of Object.values(s.weeks))for(const w of Object.values(plans))if(status(s,w).mastered)seen.add(w.id);
 const slot=(s.batches[day]??={});
 if(slot[source])return slot[source]; // freeze even an empty published set
 const input=new Map();
 for(const x of rows){const w=canonical(x,source);if(w&&!seen.has(w.id)&&!active[w.id]&&!last[w.id]&&!input.has(w.id))input.set(w.id,w);}
 let core=Object.values(active).filter(w=>w.track==='core').length, recognition=Object.keys(active).length-core;
 const words=[],dayCount=Object.values(active).filter(w=>w.first===day).length;
 const shuffled=ordered([...input.values()],day+':'+source),priority=[...shuffled].sort((a,b)=>(Number(frequency[b.id])||0)-(Number(frequency[a.id])||0));
 const used=new Set();

 // Reserve space for the other entry to keep both supplied sources represented.
 const sourceCap=source==='daily'?Math.ceil(dailyBudget/2):Math.floor(dailyBudget/2);
 for(let j=0;j<shuffled.length;j++){
   if(words.length>=Math.min(sourceCap,Math.max(0,dailyBudget-dayCount))||core+recognition>=150)break;
   const slotNo=core+recognition;
   const track=core<50&&(recognition>=100||slotNo%3===0)?'core':'recognition';
   const w=(track==='core'?priority:shuffled).find(x=>!used.has(x.id));if(!w)break;
   used.add(w.id);
   if(track==='core')core++;else recognition++;
   const stored={...w,track,first:day};active[w.id]=stored;words.push(stored);
 }
 const bs=[];
 for(let i=0;i<words.length;i+=6){
   const targets=ordered(words.slice(i,i+6),day+':'+source+':story:'+i);
   const id=day+':'+source+':'+i;
   bs.push({id,targets,first:day,source,stories:{},complete:{},answered:{}});
 }
 return slot[source]=bs;
}
function enqueue(s,{ko,zh,learned=false,day,sentence='',ref=''}){
 const w=canonical({ko,zh},'reading');if(!w||!tf(day))return false;
 const old=s.reading[w.id],note={ref:String(ref),sentence:String(sentence).slice(0,600)};
 if(old?.contexts?.some(x=>x.ref===note.ref&&x.sentence===note.sentence)){
   if(learned&&!old.learned){old.learned=true;return true;}return false;
 }
 const first=old?.first??day;
 s.reading[w.id]={...w,first,due:old?.due??(day+1),newWord:false,learned:!!(learned||old?.learned),contexts:[...(old?.contexts||[]),note].slice(-8)};
 return true;
}
function reviewBatch(s,day,source){
 if(source!=='topik')return;
 const slot=s.batches[day]??={};
 if(slot.reading?.length)return;
 const assigned=new Set(Object.values(s.batches).flatMap(d=>(d.reading||[]).filter(b=>!b.complete?.D7).flatMap(b=>b.targets.map(w=>w.id))));
 const due=Object.values(s.reading).filter(w=>w.due<=day&&!assigned.has(w.id)&&!w.done).sort((a,b)=>a.due-b.due||a.id.localeCompare(b.id));
 if(!due.length)return;
 slot.reading=[{id:day+':reading:0',targets:due.slice(0,6).map(w=>({...w,track:'recognition',first:day})),first:day,source:'reading',stories:{},complete:{},answered:{}}];
}
function due(s,day,source){return Object.values(s.batches).flatMap(slot=>[...(slot[source]||[]),...(source==='topik'?slot.reading||[]:[])]).flatMap(batch=>{
 const phases=Object.keys(offsets),i=phases.findIndex(p=>!batch.complete[p]);if(i<0)return [];
 const phase=phases[i],scheduled=Math.max(batch.first+offsets[phase],i?(batch.complete[phases[i-1]]||0)+1:0);
 return scheduled<=day?[{batch,phase,scheduled}]:[];
 }).sort((a,b)=>a.scheduled-b.scheduled||a.batch.id.localeCompare(b.batch.id));}
// Each word in a preview assessment carries its track. Assessment attempts
// are independent from spaced mastery and can never skip Day 2/Day 7.
function assessment(s,day,kind){
 if(!tf(day)||!['cycle60','week150'].includes(kind))return null;
 const eligible=Object.entries(s.batches).filter(([d,slot])=>Number(d)<=day&&['daily','topik'].every(k=>slot[k]?.length&&slot[k].every(b=>b.complete?.D1)))
  .map(([d])=>Number(d)).sort((a,b)=>a-b);
 const weekOf=d=>d-(new Date(d*86400000).getUTCDay()+6)%7;
 const days=kind==='cycle60'?eligible.slice(0,Math.floor(eligible.length/3)*3).slice(-3):eligible.filter(d=>weekOf(d)===weekOf(day));
 if(days.length<(kind==='cycle60'?3:6))return null;
 const n=kind==='cycle60'?60:150,id=kind+':'+days.join('-'),dedup=new Map();
 for(const d of days)for(const k of ['daily','topik'])for(const b of s.batches[d][k])
  for(const w of b.targets)if(!dedup.has(w.id))dedup.set(w.id,w);
 if(dedup.size<n)return null;
 const all=ordered([...dedup.values()],id),words=all.slice(0,n);
 return {id,kind,dates:days,words:words.map((word,i)=>({word,mode:word.track==='core'?(i%2?'ko':'zh'):(i%2?'listen':'zh')}))};
}
root.BANAStoryModel=Object.freeze({empty,key,register,status,record,enqueue,reviewBatch,due,assessment,offsets,limits});
})(globalThis);
