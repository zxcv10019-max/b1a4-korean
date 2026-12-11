  // Use the same workbook sessions, not a second TOPIK vocabulary record.
  const topikPackFolders = () => folders.map((f,index)=>({f,index}))
    .filter(({f})=>/^bana_topik_i_words_\d+$/.test(f.topikPackId||'')&&parseCards(f.content||'').length)
    .sort((a,b)=>Number(a.f.topikPackId.split('_').at(-1))-Number(b.f.topikPackId.split('_').at(-1)));
  let topikGroupOverride = null;
  const wordsPassed = (record) => Boolean(record && ['story','complete'].includes(record.phase));
  window.banaStartTopikWorkbook = function (beforeNavigation) {
    const candidates=topikPackFolders();
    if(!candidates.length)return false;
    const saved=resumable();
    const resume=saved&&!wordsPassed(saved)&&candidates.find(({f})=>bankKey(f)===saved.bankId);
    let target=resume?{...resume,group:saved.group}:null;
    if(!target){
      for(const candidate of candidates){
        const id=bankKey(candidate.f),count=Math.ceil(rowsFrom(candidate.f).length/size);
        const index=Array.from({length:count},(_,i)=>i).find(i=>!wordsPassed(data.sessions[id+':'+i]));
        if(index!==undefined){target={...candidate,group:index};break}
      }
    }
    target ||= {...candidates[0],group:0};
    if(beforeNavigation&&!beforeNavigation())return false;
    topikGroupOverride={folder:target.f,group:target.group};
    try{quickStartFlash(target.index)}finally{topikGroupOverride=null}
    return true;
  };
  window.banaOpenFoxMistakesFromHome = function () {
    goPage('flash');
    if(mistakeBook.hidden)el('foxMistakes').click();
  };
  window.banaFoxTodayStats = function (day) {
    const dayOf=time=>Math.floor((time+8*3600000)/86400000);
    const keys=new Set(topikPackFolders().map(({f})=>bankKey(f)).filter(Boolean));
    const wordKeys=new Set();
    for(const saved of Object.values(data.sessions)){
      if(!keys.has(saved.bankId)||dayOf(saved.wordsPassedAt)!==day)continue;
      for(const [i,key] of (saved.keys||[]).entries()){
        if(saved.passed?.[i]?.spell&&saved.passed[i].translate)wordKeys.add(key);
      }
    }
    const entries=Object.values(mistakes);
    const reviewed=entries.filter(entry=>entry.reviewed&&dayOf(entry.reviewedAt)===day).length;
    return {words:wordKeys.size,mistakes:reviewed,pending:entries.filter(entry=>!entry.reviewed).length};
  };
