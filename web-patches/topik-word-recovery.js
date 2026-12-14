// BANA_TOPIK_WORD_RECOVERY_START
// Old swap backups belong to the signed-in account and to one Taiwan date.
// Use only records carrying real answer evidence. Today's page and its scores
// aren't rewritten; recovered variants coexist in the date picker.
function tpWhSavedVariants(today){
  const uid=window.banaTopikWordHistoryCloud?.uid();
  if(!uid||!tpAutoEligible(uid))return [];
  const api=window.BanaTopikTodaySync,blocked=tpWhBlocked(),out=[];
  const add=(row,day)=>{
    if(row?.day===day&&tpWhModel.have(row))out.push(row);
  };
  for(let day=today-1;day>=today-tpWhModel.days;day--){
    if(blocked(day))continue;
    try{
      const prior=tpTodaySyncReadBackup(uid,day)?.prior;
      if(prior?.keys?.length){
        const pool=muse17WordPool(day);
        for(const [ko,zh] of (prior.topikSyncRowsV1||[]))pool.set(ko,{ko,zh});
        add(api.fromLocal(day,prior,pool),day);
      }
    }catch{}
    try{
      const rows=JSON.parse(localStorage.getItem(tpTodaySyncCloudBackupsKey(uid,day))||'[]');
      if(Array.isArray(rows))for(const raw of rows.slice(-10)){
        try{add(api.decodeStored(raw),day);}catch{}
      }
    }catch{}
  }
  return tpWhModel.join(today,[],out,api);
}
function tpWhVerifiedOldWords(today){
  const blocked=tpWhBlocked(),words=new Set();
  for(const row of [...tpWhLocal(today),...tpWhCloudRows]){
    if(row.day>=today||row.day<today-tpWhModel.days||blocked(row.day))continue;
    for(const ko of [...row.recognition,...row.dictation])words.add(ko);
  }
  return words;
}
window.banaTopikVerifiedOldWords=tpWhVerifiedOldWords;
// BANA_TOPIK_WORD_RECOVERY_END
