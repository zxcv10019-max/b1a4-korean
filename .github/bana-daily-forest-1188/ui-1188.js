/* Inserted within the daily-word closure alone. Existing practice paths remain intact. */
  let dailyRelease=null,dailyReleaseLoad=null,dailyReleaseUid=null,dailyReleaseDay='',dailyReleaseGroup=0,dailyReleaseMode='ko',dailyReleaseQuestion=false,dailyReleaseMsg='',dailyReleaseIncorrect=null,drelLoadedAt=0,drelStopWatch=null;
  const drelApi=()=>window.banaDailyReleaseCloud;
  const drelEligible=()=>date()==='2026-12-21'&&!bwpCarryDay&&bwpLessonDay()===date()&&bwpAllowed(bwpUid())&&drelApi()?.read;
  const drelVersion=()=>document.querySelector('meta[name="bana-content-version"]')?.content;
  // Report only documented native bridges; never count a mobile-size viewport as a device.
  const drelPlatform=()=>window.BanaAndroid?.saveFile?'android':(document.querySelector('meta[name="bana-content-target"]')?.content==='windows'&&/Windows/i.test(navigator.userAgent)?'windows':(location.protocol==='https:'&&!/Electron/i.test(navigator.userAgent)?'web':null));
  function drelAccepted(){return drelEligible()&&dailyReleaseUid===bwpUid()&&dailyReleaseDay===date()&&dailyRelease?.status==='active';}
  function drelGet(force){
    if(!drelEligible())return Promise.resolve(null);
    const uid=bwpUid(),day=date();
    if(dailyReleaseUid===uid&&dailyReleaseDay===day){
      if(dailyReleaseLoad)return dailyReleaseLoad;
      if(!force&&Date.now()-drelLoadedAt<8000)return Promise.resolve(dailyRelease);
    }
    if(dailyReleaseUid!==uid||dailyReleaseDay!==day){dailyRelease=null;dailyReleaseGroup=0;dailyReleaseQuestion=false;dailyReleaseIncorrect=null;dailyReleaseMsg='';drelLoadedAt=0;drelStopWatch?.();drelStopWatch=null;}
    dailyReleaseUid=uid;dailyReleaseDay=day;
    if(!drelStopWatch&&drelApi().watch)try{drelStopWatch=drelApi().watch(uid,day,()=>{if(bwpHost()&&drelEligible())drelGet(true).catch(()=>{});});}catch{}
    const p=drelApi().read(uid,day).then(async x=>{
      if(dailyReleaseLoad!==p||uid!==bwpUid()||day!==date())return null;
      const changed=JSON.stringify(dailyRelease)!==JSON.stringify(x);
      const before=dailyRelease;
      dailyRelease=x;drelLoadedAt=Date.now();
      if(before?.status!==x?.status){
       dailyReleaseMsg='';
       if(x?.status!=='active'){dailyReleaseQuestion=false;dailyReleaseIncorrect=null;}
      }
      if(dailyReleaseLoad===p&&(changed||dailyRelease!==x)&&!dailyReleaseQuestion)draw();return dailyRelease;
    }).finally(()=>{if(dailyReleaseLoad===p)dailyReleaseLoad=null;});
    dailyReleaseLoad=p;return p;
  }
  function drelTally(r,rows=r.words){
    return rows.filter(([ko])=>r.answers.ko.includes(ko)&&r.answers.zh.includes(ko)).length;
  }
  const drelTried=new Set();
  const drelCorrectionTarget=r=>r.words.slice(0,3).map(w=>w[0]).join('/')==='가정주부/은행원/의사'&&r.topik.slice(0,3).map(w=>w[0]).join('/')==='배탈/상처/콧물';
  async function drelFresh(r){
   const uid=bwpUid(),day=date();
   if(!r||r.status!=='active'||r.fresh1188||!drelCorrectionTarget(r)||drelTried.has(r.id)||!bwpHost()?.isConnected||
      !bwpSynced||bwpBusy||!window.banaTopikCrossReady?.(day)||drelPlatform()!=='web')return;
   // One-time correction of the existing opt-in receipt, not a new assignment path.
   drelTried.add(r.id);
   const data=bwpLoad(),pool=poolFor(data.days[day]);
   const candidates=[...pool.textbook.values(),...pool.everyday.values(),...pool.values()].map(r=>r.slice(0,2));
   const stock=new Map([...byWord].map(([k,v])=>[k,v[1]]));
   const mastery=[...window.banaDailyWords.masteredSenses(day),...window.banaTopikMasteredSenses(day)].map(w=>[w.ko,w.zh]);
   // The owner explicitly identified this pair as an already passed return visit.
   mastery.push(['가정주부','家庭主婦']);
   try{
    dailyRelease=await drelApi().run(uid,day,'refresh-fresh',{id:r.id},
      {id:crypto.randomUUID(),stock,pool:candidates,mastered:mastery},null,
      ()=>!!bwpHost()?.isConnected&&!!drelEligible()&&uid===bwpUid()&&day===date());
   }catch(err){
    const read=await drelApi().read(uid,day).catch(()=>null);
    if(read?.fresh1188)dailyRelease=read;
    else dailyReleaseMsg='尚未核對新字（'+(String(err?.message).match(/^daily-[a-z-]+$/)?.[0]||'daily-cloud-unavailable')+'）。';
   }
   if(bwpHost()&&drelEligible())draw();
  }
  window.BanaFixedDaily=Object.freeze({
    async progress(day){
     if(day!==date()||!drelEligible())return null;
     const r=await drelGet(false);
     return r?.status==='active'?{total:r.words.length,passed:drelTally(r)}:null;
    }
  });
  function drelMount(shell,host){
   if(!drelAccepted())return;
   const uid=bwpUid(),day=date(),r=dailyRelease;
   const view=els('article','bwp-shell');
   view.setAttribute('data-bwp-fixed-daily','');
   const head=els('header','bwp-head'),copy=els('div','bwp-head-copy'),heading=els('h1','','小狐狸的每日單字');
   copy.append(els('small','','備考森林 ・ 每日單字'),heading);
   head.append(button('‹ 回備考森林',()=>miniHost?miniBack?.():goPage('forest'),'bwp-back'),copy,els('span','bwp-tag',drelTally(r)+'/'+r.words.length));
   view.append(head);
   const status=els('p','bwp-audio-status',dailyReleaseMsg);status.setAttribute('role','status');
   if(!r.fresh1188&&drelCorrectionTarget(r)){
    const box=els('section','bwp-intro');box.append(art(),els('p','',dailyReleaseMsg||'正在核對今天的新字，已完成的作答會保留。'));view.append(box);
    host.replaceChildren(view);void drelFresh(r);return;
   }
   const groups=els('nav','bwp-tabs');groups.setAttribute('aria-label','每日單字三組');
   for(let n=0;n<3;n++){
    const tab=button('',()=>{dailyReleaseGroup=n;dailyReleaseQuestion=false;dailyReleaseIncorrect=null;draw();},'bwp-tab');
    tab.setAttribute('aria-pressed',String(n===dailyReleaseGroup));
    tab.append(els('b','','第 '+(n+1)+' 組'),els('small','',drelTally(r,r.words.slice(n*10,n*10+10))+'/10'));
    groups.append(tab);
   }
   view.append(groups);
   const rows=r.words.slice(dailyReleaseGroup*10,(dailyReleaseGroup+1)*10);
   const md=dailyReleaseMode;
   if(!dailyReleaseQuestion){
    const intro=els('div','bwp-intro'),info=els('div');
    info.append(els('h2','','第 '+(dailyReleaseGroup+1)+' 組・10 個字'),els('p','','中文 '+r.answers.zh.length+'/30 ・ 韓文 '+r.answers.ko.length+'/30'));
    intro.append(art(),info);
    const actions=els('div','bwp-cover-actions');
    for(const [lang,name,cls] of [['ko','默寫韓文','bwp-primary'],['zh','默寫中文','bwp-review']])
     actions.append(button(name,()=>{dailyReleaseMode=lang;dailyReleaseQuestion=true;draw(true);},cls));
    const list=els('ol','bwp-list');
    for(const [ko,zh] of rows){
     const li=els('li','bwp-word'),row=els('div','bwp-word-line'),kr=els('strong','',ko),heart=button('♡',ev=>sound(ko,ev.currentTarget,status),'bwp-heart');
     kr.lang='ko';heart.setAttribute('aria-label','播放 '+ko);
     row.dataset.bwpMasked=dailyCover;
     if(dailyCover!=='ko')row.append(kr,heart);
     if(dailyCover!=='zh')row.append(els('span','bwp-meaning',zh));li.append(row);list.append(li);
    }
    view.append(intro,dailyCoverButtons(host),actions,list,status);
    if(r.fresh1188)view.dataset.dailyReplaced=String(r.fresh1188.removed);
   }else{
    const word=dailyReleaseIncorrect?.word||rows.find(([ko])=>!r.answers[md].includes(ko));
    const box=els('section','bwp-result bwp-check-card');
    if(!word)box.append(art(),els('h2','','這組已完成！'));
    else{
     const place=els('section');box.append(place);
     const verify=async value=>{
      if(box.dataset.busy==='1')return;box.dataset.busy='1';
      try{
       const raw=String(value||'').normalize('NFC').trim();
       const ok=md==='ko'?raw===word[0]:window.banaChineseMeaning?.compare?.(raw,word[1])===true||raw===word[1];
       dailyRelease=await drelApi().run(uid,day,'answer',{id:r.id},null,{mode:md,word:word[0],correct:ok},()=>!!drelEligible()&&uid===bwpUid()&&day===date());
       dailyReleaseIncorrect=ok?null:{word};dailyReleaseMsg='每日作答已同步。';draw(true);
      }catch{status.textContent='未收到作答回執；這一題還在。';box.dataset.busy='0';}
     };
     window.banaChineseMeaningInput.mount(place,{language:md,word:word[md==='ko'?1:0],reference:word[md==='ko'?0:1],identity:word[0],inputId:'bwpDailyReleaseAnswer',buttonClass:'bwp-primary',feedback:dailyReleaseIncorrect?{ok:false,reference:word[md==='ko'?0:1]}:null,onAnswer:verify,onSkip:()=>verify(''),onNext:()=>{dailyReleaseIncorrect=null;draw(true);}});
    }
    view.append(box,status,button('‹ 回這組單字',()=>{dailyReleaseQuestion=false;dailyReleaseIncorrect=null;draw();},'bwp-review'));
   }
   host.replaceChildren(view);
   if(dailyReleaseQuestion)window.banaDictationKeyboard?.focus(host.querySelector('#bwpDailyReleaseAnswer'));
  }
  const drelRefresh=()=>{if(!document.hidden&&bwpHost()&&drelEligible())drelGet(true).catch(()=>{});};
  window.addEventListener('focus',drelRefresh);
  document.addEventListener('visibilitychange',drelRefresh);
