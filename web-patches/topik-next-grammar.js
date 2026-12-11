// The next-task recommendation reads saved progress without changing either score or the bank.
function tpForestAgenda(){
  if(prepLevel()!==1||!['study','baseline'].includes(muse17DayType()))return null;
  const day=muse17Day(), d=muse17Store.wordDays?.[day];
  if(!d?.keys?.length)return null;
  const pending=tdWords(d), learned=new Set([
    ...(d?.passed||[]),...(d?.passesByMode?.recognition||[]),...(d?.passesByMode?.dictation||[])
  ]);
  // Count distinct words practiced only for directing the day's flow, not either mode score.
  const wordsDone=pending.length>=muse17Goal&&pending.every(item=>learned.has(item.ko));
  if(!wordsDone)return null;
  const week=muse17Week(), offset=tpdgOffset(week), ids=tpdgIds(week,offset);
  const grammarPending=ids.some(id=>!tpdgMastered(tpdgState(week,offset,id)));
  const preview=tpdgPreview(week,offset);
  return {grammarPending, preview};
}
const tpAgendaPrevDraw=muse17DrawDaily;
muse17DrawDaily=function(){
  const result=tpAgendaPrevDraw.apply(this,arguments);
  const current=tpForestAgenda();
  const root=el('tp17Daily');
  if(!current||!root||tpdgShownWeek()!==muse17Week())return result;
  const cover=root.querySelector('.tp-daily-forest-cover');
  const word=root.querySelector('[data-forest-subject=word]');
  const grammar=root.querySelector('[data-forest-subject=grammar]');
  const oldWord=word?.querySelector('[data-tp=muse17-vocab]');
  if(oldWord){
    oldWord.textContent='回看今天單字';
    oldWord.classList.remove('tp-daily-forest-go','primary');
    const status=word.querySelector('.tp-daily-forest-status');
    const quiet=[...(status?.children||[])].find(chip=>chip.textContent.startsWith('已讀 '));
    if(quiet)quiet.textContent=quiet.textContent.replace('已讀 ','安靜讀 ');
    status?.prepend(tpForestChip('單字任務已完成'));
  }
  if(current.grammarPending&&cover&&grammar){
    cover.querySelector('p').textContent='單字已完成，接著跟熊熊練文法。';
    const label=current.preview?'接著預習文法':'接著練文法';
    const button=document.createElement('button');
    button.type='button';button.dataset.tp='tpdg-open';button.className='tp-forest-next-grammar';
    button.textContent=label;
    cover.firstElementChild.append(button);
    grammar.dataset.forestNext='grammar';
  }
  return result;
};
const tpAgendaPrevRefresh=prepRefreshDashboard;
prepRefreshDashboard=function(){
  const result=tpAgendaPrevRefresh.apply(this,arguments);
  const current=tpForestAgenda();
  const button=el('banaTopikToday')?.querySelector('[data-prep-home="prep-words"]');
  if(current&&button){
    button.querySelector('b').textContent=current.grammarPending?(current.preview?'接著預習文法':'接著練文法'):'回看今天單字';
    button.querySelector('small').textContent=current.grammarPending?'單字已完成 · 下一科':'單字任務已完成';
    button.dataset.done=String(!current.grammarPending);
  }
  return result;
};
const tpAgendaPrevLaunch=prepHomeLaunch;
prepHomeLaunch=function(act){
  if(act==='prep-words'&&tpForestAgenda()?.grammarPending){
    open();
    return prepRouteStart('tpdg-open',null);
  }
  return tpAgendaPrevLaunch.apply(this,arguments);
};
