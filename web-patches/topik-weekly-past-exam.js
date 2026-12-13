(function(){
'use strict';
// NIIED's publicly released PBT editions.  Link to the official player/scorer;
// do not copy question text, assets, answer keys, or scoring tables into this app.
const editions=Object.freeze([35,36,37,41,47,52,60,64,83,91,96,102]);
const panels=Object.freeze({read:{label:'閱讀',minutes:60,questions:40},listen:{label:'聽力',minutes:40,questions:30}});
const officialHub='https://www.topik.com.tw/news_ii.html?nID=71';
const officialArchive='https://www.topik.go.kr/TWSTDY/TWSTDY0100.do';
const officialToday='https://www.topik.go.kr/TWSTDY/TWSTDY0010.do?todayTopik=7';
// These 12 publisher-hosted files were independently checked as MPEG audio.
// The selected edition supplies both parts of the path; never silently swap editions.
function officialAudio(edition){
  return editions.includes(edition)?'https://www.topik.go.kr/asset/exam/exam'+edition+'/mp3/'+edition+'_1.mp3':null;
}
const storage='bana_topik_weekly_past_v1';
function parsedState(){
  try{
    const value=JSON.parse(localStorage.getItem(storage)||'null');
    if(value && typeof value==='object' && !Array.isArray(value)) return value;
  }catch{}
  return {};
}
const scoreOkay=value=>Number.isInteger(value)&&value>=0&&value<=100;
const normalizeScore=value=>scoreOkay(value)?value:null;
const clampWeek=value=>Math.min(17,Math.max(1,Number.parseInt(value,10)||1));
function getWeek(records,week){
  const row=records[week];
  if(!row||!editions.includes(row.edition))return null;
  return {edition:row.edition,read:normalizeScore(row.read),listen:normalizeScore(row.listen),saved:Number(row.saved)||0};
}
function availableSite(edition,section){
  const url=new URL('https://www.topik.go.kr/TWSTDY/TWSTDY0090.do');
  url.searchParams.set('sGrade','1');
  url.searchParams.set('sNo',String(edition));
  url.searchParams.set('sType',section==='listen'?'h':'r');
  return url.href;
}
function usedBefore(records,week,edition){
  return Object.keys(records).map(Number).filter(w=>Number.isInteger(w)&&w>=1&&w<=17&&w!==week&&getWeek(records,w)?.edition===edition).sort((a,b)=>a-b);
}
function oldGrade(edition){
  const row=prepPlan.records['1:'+edition];
  return row&&scoreOkay(row.read)&&scoreOkay(row.listen)?row:null;
}
function suggest(records,week){
  const preferred=editions[(week-1)%editions.length];
  if(week>editions.length)return preferred;
  const unused=edition=>!oldGrade(edition)&&!usedBefore(records,week,edition).length;
  return unused(preferred)?preferred:editions.find(unused)||preferred;
}
function qualification(total){return total>=140?'達 TOPIK I 2 級門檻':total>=80?'達 TOPIK I 1 級門檻':'尚未達 TOPIK I 1 級門檻';}
function parseOfficialScore(text,section){
  const input=String(text||'').normalize('NFKC');
  const matches=[...input.matchAll(/총\s*점수\s*[:：]?\s*(\d{1,3})\s*점/g)];
  if(matches.length!==1)return null;
  const score=Number(matches[0][1]);
  const count=input.match(/총\s*문제\s*수\s*[:：]?\s*(\d{1,3})/);
  if(count&&Number(count[1])!==panels[section].questions)return null;
  const answered=input.match(/푼\s*문제\s*수\s*[:：]?\s*(\d{1,3})/);
  if(answered&&Number(answered[1])===0)return null;
  const heading=input.match(/TOPIK\s*I\s*\|\s*B\s*\|\s*(듣기|읽기)/);
  if(heading&&heading[1]!== (section==='listen'?'듣기':'읽기'))return null;
  return normalizeScore(score);
}
function weeklyPastDraw(force=false,message=''){
  const host=el('tp17Daily');
  if(!host||prepLevel()!==1)return;
  // Keep older milestone cards in the DOM for compatibility, but avoid showing two weekly tests.
  [...host.children].forEach(box=>{
    if(box.querySelector(':scope > b')?.textContent.startsWith('本週 1 回正式限時模考')){
      box.hidden=true;box.style.display='none';
    }
  });
  const week=clampWeek(muse17View||muse17Week());
  let panel=el('tpWeeklyPast');
  if(!panel){
    panel=document.createElement('section');panel.id='tpWeeklyPast';
    panel.className='tp-weekly-past';
    panel.setAttribute('aria-labelledby','tpWeeklyPastTitle');
    host.before(panel);
  }
  if(!force&&panel.dataset.week===String(week))return;
  panel.dataset.week=String(week);
  const state=parsedState(), existing=getWeek(state,week);
  const row=existing||{edition:suggest(state,week),read:null,listen:null}, older=oldGrade(row.edition);
  const linked=usedBefore(state,week,row.edition);
  const complete=row.read!==null&&row.listen!==null;
  const isReview=week>editions.length||Boolean(older)||linked.length>0;
  const sum=complete?row.read+row.listen:null;
  const badge=complete?'本週已完成':row.read!==null?'閱讀已完成，聽力待補':row.listen!==null?'聽力已完成，閱讀待補':'本週尚未記分';
  const label=isReview?'重做／複習':'未記錄做過';
  const catalogOpen=panel.querySelector('#tpPastCatalog')?.open;
  panel.innerHTML='<div class="tp-weekly-past-head"><h4 id="tpWeeklyPastTitle">每週一回 TOPIK I 歷屆真題</h4>'+
    '<p class="tp-weekly-past-meta">第 '+week+' 週｜'+e(muse17Dates(week))+'｜第 '+row.edition+' 屆 · '+label+'</p></div>'+
    '<div id="tpWeeklyPastStatus" aria-live="polite"><b>'+badge+'</b>'+
    (sum===null?'':'<strong class="tp-weekly-past-score"> '+sum+' / 200</strong> · '+qualification(sum))+
    '</div>'+
    '<section id="tpOfficialToday" class="tp-official-today" aria-label="官網每日短練習"><b>官網每日 5 題</b>'+
    '<small>可選 TOPIK I／II、閱讀或聽力。在官網作答，不計入每週模考分數。</small>'+
    muse17Link(officialToday,'開啟今日 TOPIK ↗')+'</section>'+
    (isReview?'<p class="tp-weekly-past-meta">'+(linked.length?'這份也排在第 '+linked.join('、')+' 週。 ':'')+
      (older?'舊的備考紀錄已有這一屆。 ':'')+(week>editions.length?'目前排入 '+editions.length+' 屆公開真題，本週為重練，不算新試卷。':'')+'</p>':'')+
    '<div class="tp-weekly-past-actions">'+
    ['read','listen'].map(section=>{
      const conf=panels[section],score=row[section];
      return '<div>'+muse17Link(availableSite(row.edition,section),'開啟官方'+conf.label+' ↗')+
      '<small>'+conf.questions+' 題 · '+conf.minutes+' 分鐘'+(score===null?'':'｜'+score+' / 100')+'</small>'+
      (section==='listen'?'<span id="tpWeeklyOfficialAudio">'+muse17Link(officialAudio(row.edition),'第 '+row.edition+' 屆原音 MP3 ↗')+'</span>':'')+'</div>';
    }).join('')+'</div>'+
    (typeof tpOfficialTranscripts!=='undefined'&&tpOfficialTranscripts[row.edition]?
      '<details class="tp-weekly-transcript"><summary>交卷後看第 '+row.edition+' 屆聽力逐字稿</summary>'+
      muse17Link(tpOfficialTranscripts[row.edition],'開啟第 '+row.edition+' 屆逐字稿 PDF ↗')+
      '<p>在「官方錯題手帳」貼入這題韓文，可做逐句中文對照和中文解析；連結會開啟原稿。</p></details>':'')+
    (typeof tpOfficialReadingPdf==='function'&&tpOfficialReadingPdf(row.edition)?
      '<div class="tp-weekly-reading-paper">'+muse17Link(tpOfficialReadingPdf(row.edition),'第 '+row.edition+' 屆閱讀原題 PDF ↗')+
      ' <button type="button" data-om-reading="'+row.edition+'">整理這屆閱讀錯題</button></div>':'')+
    '<p>官網聽力卡住時，另開同屆原音 MP3，題目頁留著作答。官方網站點「결과 보기」會自動計分；把「총 점수」記在這裡。</p>'+
    '<details id="tpPastCatalog" '+(catalogOpen?'open':'')+'><summary>全部已驗證歷屆題（'+editions.length+' 屆）</summary>'+
    '<p>不用更換本週試卷，隨時可選任何一屆。閱讀、聽力各自在官網作答、自動計分；這裡的連結不會改動本週成績。</p>'+
    '<ul class="tp-past-catalog-list">'+[...editions].reverse().map(edition=>
      '<li data-edition="'+edition+'"><b>第 '+edition+' 屆</b>'+
      muse17Link(availableSite(edition,'read'),'第 '+edition+' 屆閱讀 ↗')+
      (typeof tpOfficialReadingPdf==='function'&&tpOfficialReadingPdf(edition)?
        muse17Link(tpOfficialReadingPdf(edition),'第 '+edition+' 屆閱讀原題 PDF ↗'):'')+
      muse17Link(availableSite(edition,'listen'),'第 '+edition+' 屆聽力 ↗')+
      muse17Link(officialAudio(edition),'第 '+edition+' 屆原音 MP3 ↗')+
      (typeof tpOfficialTranscripts!=='undefined'&&tpOfficialTranscripts[edition]?
        muse17Link(tpOfficialTranscripts[edition],'第 '+edition+' 屆逐字稿 ↗'):'')+'</li>'
    ).join('')+'</ul>'+
    '<p class="tp-weekly-past-meta">想用紙本練習：'+muse17Link(officialArchive,'韓國官網的學習資料室 ↗')+
    '（選「기출문제」）提供試題與配分表，需自行對答案，不會自動評分。部分年度未公開；若資料室顯示公告，可先用上面的線上試卷。</p></details>'+
    '<details id="tpWeeklyPastRecord" '+(message?'open':'')+'><summary>記分數（或貼上官方結果）</summary>'+
    '<form id="tpWeeklyPastScoreForm">'+['read','listen'].map(section=>{
      const conf=panels[section],score=row[section],id='tpWeeklyPast-'+section;
      return '<div class="tp-weekly-past-field"><label for="'+id+'">'+conf.label+'分數 / 100</label>'+
        '<input id="'+id+'" name="'+section+'" type="number" inputmode="numeric" min="0" max="100" step="1" value="'+(score===null?'':score)+'" placeholder="還沒考可留空">'+
        '<label class="tp-weekly-past-paste" for="'+id+'-paste">或貼上'+conf.label+'官方結果</label>'+
        '<textarea name="'+section+'Paste" id="'+id+'-paste" rows="2" maxlength="1600" autocomplete="off" placeholder="只貼結果區（총 점수 … 점）"></textarea></div>';
    }).join('')+'<button type="submit">儲存本週分數</button></form>'+
    (older?'<button type="button" id="tpWeeklyPastFillLegacy">帶入這屆原有記分</button>':'')+
    '<p id="tpWeeklyPastNotice" role="status">'+e(message)+'</p></details>'+
    '<details class="tp-weekly-past-choose"><summary>切換本週試卷</summary>'+
    '<label for="tpWeeklyPastEdition">官方公開屆次</label> <select id="tpWeeklyPastEdition">'+
    editions.map(edition=>'<option value="'+edition+'" '+(edition===row.edition?'selected':'')+'>第 '+edition+' 屆'+
      (usedBefore(state,week,edition).length||oldGrade(edition)?'（已安排或有紀錄）':'')+'</option>').join('')+'</select>'+
    ' <button type="button" id="tpWeeklyPastChoose">選這一屆</button>'+
    '<p>本週有分數後鎖定試卷，可修正本週記分，不會把分數混到另一屆。</p><p id="tpWeeklyPastChooseNotice" role="status"></p></details>'+
    '<details id="tpWeeklyPastHistory"><summary>過往每週成績</summary><div id="tpWeeklyPastHistoryList"></div></details>'+
    '<small class="tp-weekly-past-meta">'+muse17Link(officialHub,'LTTC 官方學習資源 ↗')+' · 只連結國立國際教育院公開試卷。</small>';
  const savedStatus=el('tpWeeklyPastNotice');
  const scoreForm=el('tpWeeklyPastScoreForm');
  function write(updated,good,errTarget){
    const next={...parsedState(),[week]:updated};
    try{localStorage.setItem(storage,JSON.stringify(next));}
    catch{errTarget.textContent='無法儲存資料，請查看裝置的儲存空間。';return;}
    const scroll=el('tpMask')?.querySelector('.tp-dialog'), prior=scroll?.scrollTop;
    weeklyPastDraw(true,good);
    if(scroll)scroll.scrollTop=prior;
  }
  scoreForm.onsubmit=ev=>{
    ev.preventDefault();
    if(!scoreForm.reportValidity())return;
    const data=new FormData(scoreForm), next={...row,saved:Date.now()};
    for(const section of ['read','listen']){
      const input=String(data.get(section)||'').trim();
      const pasted=String(data.get(section+'Paste')||'').trim();
      if(pasted){
        const score=parseOfficialScore(pasted,section);
        if(score===null||input!==''&&Number(input)!==score){
          savedStatus.textContent=panels[section].label+(score===null?'：找不到有效的官方分數，請確認科目或手動輸入。':'：輸入分數與貼上的結果不同，請確認。');
          return;
        }
        next[section]=score;
      }else{
        if(input==='')continue;
        const score=normalizeScore(Number(input));
        if(score===null){savedStatus.textContent='分數須為 0 到 100 的整數。';return}
        next[section]=score;
      }
    }
    if(next.read===null&&next.listen===null){savedStatus.textContent='至少填一科分數；可以先留著聽力待補。';return}
    write(next,'本週分數已儲存。',savedStatus);
  };
  const legacyButton=el('tpWeeklyPastFillLegacy');
  if(legacyButton)legacyButton.onclick=()=>{
    el('tpWeeklyPast-read').value=String(older.read);
    el('tpWeeklyPast-listen').value=String(older.listen);
    savedStatus.textContent='已填入原有分數，確認後再儲存。';
  };
  const choiceButton=el('tpWeeklyPastChoose'), choice=el('tpWeeklyPastEdition');
  if(row.read!==null||row.listen!==null){choiceButton.disabled=true;choice.disabled=true;}
  choiceButton.onclick=()=>{
    if(row.read!==null||row.listen!==null)return;
    const edition=Number(choice.value);
    if(!editions.includes(edition))return;
    write({edition,read:null,listen:null,saved:Date.now()},'本週已選第 '+edition+' 屆。',el('tpWeeklyPastChooseNotice'));
  };
  const history=Object.keys(state).map(Number).filter(w=>Number.isInteger(w)&&w>=1&&w<=17).sort((a,b)=>b-a)
    .map(w=>[w,getWeek(state,w)]).filter(([,item])=>item&&(item.read!==null||item.listen!==null));
  el('tpWeeklyPastHistoryList').innerHTML=history.length?'<ul>'+history.map(([w,item])=>
    '<li>第 '+w+' 週 · 第 '+item.edition+' 屆｜閱讀 '+(item.read??'待補')+' · 聽力 '+(item.listen??'待補')+
    (item.read===null||item.listen===null?'':'｜'+(item.read+item.listen)+' / 200')+'</li>').join('')+'</ul>':'<p>還沒有每週成績。</p>';
}
const prevWeeklyPast=muse17DrawDaily;
muse17DrawDaily=function(...args){const result=prevWeeklyPast.apply(this,args);weeklyPastDraw();return result;};
})();
