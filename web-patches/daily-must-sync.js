  // BANA_DAILY_MUST_SYNC_V1
  const bwpOwner='banaDailyMustLegacyOwnerV1';
  const bwpCache=new Map(),bwpDailyKeep=35;
  let bwpSyncOwner,bwpTimer,bwpWatch,bwpGeneration=0,bwpBusy=false,bwpAgain=false,bwpSynced=false,bwpClaimed='';
  const bwpUid=()=>window.banaDailyMustCloud?.uid()||null;
  const bwpObj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  const bwpRead=(k)=>{try{return localStorage.getItem(k);}catch{return null;}};
  const bwpAllowed=uid=>!!uid&&['banaSyncOwner','banaTopikTodayOwnerV1'].every(k=>{
    const owner=bwpRead(k);return !owner||owner===uid;
  });
  const bwpDeck=r=>r.ids.join('\u0001');
  const bwpList=(v)=>Array.isArray(v)?v:[];
  const bwpWord=x=>typeof x==='string'&&x.length<=30&&/^[가-힣]+(?: [가-힣]+){0,3}$/u.test(x);
  const bwpUnique=(a)=>[...new Set(a)];
  const bwpValidDay=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<=date()&&d>=date(1-bwpDailyKeep);
  function bwpReadData(store){
    try{const x=JSON.parse(bwpRead(store)||'null');if(bwpObj(x?.days))return x;}catch{}
    return null;
  }
  function bwpSlot(uid=bwpUid()){
    return uid?key+':'+encodeURIComponent(uid):bwpRead(bwpOwner)?key+':guest':key;
  }
  function bwpCleanRow(r){
    if(!bwpObj(r))return null;
    const ids=bwpUnique(bwpList(r.ids).filter(bwpWord));
    if(ids.length!==limit)return null;
    const only=(a,wordList=ids)=>bwpUnique(bwpList(a).filter(w=>wordList.includes(w)));
    const passed=only(r.passed).sort(),missed=only(r.missed).sort();
    const started=[0,1,2].map(i=>r.started?.[i]===true||ids.slice(i*10,(i+1)*10).some(w=>passed.includes(w)));
    const queues=[0,1,2].map(i=>{
      const group=ids.slice(i*10,(i+1)*10);
      return started[i]?bwpUnique([...only(r.queues?.[i],group),...group]).filter(w=>!passed.includes(w)):[];
    });
    const custom={};
    for(const ko of ids){
      if(byWord.has(ko))continue;
      const card=r.custom?.[ko];
      if(!Array.isArray(card)||card[0]!==ko||typeof card[1]!=='string'||!card[1].trim())continue;
      custom[ko]=[ko,card[1].slice(0,100),String(card[2]||'').slice(0,220),String(card[3]||'').slice(0,220)];
    }
    return {ids,passed,missed,started,queues,redo:only(r.redo).slice(0,maxRedo),custom,
      at:Number.isSafeInteger(r.at)&&r.at>=0&&r.at<=Date.now()+300000?r.at:0};
  }
  const bwpRank=(a,b)=>b.passed.length-a.passed.length||b.missed.length-a.missed.length||
    b.started.filter(Boolean).length-a.started.filter(Boolean).length||b.at-a.at||
    (bwpDeck(a)<bwpDeck(b)?-1:bwpDeck(a)>bwpDeck(b)?1:0);
  function bwpCombine(a,b){
    const newer=b.at>a.at?b:a,other=newer===a?b:a;
    return bwpCleanRow({...newer,passed:[...a.passed,...b.passed],missed:[...a.missed,...b.missed],
      started:a.started.map((x,i)=>x||b.started[i]),redo:[...newer.redo,...other.redo],
      queues:newer.queues.map((q,i)=>[...q,...other.queues[i]]),custom:{...other.custom,...newer.custom}});
  }
  function bwpMergeRows(rows){
    const groups=new Map();
    for(const row of rows){
      const r=bwpCleanRow(row);
      if(!r)continue;
      const deck=bwpDeck(r);
      groups.set(deck,groups.has(deck)?bwpCombine(groups.get(deck),r):r);
    }
    // Different versions of the daily list keep separate evidence. A fully
    // studied PC group can outrank a fresh phone deck without guessing which
    // positions, custom meanings, or groups are equivalent.
    return [...groups.values()].sort(bwpRank).slice(0,3);
  }
  function bwpSeen(data){
    return bwpUnique(bwpList(data?.seen).filter(bwpWord)).slice(0,2400);
  }
  function bwpSnapshot(local){
    const days={};
    for(const d of Object.keys(local.days).filter(bwpValidDay).sort()){
      const variants=bwpMergeRows([local.days[d],...bwpList(local.dailyMustAlternates?.[d])]);
      if(variants.length)days[d]=variants;
    }
    return {days,seen:bwpSeen(local),seenDay:Object.keys(days).at(-1)||''};
  }
  function bwpMergeRemote(remote,local){
    const snapshot=bwpSnapshot(local),old=bwpObj(remote?.days)?remote.days:{};
    const dates=bwpUnique([...Object.keys(old),...Object.keys(snapshot.days)]).filter(bwpValidDay).sort();
    const days={};
    for(const d of dates){
      const variants=bwpMergeRows([...bwpList(old[d]).slice(0,3),...bwpList(snapshot.days[d])]);
      if(variants.length)days[d]=variants;
    }
    const oldDay=bwpValidDay(String(remote?.seenDay||''))?remote.seenDay:'',newDay=snapshot.seenDay;
    const seen=newDay===oldDay?bwpUnique([...bwpSeen(remote),...snapshot.seen]).slice(0,2400):
      newDay>oldDay?snapshot.seen:bwpSeen(remote);
    return {days,seen,seenDay:newDay>oldDay?newDay:oldDay};
  }
  function bwpMergeLocal(local,remote){
    const m=bwpMergeRemote(remote,local),days={...local.days},dailyMustAlternates={...local.dailyMustAlternates};
    for(const [d,variants] of Object.entries(m.days)){
      const [best,...others]=variants,item=days[d];
      if(!best)continue;
      days[d]={...best,group:Number.isInteger(item?.group)&&item.group>=0&&item.group<3?item.group:0};
      if(others.length)dailyMustAlternates[d]=others;
      else delete dailyMustAlternates[d];
    }
    return {...local,days,seen:m.seen,dailyMustAlternates};
  }
  function bwpRemember(store,data){
    bwpCache.set(store,data);
    try{
      localStorage.setItem(store,JSON.stringify(data));
      window.banaFlushLocalState?.();
      savedLocally=true;return true;
    }catch{savedLocally=false;return false;}
  }
  function bwpMigrate(uid){
    if(!uid||bwpClaimed===uid)return;
    const linked=[bwpRead(bwpOwner),bwpRead('banaSyncOwner'),bwpRead('banaTopikTodayOwnerV1')].filter(Boolean);
    const old=bwpReadData(key);
    if(!old||!Object.keys(old.days).length||!linked.length||linked.some(x=>x!==uid))return;
    const slot=bwpSlot(uid),done=slot+':migrated';
    if(bwpRead(done)==='1'){bwpClaimed=uid;return;}
    try{
      localStorage.setItem(bwpOwner,uid);
      const current=bwpReadData(slot);
      // Leave the old key intact, including dates older than the upload window.
      const seed=current?bwpMergeLocal({...old,...current,days:{...old.days,...current.days}},bwpSnapshot(old)):old;
      if(!bwpRemember(slot,seed))return;
      localStorage.setItem(done,'1');bwpClaimed=uid;
    }catch{}
  }
  function bwpLoad(){
    const uid=bwpUid();bwpMigrate(uid);
    const store=bwpSlot(uid);
    return (!savedLocally&&bwpCache.get(store))||bwpReadData(store)||bwpCache.get(store)||{days:{},cursor:0};
  }
  function bwpSave(data){
    bwpSynced=false;
    bwpRemember(bwpSlot(),data);
    bwpQueue();
  }
  function bwpHost(){
    return miniHost?.isConnected&&miniHost.dataset.bwpMini==='true'?miniHost:
      $(pageId)?.classList.contains('active')?$(pageId):null;
  }
  function bwpRefresh(){
    summary();
    const host=bwpHost();
    if(!host?.querySelector('.bwp-shell'))return;
    currentView();draw();
  }
  function bwpQueue(wait=650){
    const uid=bwpUid();
    if(!bwpAllowed(uid)||bwpSyncOwner!==uid)return;
    clearTimeout(bwpTimer);
    bwpTimer=setTimeout(bwpSync,wait);
  }
  function bwpAuth(){
    const now=bwpUid(),uid=bwpAllowed(now)?now:null;
    if(bwpSyncOwner===uid){bwpQueue(90);return;}
    bwpGeneration++;bwpSynced=false;feedback=null;
    bwpWatch?.();bwpWatch=null;
    bwpSyncOwner=uid;
    bwpMigrate(uid);
    if(uid)bwpWatch=window.banaDailyMustCloud?.watch?.(uid,()=>bwpQueue(150));
    if(document.readyState!=='loading')bwpRefresh();
    bwpQueue(130);
  }
  async function bwpSync(){
    const uid=bwpUid(),cloud=window.banaDailyMustCloud,g=bwpGeneration;
    if(!bwpAllowed(uid)||uid!==bwpSyncOwner||!cloud?.run||navigator.onLine===false)return;
    if(bwpBusy){bwpAgain=true;return;}
    bwpBusy=true;
    try{
      const active=()=>bwpGeneration===g&&bwpUid()===uid&&bwpAllowed(uid);
      const packet=await cloud.run(uid,active,remote=>bwpMergeRemote(remote,bwpLoad()));
      if(!active())return;
      const local=bwpLoad(),next=bwpMergeLocal(local,packet),host=bwpHost();
      const current=local.days[date()],incoming=next.days[date()];
      const changed=JSON.stringify(current)!==JSON.stringify(incoming);
      // Do not invalidate a question or replace text while the learner answers.
      // A completed feedback card is also kept until they move on.
      if(changed&&host?.querySelector('.bwp-shell')&&(feedback||host.querySelector('.bwp-quiz'))){
        const data={...next,days:{...next.days}};
        if(current)data.days[date()]=current;
        if(JSON.stringify(local)!==JSON.stringify(data))bwpRemember(bwpSlot(uid),data);
        bwpSynced=false;return;
      }
      if(JSON.stringify(local)!==JSON.stringify(next))bwpRemember(bwpSlot(uid),next);
      bwpSynced=!!incoming;
      if(changed)bwpRefresh();
      else {
        const status=host?.querySelector('[data-bwp-sync]');
        if(status)status.textContent=bwpSyncText();
      }
    }catch{
      if(g===bwpGeneration){
        bwpSynced=false;
        const status=bwpHost()?.querySelector('[data-bwp-sync]');
        if(status)status.textContent=bwpSyncText();
      }
    }finally{
      bwpBusy=false;
      if(bwpAgain){bwpAgain=false;bwpQueue(100);}
    }
  }
  function bwpSyncText(){
    if(!bwpUid())return '登入同一個 Google 帳號可同步';
    if(!bwpAllowed(bwpUid()))return '這台的舊帳號尚未確認，同步暫停';
    return bwpSynced?'每日必背已同步':'進度先存在這台，會自動同步';
  }
  function bwpConnect(){
    window.addEventListener('bana-topik-cloud-auth',bwpAuth);
    window.addEventListener('online',bwpAuth);
    window.addEventListener('focus',bwpAuth);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)bwpAuth();});
    bwpAuth();
  }
