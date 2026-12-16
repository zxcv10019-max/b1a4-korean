// BANA_DAILY_60_REPEAT_WRONG_V1_START
  const bwp60WrongLimit=3,bwp60WrongEvent='bana-daily60-wrong-updated';
  const bwp60WrongStamp=at=>Number.isSafeInteger(at)&&at>=1&&at<=Date.now()+300000;
  const bwp60WrongDay=day=>{
    if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<bwpCycleStart||day>date())return false;
    const time=Date.parse(day+'T00:00:00Z');
    return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===day;
  };
  const bwp60ProofOrder=(a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1];
  function bwp60WrongMerge(...lists){
    const words=new Map();
    for(const row of lists.flatMap(bwpList)){
      if(!Array.isArray(row)||!bwpWord(row[0])||typeof row[1]!=='string'||!row[1].trim())continue;
      const [ko,zh0,proofs,reviewed]=row,zh=zh0.trim().slice(0,100);
      const valid=bwpList(proofs).filter(p=>Array.isArray(p)&&bwp60WrongDay(p[0])&&
        Number.isSafeInteger(p[1])&&p[1]>=1&&bwp60WrongStamp(p[2]));
      if(!valid.length)continue;
      const incoming=valid.reduce((best,p)=>bwp60ProofOrder(best,p)<0?p:best,valid[0]);
      const prior=words.get(ko)||{proofs:new Map(),reviewed:0,latest:incoming,zh};
      const cmp=bwp60ProofOrder(prior.latest,incoming);
      if(cmp<0||cmp===0&&zh<prior.zh){prior.zh=zh;prior.latest=incoming;}
      for(const p of valid){
        const k=p[0]+'#'+p[1], before=prior.proofs.get(k);
        // Same quiz occurrence across devices is one miss; prefer its earliest proof.
        if(!before||p[2]<before[2])prior.proofs.set(k,p.slice(0,3));
      }
      if(bwp60WrongStamp(reviewed))prior.reviewed=Math.max(prior.reviewed,reviewed);
      words.set(ko,prior);
    }
    return [...words].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([ko,item])=>[
      ko,item.zh,[...item.proofs.values()].sort(bwp60ProofOrder).slice(-bwp60WrongLimit),item.reviewed
    ]);
  }
  function bwp60WrongFromCycle(cycle,day){
    if(!cycle||!bwp60WrongDay(day)||cycle.days.at(-1)!==day||cycle.run.ids.length!==bwpCycleSize)return [];
    const translations=new Map(cycle.rows);
    return cycle.run.answers.filter(a=>a[1]===false&&translations.has(a[0]))
      .map(([ko,,at])=>[ko,translations.get(ko),[[day,cycle.run.round,at]],0]);
  }
  function bwp60WrongFromData(data){
    const proof=[];
    for(const [day,primary] of Object.entries(data?.days||{})){
      if(!bwp60WrongDay(day))continue;
      const choices=Array.isArray(primary)?primary:[primary,...bwpList(data.dailyMustAlternates?.[day])];
      for(const row of choices)
        proof.push(...bwp60WrongFromCycle(bwpCheckCycle(row?.check60,day,bwpCycleSize),day));
    }
    return bwp60WrongMerge(data?.check60Wrong,proof);
  }
  function bwp60WrongRemember(data){
    const rows=bwp60WrongFromData(data);
    if(rows.length)data.check60Wrong=rows;
    else delete data.check60Wrong;
  }
  const bwp60WrongId=ko=>JSON.stringify(['daily60',bwpSlot(),ko]);
  function bwp60WrongEntries(){
    return bwp60WrongFromData(load()).filter(row=>row[2].length>=bwp60WrongLimit)
      .map(([ko,zh,proofs,reviewedAt])=>{
        const lastWrong=Math.max(...proofs.map(p=>p[2]));
        return {id:bwp60WrongId(ko),kind:'daily60',label:'每日必背・三天 60 字抽考',
          prompt:zh,answer:ko,times:proofs.length,lastWrong,reviewed:reviewedAt>=lastWrong,reviewedAt};
      });
  }
  function bwp60WrongReview(id,ko){
    if(id!==bwp60WrongId(ko))return false;
    const data=load();
    bwp60WrongRemember(data);
    const row=data.check60Wrong?.find(r=>r[0]===ko&&r[2].length>=bwp60WrongLimit);
    if(!row)return false;
    row[3]=Math.max(Date.now(),row[3],...row[2].map(p=>p[2]));
    save(data);
    return true;
  }
  function bwp60WrongShortcut(data){
    const active=bwp60WrongFromData(data).filter(([, ,proofs,reviewedAt])=>
      proofs.length>=bwp60WrongLimit&&reviewedAt<Math.max(...proofs.map(p=>p[2]))).length;
    const control=button('錯題本'+(active?'・待複習 '+active:''),()=>window.banaOpenFoxMistakesFromHome?.(),'bwp-review');
    control.dataset.bwpCheck60WrongBook='true';
    return control;
  }
// BANA_DAILY_60_REPEAT_WRONG_V1_END
