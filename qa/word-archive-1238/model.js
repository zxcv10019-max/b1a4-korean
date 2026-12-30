/* BANA_WORD_ARCHIVE_1238 — permanent dated vocabulary, independent of progress. */
(function(root){'use strict';
const PREFIX='_banaWordArchiveV1_', MAX_MONTH=600000, MS=86400000;
const own=(o,k)=>Object.hasOwn(o||{},k),plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const check=(v,c='word-archive-format')=>{if(!v)throw Error(c)};
const dayOK=d=>Number.isInteger(d)&&d>18000&&d<100000;
const field=d=>PREFIX+new Date(d*MS).toISOString().slice(0,7).replace('-','_');
const stable=x=>Array.isArray(x)?'['+x.map(stable).join(',')+']':plain(x)?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}':JSON.stringify(x);
const hash=async x=>Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(stable(x)))),b=>b.toString(16).padStart(2,'0')).join('');
function clean(r,today){
 check(plain(r)&&dayOK(r.day)&&r.day<=today&&['daily','topik'].includes(r.source)&&
  (r.scope==='review'||r.source==='daily'&&['daily','bubble'].includes(r.scope)||r.source==='topik'&&r.scope==='topik')&&!r.error);
 check(Array.isArray(r.rows)&&r.rows.length>0&&r.rows.length<=150);
 let rows=r.rows.map(w=>{let ko=Array.isArray(w)?w[0]:w?.ko,zh=Array.isArray(w)?w[1]:w?.zh;
  check(typeof ko==='string'&&ko.trim()&&ko.length<=200&&typeof zh==='string'&&zh.trim()&&zh.length<=500&&zh!=='中文資料尚未同步');
  return {ko:ko.normalize('NFC').trim(),zh:zh.normalize('NFC').trim()};});
 return {day:r.day,source:r.source,scope:r.scope,rows};
}
async function collect(records,today){
 const fields={},skipped=[];
 for(const raw of records){try{const r=clean(raw,today),key=field(r.day),id=await hash(r);
  (fields[key]??={v:1,records:{}}).records[id]=r;
 }catch{skipped.push({day:raw?.day,source:raw?.source,scope:raw?.scope});}}
 return {fields,skipped};
}
function bytes(p){return new TextEncoder().encode(stable(p)).length;}
async function validate(v,key,today){
 if(v==null)return {v:1,records:{}};
 check(plain(v)&&v.v===1&&plain(v.records)&&Object.keys(v).length===2&&bytes(v)<=MAX_MONTH);
 const records={};
 for(const [id,r] of Object.entries(v.records)){
  const normalized=clean(r,today);
  check(field(r.day)===key&&stable(normalized)===stable(r)&&await hash(r)===id);
  records[id]=normalized;
 }
 return {v:1,records};
}
function merge(a,b){const records={...a.records};for(const [id,r]of Object.entries(b.records)){check(!own(records,id)||stable(records[id])===stable(r),'word-archive-conflict');records[id]=r;}
 const result={v:1,records};check(bytes(result)<=MAX_MONTH,'word-archive-month-cap');return result;}
const contains=(a,b)=>Object.entries(b.records).every(([id,r])=>own(a.records,id)&&stable(a.records[id])===stable(r));
function transport({uidNow,refs,transaction,storage,cloudRows,writeAllowed,now}){
 const active=id=>typeof id==='string'&&id!=='device'&&uidNow()===id&&storage.getItem('banaSyncOwner')===id&&['banaDailyMustLegacyOwnerV1','banaTopikTodayOwnerV1','banaTopikPracticeOwnerV1'].every(k=>!storage.getItem(k)||storage.getItem(k)===id);
 const guard=id=>check(active(id),'word-archive-owner');
 const writable=async id=>{guard(id);check(await writeAllowed()===true,'word-archive-write-off');guard(id);};
 const server=(s,id)=>{guard(id);check(s.exists&&s.metadata?.fromCache===false&&s.metadata?.hasPendingWrites===false&&s.isCurrent?.()!==false,'word-archive-server');return s.data();};
 async function readDay(id,d,source){guard(id);check(dayOK(d)&&d<=now()&&['daily','topik'].includes(source));
  const doc=server(await refs(id).get({source:'server'}),id),packet=await validate(doc[field(d)],field(d),now());guard(id);
  return Object.values(packet.records).filter(r=>r.day===d&&r.source===source);
 }
 async function sync(id,local){
  guard(id);const today=now(),before=server(await refs(id).get({source:'server'}),id);
  const incoming=await collect([...local,...await cloudRows(before,id,today)],today);guard(id);
  const expected={};let missing=[];
  for(const [key,rows]of Object.entries(incoming.fields)){const prior=await validate(before[key],key,today);if(!contains(prior,rows))missing.push(key);else expected[key]=rows;}
  if(missing.length){
   await writable(id);
   const result=await transaction(async tx=>{
    const ref=refs(id),doc=server(await tx.get(ref),id),fresh=await collect([...local,...await cloudRows(doc,id,today)],today);
    const patch={},needed={};
    for(const [key,rows]of Object.entries(fresh.fields)){
     const old=await validate(doc[key],key,today),next=merge(old,rows);needed[key]=rows;
     if(!contains(old,rows))patch[key]=next;
    }
    if(Object.keys(patch).length){await writable(id);tx.set(ref,patch,{mergeFields:Object.keys(patch)});}
    return needed;
   },()=>writable(id));
   Object.assign(expected,result);
  }
  const after=server(await refs(id).get({source:'server'}),id);
  for(const [key,rows]of Object.entries(expected)){check(contains(await validate(after[key],key,today),rows),'word-archive-readback');}
  guard(id);return {verified:Object.values(expected).reduce((n,p)=>n+Object.keys(p.records).length,0),skipped:incoming.skipped.length};
 }
 async function sourceRows(id,doc){guard(id);const rows=await cloudRows(doc,id,now());guard(id);return rows;}
 return Object.freeze({active,readDay,sync,sourceRows});
}
root.BanaWordArchive1238=Object.freeze({field,clean,collect,validate,merge,contains,transport,MAX_MONTH});
})(globalThis);
