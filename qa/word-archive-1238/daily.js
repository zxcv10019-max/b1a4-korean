    archiveRows1238(raw=null,cloud=false){
      const uid=bwpUid(),cutoff=date(),out=[];
      if(!uid||!bwpAllowed(uid)||localStorage.getItem('banaSyncOwner')!==uid)return out;
      const data=raw||bwpReadData(bwpSlot(uid))||bwpCache.get(bwpSlot(uid))||{days:{}};
      const push=(day,scope,rows)=>{if(/^\d{4}-\d{2}-\d{2}$/.test(day)&&day<=cutoff&&Array.isArray(rows)&&rows.length)out.push({day:Date.parse(day+'T00:00:00Z')/86400000,scope,source:'daily',rows});};
      for(const [day,r] of Object.entries(data.days||{})){
       if(day===drelDay)continue;
       const variants=cloud?(Array.isArray(r)?r:[]):[r,...bwpList(data.dailyMustAlternates?.[day])];
       for(const v of variants)if(v?.ids?.length)push(day,'daily',v.ids.map(ko=>({ko,zh:details(v,ko)?.[1]})));
      }
      for(const [day,r]of Object.entries(data.bubbleDays||{}))if(r?.ids?.length)push(day,'bubble',r.ids.map(ko=>({ko,zh:byWord.get(ko)?.[1]})));
      const saved=dnewSaved(drelDay);if(!cloud&&saved?.words?.length===30)push(drelDay,'daily',saved.words);
      return out;
    },
