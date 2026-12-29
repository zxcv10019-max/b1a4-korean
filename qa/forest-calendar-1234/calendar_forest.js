// BANA_FOREST_CALENDAR_1234 — one calendar in the Forest, existing carry actions moved, not recreated.
function forestCalendarMonth1234(day,offset=0){
 const date=new Date(day*86400000),first=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+offset,1)),last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0));
 return {year:first.getUTCFullYear(),month:first.getUTCMonth()+1,first:Math.floor(first.getTime()/86400000),last:Math.floor(last.getTime()/86400000),pad:first.getUTCDay()};
}
function forestCalendarReview1234(day,today){
 if(day>today||!window.Bana2027Season.current(day)||!window.Bana2027Season.vocabularyWeekend(day)||!window.Bana2027UI.ready())return null;
 const tracks=['daily','topik'].map(x=>window.Bana2027UI.stats(x,day));
 if(tracks.some(x=>x.new!==0))return null; // The approved first Saturday exception is not changed.
 const passed=tracks.every(x=>x.review>0&&x.passed===x.review),started=tracks.some(x=>x.passed>0);
 return {status:passed?'passed':started?'growing':'unread',tracks};
}
const forestCalendarOwner1234=new WeakMap();
function forestCalendar1234(panel,p,oldScene=null){
 if(panel.id!=='banaCourseP1Home'||!p.active||!ready())return null;
 if(forestCalendarOwner1234.get(panel)!==owner()){forestCalendarOwner1234.set(panel,owner());delete panel.dataset.bfcOffset;delete panel.dataset.bfcSelected;}
 const sections=[...panel.querySelectorAll(':scope > [data-course-p1-carry]'),...oldScene?.querySelectorAll('.bfc-carry-host > [data-course-p1-carry]')||[]],byDay=new Map();
 for(const sec of sections)for(const li of sec.querySelectorAll('li[data-calendar-day]')){
  const d=Number(li.dataset.calendarDay);if(!Number.isInteger(d))continue;const arr=byDay.get(d)||[];arr.push(li);byDay.set(d,arr);
 }
 const box=node('section');box.className='bfc-calendar';box.setAttribute('aria-label','我的故事小日曆');
 const cap=node('header');cap.className='bfc-head';const title=node('div');title.append(node('h3','🌸 我的故事小日曆'),node('p','今天的小小努力，都是森林的養分 ♡'));const fox=node('span');fox.className='bfc-fox';fox.setAttribute('aria-hidden','true');cap.append(title,fox);box.append(cap);
 const monthbar=node('div');monthbar.className='bfc-monthbar';
 const prior=node('button','‹'),next=node('button','›'),monthLabel=node('strong');for(const b of [prior,next])b.type='button';prior.setAttribute('aria-label','上個月');next.setAttribute('aria-label','下個月');monthbar.append(prior,monthLabel,next);box.append(monthbar);
 const icon=kind=>{const s=node('span');s.className='bfc-icon bfc-'+kind;s.setAttribute('aria-hidden','true');return s;};
 const legend=node('div');legend.className='bfc-legend';
 for(const [kind,label] of [['passed','通過'],['growing','進行中'],['unread','未讀']]){const s=node('span');s.append(icon(kind),node('span',label));legend.append(s);}box.append(legend);
 const pending=node('div');pending.className='bfc-pending';box.append(pending);
 const grid=node('div');grid.className='bfc-grid';box.append(grid);
 const hint=node('p','♡ 點圓圈日期，開啟當天故事與待補任務。');hint.className='bfc-hint';box.append(hint);
 const detail=node('section');detail.className='bfc-detail';detail.hidden=true;box.append(detail);
 const carryHost=node('div');carryHost.className='bfc-carry-host';carryHost.hidden=true;detail.append(carryHost);
 for(const sec of sections){sec.hidden=true;carryHost.append(sec);}
 let offset=Math.max(-120,Math.min(0,Number(panel.dataset.bfcOffset)||0)),selected=Number(panel.dataset.bfcSelected)||null;
 const captured=owner();
 function valid(){return box.isConnected&&owner()===captured&&ready();}
 function choose(day){
  if(!valid()||day>p.day)return;
  selected=selected===day?null:day;panel.dataset.bfcSelected=String(selected||'');paint();
  if(selected!==null)detail.scrollIntoView({block:'nearest',behavior:'auto'});
 }
 function openPastReview(day,track){
  if(!valid())return;
  const host=detail.querySelector('.bfc-review-host');if(!host)return;
  void window.Bana2027UI.openReview(host,track,day);
 }
 function paint(){
  const m=forestCalendarMonth1234(p.day,offset),summary=window.BanaIntegratedStories?.calendarSummary?.(m.first,m.last)||{};
  monthLabel.textContent=m.year+' 年 '+m.month+' 月';next.disabled=offset>=0;prior.disabled=offset<=-120;
  pending.replaceChildren();
  if(byDay.size){const dates=[...byDay.keys()].sort((a,b)=>b-a),n=[...byDay.values()].reduce((a,x)=>a+x.length,0);const quick=node('button','有 '+dates.length+' 天待補・'+n+' 項 ›');quick.className='bfc-makeup-link';quick.type='button';quick.onclick=()=>{if(!valid())return;const current=dates.indexOf(selected),target=dates[(current+1)%dates.length],nowMonth=forestCalendarMonth1234(p.day),targetMonth=forestCalendarMonth1234(target);offset=(targetMonth.year-nowMonth.year)*12+targetMonth.month-nowMonth.month;panel.dataset.bfcOffset=String(offset);selected=target;panel.dataset.bfcSelected=String(target);paint();detail.scrollIntoView({block:'nearest',behavior:'auto'});};pending.append(quick);}
  grid.replaceChildren();
  for(const [i,x] of [...'日一二三四五六'].entries()){const h=node('span',x);h.className='bfc-weekday';h.dataset.weekend=i===0?'sun':i===6?'sat':'no';grid.append(h);}
  for(let i=0;i<m.pad;i++){const blank=node('span');blank.className='bfc-blank';grid.append(blank);}
  for(let day=m.first;day<=m.last;day++){
   const weekday=new Date(day*86400000).getUTCDay(),weekend=weekday===0?'sun':weekday===6?'sat':'no',review=forestCalendarReview1234(day,p.day),raw=summary[day];
   let status=review?.status||raw?.status||'unread';
   const carry=byDay.get(day)||[];
   if(day>p.day)status='unread';
   const b=node('button');b.type='button';b.className='bfc-date';b.dataset.day=String(day);b.dataset.weekend=weekend;b.dataset.state=status;b.disabled=day>p.day;
   b.setAttribute('aria-label',stamp(day)+'・'+(status==='passed'?'通過':status==='growing'?'進行中':'未讀')+(carry.length?'・待補 '+carry.length+' 項':''));
   b.setAttribute('aria-pressed',String(day===selected));if(day===p.day)b.setAttribute('aria-current','date');
   const circle=node('span');circle.className='bfc-circle';circle.append(node('b',String(new Date(day*86400000).getUTCDate())));if(status!=='unread')circle.append(icon(status));b.append(circle);
   if(weekend!=='no'){const badge=node('small',weekend==='sun'?'複習':day===window.Bana2027Season.START+1?'首週':'錯字');badge.className='bfc-weekend';b.append(badge);}
   if(carry.length){const dot=node('small',String(carry.length));dot.className='bfc-dot';dot.setAttribute('aria-label','待補 '+carry.length+' 項');circle.append(dot);}
   b.onclick=()=>choose(day);grid.append(b);
  }
  if(selected===null||selected<m.first||selected>m.last||selected>p.day){detail.hidden=true;return;}
  detail.hidden=false;
  for(const child of [...detail.children])if(child!==carryHost)child.remove();
  const header=node('header');header.className='bfc-detail-head';header.append(node('strong',stamp(selected)+'・學習與故事'));const close=node('button','收起');close.type='button';close.onclick=()=>{selected=null;delete panel.dataset.bfcSelected;paint();};header.append(close);detail.prepend(header);
  const date=selected,weekend=window.Bana2027Season.current(date)&&window.Bana2027Season.vocabularyWeekend(date),stats=summary[date],review=forestCalendarReview1234(date,p.day);
  const actions=node('div');actions.className='bfc-actions';const reviewHost=node('div');reviewHost.className='bfc-review-host';
  for(const [idx,track,label] of [[0,'daily','每日單字'],[1,'topik','TOPIK 單字']]){
   const count=stats?.[track];const b=node('button',label+'故事'+(count?.saved?'・'+count.saved+' 組':''));b.type='button';b.onclick=()=>{if(valid())window.BanaIntegratedStories?.calendarOpen?.(track,b,date);};actions.append(b);
   if(review?.tracks[idx]?.review>0){const x=review.tracks[idx],r=node('button',label+'複習 '+x.passed+'/'+x.review);r.type='button';r.onclick=()=>openPastReview(date,track);actions.append(r);}
   if(date===p.day&&!weekend&&!window.Bana2027Transition?.pause(date)&&!count?.complete){const r=node('button',label+'・接續今日故事');r.type='button';r.onclick=()=>{if(valid())window.BanaIntegratedStories?.open?.(track,r);};actions.append(r);}
   if(date<p.day&&!weekend&&(!count?.complete)){const r=node('button',label+'・補故事');r.type='button';r.onclick=()=>{if(valid())window.BanaIntegratedStories?.calendarMakeup?.(track,r,date);};actions.append(r);}
  }
  if(weekend)actions.append(node('small','週末不新增故事；歷史故事仍可重讀。'));
  detail.append(actions,reviewHost);
  let count=0;
  for(const sec of sections){let n=0;for(const li of sec.querySelectorAll('li[data-calendar-day]')){li.hidden=Number(li.dataset.calendarDay)!==date;if(!li.hidden)n++;}sec.hidden=!n;count+=n;}
  carryHost.hidden=!count;
  if(count)detail.append(carryHost);
  const note=node('p',count?'待補 '+count+' 項，沿用原本任務與作答。':stats?.status==='passed'?'當天已保存的故事通過紀錄已核對。':'目前沒有此日其他待補任務。');note.className='bfc-detail-note';detail.append(note);
 }
 prior.onclick=()=>{if(!valid())return;offset--;panel.dataset.bfcOffset=String(offset);selected=null;delete panel.dataset.bfcSelected;paint();};
 next.onclick=()=>{if(!valid()||offset===0)return;offset++;panel.dataset.bfcOffset=String(offset);selected=null;delete panel.dataset.bfcSelected;paint();};
 box.bfcRefresh=()=>{if(valid()&&!box.querySelector('.bfc-review-host .bwp-shell'))paint();};
 paint();return box;
}

window.addEventListener('bana-story-calendar-refresh',()=>{if(document.getElementById('banaStoryFlowDialog')?.open)return;document.querySelector('#forest.active .bfc-calendar')?.bfcRefresh?.();});
