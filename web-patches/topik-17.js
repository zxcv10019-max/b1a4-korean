const muse17Markup = /*__MUSE17_HTML__*/;
const muse17Weeks = /*__MUSE17_WEEKS__*/;
const muse17Key='bana_topik_april_17week_v1';
const muse17Period=Math.floor(Date.UTC(2026,11,12)/86400000);
const muse17Exam=muse17Period+120;
let muse17Store={banks:[], days:{}}, muse17View=null;
try{
  const saved=JSON.parse(localStorage.getItem(muse17Key)||'null');
  if(saved&&Array.isArray(saved.banks)&&saved.days&&Object.getPrototypeOf(saved.days)===Object.prototype)muse17Store=saved;
}catch{}
const muse17Day=()=>prepDay();
const muse17Week=(day=muse17Day())=>Math.max(1,Math.min(17,Math.floor((day-muse17Period)/7)+1));
const muse17Date=(day)=>{const d=new Date(day*86400000);return (d.getUTCMonth()+1)+'/'+d.getUTCDate();};
const muse17Dates=(week)=>{const start=muse17Period+(week-1)*7;return muse17Date(start)+'～'+muse17Date(week===17?muse17Exam-1:start+6);};
function muse17DayType(day=muse17Day()){
  if(day>muse17Exam)return 'past';
  if(day===muse17Exam)return 'exam';
  if(day>=muse17Period+113)return 'closing';
  if(day>=muse17Period&&(day-muse17Period)%7===6)return 'rest';
  if(day<muse17Period)return 'baseline';
  return 'study';
}
function muse17Write(){
  try{localStorage.setItem(muse17Key,JSON.stringify(muse17Store));return true}catch{return false}
}
function muse17Mark(piece,done,day=muse17Day()){
  const copy={...muse17Store.days[day]};
  muse17Store.days[day]={...copy,[piece]:Boolean(done)};
  if(muse17Write())return true;
  muse17Store.days[day]=copy;return false;
}
function muse17StoredBankKey(f){return 'path:'+JSON.stringify([f.groupId||'',f.subfolderId||'',f.name||'']);}
function muse17BankKey(f){return f.languageFolderId?'id:'+f.languageFolderId:muse17StoredBankKey(f);}
function muse17PersonalBanks(){
  return folders.filter(f=>!f.topikPackId&&f.content&&parseCards(f.content).length)
    .map(f=>({f,key:muse17BankKey(f),count:parseCards(f.content).length}));
}
function muse17BankChecked({f,key}){
  return muse17Store.banks.includes(key)||muse17Store.banks.includes(muse17StoredBankKey(f));
}
window.banaTopik17BankSources=()=>prepLevel()===1?muse17PersonalBanks().filter(muse17BankChecked).map(x=>x.f):[];
function muse17DrawBanks(){
  const root=el('tp17Banks');if(!root)return;
  const items=muse17PersonalBanks();
  const counts=new Map();
  for(const x of items)counts.set(x.key,(counts.get(x.key)||0)+1);
  root.replaceChildren();
  if(!items.length){root.textContent='目前沒有其他單字題庫，課表會沿用 TOPIK 原有字庫。';return}
  for(const item of items){
    const {f,key,count}=item,label=document.createElement('label'),box=document.createElement('input'),title=document.createElement('span'),sizeLabel=document.createElement('small');
    box.type='checkbox';box.checked=muse17BankChecked(item);box.disabled=counts.get(key)>1;
    title.textContent=(groups.find(g=>g.id===f.groupId)?.name?groups.find(g=>g.id===f.groupId).name+' › ':'')+(f.name||'未命名題庫');
    sizeLabel.textContent=box.disabled?'同名題庫，請先區分名稱':count+' 字';
    label.append(box,title,sizeLabel);root.append(label);
    box.onchange=()=>{
      const before=muse17Store.banks;
      muse17Store.banks=before.filter(id=>id!==key&&id!==muse17StoredBankKey(f));
      if(box.checked)muse17Store.banks.push(key);
      if(!muse17Write()){muse17Store.banks=before;box.checked=muse17BankChecked(item);el('tp17BanksStatus').textContent='目前無法儲存選擇。';return}
      const picked=muse17PersonalBanks().filter(muse17BankChecked);
      el('tp17BanksStatus').textContent=picked.length?'已連接 '+picked.length+' 本現有題庫。':'改用 TOPIK 原有字庫。';
      prepRefreshDashboard();muse17DrawDaily();
    };
  }
  const n=items.filter(muse17BankChecked).length;
  el('tp17BanksStatus').textContent=n?'已連接 '+n+' 本現有題庫。':'未選時使用 TOPIK 原有字庫。';
}
const muse17Past=(edition,section)=>'https://www.topik.go.kr/TWSTDY/TWSTDY0090.do?sGrade=1&sNo='+edition+'&sType='+(section==='listen'?'h':'r');
function muse17Link(url,text){return '<a href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(text)+'</a>'}
const muse17OfficialHub='https://www.topik.com.tw/news_ii.html?nID=71';
function muse17MockLinks(edition){
  return edition?muse17Link(muse17Past(edition,'listen'),'第 '+edition+' 屆聽力')+' · '+muse17Link(muse17Past(edition,'read'),'第 '+edition+' 屆閱讀'):muse17Link(muse17OfficialHub,'挑一份還沒做過的官方卷');
}
function muse17TaskBox(title,minutes,info,actions,piece){
  const done=piece&&muse17Store.days[muse17Day()]?.[piece];
  return '<article class="tp17-task"><header><b>'+e(title)+'</b><span>'+minutes+' 分鐘</span></header><p>'+info+'</p><div class="tp17-task-actions">'+actions+'</div>'+
    (piece?'<label><input type="checkbox" data-muse17-check="'+piece+'" '+(done?'checked':'')+'>已完成今天'+e(title)+'</label>':'')+'</article>';
}
function muse17Button(act,text,cls=''){return '<button type="button" data-tp="'+act+'"'+(cls?' class="'+cls+'"':'')+'>'+e(text)+'</button>';}
function muse17CountWeek(week,piece){
  const start=muse17Period+(week-1)*7;
  return Array.from({length:7},(_,i)=>start+i).filter(day=>muse17Store.days[day]?.[piece]).length;
}
function muse17DrawDaily(){
  const root=el('tp17Daily');if(!root)return;
  const w=muse17View||muse17Week(), weekly=muse17Weeks[w-1], type=muse17DayType(), today=w===muse17Week();
  const phase=w<=6?'打底':w<=12?'進題型':w<=16?'限時模考':'考前收尾';
  const weekInfo=(today?'本週 · 第 ':'第 ')+w+' 週 · '+muse17Dates(w)+' · '+phase;
  let focus='<div class="tp17-week-summary"><b>'+e(weekInfo)+'</b><span>'+e(weekly.title)+'</span>';
  if(w>=7&&w<=12)focus+='<small>本週至少 2 回聽力、2 回閱讀｜已完成：聽力 '+muse17CountWeek(w,'listen')+'/2，閱讀 '+muse17CountWeek(w,'read')+'/2。</small>';
  focus+='</div>';
  el('tp17WeekSummary').innerHTML=focus;
  const mock=weekly.mock
    ?'<div class="tp17-box"><b>本週 1 回正式限時模考 · '+e(weekly.mock)+'</b><p>聽力 40 分鐘＋閱讀 60 分鐘；不重播、不查字典。只有一小時就拆兩天：一天做聽力 40 分鐘，另一天做閱讀 60 分鐘。</p><p>'+muse17MockLinks(weekly.edition)+' · '+muse17Button('muse17-record','記分數')+'</p></div>':'';
  if(!today){
    root.innerHTML='<div class="tp17-box"><b>這週先看這些</b><p>文法：'+e(weekly.grammar)+'</p><p>聽力：'+e(weekly.listen)+'</p><p>閱讀：'+e(weekly.read)+'</p></div>'+mock;
    return;
  }
  if(type==='exam'||type==='past'){
    root.innerHTML='<div class="tp17-box"><b>'+(type==='exam'?'今天正式考試，不排新進度。':'4/11 考期已結束，課表可回看。')+'</b><p>'+muse17Link('https://www.topik.com.tw/about.html?cID=2','查看 LTTC 官方考試資訊')+'</p></div>';
    return;
  }
  if(type==='rest'||type==='closing'){
    const content=type==='rest'?'今天是第 7 天。用 60 分鐘複習這週的單字與錯題，不排新字。':'考前一週只複習錯題和不熟字，不排新進度。';
    root.innerHTML='<div class="tp17-box"><b>'+content+'</b><p>'+muse17Button('muse17-review','複習這週')+' '+muse17Button('prep-wrong','開原有錯題本')+'</p></div>'+mock;
    return;
  }
  const stats=muse17WordCount();
  const prepBase=(type==='baseline'||w===1)?'<div class="tp17-box"><b>開始前做一回基準卷</b><p>如果還沒有起步測驗，可以做第 83 屆的聽讀；已有起步分數就不用重做。</p><p>'+muse17MockLinks(83)+' · '+muse17Button('muse17-record','記分數')+'</p></div>':'';
  const checks=w===7||w===8?'<div class="tp17-box"><b>1 月底複測 · 目標 10/12</b><p>做一回 12 題的聽讀小測，用相近難度的題目對照起步成績。</p>'+muse17Button('muse17-check','做 12 題複測')+'</div>':
    w===12?'<div class="tp17-box"><b>2 月底 · 半回模考</b><p>挑一回未做的官方題，各做聽力、閱讀前半，分別計 20／30 分鐘。按這半回的配分等比例換算，目標約 110/200；只是練習參考，不和整回分數直接比較。</p>'+muse17MockLinks(null)+'</div>':'';
  const officialEdition=[83,91][Math.floor((w-1)/3)%2];
  root.innerHTML='<div class="tp17-daily">'+
    muse17TaskBox('單字',15,'20 個新字，只練看懂中文意思，不用拼寫。今天已通過 '+Math.min(stats,20)+'/20 字。',muse17Button('muse17-vocab','認 20 個新字','primary')+muse17Button('muse17-review','複習這週'),'')+
    muse17TaskBox('文法',20,'<b lang="ko">'+e(weekly.grammar)+'</b><br>'+e(weekly.exercise)+' 每天挑 1 個句型，寫 3 句。',muse17Button('grammar','TOPIK 文法')+muse17Button('muse17-user-grammar','我的文法'),'grammar')+
    muse17TaskBox('聽力',15,e(weekly.listen)+' 先看選項，再聽短對話。',muse17Button('muse17-listen','站內聽力')+muse17Link(muse17Past(officialEdition,'listen'),'官方聽力'),'listen')+
    muse17TaskBox('閱讀',10,e(weekly.read)+' 限時做 8～10 題，錯題回原文找依據。',muse17Button('muse17-read','站內閱讀')+muse17Link(muse17Past(officialEdition,'read'),'官方閱讀'),'read')+
    '</div>'+prepBase+checks+mock;
  root.querySelectorAll('[data-muse17-check]').forEach(box=>box.onchange=()=>{
    const key=box.dataset.muse17Check;
    if(!muse17Mark(key,box.checked)){box.checked=!box.checked;el('tp17Notice').textContent='目前無法儲存這筆進度。';return}
    const y=el('tpMask').querySelector('.tp-dialog').scrollTop;
    prepRefreshDashboard();muse17DrawDaily();el('tpMask').querySelector('.tp-dialog').scrollTop=y;
    root.querySelector('[data-muse17-check="'+key+'"]')?.focus({preventScroll:true});
  });
}
function muse17SelectWeek(week){
  muse17View=Math.max(1,Math.min(17,Number(week)||muse17Week()));
  el('tp17Week').value=String(muse17View);
  el('topik17Plan').querySelector('[data-tp="muse17-prev"]').disabled=muse17View===1;
  el('topik17Plan').querySelector('[data-tp="muse17-next"]').disabled=muse17View===17;
  el('topik17Plan').querySelector('[data-tp="muse17-today"]').hidden=muse17View===muse17Week();
  muse17DrawDaily();
}
function muse17Mount(){
  const track=el('tpPrepTrack1'), host=el('tpPrep2027');if(!track||!host)return;
  const level=prepLevel();
  let panel=el('topik17Plan');
  if(!panel){track.insertAdjacentHTML('afterend',muse17Markup);panel=el('topik17Plan');}
  track.hidden=true;panel.hidden=level!==1;
  const old=host.querySelectorAll(':scope > .tp-prep-details')[0];
  if(old)old.hidden=level===1;
  if(el('tpPrepWriterInfo'))el('tpPrepWriterInfo').hidden=level===1;
  if(level!==1)return;
  const choose=el('tp17Week');
  if(!choose.options.length){
    muse17Weeks.forEach((w,i)=>choose.add(new Option('第 '+(i+1)+' 週 · '+muse17Dates(i+1),String(i+1))));
    el('tp17Outline').replaceChildren(...muse17Weeks.map((week,i)=>{
      const li=document.createElement('li');
      li.textContent='第 '+(i+1)+' 週｜'+muse17Dates(i+1)+'：'+week.title+(week.mock?'，模考目標 '+week.mock:'');
      return li;
    }));
  }
  choose.onchange=()=>muse17SelectWeek(choose.value);
  el('tp17Sources').ontoggle=()=>{if(el('tp17Sources').open)muse17DrawBanks()};
  muse17SelectWeek(muse17View||muse17Week());
}
function muse17Review(){
  screen='muse17-review';
  const list=muse17WeeklyWords();
  const content=list.length?list.map(row=>'<details><summary>'+e(row.zh)+'</summary><p lang="ko">'+e(row.ko)+'</p><small>'+e(row.bank)+(row.wasWrong?' · 這週答錯過':'')+'</small></details>').join(''):'<p>這週還沒有這個課表的認字紀錄。可以先去錯題本，或用原來的單字練習本複習。</p>';
  el('tpBody').innerHTML='<div><button type="button" data-tp="home">← 回備考頁</button><h3>複習這週的單字與錯題</h3><p>先看中文回想韓文，想完再點開核對。只重練沒想起來的。</p><div class="tp17-review">'+content+'</div>'+muse17Button('prep-wrong','開錯題本')+'</div>';
  el('tpMask').querySelector('.tp-dialog').scrollTop=0;
}
function muse17Practice(section){
  if(state.attempt){
    el('tp17Notice').textContent='有一份未交卷的測驗，先繼續作答。';
    el('tpBody').querySelector('[data-tp="resume"]')?.focus();return;
  }
  const pool=DATA.questions.filter(question=>question.section===section);
  const n=10, offset=((muse17Day()-muse17Period+n)*7%pool.length+pool.length)%pool.length;
  start('muse17-'+section,Array.from({length:Math.min(n,pool.length)},(_,i)=>pool[(offset+i)%pool.length].id));
  if(el('tpNotice')?.textContent&&el('tp17Notice'))el('tp17Notice').textContent=el('tpNotice').textContent;
}
function muse17RecordAttempt(result){
  if(result.ids.length&&answerCount(result)===result.ids.length){
    const name=result.mode==='muse17-listen'?'listen':result.mode==='muse17-read'?'read':null;
    if(name)muse17Mark(name,true);
  }
}
const originalMuse17Bind=prepBindHome;
prepBindHome=function(){originalMuse17Bind();muse17Mount()};
const originalMuse17Action=prepRouteStart;
prepRouteStart=function(act,btn){
  if(act==='muse17-prev'||act==='muse17-next'||act==='muse17-today'){
    muse17SelectWeek(act==='muse17-today'?muse17Week():muse17View+(act==='muse17-prev'?-1:1));return true;
  }
  if(act==='muse17-listen'||act==='muse17-read'){muse17Practice(act.slice(7));return true}
  if(act==='muse17-review'){muse17Review();return true}
  if(act==='muse17-vocab'||act==='muse17-vocab-start'){muse17Vocab(act==='muse17-vocab-start');return true}
  if(act==='muse17-vocab-answer'){muse17VocabGrade(Number(btn.dataset.i));return true}
  if(act==='muse17-vocab-next'){muse17WordQuestion=null;muse17WordFeedback=null;muse17DrawVocab();return true}
  if(act==='muse17-check'){
    if(state.attempt){el('tp17Notice').textContent='先完成目前未交卷的測驗。';return true}
    const pick=section=>DATA.questions.filter(q=>q.section===section).filter((_,i)=>i%5===0).slice(0,6).map(q=>q.id);
    start('muse17-check',pick('listen').concat(pick('read')));return true;
  }
  if(act==='muse17-user-grammar'){if(prepCloseForFox())goPage('grammar');return true}
  if(act==='muse17-record'){
    const target=el('tpPrepScoreForm')?.closest('details');
    if(target){target.open=true;target.scrollIntoView({block:'start',behavior:'instant'});el('tpPrepEdition').focus({preventScroll:true});}return true;
  }
  return originalMuse17Action(act,btn);
};
const originalMuse17Launch=prepHomeLaunch;
prepHomeLaunch=function(act){
  if(prepLevel()===1){
    const type=muse17DayType(), review=['rest','light','closing'].includes(type), over=['exam','past'].includes(type);
    if(act==='plan'||act==='prep-listen'||act==='prep-read'||act==='prep-words'){
      muse17View=null;open();
      if(act==='prep-words'&&review)muse17Review();
      else if(act==='prep-words'&&!over)muse17Vocab();
      return;
    }
  }
  return originalMuse17Launch(act);
};
const originalMuse17Dashboard=prepRefreshDashboard;
prepRefreshDashboard=function(){
  originalMuse17Dashboard();
  if(prepLevel()!==1)return;
  const card=el('banaTopikToday');if(!card)return;
  const dayType=muse17DayType(), current=muse17Week(), on=['study','baseline'].includes(dayType);
  const flags=muse17Store.days[muse17Day()]||{};
  const words=card.querySelector('[data-prep-home="prep-words"]'),skill=card.querySelector('[data-prep-home="skill"]');
  if(!on){
    words.querySelector('b').textContent=dayType==='exam'?'應考資訊':dayType==='past'?'回看課表':'複習舊字';
    words.querySelector('small').textContent=dayType==='exam'?'4/11 正式考試':'不排新字';
    words.dataset.done='false';
  }else{
    const done=muse17WordCount();
    words.querySelector('b').textContent='認 20 個新字';
    words.querySelector('small').textContent=(done>=20?'✓ ':'')+Math.min(done,20)+'/20 字';
    words.dataset.done=String(done>=20);
  }
  skill.querySelector('b').textContent='聽力、閱讀';
  skill.querySelector('small').textContent=on?((flags.listen?1:0)+(flags.read?1:0))+'/2 科':'看今日安排';
  skill.dataset.done=String(on&&Boolean(flags.listen&&flags.read));
  const hint=dayType==='baseline'?'4/11 目標 · 12/12 開始 · 先測起點':dayType==='rest'?'第 '+current+' 週 · 第 7 天 · 複習 60 分鐘':dayType==='exam'?'今天應考 · TOPIK I 2 級':dayType==='past'?'4/11 場次已結束 · 課表可回看':dayType==='closing'||dayType==='light'?'第 '+current+' 週 · 考前收尾，不加新字':'第 '+current+' / 17 週 · 約 60 分鐘 · 每週 6 天';
  card.querySelector('.btp-hint').textContent=hint;
};
