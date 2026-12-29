from pathlib import Path
import sys
for f in sys.argv[1:]:
 p=Path(f);s=p.read_text()
 def swap(a,b):
  global s
  if s.count(a)!=1:raise SystemExit(f'{p}: anchor count {s.count(a)}: {a[:90]}')
  s=s.replace(a,b,1)
 swap("function renderReadableParagraph(p,v,targets,marked){","""// BANA_TEXTBOOK_STORY_GRAMMAR_1230 — resolve only explicit, mapped personal textbook notes.
const storyGrammarRules1230=[
 {family:'copula',title:/이에요.*예요|예요.*이에요|예요.*이예요/u,form:/(?:이에요|예요)(?=$|[\\s.!?。！？])/gu},
 {title:/입니다.*입니까|입니까.*입니다/u,form:/(?:입니다|입니까)(?=$|[\\s.!?。！？])/gu},
 {family:'contrast',title:/지만/u,form:/지만(?=$|[\\s,.!?。！？])/gu},
 {family:'future',title:/거예요|거에요/u,form:/[가-힣]+\\s+거예요(?=$|[\\s.!?。！？])/gu},
 {family:'ability',title:/수\\s*(?:있|없)/u,form:/[가-힣]+\\s+수\\s+(?:있|없)[가-힣]*(?=$|[\\s.!?。！？])/gu},
 {family:'past',title:/았.*었|었.*았/u,form:/(?:았어요|었어요|했어요|갔어요|왔어요|봤어요|았다고|었다고|했다고)(?=$|[\\s.!?。！？])/gu},
 {family:'polite-request',title:/으세요.*세요|세요.*으세요/u,form:/(?:으세요|세요)(?=$|[\\s.!?。！？])/gu},
 {title:/지\\s*마세요/u,form:/지\\s+마세요(?=$|[\\s.!?。！？])/gu},
 {title:/고\\s*싶/u,form:/고\\s+싶[가-힣]*(?=$|[\\s.!?。！？])/gu},
 {title:/고\\s*있/u,form:/고\\s+있[가-힣]*(?=$|[\\s.!?。！？])/gu},
 {title:/지\\s*않/u,form:/지\\s+않[가-힣]*(?=$|[\\s.!?。！？])/gu},
 {title:/아\\s*[/／·]\\s*어\\s*서|아서.*어서|어서.*아서/u,form:/(?:아서|어서|해서)(?=$|[\\s,.!?。！？])/gu},
 {title:/이\\s*[/／]\\s*가.*(?:있|없)/u,form:/[이가]\\s+(?:있습니다|없습니다|있어요|없어요)(?=$|[\\s.!?。！？])/gu},
 {title:/이\\s*[/／]\\s*가.*아닙니다/u,form:/[이가]\\s+아닙니다(?=$|[\\s.!?。！？])/gu},
 {title:/에서.*까지/u,form:/에서\\s+[가-힣]+까지(?=$|[\\s.!?。！？])/gu}
];
function storyGrammarIndex1230(){
 try{
  const index=root.banaCourseP0?.snapshot?.();if(!Array.isArray(index?.grammar))return [];
  const seen=new Set(),out=[];
  for(const g of index.grammar){
   if(g.sourceBook!=='大家的韓國語'||!Number.isInteger(g.sourceLesson)||g.sourceLesson<1||g.sourceLesson>13||!g.id||!g.title)continue;
   const detail=[g.raw?.meaning,g.raw?.rule,g.raw?.explanation,g.raw?.note,...(Array.isArray(g.raw?.notebookBlocks)?g.raw.notebookBlocks.map(b=>b.text):[])].filter(x=>typeof x==='string'&&/[\\u3400-\\u9fff]/u.test(x)).map(x=>x.trim()).filter(Boolean);
   if(!detail.length||seen.has(g.id))continue;seen.add(g.id);
   const family=String(g.groupId||'').startsWith('alias:')?g.groupId.slice(6):'';
   out.push({id:g.id,lesson:g.sourceLesson,title:g.title,explanation:[...new Set(detail)].join('\\n').slice(0,1400),rules:storyGrammarRules1230.filter(r=>r.family&&r.family===family||r.title.test(g.title))});
  }
  return out.sort((a,b)=>a.lesson-b.lesson||String(a.id).localeCompare(String(b.id)));
 }catch{return [];}
}
function grammarMarks1230(plain,index){
 const result=[];
 for(const g of index)for(const rule of g.rules)for(const m of plain.matchAll(new RegExp(rule.form.source,rule.form.flags))){
  if(!m[0]||result.some(x=>x.start<m.index+m[0].length&&x.end>m.index))continue;
  result.push({start:m.index,end:m.index+m[0].length,form:m[0],g});
 }
 return result.sort((a,b)=>a.start-b.start);
}
function grammarButton1230(v,m,caption){
 const control=button(caption,()=>{
  if(!['study','history-reading','remedial'].includes(v.stage))return;
  if(v.glossary){const a=v.glossary;root.BanaStoryAudio?.stopWithin?.(a.panel);a.panel.remove();a.control.setAttribute('aria-expanded','false');v.glossary=null;if(a.control===control)return;}
  const pane=tag('span','','bsf-grammar-explain');pane.setAttribute('role','group');
  pane.append(tag('strong','大家的韓國語・第 '+m.g.lesson+' 課｜'+m.g.title),tag('span',m.g.explanation));
  control.after(pane);control.setAttribute('aria-expanded','true');v.glossary={panel:pane,control};
 },'bsf-grammar-mark');
 const note=tag('small','第 '+m.g.lesson+' 課・'+m.g.title,'bsf-grammar-label');control.append(note);\n control.type='button';control.setAttribute('aria-expanded','false');control.setAttribute('aria-label',caption+'・第 '+m.g.lesson+' 課 '+m.g.title+'，看中文文法說明');control.title='第 '+m.g.lesson+' 課｜'+m.g.title;
 return control;
}
function grammarQuestion1230(story){
 if(!story||!Array.isArray(story.questions)||story.questions.length>=14||story.questions.some(q=>String(q.prompt).startsWith('主要文法｜')))return story;
 const index=storyGrammarIndex1230(),all=story.paragraphs.flatMap(p=>grammarMarks1230(p.plain||String(p.kr||'').replace(/\\{\\{\\d+\\|([^}]+)\\}\\}/gu,'$1'),index).map(m=>({m,p})));
 const main=all[0];if(!main)return story;
 const label=g=>'第 '+g.lesson+' 課｜'+g.title;
 const alternatives=[...new Set(index.filter(g=>g.id!==main.m.g.id&&g.title!==main.m.g.title&&!main.m.g.rules.some(r=>g.rules.includes(r))).map(label))].filter(x=>x!==label(main.m.g)).slice(0,3);
 if(alternatives.length<3)return story;
 const choices=[label(main.m.g),...alternatives];const answer=Array.from(main.m.form).reduce((n,x)=>n+x.codePointAt(0),0)%4;const correct=choices.shift();choices.splice(answer,0,correct);
 const plain=main.p.plain||String(main.p.kr||'').replace(/\\{\\{\\d+\\|([^}]+)\\}\\}/gu,'$1');
 return {...story,questions:[...story.questions,{kind:'comprehension',id:null,prompt:'主要文法｜'+plain+' 「'+main.m.form+'」對應哪個課本文法？',choices,answer,explanation:main.m.g.explanation.slice(0,500)}]};
}
function renderReadableParagraph(p,v,targets,marked){""")
 swap(" let at=0;for(const m of marks){kr.append(document.createTextNode(plain.slice(at,m.start)),glossaryButton(v,targets[m.id],m.form,'bsf-mark'));at=m.end;}\n kr.append(document.createTextNode(plain.slice(at)));return kr;",""" v.textbookGrammar1230??=storyGrammarIndex1230();
 const grammar=grammarMarks1230(plain,v.textbookGrammar1230);
 const events=marks.map(m=>({...m,word:true}));
 for(const m of grammar){
  // Keep the yellow word itself visible even if it overlaps the grammar expression.
  // A pink label at its end then identifies the exact verified grammatical span.
  const overlap=marks.filter(w=>w.start<m.end&&w.end>m.start);
  if(overlap.length)events.push({...m,start:Math.max(m.end,...overlap.map(w=>w.end)),end:Math.max(m.end,...overlap.map(w=>w.end)),badge:true});
  else events.push(m);
 }
 events.sort((a,b)=>a.start-b.start||Number(b.word)-Number(a.word));
 let at=0;for(const m of events){if(m.start<at)continue;kr.append(document.createTextNode(plain.slice(at,m.start)));
  if(m.word)kr.append(glossaryButton(v,targets[m.id],m.form,'bsf-mark'));
  else kr.append(grammarButton1230(v,m,m.badge?'文法・'+m.form:m.form));at=m.end;}
 kr.append(document.createTextNode(plain.slice(at)));return kr;""")
 swap("if(v.stage!=='study'&&v.stage!=='history-reading')return;","if(!['study','history-reading','remedial'].includes(v.stage))return;")
 swap("   story=shortStory1230(story,phase);","   story=phase==='D1'?grammarQuestion1230(story):shortStory1230(story,phase);")
 # Prefer the previously authored exact natural groups for scheduled day one only.
 swap("    if(targets.length>=1&&targets.length<=6&&['daily','topik','reading'].includes(batch.source)){","    if(phase==='D1'&&targets.length>=1&&targets.length<=6&&['daily','topik'].includes(batch.source)){try{story=authoredStory1228({scope:batch.source,source:batch.source,day:batch.first},batch.targets,targets,'D1',null,true,1);}catch{}}\n    if(story){}else if(targets.length>=1&&targets.length<=6&&['daily','topik','reading'].includes(batch.source)){")
 # Do not count new vocabulary as memorized until all staggered tests actually pass.
 swap(" return {dates,zh,listen,context,mastered:w.track==='core'?dates.length>=3:zh&&listen&&context};",""" if(w.first>=Date.UTC(2027,0,1)/86400000){
  const batches=Object.values(s.batches||{}).flatMap(slot=>Object.values(slot).flat()).filter(b=>!b.demo&&b.first===w.first&&b.targets?.some(t=>t.id===w.id&&t.source===w.source));
  const learned=batches.some(b=>Number.isInteger(b.complete?.D1));
  const mastered=batches.some(b=>{const x=b.complete||{};return ['D1','D2','D3','D7'].every((k,i,a)=>Number.isInteger(x[k])&&x[k]>=b.first+offsets[k]&&![0,6].includes(new Date(x[k]*86400000).getUTCDay())&&(!i||x[k]>x[a[i-1]]));});
  return {dates,zh,listen,context,learned,mastered};
 }
 return {dates,zh,listen,context,mastered:w.track==='core'?dates.length>=3:zh&&listen&&context};""")
 swap(" const b=frame(name(phase),v.demo?", " const b=frame(v.stage==='remedial'?'短考訂正・重讀原故事':name(phase),v.demo?")
 swap(" if(!short&&(v.stage==='study'||v.stage==='quiz'))b.append(tag('h3',v.story.title));",""" if(v.stage==='remedial'){
  const original=batch.stories?.D1;
  if(original){
   b.append(tag('p','先重讀原本的生活故事，確認錯字再回短考。'));
   const before=v.story;v.story=original;v.glossary=null;drawWords(b,v);passages(b,v,{marked:true});v.story=before;
   b.append(button('已重讀，回到短考',()=>{root.BanaStoryAudio?.stopWithin?.(getDialog());v.glossary=null;v.stage=v.remedialReturn||'quiz';show(v);},'bws-btn primary'));
  }else b.append(tag('p','原故事尚未讀回，保留作答與進度。'),button('回單字練習',()=>getDialog().close()));
  return;
 }
 if(!short&&(v.stage==='study'||v.stage==='quiz'))b.append(tag('h3',v.story.title));""")
 swap("b.append(button('只把這輪再試一次',()=>{","b.append(button(short?'重讀原故事，再考錯題':'只把這輪再試一次',()=>{")
 swap("v.responses=keep;remember(v,'submitted',false);remember(v,'responses',keep);v.stage='quiz';show(v);","v.responses=keep;remember(v,'submitted',false);remember(v,'responses',keep);v.stage=short?'remedial':'quiz';v.remedialReturn='quiz';show(v);")
 swap("status.textContent=errorNames[mode]+'：再試一次。參考答案：'+ans;status.className='bsf-feedback';field.select();return;","status.textContent=errorNames[mode]+'：再試一次。參考答案：'+ans;status.className='bsf-feedback';if(shortPhase1230(v.job.phase)){v.stage='remedial';v.remedialReturn='practice';show(v);return;}field.select();return;")
 swap("b.append(tag('p','這組跨日已掌握 '+mastered+'/'+batch.targets.length+' 字。'));","b.append(tag('p',(phase==='D1'?'故事通過，這組已學過 '+batch.targets.length+' 字。':'')+' 第 2、3、7 天通過才算背起來：'+mastered+'/'+batch.targets.length+' 字。'));")
 # Day 7 sees a short passage extract of at most 2 sentences, not the full story.
 swap("const f=tag('fieldset');f.append(tag('legend',(position+1)+'. '+q.prompt));","""const f=tag('fieldset');
   let prompt=q.prompt;
   if(phase==='D7'&&q.kind==='context'&&v.story.paragraphs.length>=3){
    const lines=v.story.paragraphs.map(p=>p.plain||String(p.kr||'').replace(/\\{\\{\\d+\\|([^}]+)\\}\\}/gu,'$1'));
    const n=lines.findIndex(x=>prompt.includes(x.replace(/[.!?。！？]$/u,'')));
    if(n>=0){const other=lines[n===0?1:n-1];if(other&&!prompt.includes(other))prompt=(n===0?lines[n]+' '+other:other+' '+lines[n])+'\\n'+prompt.slice(prompt.indexOf(lines[n].replace(/[.!?。！？]$/u,''))+lines[n].replace(/[.!?。！？]$/u,'').length).replace(/^[.!?。！？\\s]+/u,'');}
   }
   f.append(tag('legend',(position+1)+'. '+prompt));""")
 # Filter the new season precisely; do not let archived 2026 jobs re-enter the new year.
 swap("   prepare(source);\n   if(view!==pending)return;","   const prepared=prepare(source);\n   if(view!==pending)return;")
 swap("   const jobs=M.due(load(id),today(),source);","   const jobs=prepared.jobs;")
 # Keep day-1 independent from the old disabled progress write switch.
 swap("  if(!await canWriteStories())return;\n  if(id!=='device')await syncProgress(id,{push:pending(id)});","  const writing=await canWriteStories();\n  if(writing&&id!=='device')await syncProgress(id,{push:pending(id)});")
 swap("  const p=prepare(source,d),j=p.jobs[0];","  const p=prepare(source,d),j=p.jobs[0];\n  if(!writing)return;")
 # Independent old-story review: append a grammar question only to a new attempt; earlier scores immutable.
 swap(" if(!initial&&(storyTemplate1227(story)||"," if(!initial&&(storyTemplate1227(story)||")
 # append after validated story creation, before saving a new review attempt
 anchor="const attempt={"
 # actual declaration may differ; constrain within createReview
 idx=s.index('async function createReview(');stop=s.index('function ',idx+30)
 part=s[idx:stop]
 # existing review records tested byte-identical. Insert at the unique new attempt assignment.
 import re
 match=re.search(r'const (?:attempt|a|row|result)=\{[^\n]*story',part)
 if match:
  at=idx+match.start();s=s[:at]+"story=grammarQuestion1230(story);\n "+s[at:]
 # UI-only, no font changes, no global overrides.
 css="""<style id="bana-story-grammar-1230">
 #banaStoryFlowDialog button.bsf-mark{background:#fff2a8;color:inherit;border-color:#e5c75e;text-decoration:none}
 #banaStoryFlowDialog button.bsf-grammar-mark{display:inline;padding:0 2px;min-height:0;border:0;border-radius:4px;background:#fbe2ea;color:inherit;text-decoration:underline;text-decoration-color:#c56b88;text-decoration-thickness:2px;text-underline-offset:3px;font:inherit;cursor:pointer;white-space:normal}
 #banaStoryFlowDialog .bsf-grammar-label{font-size:.72em;margin-left:3px;color:#8d4c64;white-space:normal;text-decoration:none}\n #banaStoryFlowDialog .bsf-grammar-explain{display:block;background:#fff0f5;border:1px solid #da8da7;border-radius:10px;padding:8px 10px;margin:6px 0;color:#654254;white-space:pre-wrap;font:inherit}
 #banaStoryFlowDialog .bsf-grammar-explain strong,#banaStoryFlowDialog .bsf-grammar-explain span{display:block}
 </style>
 """
 swap('<meta name="bana-content-version" content="1229">','<meta name="bana-content-version" content="1229">\n'+css)
 # New learning plan: story comprehension and one grammar question count as learned.
 swap("  for(const w of batch.targets){\n    const modes=w.track==='core'&&phase!=='D7'?['zh','ko']:w.track==='recognition'&&phase==='D2'?['zh','listen']:[];","  for(const w of batch.targets){\n    const modes=batch.first>=Date.UTC(2027,0,1)/86400000?[]:w.track==='core'&&phase!=='D7'?['zh','ko']:w.track==='recognition'&&phase==='D2'?['zh','listen']:[];")
 swap("其餘至少一題故事理解與一題句子認讀；D7 每字各一認讀題。","其餘至少一題故事理解與一題句子認讀；D2 與 D7 每字各一認讀題，每題原句應可獨立理解。")
 # Preserve only the actual validated phase questions; reject incomplete future quizzes rather than fake passes.
 swap("   story=phase==='D1'?grammarQuestion1230(story):shortStory1230(story,phase);","""   if(phase==='D2'&&new Set(story.questions.filter(q=>q.kind==='context').map(q=>q.id)).size!==batch.targets.length&&!batch.demo){
    story=root.BanaOfflineLockedStory.generate({targets:storyTargets(batch),phase,previous:batch.stories.D1||batch.variants?.D1,choiceCount:4});
    if(new Set(story.questions.filter(q=>q.kind==='context').map(q=>q.id)).size!==batch.targets.length)throw Object.assign(Error('短考缺少目標字'),{code:'STORY_SHORT_QUIZ_COVERAGE'});
   }
   story=phase==='D1'?grammarQuestion1230(story):shortStory1230(story,phase);""")
 # Restore new-season completed phases from already-authorized story-library receipts; no existing schema or rule writes.
 swap("async function syncLibrary(id){","""function restoreLibrary1230(id,archive){
 if(!libraryOwner(id)||!root.Bana2027Season?.current(today())||!root.Bana2027UI?.ready?.())return {changed:false,conflicts:0};
 const s=load(id),start=root.Bana2027Season.START,phases=['D1','D2','D3','D7'],stable=x=>Array.isArray(x)?'['+x.map(stable).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}':JSON.stringify(x),same=(a,b)=>stable(a)===stable(b);
 const entries=Object.entries(archive?.stories||{}),receipts=Object.values(archive?.receipts||{});let changed=false,conflicts=0;
 const rowsKey=rows=>JSON.stringify((rows||[]).map(w=>[String(w.ko||w.term||'').normalize('NFC').trim(),String(w.zh||w.definition||'').normalize('NFC').trim()]));
 for(const phase of phases){
  for(const [key,r] of entries){
   if(r.kind!=='原始故事'||r.phase!==phase||!['daily','topik'].includes(r.scope)||!Number.isInteger(r.day)||r.day<start||r.day>today()||!r.batchId?.startsWith(r.day+':'+r.scope+':locked:'))continue;
   const valid=receipts.filter(x=>x.storyId===key&&Number.isInteger(x.completedDay)&&x.completedDay<=today()&&x.completedDay>=r.day+M.offsets[phase]&&!root.Bana2027Season.vocabularyWeekend(x.completedDay)&&Array.isArray(x.responses)&&x.responses.length===r.story.questions.length&&x.responses.every((a,i)=>a===r.story.questions[i].answer));
   if(!valid.length)continue;
   const variants=entries.filter(([,q])=>q.kind==='原始故事'&&q.batchId===r.batchId&&q.phase===phase&&rowsKey(q.rows)===rowsKey(r.rows));
   if(variants.length!==1){conflicts++;continue;}
   let b=find(s,r.batchId);
   if(!b){
    if(phase!=='D1')continue;
    const deck=root.Bana2027UI.cards(r.scope,r.day);
    if(deck?.length!==30)continue;
    const trial=structuredClone(s);try{M.registerLocked(trial,{day:r.day,source:r.scope,rows:deck.map(([ko,zh])=>({ko,zh})),frequency:root.banaCourseP1Topik?.storyFrequency?.()});}catch{continue;}
    const found=find(trial,r.batchId);if(!found||rowsKey(found.targets)!==rowsKey(r.rows)){conflicts++;continue;}
    s.batches[r.day]=trial.batches[r.day];b=find(s,r.batchId);changed=true;
   }
   if(b.first!==r.day||b.source!==r.scope||rowsKey(b.targets)!==rowsKey(r.rows)){conflicts++;continue;}
   if(b.complete?.[phase])continue;
   const before=phases[phases.indexOf(phase)-1],best=valid.sort((a,b)=>a.completedDay-b.completedDay)[0];
   if(before&&(!b.complete?.[before]||best.completedDay<=b.complete[before]))continue;
   if(b.answered?.[phase]&&Object.keys(b.answered[phase]).length||b.stories?.[phase]&&!same(b.stories[phase],r.story)){conflicts++;continue;}
   b.stories[phase]=structuredClone(r.story);
   b.answered[phase]={submitted:true,responses:Object.fromEntries(best.responses.map((x,i)=>[i,x])),practice:{...(best.practice||{})},errors:{...(best.errors||{})}};
   b.complete[phase]=best.completedDay;changed=true;
  }
 }
 if(changed&&libraryOwner(id)){if(!write(id,s))return {changed:false,conflicts:conflicts+1};}
 return {changed,conflicts};
}
async function syncLibrary(id){""")
 swap("   libraryCache={id,archive:result.archive};\n   const total=Object.keys(result.archive.stories).length,receipts=Object.keys(result.archive.receipts).length;","   libraryCache={id,archive:result.archive};\n   const restored=restoreLibrary1230(id,result.archive);\n   const total=Object.keys(result.archive.stories).length,receipts=Object.keys(result.archive.receipts).length;")
 swap("   showLibraryStatus(id,text);\n   return true;","   showLibraryStatus(id,text+(restored.conflicts?'・有 '+restored.conflicts+' 筆不同故事，原樣保留。':''));\n   return true;")
 # In the new season, register only the confirmed current deck and reconcile any cloud receipt
 # already read by the story library before selecting the next exercise.
 swap(" if(source==='topik'){M.reviewBatch(s,d,source);write(id,s);}\n return {id,state:s,jobs:M.due(s,d,source)"," if(source==='topik'){M.reviewBatch(s,d,source);write(id,s);}\n if(root.Bana2027Season.current(d)&&libraryCache?.id===id){restoreLibrary1230(id,libraryCache.archive);const current=load(id);return {id,state:current,jobs:M.due(current,d,source).filter(j=>j.batch.first>=root.Bana2027Season.START)};}\n return {id,state:s,jobs:M.due(s,d,source)")
 # Keep distinct submitted attempts before retry; previous scores remain unchanged.
 swap("    if(!remember(v,'responses',v.responses)||!remember(v,'errors',errors)||!remember(v,'submitted',true)){status.textContent='目前無法儲存，請重試。';return;}","""    if(!remember(v,'responses',v.responses)||!remember(v,'errors',errors)||!remember(v,'submitted',true)){status.textContent='目前無法儲存，請重試。';return;}
    if(!v.demo){const row=find(load(v.id),v.job.batch.id),entry=row?.answered?.[phase],responses=v.story.questions.map((_,i)=>v.responses[i]);
     if(entry&&responses.every(Number.isInteger)){const attempts=Array.isArray(entry.attempts)?entry.attempts.slice():[];if(!attempts.some(x=>JSON.stringify(x.responses)===JSON.stringify(responses)))attempts.push({responses,errors:{...errors}});if(!remember(v,'attempts',attempts)){status.textContent='本輪作答尚未完整保存，先保留原畫面。';return;}}
    }""")
 swap("     const answerReceipts=[];\n     if(answer?.submitted===true","     const answerReceipts=(Array.isArray(answer?.attempts)?answer.attempts:[]).filter(x=>Array.isArray(x.responses)&&x.responses.length===story.questions.length&&x.responses.every(Number.isInteger)).map(x=>({responses:x.responses,errors:x.errors||{}}));\n     if(answer?.submitted===true")
 # Keep the story plan visible by track; actual passed D1 and due short quizzes, never fake a completed practice.
 swap("function todayGate(d){","""function storyStats1230(source,d=today()){
 const id=owner(),s=load(id),slot=s.batches[d]?.[source]||[],current=slot.filter(b=>b.id.startsWith(d+':'+source+':locked:'));
 const assigned=current.reduce((n,b)=>n+b.targets.length,0);
 const learned=current.filter(b=>Number.isInteger(b.complete.D1)).reduce((n,b)=>n+b.targets.length,0);
 const mastered=Object.values(s.batches).flatMap(slot=>slot[source]||[]).filter(b=>b.first>=root.Bana2027Season.START&&b.targets.length&&M.status(s,b.targets[0]).mastered).reduce((n,b)=>n+b.targets.length,0);
 const due=M.due(s,d,source).filter(j=>j.batch.first>=root.Bana2027Season.START);
 return {assigned,learned,mastered,full:due.filter(j=>j.phase==='D1').length,short:due.filter(j=>shortPhase1230(j.phase)).length};
}
function todayGate(d){""")
 swap("root.BanaIntegratedStories=Object.freeze({mount,mountMakeup","root.BanaIntegratedStories=Object.freeze({storyStats:storyStats1230,mount,mountMakeup")
 swap("   line.dataset.season2027Track=track;host.append(line);","   line.dataset.season2027Track=track;host.append(line);\n   if(!S.vocabularyWeekend(d)){const x=root.BanaIntegratedStories?.storyStats?.(track,S.day(d));if(x)host.append(node('p','故事已學過 '+x.learned+'/'+(p.new||0)+' 字｜待短考 '+x.short+' 組｜新學期已背起來 '+x.mastered+' 字','bwp-tag'));}")
 swap("  const seasonDone=season&&ds.new!==null&&ts.new!==null&&(!ds.new||e.dw.done)&&(!ts.new||e.tw.done)&&ds.passed>=ds.review&&ts.passed>=ts.review;","""  const dailyStory=window.BanaIntegratedStories?.storyStats?.('daily',day),topikStory=window.BanaIntegratedStories?.storyStats?.('topik',day);
  const weekend=season&&window.Bana2027Season.vocabularyWeekend?.(day);
  const storyDone=(x,n,legacy)=>weekend?(!n||legacy):!!x&&(!n||x.learned===n)&&x.full===0&&x.short===0;
  const seasonDone=season&&ds.new!==null&&ts.new!==null&&storyDone(dailyStory,ds.new,e.dw.done)&&storyDone(topikStory,ts.new,e.tw.done)&&ds.passed>=ds.review&&ts.passed>=ts.review;""")
 swap("  if(!mainFlow||openedDay.has(k)||!host.isConnected||!host.getClientRects().length||getDialog().open)return;","""  const localSeason=root.Bana2027Season.current(d)&&root.Bana2027UI?.ready?.()&&!root.Bana2027Season.vocabularyWeekend?.(d);
  if(localSeason){const x=storyStats1230(source,d),line=section.querySelector('p');if(line)line.textContent='今天完整故事 '+x.full+' 組・到期短考 '+x.short+' 組・已學過 '+x.learned+'/30 字';}
  if((!mainFlow&&!localSeason)||openedDay.has(k)||!host.isConnected||!host.getClientRects().length||getDialog().open)return;
  if(localSeason&&!M.due(load(id),d,source).some(j=>j.batch.first>=root.Bana2027Season.START))return;""")
 swap("   const total=Object.keys(result.archive.stories).length,receipts=Object.keys(result.archive.receipts).length;","   const all=Object.values(result.archive.stories),shorts=all.filter(r=>String(r.story?.title||'').startsWith('短考・')).length,total=all.length-shorts,receipts=Object.keys(result.archive.receipts).length;")
 swap("?'雲端已核對：'+total+' 篇故事、'+receipts+' 筆作答。'","?'雲端已核對：'+total+' 篇故事、'+(shorts?shorts+' 組短考、':'')+receipts+' 筆作答。'")
 # Never let an obvious repeating mechanical dialogue be published as a new weekday story.
 swap("   if(phase==='D2'&&new Set(story.questions","   if(phase==='D1'&&batch.first>=Date.UTC(2027,0,1)/86400000&&storyTemplate1227(story))throw Object.assign(Error('這組缺少連貫生活情境，未以重複例句冒充故事。'),{code:'STORY_NATURAL_CONTEXT_REQUIRED'});\n   if(phase==='D2'&&new Set(story.questions")
 # At most five new full stories per track today. Older unfinished full stories remain available for catch-up, not today's new quota.
 swap("function storyStats1230(source,d=today()){","""function weekdayJobs1230(s,d,source){
 const jobs=M.due(s,d,source);
 return root.Bana2027Season.current(d)?jobs.filter(j=>j.batch.source===source&&j.batch.first>=root.Bana2027Season.START&&(j.phase!=='D1'||j.batch.first===d)):jobs;
}
function storyStats1230(source,d=today()){""")
 swap("return {id,state:current,jobs:M.due(current,d,source).filter(j=>j.batch.first>=root.Bana2027Season.START)};","return {id,state:current,jobs:weekdayJobs1230(current,d,source)};")
 swap("return {id,state:s,jobs:M.due(s,d,source).filter(j=>!root.Bana2027Season.current(d)||j.batch.first>=root.Bana2027Season.START)};","return {id,state:s,jobs:weekdayJobs1230(s,d,source)};")
 swap(" const next=M.due(load(v.id),today(),v.source)[0];"," const next=weekdayJobs1230(load(v.id),today(),v.source)[0];")
 swap(" const due=M.due(s,d,source).filter(j=>j.batch.first>=root.Bana2027Season.START);"," const due=weekdayJobs1230(s,d,source);")
 swap("const id=owner(), state=load(id), jobs=M.due(state,d,source);","const id=owner(), state=load(id), jobs=weekdayJobs1230(state,d,source);")
 swap("if(localSeason&&!M.due(load(id),d,source).some(j=>j.batch.first>=root.Bana2027Season.START))return;","if(localSeason&&!weekdayJobs1230(load(id),d,source).length)return;")
 swap("['daily-word-study','每日單字',p.e.dw.wordPassed||0,30],\n        ['topik-word','TOPIK 單字',p.e.tw.passed||0,30]","['daily-word-study','每日單字',window.Bana2027Season.current(p.day)?window.BanaIntegratedStories?.storyStats?.('daily',p.day)?.learned||0:p.e.dw.wordPassed||0,30],\n        ['topik-word','TOPIK 單字',window.Bana2027Season.current(p.day)?window.BanaIntegratedStories?.storyStats?.('topik',p.day)?.learned||0:p.e.tw.passed||0,30]")
 p.write_text(s)
