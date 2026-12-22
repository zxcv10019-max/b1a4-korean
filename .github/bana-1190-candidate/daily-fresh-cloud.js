// BANA_DAILY_DEDICATED_DATE_RECEIPT: preserves legacy source; one new owner/date V2 patch.
window.banaDailyFreshCloud=(()=>{
 const C=window.BanaDailyFreshCandidate, F=C.FIELD, D=C.DAY;
 const now=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
 const fail=code=>{throw Error('daily-'+code)};
 const obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
 const list=x=>Array.isArray(x)?x:[];
 const norm=s=>typeof s==='string'?s.normalize('NFC').trim():'';
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const canonical=x=>Array.isArray(x)?x.map(canonical):obj(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
 const equivalent=(a,b)=>same(canonical(a),canonical(b));
 function guard(uid,day,mutate=false){
  if(!uid||uid!==v2Uid()||day!==D||(mutate?day!==now():day>now()))fail('owner-or-date-changed');
 }
 function server(s,uid,day,mutate=false){
  guard(uid,day,mutate);
  if(s?.exists!==true||s.metadata?.fromCache!==false||s.metadata?.hasPendingWrites!==false||s.isCurrent?.()!==true||!/^[a-f0-9]{64}$/u.test(s.revision||''))fail('server-snapshot-required');
  return s.data();
 }
 async function topikState(doc){
  const dn=Date.parse(D+'T00:00:00Z')/86400000,api=window.BanaTopikTodaySync;
  const compact=doc[topikPackedField]!=null?await topikUnpack(doc[topikPackedField]):null;
  const raw=[compact?.words,doc[topikTodayField]].filter(x=>x!=null);
  const history=[...raw.map(x=>api.decodeStored(x)),...await topikWordArchiveRead(doc)];
  if(history.some(r=>!r||!Number.isSafeInteger(r.day)||!Array.isArray(r.rows)))fail('topik-format-unverified');
  const dayRows=history.filter(r=>r.day===dn).map(r=>r.rows);
  if(!dayRows.length||!C.whole(dayRows[0])||dayRows.some(r=>!same(r,dayRows[0])))fail('topik-day-not-authoritative');
  return {topik:dayRows[0],mastered:window.BanaCrossVocabulary.gather(history,dn,true).map(r=>[r.ko,r.zh])};
 }
 function bankPool(doc,stock){
  if(!Array.isArray(doc.folders)||!doc.folders.length||!Array.isArray(doc.groups)||!Array.isArray(doc.categories)||!Array.isArray(doc.subfolders))fail('owner-bank-not-read');
  const buckets=[[],[]], meanings=new Map();
  const add=r=>{const k=norm(r[0]),z=norm(r[1]),have=meanings.get(k)||new Set();have.add(z);meanings.set(k,have);};
  for(const bank of doc.folders){
   if(!obj(bank)||typeof bank.name!=='string'||typeof bank.content!=='string')continue;
   const group=doc.groups.find(r=>r?.id===bank.groupId),cat=doc.categories.find(r=>r?.id===group?.categoryId);
   const sub=doc.subfolders.find(r=>r?.id===bank.subfolderId&&r?.groupId===bank.groupId);
   const label=[cat?.name,group?.name,sub?.name,bank.name].filter(Boolean).join(' › ');
   for(const {term,definition} of parseCards(bank.content)){
    const r=[norm(term),norm(definition)];if(!C.row(r))continue;add(r);
    if(/TOPIK|토픽|檢定|模考|備考|泡泡|聊天/i.test(label))continue;
    if(/大家的韓國語/.test(label))buckets[0].push(r);
    else if(/日常|生活|會話/.test(label))buckets[1].push(r);
   }
  }
  for(const r of stock){if(C.row(r))add(r);}
  if(!buckets[0].length)fail('textbook-source-not-read');
  return {pool:buckets.flat(),meanings,stock:new Map(stock)};
 }
 function includeHistory(mastered,all,bank,bubble,cycle,wrong){
  const held=new Set();
  const hold=ko=>{
   const key=norm(ko);
   if(!key)fail('history-key-format');
   if(bank.pool.some(row=>row[0]===key))held.add(key);
  };
  const add=(ko,zh)=>{
   if(!C.row([ko,zh])){hold(ko);return;}
   mastered.push([norm(ko),norm(zh)]);
  };
  const resolve=(ko,dayRow,onlyStock=false)=>{
   if(!dayRow.ids.includes(ko))fail('history-result-unmatched');
   const z=onlyStock?bank.stock.get(ko):dayRow.custom?.[ko]?.[1];
   if(z){add(ko,z);return;}
   if(!bank.pool.some(r=>r[0]===ko))return; // no candidate can pick it
   const known=bank.meanings.get(ko);
   if(known?.size!==1){hold(ko);return;}
   add(ko,[...known][0]);
  };
  const answers=r=>list(r?.answers).map(x=>{
   if(!Array.isArray(x)||typeof x[0]!=='string'||typeof x[1]!=='boolean')fail('history-answer-format');
   return x[0];
  });
  for(const [day,variants] of Object.entries(all)){
   if(day>D)continue;
   if(!Array.isArray(variants))fail('history-day-format');
   for(const r of variants){
    if(!Array.isArray(r?.ids)||r.ids.length!==30)fail('history-day-format');
    const seen=new Set([...list(r.passed),...list(r.recognition),...list(r.missed),...answers(r.check15),...answers(r.check45),...list(r.check15Mistakes)]);
    seen.forEach(ko=>resolve(ko,r));
   }
  }
  for(const [day,r] of Object.entries(bubble)){
   if(day>D)continue;
   if(!Array.isArray(r?.ids))fail('bubble-history-format');
   for(const ko of new Set([...list(r.passed),...list(r.recognition)]))resolve(ko,r,true);
  }
  for(const [day,entries] of Object.entries(cycle)){
   if(day>D)continue;
   if(!Array.isArray(entries))fail('cycle-history-format');
   for(const entry of entries){
    const read=entry?.check60||entry?.check45;
    if(!read)continue;
    for(const ko of answers(read.run)){
     const card=list(read.rows).find(w=>w?.[0]===ko);
     if(!card)fail('cycle-result-unmatched');
     add(ko,card[1]);
    }
   }
  }
  for(const r of list(wrong.rows)){
   if(!Array.isArray(r)||!Array.isArray(r[2]))fail('wrong-history-format');
   if(r[2].some(p=>Array.isArray(p)&&typeof p[0]==='string'&&p[0]<=D))add(r[0],r[1]);
  }
  return held;
 }
 async function evidence(doc,stock,local){
  const fields=[dailyMustCloudField,dailyMustCheck15Field,dailyMustCheckMissesField,dailyMustCheck60Field,dailyMustBubbleField,dailyMustCheck60WrongField,topikWeekly150Field,topikWeeklyDictationField];
  const [progress,checks,misses,cycle,bubble,wrong,weekly,weeklyOld]=await Promise.all(fields.map(k=>topikReviewUnpack(doc[k])));
  if(!obj(progress.days)||!Array.isArray(progress.days[D])||!progress.days[D].length)fail('original-day-not-in-cloud');
  const dayRows=bwpCloudCheckAttach(structuredClone(progress),checks,misses,cycle).days;
  const archive={core:progress.days[D],checks:checks[D]??null,misses:misses[D]??null,cycle:cycle[D]??null,bubble:bubble[D]??null,wrong:list(wrong.rows).filter(x=>list(x?.[2]).some(p=>p?.[0]===D)),priorReceipt:null};
  const legacy=doc._banaDailyReallocationV1;
  if(obj(legacy)&&legacy.day===D){if(legacy.uid!==v2Uid()||!C.whole(legacy.words))fail('original-receipt-unverified');archive.priorReceipt=legacy;}
  // Use local data only as a veto, never as a source of fresh cards or apparent history.
  for(const [d,rows] of Object.entries(local?.days||{})){
   if(d>D)continue;
   for(const r of list(rows)){
    if(!list(dayRows[d]).some(x=>equivalent(x,r)))fail('same-device-history-not-acknowledged');
   }
  }
  for(const [d,r] of Object.entries(local?.bubbleDays||{})){
   if(d<=D&&!equivalent(r,bubble[d]))fail('same-device-history-not-acknowledged');
  }
  if(list(local?.wrong).some(r=>!list(wrong.rows).some(x=>equivalent(x,r))))fail('same-device-history-not-acknowledged');
  const bank=bankPool(doc,stock), state=await topikState(doc);
  const held=includeHistory(state.mastered,dayRows,bank,bubble,cycle,wrong);
  if(archive.priorReceipt){
   const r=archive.priorReceipt,seen=new Set([...list(r.answers?.ko),...list(r.answers?.zh),...list(r.answers?.missed)]);
   for(const w of r.words)if(seen.has(w[0]))state.mastered.push(w);
  }
  for(const a of [...Object.values(weekly),...Object.values(weeklyOld)]){
   if(!obj(a)||a.kind!=='daily'||!Array.isArray(a.rows)||!obj(a.answers))continue;
   for(const index of Object.keys(a.answers)){
    const r=a.rows[index];if(!C.row(r))fail('weekly-result-unmatched');state.mastered.push(r);
   }
  }
  return {...state,pool:bank.pool.filter(([ko])=>!held.has(ko)),history:state.mastered,archive};
 }
 async function read(uid,day){
  guard(uid,day);const s=await refs(uid).get({source:'server'}),doc=server(s,uid,day);
  if(doc[F]==null)return null;
  const state=await topikState(doc);server(s,uid,day);
  return C.validate(doc[F],uid,day,state.topik);
 }
 async function run(uid,day,kind,proof,source,answer,active){
  const ensure=()=>{guard(uid,day,true);if(!active())fail('workspace-not-ready');};
  const result=await v2Transaction(async(tx)=>{
   ensure();const ref=refs(uid),s=await tx.get(ref),doc=server(s,uid,day,true);
   const original=doc[F];
   let candidate;
   if(original!=null){
    const state=await topikState(doc);candidate=C.validate(original,uid,day,state.topik);
    if(kind==='answer'){
     if(proof?.id!==candidate.id)fail('receipt-changed');
     candidate=C.grade(candidate,answer);
    }else if(kind!=='prepare')fail('operation-invalid');
   }else{
    if(kind!=='prepare'||!Array.isArray(source?.stock)||!obj(source?.local))fail('evidence-insufficient');
    const data=await evidence(doc,source.stock,source.local);
    candidate=C.plan({uid,day,revision:s.revision,...data});
   }
   ensure();server(s,uid,day,true);
   if(candidate!==original)tx.set(ref,{[F]:candidate},{merge:true});
   return candidate;
  });
  for(const delay of [0,200,650]){
   if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
   ensure();
   const verified=await read(uid,day);
   if(C.acknowledge(result,verified,answer))return verified;
   if(verified)fail('receipt-conflict');
  }
  fail('confirmation-pending');
 }
 function watch(uid,day,notify){
  guard(uid,day);let last='!';
  return refs(uid).onSnapshot(s=>{
   try{const doc=server(s,uid,day),next=JSON.stringify(doc[F]??null);
    if(last!==next){last=next;notify();}
   }catch{}
  },()=>{});
 }
 return Object.freeze({read,run,watch});
})();
