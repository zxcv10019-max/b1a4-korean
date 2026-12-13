// Explanations and meaning checks belong to the result screen, never the timed exam.
const tpReviewGuide=/*__BANA_REVIEW_GUIDE__*/null;
const tpReviewSides=['prompt','answer'];
function tpGuideState(r,id){
  const logged=r?.banaUnderstandingV1?.[id]||{}, q=question(id);
  if(!q||r.answers[id]!==q.answer||tpReviewSides.some(side=>logged[side]?.ok===false))return 'miss';
  return tpReviewSides.every(side=>logged[side]?.ok===true)?'pass':'pending';
}
function tpGuideLabel(status){
  return status==='pass'?'整題通過':status==='miss'?'待加強':'待確認';
}
function tpGuideWrong(r){return r.ids.filter(id=>tpGuideState(r,id)==='miss');}
function tpGuideShuffle(choices,salt){
  let seed=0x811c9dc5;
  for(const letter of salt)seed=Math.imul(seed^letter.charCodeAt(0),16777619)>>>0;
  const picked=[...new Set(choices)];
  for(let i=picked.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=seed%(i+1);[picked[j],picked[i]]=[picked[i],picked[j]];
  }
  return picked;
}
const tpGuidePromptTrap={
  read5:['這些蘋果要多少錢？','蘋果跟什麼放在一起？','你買了幾顆蘋果？'],
  read24:['走路到公司要多久？','搭公車到學校要多久？','公司幾點關門？'],
  read33:['請選出與內容一致的選項。','請選出正確的事情順序。','寫這篇文字的目的為何？']
};
function tpGuideMeaning(id,side,q,d){
  const answer=side==='prompt'?d.prompt:d.options[q.answer];
  const other=side==='answer'?d.options.filter((_,i)=>i!==q.answer):
    (tpGuidePromptTrap[id]||tpGuideShuffle(Object.entries(tpReviewGuide)
      .filter(([key,value])=>key.startsWith(q.section)&&value.prompt!==answer).map(([,value])=>value.prompt),id+'other').slice(0,3));
  return {answer,options:tpGuideShuffle([answer,...other],id+side)};
}
function tpGuideMeaningStep(r,id,side,q,d){
  const local=r.banaUnderstandingV1?.[id]?.[side], spec=tpGuideMeaning(id,side,q,d);
  const title=side==='prompt'?'① 韓文題目在問什麼？':'② 韓文正解是什麼意思？';
  const korean=side==='prompt'?q.prompt:q.options[q.answer];
  const hint=local?(local.ok?'答對了。':'這關答錯了。')+' 正確意思：'+spec.answer:'';
  return '<div class="tp-understand-step" data-meaning-side="'+e(side)+'"><h5>'+title+'</h5>'+
    '<p lang="ko">'+e(korean)+'</p><div class="tp-understand-choices" role="group" aria-label="'+title+'">'+
    spec.options.map((option,index)=>{
      const correct=!!local&&option===spec.answer, picked=!!local&&option===local.selected;
      return '<button type="button" data-meaning-index="'+index+'"'+
        (local?' disabled':'')+(correct?' data-choice-state="correct"':picked?' data-choice-state="miss"':'')+
        '>'+e(option)+(correct?' <span>✓ 正確</span>':picked?' <span>你的選擇</span>':'')+'</button>';
    }).join('')+'</div><p class="tp-understand-feedback" role="status">'+e(hint)+'</p></div>';
}
function tpGuideCounts(r){
  const ids=r.ids.filter(id=>tpReviewGuide[id]), stats={pass:0,miss:0,pending:0};
  for(const id of ids)stats[tpGuideState(r,id)]++;
  return {ids,stats};
}
function tpGuideRefresh(r,host){
  const {ids,stats}=tpGuideCounts(r);
  const bar=host.querySelector('.tp-understand-totals');
  if(bar)bar.textContent='通過 '+stats.pass+'/'+ids.length+' · 待加強 '+stats.miss+' · 待確認 '+stats.pending;
  const wrong=tpGuideWrong(r).length, retry=host.querySelector('[data-tp=wrong]');
  if(retry){retry.textContent='重練 '+wrong+' 道待加強題';retry.disabled=!wrong;}
  const filter=host.querySelector('[data-tp=filter]');
  if(filter)filter.textContent=reviewWrong?'顯示全部解析':'只看待加強解析';
  for(const entry of host.querySelectorAll('[data-review-guide]')){
    const id=entry.dataset.reviewGuide, q=question(id);
    const status=tpGuideState(r,id);
    entry.dataset.understanding=status;
    entry.querySelector('summary .tp-understand-badge').textContent=tpGuideLabel(status);
    entry.querySelector('.tp-understand-raw-status').textContent='原題：'+(r.answers[id]===q.answer?'答對':Number.isInteger(r.answers[id])?'答錯':'未作答');
  }
}
function tpGuideStore(r,id,side,q,d,index,step,host){
  if(r.banaUnderstandingV1?.[id]?.[side])return;
  const spec=tpGuideMeaning(id,side,q,d), chosen=spec.options[index];
  if(chosen===undefined)return;
  const previous=r.banaUnderstandingV1;
  r.banaUnderstandingV1={...previous,[id]:{...previous?.[id],[side]:{ok:chosen===spec.answer,selected:chosen}}};
  if(!persist()){
    if(previous===undefined)delete r.banaUnderstandingV1;else r.banaUnderstandingV1=previous;
    step.querySelector('[role=status]').textContent='無法儲存這一關，請確認裝置空間後再試。';
    return;
  }
  const old=step.closest('.tp-understand-mini'), wanted=old.querySelector('[data-meaning-side=answer]');
  step.outerHTML=tpGuideMeaningStep(r,id,side,q,d);
  if(side==='prompt'&&!r.banaUnderstandingV1[id].answer)wanted?.querySelector('button')?.focus({preventScroll:true});
  tpGuideRefresh(r,host);
}
const tpGuidePriorResult=drawResult;
drawResult=function(r){
  window.banaTopikPlayer.stopWithin(el('tpBody'));
  const filter=reviewWrong;
  reviewWrong=false;
  try{tpGuidePriorResult.apply(this,arguments);}
  finally{reviewWrong=filter;}
  const host=el('tpBody'), list=host?.querySelector('.tp-reviews');
  if(!list||list.children.length!==r.ids.length)return;
  const resultBox=host.querySelector('.tp-result');
  const rawTitle=resultBox?.querySelector('small');
  if(rawTitle)rawTitle.textContent='原題分數（考試參考）';
  const cover=document.createElement('section');
  cover.className='tp-understand-cover';
  cover.innerHTML='<div><span class="tp-understand-kicker">✦ 小狐狸的解題手帳</span><h3>整題理解</h3>'+
    '<p class="tp-understand-totals" aria-live="polite"></p><p>原題、題意中文、正解中文，三關都對才算通過。還沒做的小題不先算錯。</p></div>'+
    '<span class="tp-understand-fox" aria-hidden="true"></span>';
  resultBox?.after(cover);
  Array.from(list.children).forEach((entry,i)=>{
    const id=r.ids[i], q=question(id), d=tpReviewGuide[id];
    if(filter&&tpGuideState(r,id)!=='miss'){entry.remove();return;}
    if(!q||!d||entry.tagName!=='DETAILS')return;
    entry.dataset.reviewGuide=id;
    const summary=entry.querySelector('summary');
    summary.innerHTML='<span class="tp-understand-badge"></span> <span>'+(q.section==='listen'?'聽力':'閱讀')+' '+e(id.replace(/\D/g,''))+'</span> '+
      '<span lang="ko">'+e(q.prompt)+'</span>';
    Array.from(entry.children).filter(p=>p.tagName==='P'&&!p.classList.contains('tp-stimulus')).forEach(p=>p.remove());
    const passage=entry.querySelector('.tp-stimulus'), audio=entry.querySelector('[data-tp=review-audio]');
    passage?.remove();audio?.remove();
    const check=document.createElement('details');check.className='tp-understand-mini';
    check.innerHTML='<summary>考我這題的中文意思（兩小題）</summary>'+
      tpGuideMeaningStep(r,id,'prompt',q,d)+tpGuideMeaningStep(r,id,'answer',q,d);
    check.addEventListener('click',ev=>{
      const button=ev.target.closest('[data-meaning-index]');
      if(!button||button.disabled)return;
      const step=button.closest('[data-meaning-side]');
      tpGuideStore(r,id,step.dataset.meaningSide,q,d,Number(button.dataset.meaningIndex),step,host);
    });
    const explain=document.createElement('details');explain.className='tp-understand-explain';
    const choice=r.answers[id], chosen=Number.isInteger(choice)&&q.options[choice]!==undefined?
      '<b lang="ko">'+e(q.options[choice])+'</b>（'+e(d.options[choice])+'）':'未作答';
    const words=d.vocab.map(([ko,zh],index)=>'<div><dt><span lang="ko">'+e(ko)+'</span>'+
      '<button type="button" class="tp-fox-heart tp-guide-word-audio" data-tp-guide-word="'+index+
      '" aria-label="播放單字：'+e(ko)+'">'+tpFoxHeart+'</button></dt><dd>'+e(zh)+'</dd></div>').join('');
    const options=d.options.map((meaning,j)=>'<li'+(j===q.answer?' data-right="true"':'')+'><span lang="ko">'+e(q.options[j])+
      '</span><span>'+e(meaning)+(j===q.answer?' · 正解':j===choice?' · 你選的':'')+'</span></li>').join('');
    explain.innerHTML='<summary>看詳細解析與本題單字</summary>'+
      '<div class="tp-guide-card"><h5>題目在問什麼？</h5><p>'+e(d.prompt)+'</p><p class="tp-guide-note">'+e(d.task)+'</p></div>'+
      '<div class="tp-guide-card tp-guide-passage"><h5>'+(q.section==='listen'?'逐字稿和中文':'原文和中文')+'</h5><p class="tp-guide-translation">'+e(d.passage)+'</p></div>'+
      '<div class="tp-guide-card"><h5>正解與理由</h5><p>你的答案：'+chosen+'</p>'+
      '<p>正解：<b lang="ko">'+e(q.options[q.answer])+'</b>（'+e(d.options[q.answer])+'）</p>'+
      '<p class="tp-guide-evidence"><span>原文線索</span> <b lang="ko">'+e(d.evidence)+'</b></p><p>'+e(d.reason)+'</p>'+
      '<ol class="tp-guide-options">'+options+'</ol></div>'+
      '<div class="tp-guide-card"><h5>本題單字</h5><dl class="tp-guide-vocab">'+words+
      '</dl><p class="tp-guide-word-status" role="status" aria-live="polite"></p></div>';
    const wordStatus=explain.querySelector('.tp-guide-word-status');
    explain.addEventListener('click',ev=>{
      const b=ev.target.closest('[data-tp-guide-word]');
      const word=b&&d.vocab[Number(b.dataset.tpGuideWord)]?.[0];
      if(word)window.banaTopikPlayer.play(word.replace(/[／/]/gu,', ').replace(/-(?=[가-힣])/gu,''),b,{status:wordStatus});
    });
    for(const panel of [entry,explain])panel.addEventListener('toggle',()=>{
      if(!panel.open)window.banaTopikPlayer.stopWithin(panel);
    });
    const reading=explain.querySelector('.tp-guide-passage');
    if(passage)reading.querySelector('h5').after(passage);
    if(audio)(passage||reading.querySelector('h5')).after(audio);
    const raw=document.createElement('small');raw.className='tp-understand-raw-status';
    entry.append(raw,check,explain);
  });
  tpGuideRefresh(r,host);
};
const tpGuidePriorAction=action;
action=function(ev){
  const b=ev.target.closest('[data-tp="wrong"]');
  if(b&&!b.disabled&&screen==='result'&&window.banaTopik.lastResult){
    return start('wrong',tpGuideWrong(window.banaTopik.lastResult));
  }
  return tpGuidePriorAction.apply(this,arguments);
};
