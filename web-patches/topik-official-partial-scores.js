/* Optional individual sections for the older, edition-based official score form. */
(()=>{
'use strict';
const secs=level=>level===2?['listen','read','write']:['listen','read'];
const info={listen:['tpPrepSL','聽力'],read:['tpPrepSR','閱讀'],write:['tpPrepSW','寫作（自估）']};
const proper=value=>Number.isInteger(value)&&value>=0&&value<=100;
const storedTime=r=>Number.isFinite(r?.saved)?r.saved:0;
const total=r=>secs(r.level).every(k=>proper(r[k]))?secs(r.level).reduce((n,k)=>n+r[k],0):null;
function save(key,previous,next,notice){
  next.total=total(next);
  prepPlan.records[key]=next;
  if(!prepPersist()){
    if(previous)prepPlan.records[key]=previous;else delete prepPlan.records[key];
    prepShowScores('分數無法儲存，已保留原紀錄。');return false;
  }
  window.banaFlushLocalState?.();
  prepShowScores(notice);
  window.dispatchEvent(new Event('bana-transcript-evidence'));
  return true;
}
function record(edition,level,previous){
  const scoreTimes={};
  for(const k of secs(level)){
    const time=previous?.scoreTimes?.[k]||(proper(previous?.[k])?storedTime(previous):0);
    if(time)scoreTimes[k]=time;
  }
  return {edition,level,listen:proper(previous?.listen)?previous.listen:null,read:proper(previous?.read)?previous.read:null,
    write:level===2&&proper(previous?.write)?previous.write:null,scoreTimes,saved:Date.now()};
}
prepShowScores=function(message=''){
  const progress=el('tpPrepScoreProgress'),list=el('tpPrepScores');
  if(!progress||!list)return;
  const level=prepLevel(),target=level===1?155:135,max=level===1?200:300;
  const all=Object.entries(prepPlan.records).filter(([k,r])=>r?.level===level&&secs(level).some(key=>proper(r[key])))
    .sort(([,a],[,b])=>storedTime(b)-storedTime(a));
  const hit=all.filter(([,r])=>total(r)!==null).slice(0,2).filter(([,r])=>total(r)>=target).length;
  const hint='只填這次測的科目；空白不會記成 0，也不會改掉原本已記的另一科。';
  progress.textContent=[message,hint,'完整模考目標：近兩份不同屆次達 '+target+'/'+max+'，目前 '+hit+'/2 份。'].filter(Boolean).join(' ');
  list.replaceChildren(...all.slice(0,8).map(([key,r])=>{
    const li=document.createElement('li');
    const title=document.createElement('span'),t=total(r);
    title.textContent='第 '+r.edition+' 屆：'+(t===null?'':t+'/'+max+'｜')+secs(level).map(k=>info[k][1]+
      (proper(r[k])?' '+r[k]+'/100':' 未測')).join('｜');
    li.append(title);
    for(const k of secs(level).filter(k=>r[k]===0)){
      const edit=document.createElement('button');edit.type='button';edit.className='tp-prep-mark-untaken';
      edit.textContent=info[k][1]+'其實未測';
      edit.setAttribute('aria-label','第 '+r.edition+' 屆 '+edit.textContent);
      edit.onclick=()=>{
        const prev=prepPlan.records[key];if(!prev||prev[k]!==0)return;
        const next=record(prev.edition,prev.level,prev);
        next[k]=null;next.scoreTimes[k]=next.saved;
        save(key,prev,next,'第 '+prev.edition+' 屆 '+info[k][1]+'已標為未測，其他科目不變。');
      };
      li.append(edit);
    }
    return li;
  }));
};
const previous=prepBindHome;
prepBindHome=function(...args){
  const value=previous.apply(this,args);
  const f=el('tpPrepScoreForm');
  if(!f)return value;
  const level=prepLevel();
  for(const k of Object.keys(info)){
    const field=el(info[k][0]);
    if(field){field.required=false;field.placeholder='未測可空白';}
  }
  f.onsubmit=event=>{
    event.preventDefault();if(!f.reportValidity())return;
    const edition=Number(el('tpPrepEdition').value);
    if(!Number.isInteger(edition)||edition<35||edition>200)return;
    const vals=secs(level).flatMap(k=>{
      const v=String(el(info[k][0])?.value??'').trim();
      return v===''?[]:[[k,Number(v)]];
    });
    if(!vals.length){prepShowScores('至少填寫這次測的一科。');return;}
    if(vals.some(([,v])=>!proper(v))){prepShowScores('分數須為 0 到 100 的整數。');return;}
    const key=level+':'+edition,prev=prepPlan.records[key],next=record(edition,level,prev);
    for(const [k,v] of vals){next[k]=v;next.scoreTimes[k]=next.saved;}
    if(save(key,prev,next,'第 '+edition+' 屆的'+vals.map(([k])=>info[k][1]).join('、')+'已記錄。'))f.reset();
  };
  prepShowScores();
  return value;
};
})();
