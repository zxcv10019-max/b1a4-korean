/* BANA_P1_ORIGINAL_LISTENING_COURSE_V1: inserted in the main P1 controller scope.
 * User-facing UI kept in BanaOriginalListeningView.
 */
let olCatalog=null, olManifest=null, olPlayer=null, olMounting=false;
const olLeaseMillis=15*60*1000, olAssets='bana-original-listening/';
function olEngine(){
  const manifest=window.BanaOriginalListeningManifest;
  if(olManifest!==manifest){
    olManifest=manifest;olCatalog=null;
    try{olCatalog=window.BanaOriginalListeningEngine?.prepare(manifest)||null;}catch{}
  }
  return olCatalog;
}
const olDailyConfigured=()=>!!olEngine()&&!!window.BanaOriginalListeningView?.mount;
const olNewDay=(d,day)=>olDailyConfigured()&&Number.isInteger(d.start)&&day>=Math.max(d.start,olManifest.activeFromDay);
function olDayRow(d,day){return map(d.sync.ol)[day]||null;}
function olScore(d,day){
  const bank=olEngine(),row=olDayRow(d,day);
  if(!bank||!row||row==='!'||!bank.compatible(row[0],bank.plan(d.start,day)))return null;
  return bank.score(row);
}
function olRetryRows(first,last){
  if(!ready()||!olDailyConfigured())return [];
  const d=load(),bank=olEngine(),rows=[];
  for(const [key,row] of Object.entries(map(d.sync.ol))){
    const day=Number(key),score=olScore(d,day);
    if(!score||day<first||day>last)continue;
    const nextDue=Math.floor((row[7]+8*3600000)/MS)+1;
    for(const id of score.missed){
      const q=bank.get(id);
      if(!q)continue;
      const make=suffix=>({id,resultId:'ol:'+day+':'+suffix,day,section:'listen',question:q.promptKo,
        options:q.options.map(x=>x.ko),answerIndex:q.answerIndex,source:'原創 TOPIK I 聽力',original:q});
      rows.push(make('first'));
      if(score.retryDue&&nextDue<=last)rows.push(make('next'));
    }
  }
  return rows.sort((a,b)=>a.day-b.day||a.id.localeCompare(b.id)||a.resultId.localeCompare(b.resultId));
}
const olToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
const olBit=(mask,idx)=>Boolean(mask&(1<<idx));
const olSaved=row=>({questionIds:[...row[0]],mode:row[4]||'practice',
  at:(()=>{const i=row[0].findIndex((_,k)=>row[5][k]===null||!olBit(row[8],k));return i<0?4:i;})(),
  answers:Object.fromEntries(row[0].flatMap((id,i)=>row[5][i]===null?[]:[[id,row[5][i]]])),
  plays:Object.fromEntries(row[0].map((id,i)=>[id,row[6][i]])),
  heard:Object.fromEntries(row[0].map((id,i)=>[id,olBit(row[8],i)])),
  reserved:Object.fromEntries(row[0].map((id,i)=>[id,olBit(row[9],i)]))});
