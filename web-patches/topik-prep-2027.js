const prepMarkup = /*__BANA_PREP_MARKUP__*/;
const prepWritingKey = 'bana_topik_writing_drafts_v1';
const prepWriting = {
  51:{
    name:'51 題｜社團通知',
    prompt:'독서 모임에 참여하세요!\n우리 모임에서는 이번 토요일에 한국어 책을 함께 (㉠).\n참가하실 분은 금요일까지 이름과 연락처를 (㉡).',
    sample:'㉠ 읽으려고 합니다.\n㉡ 보내 주시기 바랍니다.',
    zh:'這個星期六，我們打算一起讀韓文書。想參加的人，請在星期五以前傳送姓名和聯絡方式。',
    check:'㉠ 要接一起讀書的計畫；㉡ 要接給參加者的請求。確認語尾適合正式通知，不要把括號外的字重複一遍。'
  },
  52:{
    name:'52 題｜圖書館',
    prompt:'도서관에서는 책을 직접 사지 않아도 (㉠).\n하지만 다른 사람도 그 책을 기다리고 있으므로 반납 날짜를 (㉡).',
    sample:'㉠ 여러 가지 책을 읽을 수 있습니다.\n㉡ 꼭 지켜야 합니다.',
    zh:'在圖書館不必自己買書也能讀到各式各樣的書。不過其他人也在等那本書，所以一定要遵守還書日期。',
    check:'㉠ 說清楚不買書也能做什麼；㉡ 要能和「還書日期」搭配，也要接得上前面的原因。'
  },
  53:{
    name:'53 題｜圖表短文',
    prompt:'다음 표는 2025년과 2026년에 각각 100명에게 가장 자주 한 여가 활동을 조사한 결과입니다. 표를 보고 변화 폭이 가장 큰 두 활동과 변화가 없는 활동을 포함하여 200~300자로 쓰십시오.',
    table:'<table lang="ko"><caption>가장 자주 한 여가 활동 (단위: %)</caption><thead><tr><th scope="col">활동</th><th scope="col">2025년</th><th scope="col">2026년</th></tr></thead><tbody><tr><th scope="row">독서</th><td>45</td><td>30</td></tr><tr><th scope="row">산책</th><td>35</td><td>50</td></tr><tr><th scope="row">영화 관람</th><td>20</td><td>20</td></tr></tbody></table>',
    sample:'2025년과 2026년에 각각 100명을 대상으로 가장 자주 한 여가 활동을 조사하였다. 2025년에는 독서가 45%로 가장 높았고, 산책이 35%, 영화 관람이 20%였다. 2026년에는 산책이 50%로 가장 높았으며, 독서는 30%로 낮아졌다. 산책과 독서는 두 해 사이에 각각 15%포인트씩 변해 변화 폭이 가장 컸다. 반면 영화 관람은 두 해 모두 20%로 같았다.',
    zh:'兩年各調查了 100 人。閱讀從 45% 降到 30%，散步從 35% 升到 50%，兩者都變動 15 個百分點，並列最大。看電影兩年都是 20%，沒有變化。',
    check:'有沒有交代兩年各 100 人、寫到兩項並列最大變動，以及電影比例沒變？用書面語，不要猜圖表沒提供的原因。'
  }
};
function prepDrafts(){
  try {const d=JSON.parse(localStorage.getItem(prepWritingKey)||'{}');return d&&typeof d==='object'&&!Array.isArray(d)?d:{}}catch{return {}}
}
function prepWriter(num=51){
  const q=prepWriting[num];if(!q)return;screen='prep-writing';
  const blanks=num!==53, draft=prepDrafts()[num];
  const fields=blanks?['㉠','㉡']:['短文'];
  const body=el('tpBody');
  body.innerHTML='<div class="tp-writer"><button type="button" data-tp="home">← 備考首頁</button><h3>TOPIK II 自學寫作</h3><p>原創練習。可以先寫，再用自查清單核對，不給官方分數。</p><div class="tp-writer-tabs" role="group" aria-label="寫作題目">'+Object.entries(prepWriting).map(([i,item])=>'<button type="button" data-tp="prep-writing" data-i="'+i+'" aria-pressed="'+(Number(i)===num)+'">'+e(item.name)+'</button>').join('')+'</div><h3>'+e(q.name)+'</h3><p class="tp-stimulus" lang="ko">'+e(q.prompt)+'</p>'+(q.table||'')+fields.map((label,i)=>'<label class="tp-writer-label" for="tpPrepAnswer'+i+'">'+label+'</label><textarea id="tpPrepAnswer'+i+'" data-prep-answer rows="'+(blanks?2:6)+'" lang="ko" maxlength="2000">'+e(Array.isArray(draft)?draft[i]:'')+'</textarea>').join('')+'<p id="tpPrepSave" role="status"></p><details><summary>看參考答案、中文與自查重點</summary><p lang="ko" class="tp-stimulus">'+e(q.sample)+'</p><p>'+e(q.zh)+'</p><p>'+e(q.check)+'</p><p><a href="https://exam.topik.go.kr/nasdata/webnas/raonkeditordata/uploadId/2024/02/20240227_175504804_07236.pdf" target="_blank" rel="noopener noreferrer">官方寫作評分標準</a></p></details></div>';
  const inputs=[...body.querySelectorAll('[data-prep-answer]')];
  const size=()=>blanks?'':'約 '+Array.from(inputs[0].value.trim().normalize('NFC')).length+' 字（含空格，不等於正式稿紙格數）。';
  el('tpPrepSave').textContent=(inputs.some(x=>x.value)?'已讀取此裝置的草稿。':'草稿會留在這台裝置。')+size();
  inputs.forEach(input=>input.oninput=()=>{
    const drafts=prepDrafts();drafts[num]=inputs.map(x=>x.value);
    try{localStorage.setItem(prepWritingKey,JSON.stringify(drafts));el('tpPrepSave').textContent='已存草稿。'+size()}
    catch{el('tpPrepSave').textContent='目前無法儲存草稿。'+size()}
  });
  el('tpMask').querySelector('.tp-dialog').scrollTop=0;
}
function prepAction(act,btn){
  if(act==='prep-writing'){prepWriter(Number(btn.dataset.i||51));return true}
  if(act==='prep-words'){
    if(typeof window.banaStartTopikWorkbook!=='function'){
      el('tpNotice').textContent='狐狸練習本尚未載入，請重新開啟頁面再試。';return true;
    }
    if(!folders.some(f=>f.groupId===GROUP&&f.topikPackId&&parseCards(f.content||'').length))ensurePack();
    if(!window.banaStartTopikWorkbook(prepCloseForFox)&&el('tpMask')&&!state.attempt)el('tpNotice').textContent='目前找不到可練的 TOPIK 單字題庫。';
    return true;
  }
  if(act!=='prep-listen'&&act!=='prep-read')return false;
  if(state.attempt){
    el('tpNotice').textContent='目前有一份未交卷的練習，先繼續作答。';
    el('tpBody').querySelector('[data-tp="resume"]')?.focus();return true;
  }
  const section=act.slice(5);
  const pool=DATA.questions.filter(q=>q.section===section);
  const day=Math.floor((Date.now()+8*3600000)/86400000);
  const offset=(day*4)%pool.length;
  start(act,Array.from({length:4},(_,i)=>pool[(offset+i)%pool.length].id));
  return true;
}
const prepPlanKey='bana_topik_plan_2027_v1';
let prepPlan={level:1,records:{},iiDay:null};
try {
  const plan=JSON.parse(localStorage.getItem(prepPlanKey)||'null');
  if(plan&&Object.getPrototypeOf(plan)===Object.prototype&&plan.records&&Object.getPrototypeOf(plan.records)===Object.prototype) prepPlan=plan;
}catch{}
const prepDay=(time=Date.now())=>Math.floor((time+8*3600000)/86400000);
const prepWeekday=()=>new Date(prepDay()*86400000).getUTCDay();
const prepSection=()=>[1,3,5].includes(prepWeekday())?'listen':'read';
const prepSectionName=()=>prepSection()==='listen'?'聽力':'閱讀';
const prepLevel=()=>prepPlan.level===2?2:1;
function prepPersist(){
  try{localStorage.setItem(prepPlanKey,JSON.stringify(prepPlan));return true}
  catch{return false}
}
function prepShowScores(message=''){
  const level=prepLevel(), target=level===1?155:135, max=level===1?200:300;
  const records=Object.values(prepPlan.records).filter(record=>record?.level===level).sort((a,b)=>b.saved-a.saved);
  const recent=records.slice(0,2);
  const hit=recent.filter(r=>r.total>=target).length;
  const summary=hit===2?'近兩份不同屆次已到練習目標。正式考試仍以實際成績為準。':'練習目標：近兩份不同屆次達 '+target+'/'+max+'，目前 '+hit+'/2 份。';
  el('tpPrepScoreProgress').textContent=[message,summary,level===2?'寫作為自估，仍有誤差。':''].filter(Boolean).join(' ');
  el('tpPrepScores').replaceChildren(...records.slice(0,8).map(r=>{
    const li=document.createElement('li');
    li.textContent='第 '+r.edition+' 屆：'+r.total+'/'+max+'｜聽 '+r.listen+'、讀 '+r.read+(level===2?'、寫（自估） '+r.write:'');
    return li;
  }));
}
function prepBindHome(){
  const root=el('tpPrep2027');if(!root)return;
  const level=prepLevel();
  el('tpPrepTrack1').hidden=level!==1;
  el('tpPrepTrack2').hidden=level!==2;
  root.querySelectorAll('[data-tp="prep-level"]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.i)===level)));
  el('tpPrepSWLabel').hidden=level!==2;el('tpPrepSW').required=level===2;el('tpPrepSW').disabled=level!==2;
  const stage=prepSection()==='listen'?'h':'r';
  const edition=prepWeekday()===0||prepWeekday()>3?96:91;
  el('tpPrepTodayII').href='https://www.topik.go.kr/TWSTDY/TWSTDY0090.do?sGrade=2&sNo='+edition+'&sType='+stage;
  el('tpPrepTodayII').textContent='第 '+edition+' 屆 II '+prepSectionName()+' 8–12 題 ↗';
  const marked=prepPlan.iiDay===prepDay();
  el('tpPrepIIDone').setAttribute('aria-pressed',String(marked));
  el('tpPrepIIDone').textContent=marked?'✓ 今天已練，點此取消':'我做完今天的 8–12 題';
  el('tpPrepScoreForm').onsubmit=ev=>{
    ev.preventDefault();
    const f=ev.currentTarget;if(!f.reportValidity())return;
    const edition=Number(el('tpPrepEdition').value), listen=Number(el('tpPrepSL').value), read=Number(el('tpPrepSR').value), write=level===2?Number(el('tpPrepSW').value):0;
    if(!Number.isInteger(edition)||edition<35||edition>200||[listen,read,write].some(n=>!Number.isInteger(n)||n<0||n>100))return;
    const key=level+':'+edition, previous=prepPlan.records[key];
    prepPlan.records[key]={level,edition,listen,read,write,total:listen+read+write,saved:Date.now()};
    if(!prepPersist()){
      if(previous)prepPlan.records[key]=previous;else delete prepPlan.records[key];
      prepShowScores('目前無法儲存分數。');return;
    }
    f.reset();prepShowScores(previous?'已更新這一屆的分數。':'已儲存本回分數。');
  };
  prepShowScores();
}
function prepRouteStart(act,btn){
  if(act==='prep-level'){
    const level=Number(btn.dataset.i);if(![1,2].includes(level)||level===prepLevel())return true;
    const prev=prepPlan.level;prepPlan.level=level;
    if(!prepPersist()){prepPlan.level=prev;el('tpNotice').textContent='目前無法儲存備考路線。';return true}
    el('tpPrepScoreForm').reset();prepBindHome();prepRefreshDashboard();return true;
  }
  if(act==='prep-ii-done'){
    const prev=prepPlan.iiDay;
    prepPlan.iiDay=prev===prepDay()?null:prepDay();
    if(!prepPersist()){prepPlan.iiDay=prev;el('tpNotice').textContent='目前無法記下今日進度。';return true}
    const marked=prepPlan.iiDay===prepDay();
    btn.setAttribute('aria-pressed',String(marked));
    btn.textContent=marked?'✓ 今天已練，點此取消':'我做完今天的 8–12 題';
    prepRefreshDashboard();return true;
  }
  if(act==='prep-wrong'){
    if(!prepCloseForFox())return true;
    window.banaOpenFoxMistakesFromHome?.();return true;
  }
  return prepAction(act,btn);
}
function prepCloseForFox(){
  if(!el('tpMask'))return true;
  close(true);
  return !el('tpMask');
}
function prepHomeLaunch(action){
  if(action==='plan'){open();return}
  if(!el('tpMask')&&(action==='prep-words'||action==='prep-wrong')){
    if(action==='prep-wrong'){window.banaOpenFoxMistakesFromHome?.();return}
    if(window.banaStartTopikWorkbook){
      if(!folders.some(f=>f.groupId===GROUP&&f.topikPackId&&parseCards(f.content||'').length))ensurePack();
      if(window.banaStartTopikWorkbook())return;
    }
  }
  open();
  if(action==='prep-official'){
    const link=el('tpPrepTodayII');
    link?.scrollIntoView({block:'center',behavior:'instant'});link?.focus({preventScroll:true});return;
  }
  prepRouteStart(action,{dataset:{}});
}
function prepRefreshDashboard(){
  const parent=el('home');if(!parent)return;
  let card=el('banaTopikToday');
  if(!card){
    card=document.createElement('section');
    card.id='banaTopikToday';card.className='bana-topik-today';card.setAttribute('aria-labelledby','banaTopikTodayTitle');
    card.innerHTML='<header><img alt="" id="banaTopikFox"><div><small>小狐狸的韓檢計畫</small><h2 id="banaTopikTodayTitle">今天練 TOPIK</h2></div><button type="button" class="btp-plan" data-prep-home="plan">備考計畫 ›</button></header><ul><li><button type="button" class="btp-task" data-prep-home="prep-words"><b>背 20 個新字</b><small></small></button></li><li><button type="button" class="btp-task" data-prep-home="prep-wrong"><b>重做錯題</b><small></small></button></li><li><button type="button" class="btp-task" data-prep-home="skill"><b></b><small></small></button></li></ul><p class="btp-hint"></p>';
    const anchor=parent.querySelector(':scope>.bt-today');
    if(anchor)anchor.before(card);else parent.prepend(card);
    card.addEventListener('click',ev=>{
      const button=ev.target.closest('[data-prep-home]');if(!button)return;
      const action=button.dataset.prepHome;
      prepHomeLaunch(action==='skill'?(prepLevel()===2?'prep-official':'prep-'+prepSection()):action);
    });
  }
  const art=parent.querySelector('[onclick="banaStartHomeWords()"] .bana-learning-icon img')?.getAttribute('src');
  if(art&&el('banaTopikFox').getAttribute('src')!==art)el('banaTopikFox').src=art;
  const {words=0,mistakes=0,pending=0}=window.banaFoxTodayStats?.(prepDay())||{};
  const set=(task,title,sub,done)=>{
    const b=card.querySelector('[data-prep-home="'+task+'"]');
    if(b.querySelector('b').textContent!==title)b.querySelector('b').textContent=title;
    if(b.querySelector('small').textContent!==sub)b.querySelector('small').textContent=sub;
    b.dataset.done=String(done);
  };
  const level=prepLevel();
  const goal=level===1?20:10;
  set('prep-words',level===1?'背 20 個新字':'複習 10 個字',(words>=goal?'✓ ':'')+Math.min(words,goal)+'/'+goal+' 字',words>=goal);
  const need=Math.min(3,mistakes+pending);
  const done=need>0&&mistakes>=need;
  set('prep-wrong','重做錯題',need===0?'目前無錯題':(done?'✓ ':'')+Math.min(need,mistakes)+'/'+need+' 題',done);
  if(level===1){
    const mode='prep-'+prepSection();
    const count=state.history.filter(r=>r.mode===mode&&prepDay(r.finished)===prepDay()).reduce((max,r)=>Math.max(max,answerCount(r)),0);
    set('skill','練'+prepSectionName(),(count>=4?'✓ ':'')+count+'/4 題',count>=4);
  }else{
    const done=prepPlan.iiDay===prepDay();
    set('skill','練 II '+prepSectionName(),done?'✓ 已完成':'8–12 題',done);
  }
  card.querySelector('.btp-hint').textContent=level===1?'2 級路線 · 約 45–50 分鐘':'3 級路線 · 約 45–60 分鐘 · 每週寫一題';
}
function prepDashboardInit(){
  prepRefreshDashboard();
  const node=el('home');if(!node)return;
  new MutationObserver(()=>{if(node.classList.contains('active'))prepRefreshDashboard()}).observe(node,{attributes:true,attributeFilter:['class']});
  window.addEventListener('focus',prepRefreshDashboard);
  window.addEventListener('bana-fox-study-updated',prepRefreshDashboard);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)prepRefreshDashboard()});
}
