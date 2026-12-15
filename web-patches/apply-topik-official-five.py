from pathlib import Path
import sys
import re

p=Path(sys.argv[1])
src=p.read_text()
anchor='// BANA_TOPIK_STATION_TEN_END'
marker='// BANA_TOPIK_OFFICIAL_FIVE_V1'
if '// BANA_TOPIK_OFFICIAL_FIVE_SYNC' not in src:
    pattern=r'(?m)^(const qKey=k=>)([^;\n]+)(;)$'
    src,n=re.subn(pattern,lambda m:m[1]+'('+m[2]+')||/^listen(?:10[1-9]|11[0-9]|120|13[1-5]|16[1-5]|19[1-5])$/.test(k); // BANA_TOPIK_OFFICIAL_FIVE_SYNC',src)
    if n!=1: raise SystemExit('Official five: expected one TOPIK cloud question whitelist')
if marker not in src:
    if src.count(anchor)!=1: raise SystemExit('Official five: expected station reading anchor once')
    code='''// BANA_TOPIK_OFFICIAL_FIVE_V1
// Bounds verified from the waveforms and spoken question numbers of the exact linked MP3s.
const tpFivePlans=[
  {edition:83,first:1,from:114.8,to:331.0},
  {edition:91,first:1,from:0,to:354.0},
  {edition:96,first:1,from:121.7,to:355.8},
  {edition:102,first:1,from:121.6,to:347.8},
  {edition:83,first:6,from:331.0,to:594.3},
  {edition:83,first:11,from:594.3,to:895.0},
  {edition:83,first:16,from:895.0,to:1339.9}
];
// Reference: answer numbers in TOPIK Nepal's indexed past-paper answer sheets, not original wording.
const tpFiveAnswerKeys={
  83:[1,4,3,4,2,3,4,2,1,2,2,3,2,1,1,4,1,3,2,3],
  91:[1,4,3,4,1],
  96:[3,4,4,3,3],
  102:[1,3,2,3,4]
};
const tpFiveQuestionBase={83:100,91:130,96:160,102:190};
const tpFiveQuestions=new Map(Object.entries(tpFiveAnswerKeys).flatMap(([raw,keys])=>{
  const edition=Number(raw);
  return keys.map((number,i)=>{
    const id='listen'+(tpFiveQuestionBase[edition]+i+1), officialNo=i+1;
    return [id,{id,edition,officialNo,section:'listen',prompt:'第 '+edition+' 屆 · 第 '+officialNo+' 題',
      options:['①','②','③','④'],answer:number-1,explanation:'音檔與原題請查看本屆官方題本。'}];
  });
}));
const tpFiveIds=({edition,first})=>Array.from({length:5},(_,i)=>'listen'+(tpFiveQuestionBase[edition]+first+i));
const tpFivePriorQuestion=question;
question=function(id){return tpFiveQuestions.get(id)||tpFivePriorQuestion(id);};
const tpFiveAnchor=Math.floor(Date.UTC(2026,11,15)/86400000);
const tpFiveSlot=(days,offset=0)=>{
  const length=tpFivePlans.length;
  return tpFivePlans[((days-tpFiveAnchor+offset)%length+length)%length];
};
const tpFiveMirror=n=>'https://topiknepal.com/past-papers/topik-1-'+n+
  ({83:'rd',91:'st',102:'nd'}[n]||'th');
let tpFiveOffset=0,tpFiveForSplit=false,tpFiveLocalUrl='',tpFiveStarted=0;
function tpFiveReleaseLocal(){if(tpFiveLocalUrl)URL.revokeObjectURL(tpFiveLocalUrl);tpFiveLocalUrl='';}
function tpFiveRender(focus=true){
  const body=el('tpBody');
  if(!body)return;
  el('tpFiveAudio')?.pause();tpFiveReleaseLocal();
  window.banaTopikPlayer.stopWithin(body);
  screen='muse17-official-five';
  tpFiveStarted=Date.now();
  const day=muse17Day(), {edition,first,from,to}=tpFiveSlot(day,tpFiveOffset), last=first+4;
  const origin=muse17Past(edition,'listen'), mirror=tpFiveMirror(edition);
  const mirrorStream='https://topiknepal.com/storage/papers/'+mirror.split('/').pop()+'-listening.mp3';
  const officialAudio='https://www.topik.go.kr/asset/exam/exam'+edition+'/mp3/'+edition+'_1.mp3';
  const options=Array.from({length:5},(_,i)=>{
    const no=first+i;
    return '<fieldset style="border:0;padding:4px 0"><legend>第 '+no+' 題</legend>'+
      ['①','②','③','④'].map((label,index)=>'<label style="display:inline-block;padding:0 8px"><input type="radio" name="tpFiveQ'+no+'" value="'+index+'" required> '+label+'</label>').join('')+'</fieldset>';
  }).join('');
  body.innerHTML='<section class="tpdg" aria-labelledby="tpFiveTitle"><nav>'+muse17Button('tp-five-back','‹ 回備考頁')+
    '</nav><header><small>🎧 TOPIK I · 官方歷屆真題</small><h3 id="tpFiveTitle" tabindex="-1">官方聽力 · 一回 5 題</h3></header>'+
    '<p><b>第 '+edition+' 屆 · 第 '+first+'–'+last+' 題</b></p>'+
    '<p>打開官方題本，只做這 5 題。下方會播放這 5 題的原卷錄音，不是站內合成語音。</p>'+
    '<div class="tpdg-actions">'+muse17Link(origin,'開官方題本')+' '+muse17Link(mirror+'/mock','官方題本打不開？開備用題本')+'</div>'+
    '<p><b>原卷錄音</b> · 由 TOPIK Nepal 提供備用來源</p>'+
    '<audio id="tpFiveAudio" controls preload="none" style="max-width:100%;width:100%" src="'+e(mirrorStream+'#t='+from+','+to)+'"></audio>'+
    '<p id="tpFiveAudioHint" role="status"></p><label>音檔已下載？<input type="file" id="tpFiveLocalAudio" accept="audio/mpeg,.mp3"></label><p>選檔只在這部裝置播放，不會上傳。</p><div class="tpdg-actions">'+muse17Link(officialAudio,'開官方音檔')+' '+muse17Link(mirror+'/audio','開備用音檔')+'</div>'+
    '<p>對照原題，請在這裡選答案。交卷後會批改，不會當成整份模考。</p>'+
    '<form id="tpFiveForm">'+options+'<button class="primary" type="submit">交卷並看成績</button></form>'+
    '<div class="tpdg-actions">'+muse17Button('tp-five-next','換另一組')+'</div>'+
    '<p id="tpFiveStatus" role="status"></p></section>';
  const audio=el('tpFiveAudio'), hint=el('tpFiveAudioHint');
  const align=()=>{if(audio.currentTime<from-.12||audio.currentTime>=to)audio.currentTime=from;};
  audio.addEventListener('loadedmetadata',align);
  audio.addEventListener('play',align);
  audio.addEventListener('seeking',()=>{if(audio.currentTime<from-.12)audio.currentTime=from;});
  audio.addEventListener('timeupdate',()=>{
    if(audio.currentTime>=to-.12){audio.pause();hint.textContent='本組 5 題播放完畢。';}
  });
  audio.addEventListener('error',()=>{hint.textContent='無法直接載入。可開下方備用音檔下載，再選檔離線聽這 5 題。';});
  el('tpFiveLocalAudio').addEventListener('change',event=>{
    const local=event.target.files?.[0];
    if(!local)return;
    audio.pause();tpFiveReleaseLocal();
    tpFiveLocalUrl=URL.createObjectURL(local);
    audio.src=tpFiveLocalUrl+'#t='+from+','+to;
    hint.textContent='已選取本機音檔。請確認檔案為本屆完整聽力錄音。';
    audio.load();
  });

  el('tpFiveForm').addEventListener('submit',ev=>{
    ev.preventDefault();
    if(state.attempt){el('tpFiveStatus').textContent='你還有另一份測驗，請先完成那一份。';return;}
    const form=new FormData(ev.currentTarget), ids=tpFiveIds({edition,first}), answers={};
    for(const [i,id] of ids.entries()){
      const value=form.get('tpFiveQ'+(first+i));
      if(!/^[0-3]$/.test(value??'')){el('tpFiveStatus').textContent='請先答完 5 題。';return;}
      answers[id]=Number(value);
    }
    audio.pause();tpFiveReleaseLocal();
    const now=Date.now(), id='tp_'+now+'-official-five-'+Math.random().toString(36).slice(2,8);
    if(tpFiveForSplit)tpSplitState().done.listen=id;
    state.attempt={id,mode:'muse17-listen',ids,answers,flags:[],pos:4,section:'listen',started:tpFiveStarted||now,deadline:now+60000};
    finish();
  });
  if(focus)el('tpFiveTitle')?.focus({preventScroll:true});
  el('tpMask')?.querySelector('.tp-dialog')?.scrollTo(0,0);
}
const tpFivePriorPractice=muse17Practice;
muse17Practice=function(section){
  if(section!=='listen'||muse17Day()<tpFiveAnchor||state.attempt)return tpFivePriorPractice.apply(this,arguments);
  tpFiveOffset=0;tpFiveForSplit=false;tpFiveRender();
};
const tpFivePriorResult=drawResult;
drawResult=function(result){
  const ids=result?.ids||[];
  if(ids.length!==5||!ids.every(id=>tpFiveQuestions.has(id)))return tpFivePriorResult.apply(this,arguments);
  screen='result';
  window.banaTopik.lastResult=result;
  const questions=ids.map(id=>tpFiveQuestions.get(id)), first=questions[0];
  const rows=questions.map(q=>{
    const picked=result.answers[q.id], ok=picked===q.answer;
    return '<li>第 '+q.officialNo+' 題：'+(ok?'正確':'不正確')+' · 你的答案 '+e(q.options[picked]||'未作答')+' · 正解 '+q.options[q.answer]+'</li>';
  }).join('');
  el('tpBody').innerHTML='<section class="tpdg"><h3 id="tpFiveResults" tabindex="-1">第 '+first.edition+' 屆 · 聽力 '+result.score.correct+'/5</h3> '+
    '<p>本回 5 題已記錄，不是整回模考成績。</p><ul>'+rows+'</ul><p>'+
    muse17Link(muse17Past(first.edition,'listen'),'回看官方題本')+' '+muse17Link(tpFiveMirror(first.edition)+'/solutions','答案與聽力逐字稿')+'</p>'+
    '<div class="tpdg-actions">'+muse17Button('tp-five-back','‹ 回備考頁')+' '+muse17Button('tp-five-next','換另一組')+'</div></section>';
  el('tpFiveResults')?.focus({preventScroll:true});
};
const tpFivePriorRoute=prepRouteStart;
prepRouteStart=function(act){
  if(act==='tp-five-next'){tpFiveOffset=(tpFiveOffset+1)%(tpFivePlans.length);tpFiveRender();return true;}
  if(act==='tp-five-back'){el('tpFiveAudio')?.pause();tpFiveReleaseLocal();home();return true;}
  return tpFivePriorRoute.apply(this,arguments);
};
const tpFivePriorDaily=muse17DrawDaily;
muse17DrawDaily=function(){
  const result=tpFivePriorDaily.apply(this,arguments);
  if(muse17Day()<tpFiveAnchor)return result;
  const card=el('tp17Daily')?.querySelector('[data-forest-subject="listen"]');
  const entry=card?.querySelector('[data-tp="muse17-listen"]');
  if(entry)entry.textContent='官方聽力 · 5 題';
  return result;
};
const tpFivePriorSplitStart=tpSplitStart;
tpSplitStart=function(section){
  if(section!=='listen'||muse17Day()<tpFiveAnchor)return tpFivePriorSplitStart.apply(this,arguments);
  const split=tpSplitState(), held=split.paused.listen;
  if(split.done.listen||(held?.attempt&&held.millis>0))
    return tpFivePriorSplitStart.apply(this,arguments);
  if(tpSplitSection(state.attempt))tpSplitPark();
  tpFiveOffset=0;tpFiveForSplit=true;tpFiveRender();
};
const tpFivePriorSplit=tpSplitHome;
tpSplitHome=function(){
  const r=tpFivePriorSplit.apply(this,arguments);
  if(muse17Day()<tpFiveAnchor)return r;
  const title=el('tpSplitTitle'), listen=el('tpBody')?.querySelector('[data-tp="split-listen"]');
  const held=tpSplitState().paused.listen;
  if(title&&!held?.attempt)title.textContent='TOPIK 練習｜閱讀 10 題・官方聽力 5 題';
  if(listen&&!(held?.attempt&&held.millis>0)){
    listen.textContent='開始官方聽力';
    const text=listen.closest('article')?.querySelector('p');
    if(text)text.textContent='官方真題 · 一回 5 題 · 原卷錄音';
  }
  return r;
};
// BANA_TOPIK_OFFICIAL_FIVE_END'''
    src=src.replace(anchor,anchor+'\n'+code)
p.write_text(src)
