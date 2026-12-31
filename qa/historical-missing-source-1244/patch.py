from pathlib import Path
import sys

for f in map(Path,sys.argv[1:]):
 s=f.read_text()
 old=r""" async function readDay(id,d,source){guard(id);check(dayOK(d)&&d<=now()&&['daily','topik'].includes(source));
  const doc=server(await refs(id).get({source:'server'}),id),packet=await validate(doc[field(d)],field(d),now());guard(id);
  return Object.values(packet.records).filter(r=>r.day===d&&r.source===source);
 }
 async function readHistorical(id,before){
  guard(id);check(dayOK(before)&&before<=now()+1);const doc=server(await refs(id).get({source:'server'}),id),records=[];
  for(const [key,value] of Object.entries(doc)){if(!key.startsWith(PREFIX)||!/^\d{4}_\d{2}$/.test(key.slice(PREFIX.length)))continue;const packet=await validate(value,key,now());guard(id);for(const r of Object.values(packet.records))if(r.day<before&&['daily','topik','bubble'].includes(r.scope))records.push(r);}
  return records;
 }"""
 new=r""" // BANA_HISTORICAL_MISSING_SOURCE_1244: read verified same-account
 // legacy snapshot for dated scopes not yet archived, never assign or write.
 const legacyScope1244=r=>JSON.stringify([r.day,r.source,r.scope]);
 const legacyDate1244=d=>d<now()&&d<Date.UTC(2027,0,1)/MS;
 function legacyEvidence1244(x){
  try{return clean(x,now());}catch{}
  // Do not silently prefer an apparently complete alternative over an
  // incomplete, different legacy deck. The existing historical resolver
  // may accept identical ordered Korean rows with absent meanings only.
  if(!plain(x)||!dayOK(x.day)||!legacyDate1244(x.day)||!['daily','topik'].includes(x.source)||
   !(x.source==='daily'&&['daily','bubble'].includes(x.scope)||x.source==='topik'&&x.scope==='topik')||
   !Array.isArray(x.rows)||!x.rows.length||x.rows.length>150)return null;
  const safe=(v,n)=>typeof v==='string'&&v.length<=n?v.normalize('NFC').trim():'';
  return {day:x.day,source:x.source,scope:x.scope,rows:x.rows.map(w=>({
   ko:safe(Array.isArray(w)?w[0]:w?.ko,200),zh:safe(Array.isArray(w)?w[1]:w?.zh,500)
  }))};
 }
 async function legacyMissing1244(id,doc,records,accept){
  guard(id);
  const occupied=new Set(records.map(legacyScope1244)),seen=new Set(),out=[];
  let raw;
  try{raw=await cloudRows(doc,id,now());}catch{guard(id);return [];}
  guard(id);
  // Keep independently saved variants distinct for the conflict resolver.
  for(const x of Array.isArray(raw)?raw:[]){
   try{
    const r=legacyEvidence1244(x);
    if(!r||!legacyDate1244(r.day)||r.scope==='review'||!accept(r)||occupied.has(legacyScope1244(r)))continue;
    const key=stable(r);if(!seen.has(key)){seen.add(key);out.push(r);}
   }catch{}
  }
  guard(id);return out;
 }
 async function readDay(id,d,source){guard(id);check(dayOK(d)&&d<=now()&&['daily','topik'].includes(source));
  const doc=server(await refs(id).get({source:'server'}),id),packet=await validate(doc[field(d)],field(d),now());guard(id);
  const records=Object.values(packet.records).filter(r=>r.day===d&&r.source===source);
  if(!legacyDate1244(d))return records;
  const needed=source==='daily'?['daily','bubble']:['topik'];
  if(needed.every(scope=>records.some(r=>r.scope===scope)))return records;
  return records.concat(await legacyMissing1244(id,doc,records,r=>r.day===d&&r.source===source));
 }
 async function readHistorical(id,before){
  guard(id);check(dayOK(before)&&before<=now()+1);const doc=server(await refs(id).get({source:'server'}),id),records=[];
  for(const [key,value] of Object.entries(doc)){if(!key.startsWith(PREFIX)||!/^\d{4}_\d{2}$/.test(key.slice(PREFIX.length)))continue;const packet=await validate(value,key,now());guard(id);for(const r of Object.values(packet.records))if(r.day<before&&['daily','topik','bubble'].includes(r.scope))records.push(r);}
  return records.concat(await legacyMissing1244(id,doc,records,r=>r.day<before&&['daily','topik','bubble'].includes(r.scope)));
 }"""
 assert '<meta name="bana-content-version" content="1243">' in s or "BANA_HISTORICAL_RECOVERY_1243" in s
 assert s.count(old)==1,(f,s.count(old))
 f.write_text(s.replace(old,new,1))