function olVocabHints(d,day){
  try{
    // Only vocabulary already accessible to this account is considered. Never send terms in the transaction.
    const index=book();if(!index)return {};
    const terms=new Map(index.vocabulary.map(v=>[v.id,v.term]));
    const current=new Set(index.lessons.find(x=>x.lesson===textbook(d,day).lesson)?.vocabIds?.map(id=>terms.get(id)).filter(Boolean)||[]);
    const vocab=topik.originalVocab?.(day)||{};
    const dailyHints=window.banaDailyWords?.courseListeningWordHints?.(stamp(day))||{};
    for(const term of [...(vocab.current||[]),...(dailyHints.current||[])])current.add(term);
    const prior=new Set([...(vocab.prior||[]),...(dailyHints.prior||[])]);
    for(const [date,lesson] of Object.entries(d.days)){
      if(+date>=day||!Number.isInteger(lesson?.lesson))continue;
      for(const w of lessonWords(index,lesson.lesson))if(gradeOf(map(d.lessons[lesson.lesson]),w)==='correct')
        for(const answer of w.answers)prior.add(answer);
    }
    return {current,prior};
  }catch{return {};}
}
function olDraft(row,payload,maxPlays){
  if(!payload||!['practice','exam'].includes(payload.mode)||!Array.isArray(payload.questionIds)||
     JSON.stringify(payload.questionIds)!==JSON.stringify(row[0]))throw Error('ol-proof-shape');
  const mode=payload.mode, locked=row[6].some(Boolean)||row[9]!==0;
  if(locked&&mode!==row[4])throw Error('ol-mode-locked');
  let heard=0;
  const answers=[],plays=[];
  for(const [i,id] of row[0].entries()){
    const a=payload.answers?.[id]??null, n=payload.plays?.[id];
    if(!(a===null||Number.isInteger(a)&&a>=0&&a<=3)||!Number.isInteger(n)||n<row[6][i]||n>maxPlays[i]||n>(mode==='exam'?1:99))
      throw Error('ol-proof-values');
    if(mode==='exam'&&n&&!olBit(row[9],i))throw Error('ol-exam-reservation');
    if(payload.heard?.[id]===true){if(!n)throw Error('ol-no-play');heard|=1<<i;}
    if(olBit(row[8],i)&&!olBit(heard,i))throw Error('ol-history-rewind');
    answers.push(a);plays.push(n);
  }
  return [mode,answers,plays,heard];
}
function olClose(){
  const active=olPlayer;
  if(!active)return;
  olPlayer=null;active.observer?.disconnect();active.view?.destroy();
  void active.release();
}
window.addEventListener('pagehide',olClose);
window.addEventListener('DOMContentLoaded',()=>{if(olDailyConfigured())render();},{once:true});
async function olOpen(day){
  if(!ready()||!olDailyConfigured()||olMounting||olPlayer)return false;
  const bank=olEngine(),d=load(),slot=bank.plan(d.start,day),initial=olDayRow(d,day);
  if(!slot||!olNewDay(d,day)||day>now()||day<now()&&!initial)return false;
  const uid=owner(),epoch=p1Epoch,cloud=window.banaCourseP1Cloud,hints=olVocabHints(d,day),id=olToken();
  const alive=()=>ready()&&owner()===uid&&(!uid||p1Live(uid,epoch,cloud));
  async function update(reducer,allowUnmounted=false){
    if(!alive()||(!allowUnmounted&&olPlayer?.id!==id))throw Error('ol-owner');
    const cutoff=Date.now(),before=load();
    const apply=packet=>{
      const old=map(packet.ol)[day]||null,value=reducer(old,packet,cutoff);
      if(value===old)return packet;
      const next=p1Wire.encode({...packet,ol:{...map(packet.ol),[day]:value}});
      return p1Wire.decode(next);
    };
    let next;
    if(uid){
      if(!cloud||!navigator.onLine)throw Error('ol-offline');
      const allowed=()=>alive()&&(allowUnmounted||olPlayer?.id===id);
      const raw=await cloud.run(uid,allowed,raw=>{
        const packet=p1Wire.merge(p1Wire.decode(raw),p1Intent());
        return p1Wire.encode(apply(packet));
      });
      if(!allowed())throw Error('ol-owner');
      next=p1Apply(p1Wire.decode(raw));
    }else{
      next=apply(p1Wire.merge(before.sync,{start:before.start}));
      if(!store({...load(),sync:next}))throw Error('ol-storage');
    }
    return map(next.ol)[day]||null;
  }
  const lock=(r,at)=>Array.isArray(r)&&r[3]?.[0]===id&&r[3][1]>=at;
  const ownRow=(r,t)=>{
    if(!lock(r,t)||r[7]!==null)throw Error('ol-lease');
    return r;
  };
  const claim=(r,packet,t)=>{
    if(r==='!'||r&&!bank.compatible(r[0],slot))throw Error('ol-assignment-conflict');
    if(r?.[7])return r;
    if(r?.[3]&&r[3][1]>=t&&r[3][0]!==id)throw Error('ol-other-device');
    if(!r){
      if(day!==now())throw Error('ol-no-unassigned-old-date');
      const used=new Set(Object.values(map(packet.ol)).filter(Array.isArray).flatMap(row=>row[0]));
      const assigned=bank.assign(slot,used,hints.current,hints.prior);
      if(!assigned)throw Error('ol-content-unavailable');
      return [assigned,1,t,[id,t+olLeaseMillis],null,Array(5).fill(null),Array(5).fill(0),null,0,0];
    }
    return [r[0],r[1]+1,r[2],[id,t+olLeaseMillis],...r.slice(4)];
  };
  let work=Promise.resolve(), baseline, granted=Array(5).fill(0), reservedHere=new Set();
  const serial=(fn)=>{const final=work.then(fn);work=final.catch(()=>{});return final;};
  const release=()=>serial(()=>update((r,_,t)=>{
    if(!lock(r,t)||r[7])return r;
    return [r[0],r[1]+1,r[2],null,...r.slice(4)];
  },true).catch(()=>{}));
  const persist=(payload,finish=false)=>serial(()=>update((r,_,t)=>{
    if(r?.[7]){
      if(finish){const check=olSaved(r);if(check.mode===payload?.mode&&
        JSON.stringify(check.questionIds)===JSON.stringify(payload?.questionIds)&&
        r[0].every(id=>check.answers[id]===payload.answers?.[id]&&check.plays[id]===payload.plays?.[id]&&payload.heard?.[id]===true))return r;}
      throw Error('ol-already-submitted');
    }
    ownRow(r,t);
    const [mode,answers,plays,heard]=olDraft(r,payload,baseline.map((n,i)=>n+granted[i]));
    if(finish&&(heard!==31||answers.includes(null)))throw Error('ol-incomplete');
    if(!finish&&mode===r[4]&&heard===r[8]&&JSON.stringify(answers)===JSON.stringify(r[5])&&
       JSON.stringify(plays)===JSON.stringify(r[6]))return r;
    return [r[0],r[1]+1,r[2],finish?null:[id,t+olLeaseMillis],mode,answers,plays,finish?t:null,heard,r[9]];
  }));
  try{
    olMounting=true;
    const record=await update(claim,true);
    if(!alive()||!record||record==='!')throw Error('ol-lost');
    baseline=[...record[6]];
    const saved=olSaved(record),prior=bank.score(record);
    const session={id,observer:null,view:null,release};
    olPlayer=session;
    const guard=()=>{
      if(!alive()||olPlayer?.id!==id||session.view&&!topik.originalVisible())return false;
      const current=olDayRow(load(),day);
      return Array.isArray(current)&&(!!current[7]||lock(current,Date.now()));
    };
    const config={
      questions:record[0].map(bank.get),saved,mode:saved.mode,assets:olAssets,
      audioCredit:'錄音：AI 合成韓語',
      guard,onExit:()=>{olClose();topik.originalExit();},
      weeklyMock:()=>{olClose();topik.originalExit();topik.officialWeeklyOpen?.();},
      beforePlay:(qid,mode,payload)=>serial(async()=>{
        const i=record[0].indexOf(qid);
        if(!guard()||i<0||!['practice','exam'].includes(mode))return false;
        try{
          await update((r,_,t)=>{
            ownRow(r,t);
            const [newMode,answers,plays,heard]=olDraft(r,payload,baseline.map((n,k)=>n+granted[k]));
            if(mode!==newMode||answers.some((x,k)=>k<i&&(x===null||!olBit(heard,k))))throw Error('ol-sequence');
            if(mode==='exam'&&(olBit(heard,i)||olBit(r[9],i)&&!reservedHere.has(i)))throw Error('ol-used');
            return [r[0],r[1]+1,r[2],[id,t+olLeaseMillis],mode,answers,plays,null,heard,
              mode==='exam'?r[9]|(1<<i):0];
          });
          if(mode==='exam'){
            reservedHere.add(i);granted[i]=Math.max(granted[i],1);
          }else granted[i]++;
          return guard();
        }catch{return false;}
      }),
      onSwitchToPractice:payload=>serial(async()=>{
        if(!guard())return false;
        try{
          await update((r,_,t)=>{
            ownRow(r,t);
            if(r[4]!=='exam'||!(r[9]&~r[8])||payload?.mode!=='exam'||JSON.stringify(payload?.questionIds)!==JSON.stringify(r[0]))
              throw Error('ol-no-abandoned-reservation');
            // Deliberately abandon the unsubmitted formal draft; retain heard clips, first picked answers, and count.
            return [r[0],r[1]+1,r[2],[id,t+olLeaseMillis],'practice',r[5],r[6],null,r[8],0];
          });
          reservedHere.clear();
          return {ok:guard()};
        }catch{return false;}
      }),
      onDraft:payload=>persist(payload),
      onSubmit:async payload=>{
        const complete=await persist(payload,true), grade=bank.score(complete);
        if(!grade||!guard())throw Error('ol-not-saved');
        render();return {ok:true,wrongSaved:grade.missed.length>0,retryDue:grade.retryDue};
      },
      ...(prior?{completed:{ok:true,wrongSaved:prior.missed.length>0,retryDue:prior.retryDue}}:{})
    };
    session.view=topik.originalMount(config);
    if(!session.view)throw Error('ol-mount');
    session.observer=new MutationObserver(()=>{if(!alive()||!topik.originalVisible())olClose();});
    session.observer.observe(document.body,{childList:true,subtree:true});
    return true;
  }catch(err){
    if(olPlayer?.id===id)olClose();
    else if(alive())void release();
    issue=err?.message==='ol-other-device'?'這組正在另一台裝置作答。先在那台退出，或稍後再繼續。':
      err?.message==='ol-offline'?'連線後才能繼續原創聽力；原有紀錄不變。':
      '原創聽力目前無法開啟，沒有覆寫原有進度。';
    render();return true;
  }finally{olMounting=false;}
}
