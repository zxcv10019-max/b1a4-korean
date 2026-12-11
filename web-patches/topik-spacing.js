// Local TOPIK vocabulary review; not part of new words, dictation scores or exam results.
const tpSpaceIntervals=[1,3,7,14,30];
const tpSpaceBatch=20;
let tpSpaceRun=null;
function tpSpaceSeeds(day){
  const seeds=new Map();
  for(const [stamp,record] of Object.entries(muse17Store.wordDays||{})){
    const n=Number(stamp);
    if(!Number.isInteger(n)||n>day||!Array.isArray(record?.keys))continue;
    const keys=new Set(record.keys), passed=[
      ...(record.passed||[]),...(record.passesByMode?.recognition||[]),...(record.passesByMode?.dictation||[])
    ];
    for(const key of passed)if(typeof key==='string'&&keys.has(key)&&(!seeds.has(key)||n<seeds.get(key).first))
      seeds.set(key,{first:n,due:n+tpSpaceIntervals[0],step:0,last:null,wrong:false});
  }
  const events=Object.entries(muse17Store.srsReviewDays||{}).map(([stamp,items])=>[Number(stamp),items])
    .filter(([n,items])=>Number.isInteger(n)&&n<=day&&items&&typeof items==='object')
    .sort(([a],[b])=>a-b);
  for(const [n,items] of events)for(const [key,ok] of Object.entries(items)){
    const word=seeds.get(key);
    if(!word||n<word.first||typeof ok!=='boolean')continue;
    word.step=ok?Math.min(word.step+1,tpSpaceIntervals.length-1):0;
    word.due=n+tpSpaceIntervals[word.step];word.last=n;word.wrong=!ok;
  }
  return seeds;
}
function tpSpaceList(day=muse17Day(),pool=muse17WordPool()){
  return [...tpSpaceSeeds(day)].filter(([key,entry])=>pool.has(key)&&entry.due<=day)
    .map(([key,entry])=>({...pool.get(key),...entry}))
    .sort((a,b)=>a.due-b.due||Number(b.wrong)-Number(a.wrong)||a.ko.localeCompare(b.ko,'ko'));
}
function tpSpaceRecord(key,ok,day){
  if(day!==muse17Day())return false;
  const table=muse17Store.srsReviewDays, previous=table?.[day]||{};
  if(Object.hasOwn(previous,key))return false;
  muse17Store.srsReviewDays={...table,[day]:{...previous,[key]:ok}};
  if(muse17Write())return true;
  if(table)muse17Store.srsReviewDays=table;else delete muse17Store.srsReviewDays;
  return false;
}
function tpSpaceLabel(day){
  const d=new Date(day*86400000);
  return (d.getUTCMonth()+1)+'/'+d.getUTCDate();
}
function tpSpaceRender(){
  const run=tpSpaceRun, host=el('tpBody');
  if(!run||!host)return;
  screen='topik-spacing';
  const current=run.words[run.pos];
  const due=tpSpaceList().length;
  const top='<div class="tp-space-head"><button type="button" data-tp="home">‹ 回備考頁</button></div>'+
    '<header class="tp-space-cover"><div><small>✦ 艾賓浩斯 · 間隔複習</small><h3>小狐狸的舊字回訪</h3>'+
    '<p>舊字另外複習，不占每日 30 個新字。</p></div><span aria-hidden="true"></span></header>';
  if(!current){
    host.innerHTML='<section class="tp-space-page">'+top+
      '<p class="tp-space-summary">'+(run.words.length?'這輪完成：熟悉 '+run.correct+' 字，明天再見 '+run.wrong+' 字。':'今天沒有到期的舊字。先練新字，答對的會從隔天開始回訪。')+'</p>'+
      (due?'<button type="button" data-tp="tp-space-open">再練到期的 '+due+' 字</button>':'')+'</section>';
    return;
  }
  const choices=run.choices.map((text,i)=>{
    const f=run.feedback;
    return '<button type="button" data-tp="tp-space-answer" data-i="'+i+'"'+(f?' disabled':'')+
      (f&&text===current.zh?' data-state="right"':f&&i===f.picked?' data-state="miss"':'')+'>'+e(text)+'</button>';
  }).join('');
  const feedback=run.feedback;
  const next=feedback?'<p class="tp-space-feedback" role="status">'+(feedback.ok?'答對了':'沒記熟')+
     '：<b lang="ko">'+e(current.ko)+'</b>＝'+e(current.zh)+'。下次回訪：'+tpSpaceLabel(feedback.due)+'</p>'+
     '<button type="button" data-tp="tp-space-next">下一個</button>':'<p class="tp-space-feedback" role="status"></p>';
  host.innerHTML='<section class="tp-space-page">'+top+'<article class="tp-space-word">'+
    '<small>本輪 '+(run.pos+1)+'/'+run.words.length+' · 到期舊字</small><h4 lang="ko">'+e(current.ko)+'</h4>'+
    '<p>選出這個單字的中文意思：</p><div class="tp-space-choices" role="group" aria-label="中文意思">'+choices+'</div>'+next+'</article></section>';
}
const tpSpacePreviousDraw=muse17DrawDaily;
muse17DrawDaily=function(){
  const result=tpSpacePreviousDraw.apply(this,arguments), root=el('tp17Daily');
  if(!root||prepLevel()!==1||['exam','past'].includes(muse17DayType())||tpdgShownWeek()!==muse17Week())return result;
  const total=tpSpaceList().length, guide=document.createElement('aside');
  guide.className='tp-space-summary';
  guide.innerHTML='<div><b>🦊 艾賓浩斯舊字回訪</b><p>今日到期 '+total+' 字 · 1、3、7、14、30 天逐步拉長</p></div>'+
    '<button type="button" data-tp="tp-space-open">'+(total?'開始複習':'查看舊字複習')+'</button>';
  const word=root.querySelector('[data-forest-subject=word] .tp17-task-actions');
  if(word)word.after(guide);else root.append(guide);
  return result;
};
const tpSpacePreviousRoute=prepRouteStart;
prepRouteStart=function(act,button){
  if(act==='tp-space-open'){
    const day=muse17Day(),pool=muse17WordPool(), words=tpSpaceList(day,pool).slice(0,tpSpaceBatch);
    tpSpaceRun={day,pool,words,pos:0,correct:0,wrong:0,feedback:null,choices:words.length?muse17WordChoices(words[0],pool):[]};
    tpSpaceRender();el('tpMask')?.querySelector('.tp-dialog')?.scrollTo(0,0);return true;
  }
  if(act==='tp-space-answer'&&tpSpaceRun&&screen==='topik-spacing'){
    const run=tpSpaceRun,picked=Number(button.dataset.i),word=run.words[run.pos];
    if(!word||run.feedback||!Number.isInteger(picked)||run.choices[picked]===undefined)return true;
    if(run.day!==muse17Day())return prepRouteStart('tp-space-open',button);
    const ok=run.choices[picked]===word.zh;
    if(!tpSpaceRecord(word.ko,ok,run.day)){
      el('tpBody').querySelector('[role=status]').textContent='這筆複習未能儲存，請再試一次。';return true;
    }
    run.feedback={picked,ok,due:run.day+tpSpaceIntervals[ok?Math.min(word.step+1,tpSpaceIntervals.length-1):0]};
    if(ok)run.correct++;else run.wrong++;tpSpaceRender();return true;
  }
  if(act==='tp-space-next'&&tpSpaceRun&&screen==='topik-spacing'&&tpSpaceRun.feedback){
    const r=tpSpaceRun;r.pos++;r.feedback=null;
    r.choices=r.words[r.pos]?muse17WordChoices(r.words[r.pos],r.pool):[];
    tpSpaceRender();return true;
  }
  return tpSpacePreviousRoute.apply(this,arguments);
};
