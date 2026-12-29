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
 p.write_text(s)
for x in sys.argv[1:]:patch(Path(x))
