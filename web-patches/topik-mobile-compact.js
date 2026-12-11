// Phone-only exam shaping. Keep route IDs, timer, answers, focus and storage untouched.
const tpPocketPhone=()=>!document.documentElement.classList.contains('bana-mini-study')&&
  window.matchMedia('(max-width: 650px) and (pointer: coarse)').matches;
const tpPocketPreviousExam=drawExam;
drawExam=function(){
  const body=el('tpBody'), before=body?.querySelector(':scope > .tp-exam-top');
  const a=state.attempt;
  const stamp=a?[a.id,a.section,a.pos].join(':'):'';
  const result=tpPocketPreviousExam.apply(this,arguments);
  if(!tpPocketPhone()||!a||state.attempt!==a)return result;
  const bar=body?.querySelector(':scope > .tp-exam-top'), card=body?.querySelector(':scope > .tp-question');
  if(!bar||!card)return result;
  bar.dataset.pocketQuestion=stamp;
  const content=question(a.ids[a.pos]), options=card.querySelector('.tp-options');
  // Short options can share a row; longer answers keep the full phone width.
  if(options&&content?.options?.length===4&&content.options.every(value=>typeof value==='string'&&Array.from(value).length<=12&&!value.includes('\n')))
    options.classList.add('tp-pocket-choices');
  if(before?.dataset.pocketQuestion!==stamp)el('tpMask')?.querySelector('.tp-dialog')?.scrollTo(0,0);
  return result;
};
