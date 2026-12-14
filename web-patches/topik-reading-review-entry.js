// BANA_TOPIK_STATION_READING_REVIEW_V1
const tpStationReadMode='muse17-read';
function tpStationReadLatest(){
  let latest=null;
  for(const r of state.history){
    if(r?.mode!==tpStationReadMode||!Number.isFinite(r.finished)||!r.score||!r.answers||
       !Array.isArray(r.ids)||!r.ids.length||!r.ids.every(id=>question(id)?.section==='read'))continue;
    if(!latest||r.finished>latest.finished)latest=r;
  }
  return latest;
}
function tpStationReadDate(ms){
  return Number.isFinite(ms)?new Date(ms+8*3600000).toISOString().slice(0,10):'';
}
function tpStationReadResume(){
  const a=state.attempt;
  if(a?.mode!==tpStationReadMode)return false;
  tick();
  if(state.attempt===a){drawExam();clearInterval(timer);timer=setInterval(tick,1000);}
  return true;
}
const tpStationReadRoute=prepRouteStart;
prepRouteStart=function(act,btn){
  if(act==='muse17-read'||act==='muse17-read-again'){
    if(tpStationReadResume())return true;
    const last=tpStationReadLatest();
    if(act==='muse17-read'&&last&&!state.attempt){
      reviewWrong=true;
      drawResult(last);
      const host=el('tpBody'), title=host?.querySelector('.tp-result small');
      if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
      el('tpMask')?.querySelector('.tp-dialog')?.scrollTo(0,0);
      return true;
    }
    if(act==='muse17-read-again'){
      if(state.attempt){
        const notice=el('tpNotice');
        if(notice)notice.textContent='先完成目前未交卷的測驗，原本的作答會保留。';
      }else muse17Practice('read');
      return true;
    }
  }
  return tpStationReadRoute.apply(this,arguments);
};
const tpStationReadDaily=muse17DrawDaily;
muse17DrawDaily=function(){
  const result=tpStationReadDaily.apply(this,arguments);
  const card=el('tp17Daily')?.querySelector('[data-forest-subject="read"]');
  const button=card?.querySelector('[data-tp="muse17-read"]');
  if(!button)return result;
  const last=tpStationReadLatest();
  if(state.attempt?.mode===tpStationReadMode)button.textContent='繼續站內閱讀';
  else if(last){
    const date=tpStationReadDate(last.finished);
    button.textContent='站內閱讀 · 看錯題解析';
    if(!card.querySelector('[data-tp="muse17-read-again"]')){
      const retry=document.createElement('button');
      retry.type='button';retry.dataset.tp='muse17-read-again';retry.className='tp-station-read-again';
      retry.textContent=date===tpStationReadDate(Date.now())?'再練一回':'開始今天的站內閱讀';
      button.after(retry);
    }
  }
  return result;
};
const tpStationReadResult=drawResult;
drawResult=function(r){
  const result=tpStationReadResult.apply(this,arguments);
  if(r?.mode!==tpStationReadMode)return result;
  const host=el('tpBody'),list=host?.querySelector('.tp-reviews'),title=host?.querySelector('.tp-result small');
  const actions=host?.querySelector('.tp-actions');
  if(!list||!title||!actions)return result;
  const date=tpStationReadDate(r.finished);
  title.textContent=(date?date+' · ':'')+'站內閱讀'+(reviewWrong?'錯題解析':'成績與解析');
  const retry=document.createElement('button');
  retry.type='button';retry.dataset.tp='muse17-read-again';retry.className='tp-station-read-again';retry.textContent='再練一回站內閱讀';
  actions.append(retry);
  if(reviewWrong){
    const first=list.querySelector('[data-review-guide]');
    if(first){first.open=true;const detail=first.querySelector('.tp-understand-explain');if(detail)detail.open=true;}
    else if(!list.children.length){
      const empty=document.createElement('p');empty.className='tp-note';
      empty.textContent='這回沒有待加強的題目。猜對的題目也可以按「顯示全部解析」回看。';
      list.append(empty);
    }
  }
  return result;
};
