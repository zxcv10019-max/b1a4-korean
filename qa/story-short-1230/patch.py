from pathlib import Path
import sys
def patch(p):
 s=p.read_text()
 def swap(a,b):
  nonlocal s
  if s.count(a)!=1: raise SystemExit(f'{p}: expected unique anchor {a[:85]} got {s.count(a)}')
  s=s.replace(a,b,1)
 swap("D2:'第 2 天・換情境',D3:'第 3 天・短句填空',D7:'第 7 天・短文認讀'","D2:'第 2 天・認讀與聽音短考',D3:'第 3 天・短句填空',D7:'第 7 天・短句認讀短考'")
 swap("function correctQuestions(v){return v.story.questions.map((q,i)=>v.responses[i]===q.answer);}","""// BANA_STORY_SHORT_REVIEW_1230 — scheduled follow-ups are quizzes, not reading sessions.
function shortPhase1230(phase){return ['D2','D3','D7'].includes(phase);}
function shortItems1230(v){return v.story.questions.map((q,i)=>({q,i})).filter(({q})=>!shortPhase1230(v.job.phase)||(v.job.phase==='D3'?q.kind==='blank':q.kind==='context'));}
function correctQuestions(v){const active=new Set(shortItems1230(v).map(x=>x.i));return v.story.questions.map((q,i)=>active.has(i)?v.responses[i]===q.answer:null);}
function shortStory1230(story,phase){
 if(!shortPhase1230(phase))return story;
 const items=story.questions.filter(q=>phase==='D3'?q.kind==='blank':q.kind==='context');
 if(!items.length)throw Object.assign(Error('短考缺少可獨立作答的題目'),{code:'STORY_SHORT_QUIZ_EMPTY'});
 return {...story,title:'短考・'+({'D2':'認讀與聽音','D3':'短句填空','D7':'短句認讀'}[phase]),questions:items};
}""")
 swap("   if(!batch.demo){\n    const now=load(id),row=find(now,batch.id);","   story=shortStory1230(story,phase);\n   if(!batch.demo){\n    const now=load(id),row=find(now,batch.id);")
 swap(" frame(name(v.job.phase),'正在準備這一批原單字的故事，不會改動原字表。');"," frame(name(v.job.phase),shortPhase1230(v.job.phase)?'正在準備短考，不會改動原字表。':'正在準備這一批原單字的故事，不會改動原字表。');")
 swap(" const batch=v.job.batch,phase=v.job.phase;\n const b=frame(name(phase),v.demo?'六字流程示範，不記入進度。':'最多 6 個目標字・原字表與既有練習不變');",""" const batch=v.job.batch,phase=v.job.phase,short=shortPhase1230(phase);
 if(short&&v.stage==='study')v.stage='quiz';
 const items=shortItems1230(v);
 const b=frame(name(phase),v.demo?'六字流程示範，不記入進度。':short?'到期短考・不必重讀整篇故事；原字表與既有練習不變':'最多 6 個目標字・原字表與既有練習不變');""")
 swap(" if(v.stage==='study' || v.stage==='quiz'&&phase!=='D3')b.append(tag('h3',v.story.title));"," if(!short&&(v.stage==='study'||v.stage==='quiz'))b.append(tag('h3',v.story.title));")
 swap("  if(phase!=='D3')passages(b,v); // A cloze must not display the answers alongside it.\n  const qwrap=tag('section','','bsf-questions');\n  v.story.questions.forEach((q,i)=>{\n   const f=tag('fieldset');f.append(tag('legend',(i+1)+'. '+q.prompt));","""  if(!short)passages(b,v);
  const qwrap=tag('section','','bsf-questions');
  if(!items.length){b.append(tag('p','短考缺少可獨立作答的題目・STORY_SHORT_QUIZ_EMPTY，原進度保留。'));return;}
  items.forEach(({q,i},position)=>{
   const f=tag('fieldset');f.append(tag('legend',(position+1)+'. '+q.prompt));""")
 swap("b.append(qwrap,status,button('交卷後看中文',()=>{\n    if(v.story.questions.some((_,i)=>!Number.isInteger(v.responses?.[i]))){status.textContent='先答完全部題目，再看中文。';return;}","b.append(qwrap,status,button(short?'交卷看訂正':'交卷後看中文',()=>{\n    if(items.some(({i})=>!Number.isInteger(v.responses?.[i]))){status.textContent='先答完短考題目，再看訂正。';return;}")
 swap("    v.story.questions.forEach((q,i)=>{if(q.answer!==v.responses[i])errors['q:'+i]='mix';});","    items.forEach(({q,i})=>{if(q.answer!==v.responses[i])errors['q:'+i]='mix';});")
 swap("  passages(b,v,{zh:true});\n  const correct=correctQuestions(v), grade=tag('details');\n  grade.append(tag('summary','訂正・'+correct.filter(Boolean).length+'/'+correct.length+' 題正確'));\n  v.story.questions.forEach((q,i)=>grade.append(tag('p',(i+1)+'. '+(correct[i]?'✓ ':'混淆：')+q.choices[q.answer]+'。'+q.explanation)));b.append(grade);\n  if(correct.some(x=>!x)){","""  if(!short)passages(b,v,{zh:true});
  const correct=correctQuestions(v), grade=tag('details');
  grade.append(tag('summary','訂正・'+correct.filter(Boolean).length+'/'+items.length+' 題正確'));
  items.forEach(({q,i},position)=>grade.append(tag('p',(position+1)+'. '+(correct[i]?'✓ ':'混淆：')+q.choices[q.answer]+'。'+q.explanation)));b.append(grade);
  if(!items.length){b.append(tag('p','短考缺少題目，原進度保留。'));return;}
  if(correct.some(x=>x===false)){""")
 swap("      const keep={};correct.forEach((ok,i)=>{if(ok)keep[i]=v.responses[i];});","      const keep={...v.responses};correct.forEach((ok,i)=>{if(ok===false)delete keep[i];});")
 swap(" if(correct.some(x=>!x))return;\n const d=v.demo?"," if(!shortItems1230(v).length||correct.some(x=>x===false))return;\n const d=v.demo?")
 swap("  if(next)b.append(button('下一組故事',","  if(next)b.append(button(shortPhase1230(next.phase)?'下一組短考':'下一組故事',")
 # New scheduled short exams stored independently but not counted as new story readings.
 swap("function visibleStoryRows1227(rows){\n const key=","function visibleStoryRows1227(rows){\n rows=rows.filter(row=>!String(row.story?.title||'').startsWith('短考・'));\n const key=")
 swap("    const phases=new Set(['D1',...(scheduled<=d?[phase]:[])]);","    const phases=new Set(['D1']); // Bulk story generation must not create additional scheduled short exams.")
 swap(" for(const r of history){\n  const key=JSON.stringify([r.scope,r.day,r.phase||'review'"," for(const r of history){\n  if(String(r.story?.title||'').startsWith('短考・'))continue;\n  const key=JSON.stringify([r.scope,r.day,r.phase||'review'")
 swap(" section.append(tag('b','🌱 單字故事'),tag('p', jobs.length?'今天可做 '+jobs.length+' 組・同日答對不列入跨日掌握。':'使用這一頁原有單字安排故事與到期複習。'));"," section.append(tag('b','🌱 單字故事'),tag('p', jobs.length?'今天完整故事 '+jobs.filter(j=>j.phase==='D1').length+' 組・到期短考 '+jobs.filter(j=>shortPhase1230(j.phase)).length+' 組；同日答對不列入跨日掌握。':'使用原有單字安排第1天完整故事與第2、3、7天短考。'));")
 swap("section.append(button('接著讀單字故事',e=>void open(source,e.currentTarget)","section.append(button(jobs[0]&&shortPhase1230(jobs[0].phase)?'開始到期短考':'接著讀單字故事',e=>void open(source,e.currentTarget)")
 # 2027 calendar: weekend vocabulary only; retain the already-approved Jan 2 first-week deck.
 swap(" const wrongSaturday=d=>current(d)&&dow(day(d))===6&&day(d)!==START+1;"," const wrongSaturday=d=>current(d)&&dow(day(d))===6&&day(d)!==START+1;\n const vocabularyWeekend=d=>current(d)&&[0,6].includes(dow(day(d)));")
 swap("review,wrongSaturday,weekStart,weeklyWrong","review,wrongSaturday,vocabularyWeekend,weekStart,weeklyWrong")
 swap("   if(typeof root.BanaIntegratedStories?.mountReview==='function') root.BanaIntegratedStories.mountReview(host,track); else if(typeof root.BanaIntegratedStories?.openReviewPicker==='function') host.append(button('舊字故事回訪',e=>root.BanaIntegratedStories.openReviewPicker(track,e.currentTarget)));","   if(!S.vocabularyWeekend(d)){if(typeof root.BanaIntegratedStories?.mountReview==='function')root.BanaIntegratedStories.mountReview(host,track);else if(typeof root.BanaIntegratedStories?.openReviewPicker==='function')host.append(button('舊字故事回訪',e=>root.BanaIntegratedStories.openReviewPicker(track,e.currentTarget)));}")
 swap("     if(p.review)host.append(button('本回故事複習',e=>root.BanaIntegratedStories?.openSeasonReview(track,e.currentTarget,S.day(d),reviewRows(track,d))));","     // Weekly and cycle review are recognition only. Spaced story short quizzes have a separate weekday entry.")
 swap("function due(s,day,source){return Object.values(s.batches)","function due(s,day,source){if(day>=Date.UTC(2027,0,1)/86400000&&[0,6].includes(new Date(day*86400000).getUTCDay()))return [];return Object.values(s.batches)")
 swap("const activeLesson=d=>new Date(d*MS).getUTCDay()!==0;","const activeLesson=d=>new Date(d*MS).getUTCDay()!==0&&!root.Bana2027Season?.vocabularyWeekend?.(d);")
 swap("function prepare(source,d=today()){\n const id=owner(),s=load(id);scan(id,s,d);","function prepare(source,d=today()){\n const id=owner(),s=load(id);if(root.Bana2027Season?.vocabularyWeekend?.(d))return {id,state:s,jobs:[]};scan(id,s,d);")
 swap(" if(!host||d!==today()||host.querySelector(':scope > [data-bana-story-entry]'))return;"," if(!host||d!==today()||root.Bana2027Season?.vocabularyWeekend?.(d)||host.querySelector(':scope > [data-bana-story-entry]'))return;")
 swap("    if(!e.listen&&olDayRow(d,x))parts.push('listen');\n    if(!e.read)parts.push('read');\n    const g=topik.grammarStatus(x,e.lesson.grammar?.id);if(g&&!g.complete)parts.push('grammar');","    if(!window.Bana2027Season.vocabularyWeekend?.(x)){if(!e.listen&&olDayRow(d,x))parts.push('listen');\n    if(!e.read)parts.push('read');\n    const g=topik.grammarStatus(x,e.lesson.grammar?.id);if(g&&!g.complete)parts.push('grammar');}")
 swap("  const state=statuses(e);if(window.Bana2027Transition.pause(day))state.word=false;","  const vocabularyWeekend=season&&window.Bana2027Season.vocabularyWeekend?.(day);\n  if(vocabularyWeekend){e.available={word:true};e.pending=[];e.localDue=0;e.due=0;}\n  const state=statuses(e);if(window.Bana2027Transition.pause(day))state.word=false;")
 swap("return {day,e,carry,state,missing,review:reviewDay(day)&&!season,active:d.start!==null","return {day,e,carry:vocabularyWeekend?[]:carry,state,missing,vocabularyWeekend,review:reviewDay(day)&&!season,active:d.start!==null")
 swap("    blocked:carry.length>0||e.localDue>0||e.due>0||e.pending?.length>0};","    blocked:!vocabularyWeekend&&(carry.length>0||e.localDue>0||e.due>0||e.pending?.length>0)};")
 swap("  const coreDone=p.active&&!p.review&&!p.blocked&&!p.missing.length;","  const coreDone=p.active&&!p.vocabularyWeekend&&!p.review&&!p.blocked&&!p.missing.length;")
 swap("    if(reviewDay(date))continue;","    if(reviewDay(date)||window.Bana2027Season.vocabularyWeekend?.(date))continue;")
 swap("  if(!p.active||today&&p.review||!today&&!isCarry)return;","  if(!p.active||today&&p.review||!today&&!isCarry||p.vocabularyWeekend&&!['daily-word','daily-word-study','topik-word','topik-word-ko','topik-word-zh'].includes(task))return;")
 swap("  if(p.carry.length){\n    const carry=node('section');carry.dataset.courseP1Carry='1';","""  if(p.vocabularyWeekend){
    header.querySelector('p').textContent=stamp(p.day)+'・週末單字複習';
    const wrap=node('section');wrap.className='bsf-entry';wrap.dataset.season2027Weekend='1';
    const sun=window.Bana2027Season.dow(p.day)===0,firstSaturday=p.day===window.Bana2027Season.START+1;
    wrap.append(node('h4',sun?'🌿 週日認讀抽考':firstSaturday?'🌿 首週單字安排':'🌿 週六當週錯字'),node('p',sun?'兩軌各150字（首週各60），不派新字。':firstSaturday?'首週已確認的各30字安排保留。':'只複習當週錯字，不派新字。'));
    for(const [track,label] of [['daily','每日單字'],['topik','TOPIK 單字']]){
      const card=node('section');card.className='bsf-entry';card.append(node('h4',label));wrap.append(card);
      window.Bana2027UI.status(card,track,p.day);
      if(firstSaturday&&window.Bana2027UI.stats(track,p.day).new===30)card.append(btn('開始單字練習',track==='daily'?'daily-word-study':'topik-word',()=>launch(track==='daily'?'daily-word-study':'topik-word',p.day)));
    }
    panel.append(wrap,node('p','週末不安排故事、聽力、閱讀、文法或對話；到期短考順延至平日，原紀錄不變。'));
    return;
  }
  if(p.carry.length){
    const carry=node('section');carry.dataset.courseP1Carry='1';""")
 p.write_text(s)
for x in sys.argv[1:]:patch(Path(x))
