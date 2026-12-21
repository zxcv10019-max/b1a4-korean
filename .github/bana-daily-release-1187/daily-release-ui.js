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
      const platform=drelPlatform(),version=drelVersion();
      // Opening this pane acknowledges only a pending, already persisted cloud
      // receipt. It never prepares a new deck or activates the overlay.
      if(x?.status==='pending'&&platform&&version&&!([version,...(version==='1187'?['1186']:[])].includes(x.readbacks?.[platform]))&&bwpHost()?.isConnected&&drelEligible()){
       try{
        const signed=await drelApi().run(uid,day,'readback',{id:x.id,platform,version,words:x.words},null,null,
          ()=>!!bwpHost()?.isConnected&&!!drelEligible()&&uid===bwpUid()&&day===date());
        if(dailyReleaseLoad===p)dailyRelease=signed;
       }catch(err){const latest=await drelApi().read(uid,day).catch(()=>undefined);if(dailyReleaseLoad===p&&latest!==undefined)dailyRelease=latest;}
      }
      if(dailyReleaseLoad===p&&(changed||dailyRelease!==x)&&!dailyReleaseQuestion)draw();return dailyRelease;
    }).finally(()=>{if(dailyReleaseLoad===p)dailyReleaseLoad=null;});
    dailyReleaseLoad=p;return p;
  }
  function drelMount(shell,host){
   if(!drelEligible())return;
   const uid=bwpUid(),day=date();
   // This pane does not start a quiz, overwrite a deck, or join the old progress writer.
   const node=els('section','bwp-check-card');
   node.setAttribute('aria-label','今日每日單字單軌重排');
   const status=els('p','','只調整每日單字；TOPIK 和既有作答不動。');
   status.setAttribute('role','status');
   if(dailyReleaseMsg)status.textContent=dailyReleaseMsg;
   if(dailyRelease?.status==='pending')status.textContent+=(Object.keys(dailyRelease.readbacks).length?' 已確認：'+Object.keys(dailyRelease.readbacks).join('、'):' 尚未確認三端。');
   const on=fn=>async e=>{
    const btn=e.currentTarget;btn.disabled=true;
    try{await fn();}catch(err){
      const state=await drelGet(true).catch(()=>undefined);
      if(state?.status==='active')dailyReleaseMsg='已從雲端確認，新清單正在使用。';
      else if(state?.status==='rolled-back')dailyReleaseMsg='已從雲端確認，正在使用原清單。';
      else if(state?.status==='pending')dailyReleaseMsg='候選清單尚未切換：'+(String(err?.message).match(/^daily-[a-z-]+$/)?.[0]||'daily-cloud-unavailable')+'。';
      else dailyReleaseMsg='暫時無法確認雲端狀態，請先不要作答。';
    }
    finally{if(btn.isConnected)btn.disabled=false;if(uid===bwpUid()&&day===date())draw();}
   };
   const invoke=(kind,p=null,s=null,a=null)=>drelApi().run(uid,day,kind,p,s,a,()=>!!drelEligible()&&uid===bwpUid()&&day===date());
   node.append(els('h2','','每日單字：單軌重排'),status);
   if(!dailyRelease){
    node.append(button('重排今日每日單字',on(async()=>{
      if(!bwpSynced||bwpBusy)throw Error('daily-local-archive-not-synced');
      const data=bwpLoad(),pool=poolFor(data.days[day]), oldRows=[data.days[day],...(data.dailyMustAlternates?.[day]??[])].map(bwpCleanRow).filter(Boolean);
      const candidates=[...pool.textbook.values(),...pool.everyday.values(),...pool.values()].map(row=>row.slice(0,2));
      const stock=new Map([...byWord].map(([k,v])=>[k,v[1]]));
      const mastery=[...window.banaDailyWords.masteredSenses(day),...window.banaTopikMasteredSenses(day)].map(w=>[w.ko,w.zh]);
      const result=await invoke('prepare',null,{id:crypto.randomUUID(),stock,pool:candidates,oldRows,mastered:mastery});
      dailyRelease=result;dailyReleaseMsg='新清單已封存為候選；驗證三端之前維持原清單。';
    }), 'bwp-primary'));
   }else if(dailyRelease.status==='pending'){
    const r=dailyRelease, proof={id:r.id,version:drelVersion()};
    node.append(els('p','','候選 30 字：'+r.words.slice(0,3).map(w=>w[0]).join('、')));
    node.append(button('核對這台讀回',on(async()=>{
      const x=await drelGet(true),platform=drelPlatform();
      if(!platform)throw Error('daily-platform-unverified');
      if(!x||x.id!==r.id||JSON.stringify(x.words)!==JSON.stringify(r.words)){throw Error('daily-readback-mismatch');}
      dailyRelease=await invoke('readback',{...proof,platform,words:x.words});
    }), 'bwp-review'));
    node.append(button('三端一致後切換',on(async()=>{dailyRelease=await invoke('activate',proof);dailyReleaseMsg='每日 30 字已固定。';}),'bwp-primary'));
    node.append(button('保留原清單',on(async()=>{dailyRelease=await invoke('rollback',proof);dailyReleaseMsg='已保留原清單，兩份紀錄均未刪除。';}),'bwp-review'));
   }else if(dailyRelease.status==='rolled-back'){
    const r=dailyRelease;
    node.append(els('p','','目前使用原清單；上次候選與作答均保留。'));
    const ready=['web','windows','android'].every(k=>['1186',drelVersion()].includes(r.readbacks?.[k]));
    if(ready)node.append(button('恢復同一份已核對候選清單',on(async()=>{
      dailyRelease=await invoke('resume',{id:r.id,version:drelVersion()});
    }),'bwp-review'));
   }else if(dailyRelease.status==='active'){
    const r=dailyRelease;
    const old=n=>r.answers[n]?.length??0;
    node.append(els('p','','新字 30・中文 '+old('zh')+'/30・韓文 '+old('ko')+'/30'));
    node.append(button('需要時回復原清單',on(async()=>{dailyRelease=await invoke('rollback',{id:r.id});dailyReleaseMsg='已回復原清單；新舊作答均保留。';}),'bwp-review'));
    const group=els('nav','');group.setAttribute('aria-label','每日單字三組');
    for(let n=0;n<3;n++)group.append(button('第 '+(n+1)+' 組',()=>{dailyReleaseGroup=n;dailyReleaseQuestion=false;dailyReleaseIncorrect=null;draw();},'bwp-review'));
    node.append(group);
    const rows=r.words.slice(dailyReleaseGroup*10,(dailyReleaseGroup+1)*10);
    if(!dailyReleaseQuestion){
      const list=els('ol');for(const [ko,zh] of rows)list.append(els('li','',ko+'　'+zh));
      node.append(list,button('默寫韓文',()=>{dailyReleaseMode='ko';dailyReleaseQuestion=true;draw();},'bwp-primary'),
      button('默寫中文',()=>{dailyReleaseMode='zh';dailyReleaseQuestion=true;draw();},'bwp-review'));
    }else{
      const md=dailyReleaseMode,word=dailyReleaseIncorrect?.word||rows.find(([ko])=>!r.answers[md].includes(ko));
      if(!word)node.append(els('p','','這組已完成。'));
      else {
       const place=els('section');node.append(place);
       const verify=async value=>{
        if(node.dataset.busy==='1')return;node.dataset.busy='1';
        try {
         const normalized=String(value||'').normalize('NFC').trim();
         const ok=md==='ko'?normalized===word[0]:
          window.banaChineseMeaning?.compare?.(normalized,word[1])===true||normalized===word[1];
         dailyRelease=await invoke('answer',{id:r.id},null,{mode:md,word:word[0],correct:ok});
         dailyReleaseIncorrect=ok?null:{word};dailyReleaseMsg='每日作答已收到雲端回執。';draw(true);
        }catch{dailyReleaseMsg='未收到作答回執；這一題還在。';status.textContent=dailyReleaseMsg;node.dataset.busy='0';}
       };
       window.banaChineseMeaningInput.mount(place,{language:md,word:word[md==='ko'?1:0],reference:word[md==='ko'?0:1],identity:word[0],inputId:'bwpDailyReleaseAnswer',buttonClass:'bwp-primary',feedback:dailyReleaseIncorrect?{ok:false,reference:word[md==='ko'?0:1]}:null,onAnswer:verify,onSkip:()=>verify(''),onNext:()=>{dailyReleaseIncorrect=null;draw(true);}});
      }
      node.append(button('‹ 回這組單字',()=>{dailyReleaseQuestion=false;dailyReleaseIncorrect=null;draw();},'bwp-review'));
    }
   }
   if(drelAccepted()){
    const view=els('article','bwp-shell');
    view.append(button('‹ 回備考森林',()=>miniHost?miniBack?.():goPage(origin),'bwp-back'),node);
    host.replaceChildren(view);
   }else shell.prepend(node);
  }
  const drelRefresh=()=>{if(!document.hidden&&bwpHost()&&drelEligible())drelGet(true).catch(()=>{});};
  window.addEventListener('focus',drelRefresh);
  document.addEventListener('visibilitychange',drelRefresh);
