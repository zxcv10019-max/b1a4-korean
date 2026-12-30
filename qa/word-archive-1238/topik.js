  archiveRows1238(){
    const auth=tpWordsAccount(),uid=auth.uid,cutoff=muse17Day(),out=[];
    if(!auth.resolved||!uid||!tpWordsBound(uid,cutoff)||!tpAutoEligible(uid)||localStorage.getItem('banaSyncOwner')!==uid)return out;
    for(const [d,r]of Object.entries(muse17Store.wordDays||{})){
      const day=Number(d);if(!Number.isInteger(day)||day>cutoff||!r?.keys?.length)continue;
      const pool=muse17WordPool(day),saved=new Map((r.topikSyncRowsV1||[]).filter(x=>Array.isArray(x)));
      out.push({day,scope:'topik',source:'topik',rows:r.keys.map(ko=>({ko,zh:saved.get(ko)||pool.get(ko)?.zh||''}))});
    }
    for(const r of [...tpWhCloudRows,...tpWhSavedVariants(cutoff),...(tpWordsVerified?.uid===uid&&tpWordsVerified?.today===cutoff?tpWordsVerified.history||[]:[])])out.push({day:r.day,scope:'topik',source:'topik',rows:r.rows});
    if(tpWordsVerified?.uid===uid&&tpWordsVerified?.today===cutoff&&tpWordsVerified.winner)out.push({day:cutoff,scope:'topik',source:'topik',rows:tpWordsVerified.winner.rows});
    return out;
  },
