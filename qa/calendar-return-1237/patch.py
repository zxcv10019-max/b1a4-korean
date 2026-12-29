from pathlib import Path
import sys
def patch(s):
 def rep(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:150],s.count(a))
  s=s.replace(a,b)
 # Only the calendar-origin navigation changes. Normal stories launched inside practice still close back to the original UI.
 rep("function frame(title,desc){","""// BANA_CALENDAR_WORD_RETURN_1237 — display the selected day's original assigned words, without preparing or saving a lesson.
function returnToWords1237(){
 const v=view;
 if(v?.calendarOwner===owner()&&Number.isInteger(v.calendarDay)&&v.calendarDay<=today()&&['daily','topik'].includes(v.source)){
  void openCalendarWords1237(v);return;
 }
 getDialog().close();
}
async function openCalendarWords1237(from){
 const id=owner(),d=from.calendarDay,source=from.source;
 if(from.calendarOwner!==id||!Number.isInteger(d)||d>today()||!['daily','topik'].includes(source)){getDialog().close();return;}
 const v={id,source,trigger:from.trigger,stage:'calendar-words',wordDay:d};view=v;
 const b=frame(iso(d)+'・'+sourceLabel(source),'正在讀取這一天的原單字清單…');
 const valid=()=>view===v&&owner()===id&&getDialog().open;
 const sameAccount=()=>id==='device'||(root.banaDailyMustCloud?.uid?.()===id&&localStorage.getItem('banaSyncOwner')===id);
 if(!sameAccount()){b.replaceChildren(tag('p','帳號資料尚未確認，不會顯示其他帳號的單字。'));return;}
 const labels={daily:'每日單字',bubble:'泡泡單字',topik:'TOPIK 單字',review:'當日複習'};
 const scopes=source==='daily'?['daily','bubble']:['topik'];
 let records=[];
 try{
  if(root.Bana2027Season?.current?.(d)){
   if(!root.Bana2027UI?.ready?.())throw Error('WORD_DATE_NOT_READY');
   const rows=root.Bana2027UI.cards(source,d)||[],review=root.Bana2027UI.reviewRows(source,d)||[];
   if(rows.length)records.push({scope:source,source,day:d,rows:rows.map(([ko,zh])=>({ko,zh}))});
   if(review.length)records.push({scope:'review',source,day:d,rows:review.map(([ko,zh])=>({ko,zh}))});
  }else{
   const api=source==='daily'?root.banaDailyWords:root.banaCourseP1Topik;
   if(!api?.storyAssignedDays)throw Error('WORD_DATE_SOURCE_UNAVAILABLE');
   let timeout;try{records=await Promise.race([Promise.resolve(api.storyAssignedDays(source==='daily'?iso(d):undefined)),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('WORD_DATE_READ_TIMEOUT')),10000);})]);}finally{clearTimeout(timeout);}
  }
 }catch{if(valid())b.replaceChildren(tag('p','這一天的原單字暫時無法讀回；不會跳到今天或重新派字。'));return;}
 if(!valid())return;
 if(!sameAccount()){getDialog().close();return;}
 b.replaceChildren();
 b.dataset.banaCalendarWordDate=String(d);b.dataset.banaCalendarWordSource=source;
 const exact=(Array.isArray(records)?records:[]).filter(r=>r?.day===d&&r.source===source);
 let any=false,conflict=false;
 for(const scope of [...scopes,'review']){
  const found=exact.filter(r=>r.scope===scope);
  const variants=new Map();
  for(const r of found){
   if(r.error){conflict=true;continue;}
   if(!Array.isArray(r.rows)||!r.rows.length)continue;
   const words=r.rows.map(w=>({ko:String(w?.ko||'').trim().normalize('NFC'),zh:String(w?.zh||'').trim().normalize('NFC')}));
   if(words.some(w=>!w.ko||!w.zh||w.zh==='中文資料尚未同步')){conflict=true;continue;}
   variants.set(JSON.stringify(words),words);
  }
  if(variants.size>1||found.some(r=>r.error)){conflict=true;continue;}
  const rows=variants.values().next().value;if(!rows)continue;any=true;
  const section=tag('section','','bsf-paper');section.dataset.banaDateWordScope=scope;
  section.append(tag('h3',labels[scope]+'・'+rows.length+' 字'));
  const list=tag('ol','','bana-date-word-list-1237');
  rows.forEach((w,i)=>{
   const li=tag('li'),kr=tag('b',w.ko,'bws-kr');kr.lang='ko';
   li.append(tag('small',String(i+1)),kr,tag('span',w.zh));list.append(li);
  });
  section.append(list);b.append(section);
 }
 if(!any)b.append(tag('p',conflict?'這一天的原字表尚未核對一致，原紀錄保留。':'這一天沒有可讀回的原單字清單；不會顯示其他日期的單字。'));
 else if(conflict)b.append(tag('p','另有尚未核對的字表未顯示，原紀錄保留。','bws-muted'));
 // Only explicit user action may resume a confirmed existing legacy deck, never create a new one from this read-only list.
 const canResume=any&&!conflict&&d<today()&&!root.Bana2027Season?.current?.(d)&&
  (source==='daily'?root.banaDailyWords?.courseP1Status?.(iso(d))?.assigned===true:exact.some(r=>r.scope==='topik'&&!r.error&&r.rows?.length)&&getRows(source,d).length>0);
 if(canResume)b.append(button('接續這天的單字練習',()=>{
  if(!valid()||!sameAccount())return;
  const dlg=getDialog();dlg.addEventListener('close',()=>{
   if(owner()!==id||!sameAccount())return;
   if(source==='daily'){root.banaTopik?.close?.(false);root.banaDailyWords?.courseP1Open?.(iso(d),{studyOnly:true});}
   else root.banaCourseP1Topik?.wordOpen?.(d);
  },{once:true});dlg.close();
 },'bws-btn primary'));
 b.append(tag('p','僅查看原清單，不變更已作答、分數或今日新字。','bws-muted'));
}
function frame(title,desc){""")
 rep("label+'・單字故事'","label+(view?.stage==='calendar-words'?'・單字練習':'・單字故事')")
 rep("header.append(copy,button('回單字練習',()=>dlg.close()));dlg.append(header);","header.append(copy,button(view?.stage==='calendar-words'?'回故事日曆':'回單字練習',returnToWords1237));dlg.append(header);")
 s=s.replace("button('回單字練習',()=>getDialog().close())","button('回單字練習',returnToWords1237)").replace("button('返回原單字練習',()=>getDialog().close())","button('返回原單字練習',returnToWords1237)")
 rep("function openStoryHistory(source,trigger,selectedDay=null,afterSync=false){\n const id=owner(),v={id,source,trigger,stage:'history'};","function openStoryHistory(source,trigger,selectedDay=null,afterSync=false,calendarReturn=false){\n const id=owner(),v={id,source,trigger,stage:'history',...(calendarReturn?{calendarOwner:id,calendarDay:selectedDay}:{})};")
 rep("openStoryHistory(source,trigger,Number(b.querySelector('select')?.value)||selectedDay,true);","openStoryHistory(source,trigger,Number(b.querySelector('select')?.value)||selectedDay,true,calendarReturn);")
 rep("const chosen=orderedHistory1232(rows.filter(r=>r.day===Number(select.value)));","if(calendarReturn)v.calendarDay=Number(select.value);\n  const chosen=orderedHistory1232(rows.filter(r=>r.day===Number(select.value)));")
 rep("v.stage='history-reading';v.glossary=null;","v.stage='history-reading';v.glossary=null;if(v.calendarOwner===v.id)v.calendarDay=row.day;")
 rep("button('返回歷史故事',()=>openStoryHistory(v.source,v.trigger,row.day)","button('返回歷史故事',()=>openStoryHistory(v.source,v.trigger,row.day,false,v.calendarOwner===v.id)")
 # Read just the selected legacy date; ordinary story bulk callers still get every historical date.
 rep("async storyAssignedDays(){\n      const uid=bwpUid(),cutoff=date(),data=load(),out=[];","async storyAssignedDays(selectedDay=null){\n      const uid=bwpUid(),cutoff=date(),data=load(),out=[];")
 rep("if(day===drelDay||!r?.ids?.length||day>cutoff)continue;","if(day===drelDay||!r?.ids?.length||day>cutoff||(selectedDay!==null&&day!==selectedDay))continue;")
 rep("const r=bubbleClean(raw);if(!r||day>cutoff)continue;","const r=bubbleClean(raw);if(!r||day>cutoff||(selectedDay!==null&&day!==selectedDay))continue;")
 rep("if(drelDay<=cutoff){","if(drelDay<=cutoff&&(selectedDay===null||selectedDay===drelDay)){")

 rep("if(rows.length){openStoryHistory(source,trigger,d,true);return;}","if(rows.length){openStoryHistory(source,trigger,d,true,true);return;}")
 rep("const v={id,source,trigger,stage:'calendar-empty'};view=v;","const v={id,source,trigger,stage:'calendar-empty',calendarOwner:id,calendarDay:d};view=v;")
 rep("const pending={id,source,trigger,stage:'calendar-makeup'};view=pending;","const pending={id,source,trigger,stage:'calendar-makeup',calendarOwner:id,calendarDay:d};view=pending;")
 rep("void openMakeup(source,trigger,d,r.rows,r.scope)","void openMakeup(source,trigger,d,r.rows,r.scope,true)")
 rep("function openMakeup(source,trigger,d,rows,scope){\n const id=makeupId(scope,d),pending={source,trigger,id,makeup:{date:d,rows,scope},stage:'loading',modeActions:{},busy:true};","function openMakeup(source,trigger,d,rows,scope,calendarReturn=false){\n const id=makeupId(scope,d),pending={source,trigger,id,makeup:{date:d,rows,scope},stage:'loading',modeActions:{},busy:true,...(calendarReturn?{calendarOwner:owner(),calendarDay:d}:{})};")
 rep("function open(source,trigger,preferred=null){\n const id=owner();const pending={source,trigger,id,stage:'loading',modeActions:{},busy:true};","function open(source,trigger,preferred=null,calendarDate=null){\n const id=owner();const pending={source,trigger,id,stage:'loading',modeActions:{},busy:true,...(Number.isInteger(calendarDate)?{calendarOwner:id,calendarDay:calendarDate}:{})};")
 rep("button('開始今日故事',()=>void open(source,trigger)","button('開始今日故事',()=>void open(source,trigger,null,d)")
 rep('</body>','''<style id="bana-calendar-word-return-1237">
#banaStoryFlowDialog .bana-date-word-list-1237{display:grid;grid-template-columns:minmax(0,1fr);gap:7px;padding:0;list-style:none;margin:8px 0}
#banaStoryFlowDialog .bana-date-word-list-1237>li{display:grid;grid-template-columns:26px minmax(0,1fr) minmax(0,1fr);align-items:center;gap:8px;padding:9px 8px;border:1px solid #dce5cc;border-radius:12px;background:#f8faef;min-width:0;overflow-wrap:anywhere}
#banaStoryFlowDialog .bana-date-word-list-1237 b{font-weight:600}
#banaStoryFlowDialog .bana-date-word-list-1237 small{color:#71875b}
@media(min-width:1024px){html.bana-wide-desktop #banaStoryFlowDialog .bana-date-word-list-1237,html.bana-tablet-wide #banaStoryFlowDialog .bana-date-word-list-1237{grid-template-columns:repeat(3,minmax(0,1fr))}}
</style></body>''')
 return s
for f in sys.argv[1:]:
 p=Path(f);p.write_text(patch(p.read_text()));print(f,'calendar return patch applied')
