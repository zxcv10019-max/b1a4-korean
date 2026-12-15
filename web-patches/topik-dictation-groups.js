// BANA_TOPIK_GROUPED_DICTATION_V1
let tpGroupSession=null;
function tpGroupMini(){return document.documentElement.classList.contains('bana-mini-study');}
function tpGroupDeck(day,index){
  const data=muse17Store.wordDays?.[day],pool=muse17WordPool(day);
  const all=tdWords(data,pool), keys=new Set(all.slice(index*10,index*10+10).map(w=>w.ko));
  const scope=data&&muse17QuizOrder(data,all,'dictation').filter(w=>keys.has(w.ko));
  return {data,all,scope:scope||[],total:keys.size};
}
function tpGroupStatus(data,scope){
  muse17WordState(data);
  const retest=tdState(data),passed=new Set(data.passesByMode.dictation),seen=new Set(retest.seen),wrong=new Set(retest.wrong);
  const first=scope.filter(w=>!seen.has(w.ko)&&!passed.has(w.ko));
  const weak=scope.filter(w=>wrong.has(w.ko)&&!passed.has(w.ko));
  const retry=weak.filter(w=>!retest.retrySeen.includes(w.ko));
  const count=scope.filter(w=>passed.has(w.ko)).length;
  return {retest,first,weak,retry,count};
}
function tpGroupChoose(day,index){
  const {data,scope}=tpGroupDeck(day,index);
  if(!data||!scope.length)return;
  if(muse17WordDay!==day)muse17WordDay=day;
  const result=tpGroupStatus(data,scope);
  tpGroupSession={day,index,retrying:!result.first.length&&result.retry.length>0&&
    result.weak.some(word=>result.retest.retrySeen.includes(word.ko)),feedback:null};
  if(tpGroupMini())miniFoxGroup=index;else tpFoxGroup=index;
  tpGroupDraw(true);
}
function tpGroupNode(name,body,cls=''){
  const node=document.createElement(name);
  if(body)node.textContent=body;
  if(cls)node.className=cls;
  return node;
}
function tpGroupButton(label,fn,primary=false){
  const button=tpGroupNode('button',label,primary?'primary':'');
  button.type='button';button.addEventListener('click',fn);return button;
}
function tpGroupBack(){
  const at=tpGroupSession;tpGroupSession=null;
  if(tpGroupMini()){miniRender('words');return;}
  if(at&&at.day===muse17Day()){tpFoxGroup=at.index;tpFoxDay=at.day;}
  tdPreview=true;muse17DrawVocab();
}
function tpGroupDraw(focus=false){
  const session=tpGroupSession,host=el('tpBody');
  if(!session||!host)return;
  if(session.day!==muse17Day()){tpGroupBack();return;}
  const {data,scope,all,total}=tpGroupDeck(session.day,session.index);
  if(!data||!total){tpGroupBack();return;}
  screen='muse17-vocab';
  const state=tpGroupStatus(data,scope),stamp=scope.map(w=>w.ko).join('\u0001');
  if(session.stamp&&session.stamp!==stamp){session.feedback=null;session.retrying=false;}
  session.stamp=stamp;
  const pending=session.retrying?state.retry:state.first;
  const page=tpGroupNode('section','','tp-grouped-dictation');
  page.setAttribute('aria-label','TOPIK 分組默寫');
  const title=tpGroupNode('h3','第 '+(session.index+1)+' 組默寫');
  title.tabIndex=-1;title.id='tpTodayVocabTitle';
  page.append(tpGroupButton('‹ 回單字組別',tpGroupBack),title);
  const nav=tpGroupNode('nav','','tp-grouped-nav');nav.setAttribute('aria-label','選擇默寫組別');
  for(let i=0;i<Math.ceil(all.length/10);i++){
    const words=all.slice(i*10,i*10+10),count=tpGroupStatus(data,words).count;
    const btn=tpGroupButton('第 '+(i+1)+' 組 · '+count+'/'+words.length,()=>tpGroupChoose(session.day,i));
    btn.setAttribute('aria-pressed',String(i===session.index));nav.append(btn);
  }
  page.append(nav);
  const card=tpGroupNode('div','','tp17-box');
  card.append(tpGroupNode('p','本組默寫通過 '+state.count+'/'+total+(pending.length?' · 剩 '+pending.length+' 題':'')));
  const notice=tpGroupNode('p');notice.setAttribute('role','status');
  if(session.feedback){
    const f=session.feedback;
    card.append(tpGroupNode('h4',f.zh));
    notice.textContent=(f.correct?'正確。':'不正確。')+' '+f.ko;card.append(notice);
    card.append(tpGroupButton(pending.length?'下一題':'看這組結果',()=>{session.feedback=null;tpGroupDraw(true);},true));
  }else if(pending.length){
    const w=pending[0];
    card.append(tpGroupNode('h4',w.zh));
    const form=tpGroupNode('form','','tp17-dictation-form');
    form.id='tp17DictationForm';form.noValidate=true;
    const label=tpGroupNode('label','看中文，寫出韓文單字');label.htmlFor='tp17DictationInput';
    const input=tpGroupNode('input');input.id='tp17DictationInput';input.lang='ko';input.autocomplete='off';input.spellcheck=false;
    input.maxLength=120;input.setAttribute('autocapitalize','off');input.setAttribute('enterkeyhint','done');
    const submit=tpGroupNode('button','確認','primary');submit.type='submit';
    let composing=false;
    input.addEventListener('compositionstart',()=>{composing=true;});
    input.addEventListener('compositionend',()=>{composing=false;});
    input.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&(composing||ev.isComposing||ev.keyCode===229))ev.preventDefault();});
    form.addEventListener('submit',ev=>{
      ev.preventDefault();if(composing)return;
      if(!input.value.trim()){notice.textContent='先輸入韓文，或按「想不起來」。';return;}
      tpGroupAnswer(session,w,input.value,notice);
    });
    form.append(label,input,submit);card.append(form,tpGroupButton('想不起來',()=>tpGroupAnswer(session,w,'',notice)),notice);
  }else{
    card.append(tpGroupNode('h4',state.weak.length?'這組已考完，還有 '+state.weak.length+' 字不熟':'這組全數通過'));
    if(state.weak.length){
      if(state.weak.length>tdRereadThreshold&&!session.retrying)
        card.append(tpGroupNode('p','這組錯超過 5 題，先重讀下面的字再重考。'));
      const ls=tpGroupNode('ul','','tp17-words');
      for(const w of state.weak){const li=tpGroupNode('li'),ko=tpGroupNode('b',w.ko);ko.lang='ko';li.append(ko,tpGroupNode('span',w.zh));ls.append(li);}
      card.append(ls,tpGroupButton(state.weak.length>tdRereadThreshold?'讀完了，重考這組錯字':'只重考這組錯字',()=>{
        const old=state.retest.retrySeen;
        state.retest.retrySeen=old.filter(k=>!scope.some(w=>w.ko===k));
        if(!muse17Write()){state.retest.retrySeen=old;notice.textContent='未能儲存，請重試。';return;}
        session.retrying=true;tpGroupDraw(true);
      },true),notice);
    }
    if((session.index+1)*10<all.length)card.append(tpGroupButton('去第 '+(session.index+2)+' 組',()=>tpGroupChoose(session.day,session.index+1)));
  }
  page.append(card);host.replaceChildren(page);
  if(focus)(el('tp17DictationInput')||title).focus({preventScroll:true});
}
function tpGroupAnswer(session,word,value,notice){
  if(tpGroupSession!==session||session.feedback)return;
  const {data,scope}=tpGroupDeck(session.day,session.index);
  if(!data||session.day!==muse17Day()||scope.map(w=>w.ko).join('\u0001')!==session.stamp){tpGroupDraw();return;}
  const state=tpGroupStatus(data,scope),next=(session.retrying?state.retry:state.first)[0];
  if(!next||next.ko!==word.ko||next.zh!==word.zh){tpGroupDraw();return;}
  const retest=state.retest,olds=[...retest.seen],oldw=[...retest.wrong],oldr=[...retest.retrySeen],
    oldPassed=[...data.passed],oldMode=[...data.passesByMode.dictation],oldMissed=[...data.missed];
  const norm=x=>muse17WordKey(x).replace(/\s+/gu,'');
  const correct=norm(value)===norm(word.ko);
  if(session.retrying)retest.retrySeen.push(word.ko);
  else{retest.seen.push(word.ko);if(!correct&&!retest.wrong.includes(word.ko))retest.wrong.push(word.ko);}
  if(correct){
    if(!data.passed.includes(word.ko))data.passed.push(word.ko);
    if(!data.passesByMode.dictation.includes(word.ko))data.passesByMode.dictation.push(word.ko);
  }else if(!data.missed.includes(word.ko))data.missed.push(word.ko);
  if(!muse17Write()){
    retest.seen=olds;retest.wrong=oldw;retest.retrySeen=oldr;
    data.passed=oldPassed;data.passesByMode.dictation=oldMode;data.missed=oldMissed;
    notice.textContent='無法儲存，請再試一次。';return;
  }
  session.feedback={...word,correct};prepRefreshDashboard();tpGroupDraw();
}
const tpGroupOldPreview=tpFoxDrawPreview;
tpFoxDrawPreview=function(d,words){
  const result=tpGroupOldPreview.apply(this,arguments);
  if(muse17WordState(d)==='dictation'){
    const footer=el('tpBody')?.querySelector('.tp-fox-footer');
    const selected=tpFoxGroup,day=muse17WordDay;
    const all=footer?.querySelector('[data-tp="muse17-vocab-start"]');
    if(all){
      all.classList.remove('primary');all.title='一次默寫今天的全部單字';
      all.textContent='默寫今天全部';
      all.before(tpGroupButton('默寫第 '+(selected+1)+' 組',()=>tpGroupChoose(day,selected),true));
    }
  }
  return result;
};
const tpGroupOldMiniWords=miniFoxDraw;
miniFoxDraw=function(){
  const result=tpGroupOldMiniWords.apply(this,arguments);
  if(miniRegular())el('tpBody')?.querySelector('.bana-mini-fox-actions')?.prepend(
    tpGroupButton('默寫這組',()=>miniRender('dictation'),true));
  return result;
};
const tpGroupOldMini=miniRender;
miniRender=function(view){
  tpGroupSession=null;
  if(view!=='dictation'||!miniRegular()||!miniRestore)return tpGroupOldMini.apply(this,arguments);
  tpGroupOldMini('words');
  miniView='dictation';
  const mask=el('tpMask');mask.dataset.miniView='dictation';
  for(const btn of mask.querySelectorAll('[data-mini-view-button]'))btn.setAttribute('aria-pressed',String(btn.dataset.miniViewButton==='dictation'));
  tpGroupChoose(muse17Day(),miniFoxGroup);
};
// Weekly TOPIK words use their own studied days, not the Daily Must bank.
function tpTopikWeeklyRows(){
  const rows=[];
  for(const [raw,d] of Object.entries(muse17Store.wordDays||{})){
    const day=Number(raw);
    if(!Number.isInteger(day)||!d||!Array.isArray(d.keys))continue;
    const actual=new Set([...(d.passed||[]),...(d.passesByMode?.recognition||[]),
      ...(d.passesByMode?.dictation||[]),...(d.dictationRetestV1?.seen||[]),...(d.missed||[]),...(museQuietStored(day).read||[])]);
    const wrong=new Set([...(d.missed||[]),...(d.dictationRetestV1?.wrong||[])]);
    const pool=muse17WordPool(day);
    for(const word of d.keys){
      const v=actual.has(word)&&pool.get(word);
      if(v)rows.push({ko:v.ko,zh:v.zh,day,weak:wrong.has(word)});
    }
  }
  return rows;
}
function tpTopikWeeklyOpen(){
  const host=el('tpBody'),mini=tpGroupMini();
  if(!window.banaWeeklyDictation||!host)return;
  const prior=screen;
  screen='weekly-dictation';
  window.banaWeeklyDictation.open('topik',host,tpTopikWeeklyRows,()=>{
    if(mini)miniRender('words');
    else if(prior==='muse17-review')muse17Review();
    else home();
  });
}
window.banaTopikRequiredFocus=()=>window.banaWeeklyDictation?.required('topik',tpTopikWeeklyRows)?.state==='due';
function tpTopikWeeklyTaskButton(){
  const b=tpGroupButton('TOPIK 週日默寫 · 100 字',tpTopikWeeklyOpen);
  b.dataset.topikWeekly100='1';
  return b;
}
function tpTopikWeeklyTaskLabels(){
  const ui=window.banaWeeklyDictation;
  const controls=document.querySelectorAll('[data-topik-weekly-100]');
  if(!ui||!controls.length)return;
  const task=ui.required('topik',tpTopikWeeklyRows);
  for(const b of controls)b.textContent='TOPIK 週日默寫 · 100 字｜'+ui.requiredLabel(task);
}
window.addEventListener('bana-weekly-dictation-updated',tpTopikWeeklyTaskLabels);
function tpTopikWeeklyMount(){
  const shelf=el('tpStudySchedule')?.querySelector(':scope>.tp-clean-content');
  if(shelf&&!shelf.querySelector('[data-topik-weekly-100]')){
    shelf.prepend(tpTopikWeeklyTaskButton());
  }
  tpTopikWeeklyTaskLabels();
}
const tpGroupOldHome=home;
home=function(){const r=tpGroupOldHome.apply(this,arguments);tpTopikWeeklyMount();return r;};
const tpGroupOldDaily=muse17DrawDaily;
muse17DrawDaily=function(){const r=tpGroupOldDaily.apply(this,arguments);tpTopikWeeklyMount();return r;};
const tpGroupOldWeeklyReview=muse17Review;
muse17Review=function(){
  const r=tpGroupOldWeeklyReview.apply(this,arguments);
  el('tpBody')?.querySelector(':scope>div>h3')?.after(tpTopikWeeklyTaskButton());
  tpTopikWeeklyTaskLabels();
  return r;
};
