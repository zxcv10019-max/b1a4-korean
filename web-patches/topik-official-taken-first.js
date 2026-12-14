// BANA_OFFICIAL_TAKEN_FIRST_V1
let reviewTakenPinned=false;
function reviewTakenDay(at){
  return reviewClock(at)?new Date(at+8*3600000).toISOString().slice(0,10):'';
}
function reviewTakenList(){
  const results=new Map();
  const add=(edition,side,date,at,score,evidence)=>{
    if(!editions.includes(edition)||!Object.hasOwn(sides,side))return;
    const key=edition+':'+side;
    const row=results.get(key)||{edition,side,date:'',at:0,score:null,pack:false,marked:false};
    row.pack||=evidence==='pack';
    row.marked||=evidence==='marked';
    const ts=reviewClock(at)?at:0, day=validDate(date)?date:reviewTakenDay(ts);
    const scored=Number.isInteger(score)&&scoreOkay(score);
    if(day>row.date||day===row.date&&ts>=row.at){
      const comparable=day===row.date;
      row.date=day;row.at=ts;
      // A newly imported list of mistakes on the same date must not hide a score.
      row.score=scored?score:comparable?row.score:null;
    }else if(day===row.date&&row.score===null&&scored)row.score=score;
    results.set(key,row);
  };
  for(const p of Object.values(getReview())){
    const meta=effectiveMeta(p);
    if(meta.score!==null||p.items.some(item=>item.mine!==null))
      add(p.edition,p.side,meta.date,meta.at,meta.score,'pack');
  }
  for(const r of Object.values(current())){
    if(Number.isInteger(r?.q)&&numberFits(r.side,r.q)&&validChoice(r.right))
      add(r.edition,r.side,'',r.updated,null,'marked');
  }
  let weekly={};
  try{const x=JSON.parse(localStorage.getItem('bana_topik_weekly_past_v1')||'{}');if(yes(x))weekly=x;}catch{}
  for(const r of Object.values(weekly))for(const side of Object.keys(sides)){
    if(Number.isInteger(r?.[side])&&scoreOkay(r[side]))
      add(r.edition,side,'',r.saved,r[side],'score');
  }
  for(const r of Object.values(prepPlan.records||{}))for(const side of Object.keys(sides)){
    const score=r?.[side], sectionTime=r?.scoreTimes?.[side];
    // Older all-sections forms inserted zero for an untested section.
    // Include a zero only when the section was explicitly recorded.
    if(r?.level===1&&Number.isInteger(score)&&scoreOkay(score)&&(score>0||reviewClock(sectionTime)))
      add(r.edition,side,'',sectionTime||r.saved,score,'score');
  }
  return [...results.values()].sort((a,b)=>b.date.localeCompare(a.date)||b.at-a.at||b.edition-a.edition||
    Number(b.pack)-Number(a.pack)||a.side.localeCompare(b.side));
}
function pickReviewTaken(row){
  if(!row)return;
  draft={...draft,edition:row.edition,side:row.side,rows:[],notice:''};
  selectedPack='';reviewFilter='needs';
}
const reviewTakenStamp=rows=>reviewJSON([rows,draft.edition,draft.side]);
function reviewTakenUi(rows,showAll=false){
  const entry=r=>{
    const label='第 '+r.edition+' 屆 '+sides[r.side], selected=r.edition===draft.edition&&r.side===draft.side;
    const labelTail=r.score===null?'':r.score+'／100';
    const facts=[r.date,r.pack?'有解析':r.marked?'有錯題紀錄':'已記分'].filter(Boolean).join(' · ');
    return '<li><button type="button" data-om-action="review-taken" data-taken-edition="'+r.edition+
      '" data-taken-side="'+r.side+'" aria-pressed="'+selected+'"><b>'+label+'</b>'+
      (labelTail?'<strong>'+labelTail+'</strong>':'')+'<small>'+esc(facts)+'</small></button></li>';
  };
  const active=rows.find(r=>r.edition===draft.edition&&r.side===draft.side);
  return '<section id="tpOfficialTaken" class="tp-miss-taken" data-taken-stamp="'+esc(reviewTakenStamp(rows))+'" aria-labelledby="tpOfficialTakenHeading">'+
    '<h5 id="tpOfficialTakenHeading" tabindex="-1">已考過的試題</h5>'+
    (rows.length?'<ul>'+rows.slice(0,3).map(entry).join('')+'</ul>'+
      (rows.length>3?'<details data-om-taken-all'+(showAll?' open':'')+'><summary>其餘 '+(rows.length-3)+' 筆已考紀錄</summary>'+
      '<ul>'+rows.slice(3).map(entry).join('')+'</ul></details>':'')+
      (active&&!active.pack&&!active.marked?'<p class="tp-miss-taken-hint">這科已記分；匯入逐題結果後才能看到錯題。</p>':''):
      '<p>還沒有已考紀錄。記分或匯入本次結果後，就會先顯示在這裡。</p>')+'</section>';
}
function reviewTakenRefresh(){
  const current=el('tpOfficialTaken');
  if(!current)return;
  const rows=reviewTakenList();
  if(current.dataset.takenStamp!==reviewTakenStamp(rows))
    current.outerHTML=reviewTakenUi(rows,current.querySelector('[data-om-taken-all]')?.open);
}
function handleReviewTaken(btn){
  const edition=Number(btn.dataset.takenEdition),side=btn.dataset.takenSide;
  const row=reviewTakenList().find(r=>r.edition===edition&&r.side===side);
  if(!row)return;
  if(row.edition===draft.edition&&row.side===draft.side){
    el('tpOfficialReviewHeading')?.scrollIntoView({block:'start'});
    return;
  }
  const panel=btn.closest('#tpOfficialMistakes');
  if(panel.querySelector('[data-note-dirty="1"]')||packet||draft.rows.length){
    message('先儲存目前的筆記或匯入結果，再切換已考紀錄。');return;
  }
  reviewTakenPinned=true;pickReviewTaken(row);mount(true);
  const heading=el('tpOfficialReviewHeading');
  heading?.focus({preventScroll:true});heading?.scrollIntoView({block:'start'});
}
window.addEventListener('bana-transcript-evidence',reviewTakenRefresh);
