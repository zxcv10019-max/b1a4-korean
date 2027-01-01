from pathlib import Path
import sys
def replace(s,a,b,n=1):
    assert s.count(a)==n, (s.count(a),a[:100])
    return s.replace(a,b)
def patch(s):
    # Match only the ordinary story flow. History/free practice remains unscored.
    s=replace(s,"  b.append(button('完成這個階段',()=>finish(v),'bws-btn primary'));return;","""  if(view===v&&storyContextOwner1240(v)&&getDialog().open){void finish(v);return;}
  b.append(tag('p','帳號或練習畫面尚未確認，原作答保留。'));return;""")
    s=replace(s,"async function finish(v){\n if(v.busy)return;","""// BANA_STORY_AUTO_COMPLETE_1248
function recallTodo1248(v){const batch=v.job.batch,phase=v.job.phase,todo=[];
 for(const w of batch.targets){const modes=batch.first>=Date.UTC(2027,0,1)/86400000?[]:w.track==='core'&&phase!=='D7'?['zh','ko']:w.track==='recognition'&&phase==='D2'?['zh','listen']:[];
  for(const mode of modes)if(!v.modeActions[w.id+'|'+mode])todo.push({w,mode});}
 return todo;
}
async function finish(v){
 if(v.busy||v.stage!=='practice'||view!==v||!storyContextOwner1240(v)||!getDialog().open)return;""")
    s=replace(s," const correct=correctQuestions(v);\n if(!shortItems1230(v).length||correct.some(x=>x===false))return;\n const d=v.demo?b.first+M.offsets[phase]:today();",""" const correct=correctQuestions(v),items=shortItems1230(v);
 const receipt=b.answered?.[phase];
 if(!items.length||correct.some(x=>x===false)||recallTodo1248(v).length||!receipt?.submitted||
    items.some(({q,i})=>receipt.responses?.[i]!==q.answer)||
    Object.keys(v.modeActions).some(k=>v.modeActions[k]===true&&receipt.practice?.[k]!==true)){frame('尚未確認完成','作答或練習尚未完整保存，原紀錄保留。');return;}
 // Reopening a saved phase must never shift its completion date or duplicate records.
 if(Number.isInteger(b.complete?.[phase])){v.job.batch=b;v.stage='done';show(v);refreshStoryProgress1248();return;}
 const d=v.demo?b.first+M.offsets[phase]:today();""")
    s=replace(s,"  const todo=[];\n  for(const w of batch.targets){\n    const modes=batch.first>=Date.UTC(2027,0,1)/86400000?[]:w.track==='core'&&phase!=='D7'?['zh','ko']:w.track==='recognition'&&phase==='D2'?['zh','listen']:[];\n    for(const mode of modes)if(!v.modeActions[w.id+'|'+mode])todo.push({w,mode});\n  }","  const todo=recallTodo1248(v);")
    s=replace(s," v.stage='done';show(v);\n if(!v.demo){\n   try{v.synced=await syncProgress(v.id,{push:true});}",""" v.job.batch=b;v.stage='done';show(v);
 if(!v.demo){
   refreshStoryProgress1248();
   try{v.synced=await syncProgress(v.id,{push:true});}""")
    s=replace(s,"   if(view===v&&v.stage==='done')show(v);\n }\n}\nasync function openAssessment","   if(view===v&&v.stage==='done')show(v);\n   refreshStoryProgress1248();\n }\n}\nasync function openAssessment")
    s=replace(s," b.append(tag('p',v.demo?'示範進度不計入你的單字紀錄。':(v.synced?'這個階段已同步。':'這個階段已存本機，等待同步。')+' 同日重答不會算成跨日掌握。'));",""" b.append(tag('p',v.demo?'示範進度不計入你的單字紀錄。':(v.synced?'✓ 這個階段已完成並同步。':'✓ 這個階段已完成，已存本機，等待同步。')+' 同日重答不會算成跨日掌握。'));
 if(items.length){
   const review=tag('details');
   review.append(tag('summary','查看訂正・'+correctQuestions(v).filter(Boolean).length+'/'+items.length+' 題正確'));
   if(!short)passages(review,v,{zh:true});
   items.forEach(({q,i},position)=>review.append(tag('p',(position+1)+'. '+q.choices[q.answer]+'。'+q.explanation)));
   b.append(review);
 }""")
    # Reveal full translation only if the learner requests it on first reading;
    # the sheet (including toggle) is hidden when practice begins.
    s=replace(s," const sheet=tag('section','','bws-story bsf-paper'),grammarSeen=new Set();\n for(const p of v.story.paragraphs){\n  const kr=renderReadableParagraph(p,v,v.job.batch.targets,marked,grammarSeen);\n  sheet.append(kr);if(zh)sheet.append(tag('p',p.zh,'bws-zh'));\n }\n idolPerch1231(body,sheet);",""" const sheet=tag('section','','bws-story bsf-paper'),grammarSeen=new Set();
 const reveal=marked&&!zh&&v.stage==='study'&&v.job?.phase==='D1',translations=[];
 if(reveal){
   let shown=false;
   const toggle=button('顯示中文',()=>{if(view!==v||v.stage!=='study'||!storyContextOwner1240(v))return;shown=!shown;
     toggle.textContent=shown?'隱藏中文':'顯示中文';toggle.setAttribute('aria-pressed',String(shown));
     for(const line of translations){line.hidden=!shown;line.style.display=shown?'':'none';}},'bws-btn');
   toggle.dataset.storyTranslation1248='1';toggle.setAttribute('aria-pressed','false');sheet.append(toggle);
 }
 for(const p of v.story.paragraphs){
  const kr=renderReadableParagraph(p,v,v.job.batch.targets,marked,grammarSeen);
  sheet.append(kr);
  if(zh||reveal){const line=tag('p',p.zh,'bws-zh');if(reveal){line.hidden=true;line.style.display='none';translations.push(line);}sheet.append(line);}
 }
 idolPerch1231(body,sheet);""")
    # Both directions for every original target; no new words, no change to scored receipts.
    s=replace(s," const items=[...vocabulary,...['block','particle','verb'].filter(k=>model[k]).map(k=>({kind:k,q:model[k]}))];"," const items=[...vocabulary.map(w=>({...w,mode:'zh'})),...vocabulary.map(w=>({...w,mode:'ko'})),...['block','particle','verb'].filter(k=>model[k]).map(k=>({kind:k,q:model[k]}))];")
    s=replace(s,"const type=item.kind==='word'?'單字默寫':item.kind==='verb'?'動詞默寫':names[item.kind];","const type=item.kind==='word'?(item.mode==='zh'?'默寫中文':'默寫韓文'):item.kind==='verb'?'動詞默寫':names[item.kind];")
    s=replace(s,"card.dataset.practiceType1245=item.kind;section.append(card);","card.dataset.practiceType1245=item.kind;if(item.kind==='word')card.dataset.wordDirection1248=item.mode;section.append(card);")
    # Status line and per-word indicators are projections of the same verified D1 receipt.
    # The separate word dictation / review grade arrays are untouched.
    marker="function storyStats1230(source,d=today()){"
    s=replace(s,marker,"""function passedStoryWords1248(source,d){
 const id=owner();if(!storyContextOwner1240({id})||!['daily','topik'].includes(source)||!Number.isInteger(d)||d<root.Bana2027Season.START)return new Set();
 const slot=load(id).batches[d]?.[source]||[];
 return new Set(slot.filter(b=>b.id.startsWith(d+':'+source+':locked:')&&Number.isInteger(b.complete?.D1)).flatMap(b=>b.targets.map(w=>M.lockedKey(w.ko,w.zh))));
}
function refreshStoryWord1248(row,cache){
 const [source,d,ko,zh]=JSON.parse(row.dataset.storyWord1248),key=source+'|'+d;
 if(!cache.has(key))cache.set(key,passedStoryWords1248(source,d));
 const passed=cache.get(key).has(M.lockedKey(ko,zh)),old=row.querySelector(':scope > [data-story-word-pass1248]');
 if(passed&&!old){const label=tag('span','故事已通過','bwp-redo');label.dataset.storyWordPass1248='1';row.append(label);}
 else if(!passed&&old)old.remove();
}
function watchStoryWord1248(row,source,date,ko,zh){
 const d=root.Bana2027Season.day(date);if(!row||!root.Bana2027Season.current(d))return;
 row.dataset.storyWord1248=JSON.stringify([source,d,ko,zh]);refreshStoryWord1248(row,new Map());
}
function refreshStoryProgress1248(){
 const cache=new Map();
 for(const row of document.querySelectorAll('[data-story-word1248]'))try{refreshStoryWord1248(row,cache);}catch{}
 for(const line of document.querySelectorAll('[data-story-season1248]')){
  const [source,d,total]=JSON.parse(line.dataset.storySeason1248),x=storyStats1230(source,d);
  line.textContent='故事已學過 '+x.learned+'/'+total+' 字｜待短考 '+x.short+' 組｜新學期已背起來 '+x.mastered+' 字';
 }
 for(const entry of document.querySelectorAll('[data-bana-story-entry]')){
  const source=entry.dataset.banaStoryEntry,d=today();if(!root.Bana2027Season.current(d))continue;
  const x=storyStats1230(source,d),p=entry.querySelector('p');if(p)p.textContent='今天完整故事 '+x.full+' 組・到期短考 '+x.short+' 組・已學過 '+x.learned+'/30 字';
 }
}
root.addEventListener('bana-story-calendar-refresh',refreshStoryProgress1248);
"""+marker)
    s=replace(s,"storyStats:storyStats1230,mount","storyStats:storyStats1230,watchStoryWord:watchStoryWord1248,mount")
    s=replace(s,"   if(!S.vocabularyWeekend(d)){const x=root.BanaIntegratedStories?.storyStats?.(track,S.day(d));if(x)host.append(node('p','故事已學過 '+x.learned+'/'+(p.new||0)+' 字｜待短考 '+x.short+' 組｜新學期已背起來 '+x.mastered+' 字','bwp-tag'));}","""   if(!S.vocabularyWeekend(d)){const x=root.BanaIntegratedStories?.storyStats?.(track,S.day(d));if(x){const line=node('p','故事已學過 '+x.learned+'/'+(p.new||0)+' 字｜待短考 '+x.short+' 組｜新學期已背起來 '+x.mastered+' 字','bwp-tag');line.dataset.storySeason1248=JSON.stringify([track,S.day(d),p.new||0]);host.append(line);}}""")
    s=replace(s,"        const kr = els('p', 'bwp-example', example);","        if(!bubbleView)window.BanaIntegratedStories?.watchStoryWord?.(row,'daily',bwpLessonDay(),ko,zh);\n        const kr = els('p', 'bwp-example', example);")
    s=replace(s,"  body.querySelector('.tp-fox-nav')?.append(tpWhBtn());","""  group.forEach((w,i)=>window.BanaIntegratedStories?.watchStoryWord?.(body.querySelectorAll('#tpFoxRows > li')[i],'topik',muse17WordDay,w.ko,w.zh));
  body.querySelector('.tp-fox-nav')?.append(tpWhBtn());""")
    # On desktop mini notebook, preserve its grid and add the same non-scoring indicator.
    a=s.index('function miniFoxDraw(focus)'); b=s.index('function miniRender(view)',a)
    segment=s[a:b];anchor="  const body=el('tpBody');"
    # register after the rows have been inserted, before attaching listeners.
    import re
    hit=re.search(r"\n  (?:for\(const b of body.querySelectorAll\('\[data-mini-fox-group\]'\)\)|body.querySelectorAll\('\[data-mini-fox-group\]'\))",segment)
    if hit:
        segment=segment[:hit.start()]+"\n  if(regular)group.forEach((w,i)=>window.BanaIntegratedStories?.watchStoryWord?.(body.querySelectorAll('#banaMiniFoxRows > li')[i],'topik',day,w.ko,w.zh));"+segment[hit.start():]
        s=s[:a]+segment+s[b:]
    # Keep badge in its own row for TOPIK grids; do not change previous fonts/sizing.
    end='</head>'
    assert s.count(end)==1
    s=s.replace(end,'<style id="bana-story-pass-1248">#tpFoxRows [data-story-word-pass1248],#banaMiniFoxRows [data-story-word-pass1248]{grid-column:1/-1;justify-self:start}</style>\n'+end)
    return s
for p in sys.argv[1:]:
    path=Path(p);s=path.read_text();path.write_text(patch(s))
