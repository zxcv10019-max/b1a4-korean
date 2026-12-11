const museQuietGuide=[
  ['은/는 提出主題；이/가 標出主語，也常用來指出「是誰」。','저는 회사원이에요. 친구가 와요.','我是上班族。朋友來了。'],
  ['을/를 放在動作的受詞後。에 可標目的地，에서 常標動作發生的地方。','도서관에서 책을 읽어요.','我在圖書館看書。'],
  ['-았/었어요 是過去；-(으)ㄹ 거예요 常用於未來計畫。先看昨天、明天等提示詞。','어제는 쉬었어요. 내일은 일할 거예요.','昨天休息了。明天要工作。'],
  ['-고 싶어요 表示想做。-아/어서 可把原因和結果接在一起。','배가 고파서 밥을 먹어요.','因為肚子餓，所以吃飯。'],
  ['-지만 是「雖然⋯⋯但⋯⋯」；-(으)면 是「如果⋯⋯」。','비가 오면 집에 있어요.','如果下雨，就待在家。'],
  ['重看助詞。目的地用 에；做一個動作的地點常用 에서。','회사에 가요. 회사에서 일해요.','去公司。在公司工作。'],
  ['부터 是「從」，까지 是「到」，可夾住起訖時間。','아홉 시부터 여섯 시까지 일해요.','從九點工作到六點。'],
  ['-(으)로 可標方向或方式。搭車、往哪裡走，常會用到。','지하철로 가요.','搭地鐵去。'],
  ['-아/어 주세요 是拜託別人做一件事；보다 是比較的基準。','이것보다 작은 것을 보여 주세요.','請讓我看看比這個小的。'],
  ['-(으)ㄹ까요? 用來提議；-기로 했어요 表示已經決定。','내일 만날까요?','明天要不要見面？'],
  ['-기 전에 是「做之前」，-(으)ㄴ 후에 是「做之後」。','집에 가기 전에 장을 봐요.','回家前先去買菜。'],
  ['-고 連接動作，-지만 表示轉折，-아/어서 可表示原因。先判斷前後句的關係。','날씨는 춥지만 산책해요.','雖然天氣冷，還是去散步。'],
  ['複習表示能力的 -(으)ㄹ 수 있어요，及表示不能的 -(으)ㄹ 수 없어요。','여기에서 사진을 찍을 수 있어요.','這裡可以拍照。'],
  ['複習 -아/어야 해요：表示必須做一件事。','수업 전에 숙제를 해야 해요.','上課前要做作業。'],
  ['複習否定：안 表示不做，못 常表示做不到。','오늘은 시간이 없어서 못 가요.','今天沒時間，所以不能去。'],
  ['把時間、地點、受詞一起讀一遍，先看助詞，再找主要動詞。','오후에 카페에서 친구를 만나요.','下午在咖啡店和朋友見面。'],
  ['回看這週最常錯的助詞或語尾，不另外加入新的句型。','어제는 바빴지만 오늘은 괜찮아요.','昨天很忙，但今天還好。']
];
function museQuietStored(day=muse17Day()){
  const d=muse17Store.days[day]||{};
  return {read:Array.isArray(d.quietWords)?d.quietWords:[],grammar:d.quietGrammar===true};
}
function museQuietSave(changes){
  const day=muse17Day(),previous=muse17Store.days[day];
  muse17Store.days[day]={...previous,...changes};
  if(muse17Write())return true;
  if(previous)muse17Store.days[day]=previous;
  else delete muse17Store.days[day];
  return false;
}
function museQuietCount(){
  const read=new Set(museQuietStored().read),keys=muse17Store.wordDays?.[muse17Day()]?.keys||[];
  return keys.filter(key=>read.has(key)).length;
}
function museQuietRead(){
  if(prepLevel()!==1)return;
  const mode=muse17DayType(),ordinary=mode==='study'||mode==='baseline';
  if(ordinary&&!muse17Store.wordDays?.[muse17Day()])muse17Vocab();
  museQuietDraw();
  el('tpMask')?.querySelector('.tp-dialog')?.scrollTo({top:0,behavior:'instant'});
}
function museQuietDraw(focus){
  screen='muse17-quiet';
  const day=muse17Day(), week=muse17Week(), mode=muse17DayType(), regular=mode==='study'||mode==='baseline';
  const prefs=museQuietStored(day), pool=muse17WordPool(), today=muse17Store.wordDays?.[day];
  const words=regular?(today?.keys||[]).map(key=>pool.get(key)).filter(Boolean):muse17WeeklyWords().slice(0,20);
  const keys=words.map(w=>w.ko);
  const read=new Set(prefs.read);
  const num=keys.filter(k=>read.has(k)).length;
  const grammar=museQuietGuide[week-1], grammarTitle=muse17Weeks[week-1].grammar;
  const toggle=' <button type="button" id="tpQuietGrammar" aria-pressed="'+prefs.grammar+'">'+(prefs.grammar?'✓ 文法已讀':'標記文法已讀')+'</button>';
  const body=el('tpBody');
  body.innerHTML='<div class="tp-quiet-page"><nav><button type="button" data-tp="home">‹ 備考計畫</button></nav><header><small>TOPIK I · 第 '+week+' 週</small><h3>安靜讀</h3><p>只有單字和文法，不播放聲音。</p></header>'+
    '<section aria-labelledby="tpQuietWordsTitle"><div class="tp-quiet-head"><h4 id="tpQuietWordsTitle">'+(regular?'今天的單字':'本週舊字複習')+'</h4><span id="tpQuietProgress" role="status">已讀 '+num+'/'+(regular?muse17Goal:words.length)+'</span></div>'+
    (words.length?'<ul class="tp-quiet-words">'+words.map((row,i)=>'<li><b lang="ko">'+e(row.ko)+'</b><span>'+e(row.zh)+'</span><label><input type="checkbox" data-quiet-i="'+i+'" aria-label="已讀：'+e(row.ko)+'" '+(read.has(row.ko)?'checked':'')+'></label></li>').join('')+'</ul><button type="button" id="tpQuietAll">'+(num===words.length?'這批已讀完':'標記這批已讀')+'</button>':'<p>目前沒有可讀的單字。你可以到備考計畫勾選現有題庫。</p>')+'</section>'+
    '<section aria-labelledby="tpQuietGrammarTitle"><div class="tp-quiet-head"><h4 id="tpQuietGrammarTitle">本週文法</h4></div><b lang="ko">'+e(grammarTitle)+'</b><p>'+e(grammar[0])+'</p><p lang="ko">'+e(grammar[1])+'</p><p>'+e(grammar[2])+'</p>'+toggle+'</section>'+
    '<p id="tpQuietNotice" role="status"></p><p class="tp-note">已讀會列在每日 TOPIK；不會自動把默寫或認讀標成通過。</p></div>';
  function redraw(target){
    const dialog=el('tpMask')?.querySelector('.tp-dialog'), y=dialog?.scrollTop;
    prepRefreshDashboard();museQuietDraw(target);
    if(dialog)dialog.scrollTop=y;
  }
  body.querySelectorAll('[data-quiet-i]').forEach(checkbox=>checkbox.onchange=()=>{
    const i=Number(checkbox.dataset.quietI), key=keys[i];
    if(checkbox.checked)read.add(key);else read.delete(key);
    if(museQuietSave({quietWords:[...read]}))redraw('[data-quiet-i="'+i+'"]');
    else{checkbox.checked=!checkbox.checked;el('tpQuietNotice').textContent='目前無法儲存已讀進度。';}
  });
  const all=el('tpQuietAll');
  if(all){
    all.disabled=num===words.length;
    all.onclick=()=>{
      if(museQuietSave({quietWords:[...new Set([...read,...keys])]}))redraw('#tpQuietProgress');
      else el('tpQuietNotice').textContent='目前無法儲存已讀進度。';
    };
  }
  el('tpQuietGrammar').onclick=()=>{
    if(museQuietSave({quietGrammar:!prefs.grammar}))redraw('#tpQuietGrammar');
    else el('tpQuietNotice').textContent='目前無法儲存文法已讀進度。';
  };
  const next=focus?body.querySelector(focus):null;
  if(next?.id==='tpQuietProgress')next.tabIndex=-1;
  next?.focus({preventScroll:true});
}
const museQuietPrevRoute=prepRouteStart;
prepRouteStart=function(act,btn){
  if(act==='muse17-quiet'){museQuietRead();return true}
  return museQuietPrevRoute(act,btn);
};
const museQuietPrevHome=prepRefreshDashboard;
prepRefreshDashboard=function(){
  museQuietPrevHome();
  const card=el('banaTopikToday');
  if(!card)return;
  let b=el('banaTopikQuietLaunch'),stamp=el('banaTopikQuietProgress');
  if(!b){
    b=document.createElement('button');b.type='button';b.id='banaTopikQuietLaunch';b.textContent='安靜讀';
    b.title='只讀單字和文法，不播放聲音';
    b.onclick=()=>{prepHomeLaunch('plan');museQuietRead();};
    card.querySelector('.btp-plan').before(b);
    stamp=document.createElement('span');stamp.id='banaTopikQuietProgress';card.querySelector('.btp-hint').after(stamp);
  }
  const prefs=museQuietStored(), count=museQuietCount(),isI=prepLevel()===1;
  b.hidden=!isI;stamp.hidden=!isI||(!count&&!prefs.grammar);
  stamp.textContent=(count?'單字已讀 '+count+'/20':'')+(count&&prefs.grammar?' · ':'')+(prefs.grammar?'文法已讀':'');
};
