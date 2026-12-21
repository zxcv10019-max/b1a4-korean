/* Daily-only receipt through the existing split-cloud transaction. No legacy fields are writable here. */
window.banaDailyReleaseCloud=(()=>{
 const core=window.BanaDailyReleaseCore, relField=core.FIELD;
 const now=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
 const wire=x=>JSON.stringify(x);
 const textBytes=new TextEncoder();
 async function digest(x){const b=await crypto.subtle.digest('SHA-256',textBytes.encode(wire(x)));return Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');}
 function check(uid,day){if(!uid||uid!==v2Uid()||day!==now())throw Error('daily-owner-or-date-changed');}
 async function snapshot(s,uid,day,stock){
   check(uid,day);
   if(!s.exists||s.metadata.fromCache!==false||s.metadata.hasPendingWrites!==false||s.isCurrent?.()===false)throw Error('daily-server-snapshot-required');
   const doc=s.data(),dn=Date.parse(day+'T00:00:00Z')/86400000;
   const api=window.BanaTopikTodaySync,compact=doc[topikPackedField]?await topikUnpack(doc[topikPackedField]):null;
   const all=[api.decodeStored(compact?.words),api.decodeStored(doc[topikTodayField]),...await topikWordArchiveRead(doc)].filter(Boolean);
   const variants=all.filter(x=>x.day===dn).filter((x,i,a)=>a.findIndex(y=>api.same(x,y))===i);
   if(all.some(x=>x.day>dn)||variants.length!==1||!core.whole(variants[0].rows))throw Error('daily-topik-not-authoritative');
   const topik=variants[0].rows;
   const [progress,checks,misses,cycle,bubble,wrong]=await Promise.all(
    [dailyMustCloudField,dailyMustCheck15Field,dailyMustCheckMissesField,dailyMustCheck60Field,dailyMustBubbleField,dailyMustCheck60WrongField].map(k=>topikReviewUnpack(doc[k])));
   if(!Array.isArray(progress.days?.[day])||!progress.days[day].length)throw Error('daily-cloud-original-unavailable');
   const archive={variants:progress.days[day],checks:checks[day]??null,misses:misses[day]??null,cycle:cycle[day]??null,bubble:bubble[day]??null,wrong:(wrong.rows??[]).filter(x=>x?.day===day)};
   const mastery=window.BanaCrossVocabulary.gather(all,dn,true).map(w=>[w.ko,w.zh]);
   function getDailyMastery(row,isBubble,previousDay){
    if(!Array.isArray(row?.ids))return;
    for(const ko of new Set([...(row.passed??[]),...(row.recognition??[]),...(previousDay?(row.missed??[]):[]),...(row.redo??[])])){
      if(!row.ids.includes(ko))throw Error('daily-legacy-result-unmatched');
      const zh=(isBubble?null:row.custom?.[ko]?.[1])??stock?.get(ko);
      if(typeof zh!=='string'||!zh.trim())throw Error('daily-mastery-gloss-unresolved');
      mastery.push([ko,zh]);
    }
   }
   if(stock){for(const [d,list] of Object.entries(progress.days??{}))if(d<=day){if(!Array.isArray(list))throw Error('daily-archive-format');list.forEach(x=>getDailyMastery(x,false,d<day));}
    for(const [d,row] of Object.entries(bubble))if(d<=day)getDailyMastery(row,true);}
   if(s.isCurrent?.()===false)throw Error('daily-revision-stale');
   check(uid,day);
   const receipt=doc[relField]??null;
   return {uid,date:day,server:true,pending:false,topik,topikStamp:await digest(topik),archive,archiveStamp:await digest(archive),mastered:mastery,receipt};
 }
 async function read(uid,day){
    check(uid,day);const s=await refs(uid).get({source:'server'});check(uid,day);
    if(!s.exists||s.metadata.fromCache!==false||s.metadata.hasPendingWrites!==false||s.isCurrent?.()===false)throw Error('daily-readback-not-current');
    const data=s.data()[relField];
    if(data&&(data.uid!==uid||data.day!==day||data.v!==1||!core.whole(data.words)||!['pending','active','rolled-back'].includes(data.status)))throw Error('daily-readback-invalid');
    return data??null;
 }
 async function run(uid,day,kind,proof,source,answer,eligibility){
   const result=await v2Transaction(async tx=>{
     check(uid,day);
     const r=refs(uid),s=await tx.get(r);
     if(!s.exists||s.metadata.fromCache!==false||s.metadata.hasPendingWrites!==false)throw Error('daily-write-server-required');
     if(!eligibility())throw Error('daily-workspace-not-ready');
     const data=kind==='rollback'?{uid,date:day,server:true,pending:false,receipt:s.data()[relField]}:
       await snapshot(s,uid,day,['prepare','refresh-fresh'].includes(kind)?source.stock:null);
     if(kind==='prepare'){
       // Reject local-only variations rather than treating an incomplete archive as final.
       const canonical=x=>JSON.stringify([x.ids,x.passed??[],x.recognition??[],x.missed??[],x.queues??[],x.started??[],x.custom??{}]);
       if(!source.oldRows.length||source.oldRows.some(x=>!data.archive.variants.some(v=>canonical(v)===canonical(x))))throw Error('daily-local-archive-not-synced');
       source={...source,archiveStamp:data.archiveStamp};
     }
     const next=core.reduce({kind,uid,day,proof,source,answer},data);
     check(uid,day);if(!eligibility())throw Error('daily-workspace-not-ready');
     if(next)tx.set(r,{[relField]:next},{merge:true});
     return next??data.receipt;
   });
   // The write result is not enough. Observe only the same receipt and
   // operation on a server read. A concurrent platform ack may legitimately
   // advance pending to active, but a rollback must never look like success.
   const delays=[0,220,550,1100,2000,3250];
   let observed=null;
   for(const delay of delays){
     check(uid,day);
     if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
     check(uid,day);
     if(!eligibility())throw Error('daily-workspace-not-ready');
     try{observed=await read(uid,day);}
     catch(e){
       if(!['daily-readback-not-current','v2-head-keeps-changing','unavailable','deadline-exceeded'].includes(e?.code||e?.message))throw e;
       continue;
     }
     if(core.acknowledged(kind,result,observed,proof,answer))return observed;
     if(observed&&result&&(observed.id!==result.id||wire(observed.words)!==wire(result.words)))throw Error('daily-receipt-conflict');
     if(observed?.status==='rolled-back'&&kind!=='rollback'&&kind!=='resume')throw Error('daily-retained-original');
   }
   throw Error('daily-confirmation-pending');
 }
 function watch(uid,day,notify){
   check(uid,day);let last='!';
   return refs(uid).onSnapshot(s=>{
    if(uid!==v2Uid()||day!==now()||!s.exists||s.metadata.fromCache||s.metadata.hasPendingWrites||s.isCurrent?.()===false)return;
    const v=wire(s.data()[relField]??null);
    if(v!==last){last=v;notify();}
   },()=>{});
 }
 return Object.freeze({read,run,watch});
})();
