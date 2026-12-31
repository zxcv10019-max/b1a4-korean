from pathlib import Path
import sys,re
def revise(s):
 def once(old,new):
  nonlocal s
  if s.count(old)==1:
   s=s.replace(old,new,1)
   return
  pattern=r"\n".join(r"[ \t]*"+re.escape(line.lstrip(" \t")) if i or line.startswith((' ','\t')) else re.escape(line) for i,line in enumerate(old.split("\n")))
  matches=list(re.finditer(pattern,s))
  assert len(matches)==1,(old[:140],len(matches))
  m=matches[0];s=s[:m.start()]+new+s[m.end():]
 def span(a,b,new):
  nonlocal s
  assert s.count(a)==1 and s.count(b)==1,(a,b)
  i=s.index(a);j=s.index(b,i+1);s=s[:i]+new+s[j:]
 span("function mountReadingPractice1244(body,", " root.BanaStoryPractice1240=Object.freeze({mount,submitted,correction,mountHistoricalVerb1243,mountReadingPractice1244,verifiedModel1243,verbLabel1243});", r"""function mountReadingPractice1244(body,{story,targets,snapshot=null,guard=()=>true,stop=()=>{},onFinish=null}={}){
 if(!story||!guard())return null;
 const alive=()=>guard()&&body.isConnected;
 try{story=root.BanaSourceSpellingFix?.story?.(story,targets)??story;}catch{}
 const normalize=x=>String(x??'').normalize('NFC').trim().replace(/\s+/gu,' ');
 const vocabulary=(Array.isArray(targets)?targets:[]).map(w=>{
  const ko=normalize(w?.ko??w?.term??w?.[0]),zh=normalize(w?.zh??w?.definition??w?.[1]);
  if(!ko||!zh||zh==='中文資料尚未同步')return null;
  let term=ko;try{term=root.BanaSourceSpellingFix?.text?.(ko,[w])??ko;}catch{}
  return {kind:'word',term,zh,mode:w?.track==='recognition'?'zh':'ko'};
 }).filter(Boolean);
 let model;try{model=verifiedModel1243(story,targets,snapshot);}catch{model={reasons:{block:'STORY_SOURCE_UNAVAILABLE',particle:'STORY_SOURCE_UNAVAILABLE',verb:'STORY_SOURCE_UNAVAILABLE'}};}
 // A sentence from the actual saved story with its verified aligned Chinese
 // translation is an original source too. It never uses a LangTwo example.
 if(!model.block){
  for(const p of story.paragraphs||[]){
   const raw=String(p.kr||''),restored=raw.replace(/\{\{\d+\|([^{}\n]+)\}\}/gu,'$1'),plain=String(p.plain||restored).trim(),zh=String(p.zh||'').trim();
   if(raw&&p.plain&&restored!==p.plain||!zh||!/^[가-힣]+(?: [가-힣]+){2,15}[.!?。！？]$/u.test(plain))continue;
   if(!vocabulary.some(w=>plain.includes(w.term)))continue;
   model.block={words:plain.split(' '),zh,sentence:plain};break;
  }
 }
 const items=[...vocabulary,...['block','particle','verb'].filter(k=>model[k]).map(k=>({kind:k,q:model[k]}))];
 if(!items.length)return null;
 const section=$('section','bana-story-steps-1245');section.dataset.banaStorySteps1245='';
 const start=btn('下一步',()=>begin(),'bws-btn primary');start.dataset.banaPracticeStart1245='1';
 section.append(start);
 let index=0,started=false,done=false,hidden=[],current=null;
 const setHidden=()=>{
  hidden=[...body.children].filter(x=>x!==section).map(x=>[x,x.hidden,x.style.display,x.inert]);
  for(const [x] of hidden){x.hidden=true;x.style.display='none';x.inert=true;}
 };
 const restore=()=>{for(const [x,h,d,i] of hidden){if(x.isConnected){x.hidden=h;x.style.display=d;x.inert=i;}}hidden=[];section.classList.remove('active');};
 const scroll=()=>{try{section.scrollIntoView({block:'start',behavior:'instant'});}catch{}};
 function begin(){
  if(!alive()||started)return;started=true;try{stop();}catch{}setHidden();section.classList.add('active');render();
 }
 function donePage(){
  if(!alive())return;done=true;section.replaceChildren();
  const head=$('h3','','這篇練習完成！');section.append(head,$('p','bsc1240-note','單字默寫及可核實的故事句型已完成。不更新原本分數或掌握紀錄。'));
  for(const k of ['block','particle','verb'])if(!model[k])section.append($('p','bsc1240-note',names[k]+'：原句／題庫來源尚無法核實，未另外造題。'));
  section.append(btn('返回故事',()=>{if(!alive())return;restore();section.replaceChildren(start);start.disabled=false;index=0;started=false;done=false;},'bws-btn primary'));scroll();
 }
 function next(){
  if(!alive()||done||!current?.correct)return;
  if(index+1<items.length){index++;render();return;}
  if(typeof onFinish==='function'){done=true;restore();onFinish();return;}
  donePage();
 }
 function render(){
  if(!alive())return;
  const item=items[index],q=item.q;section.replaceChildren();
  const meta=$('div','bana-step-meta-1245');const type=item.kind==='word'?'單字默寫':item.kind==='verb'?'動詞默寫':names[item.kind];meta.append($('strong','',type),$('span','',(index+1)+' / '+items.length));
  const progress=$('progress','bana-step-progress-1245');progress.max=items.length;progress.value=index+1;progress.setAttribute('aria-label','故事練習進度');
  section.append(meta,progress);
  const art=root.BanaStoryPerchArt1240?.();if(art){const img=$('img','bana-step-dolls-1245');img.src=art;img.alt='白熊、白鴨、小狗';img.draggable=false;section.append(img);}
  const card=$('section','bana-step-card-1245');card.dataset.practiceType1245=item.kind;section.append(card);
  const status=$('p','bana-step-feedback-1245');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const action=btn('核對答案',()=>{},'bws-btn primary bana-step-action-1245');section.append(status,action);
  const st={correct:false,retry:false,check:null,reset:null};current=st;
  const live=()=>alive()&&!done&&current===st;
  const mark=(ok)=>{
   if(!live())return;
   st.correct=ok;st.retry=!ok;status.dataset.result=ok?'correct':'incorrect';status.textContent=ok?'✓ 正確':'再試一次';action.textContent=ok?(index===items.length-1&&typeof onFinish!=='function'?'完成練習':'下一步'):'再試一次';action.disabled=false;
  };
  const reset=()=>{st.retry=false;st.correct=false;delete status.dataset.result;status.textContent='';action.textContent='核對答案';st.reset?.();};
  action.addEventListener('click',()=>{if(!live())return;if(st.correct)next();else if(st.retry)reset();else st.check?.();});
  if(item.kind==='word'||item.kind==='verb'){
   const isWord=item.kind==='word',toChinese=isWord&&item.mode==='zh';card.append($('h3','',isWord?(toChinese?'寫出中文意思':'寫出韓文單字'):'寫出正確的韓文變化'));
   const prompt=isWord?(toChinese?item.term:item.zh):(q.meaning+'｜'+q.tense);
   const promptNode=$('p','bana-step-prompt-1245',prompt);if(toChinese)promptNode.lang='ko';card.append(promptNode);
   const input=$('input','bsc1240-input');input.type='text';input.lang=toChinese?'zh-Hant':'ko';input.placeholder=toChinese?'輸入中文':'輸入韓文';input.autocomplete='off';input.spellcheck=false;input.maxLength=120;input.setAttribute('aria-label',isWord?'故事單字默寫':'故事動詞默寫');card.append(input);
   action.disabled=true;
   input.addEventListener('input',()=>{if(!live()||st.correct)return;if(st.retry){st.retry=false;delete status.dataset.result;status.textContent='';action.textContent='核對答案';}action.disabled=!normalize(input.value);});
   input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&!action.disabled){e.preventDefault();action.click();}});
   st.check=()=>{const x=normalize(input.value);if(!x)return;let correct=false;
    if(isWord){if(toChinese){try{const v=root.banaChineseMeaning?.compare?.(x,item.zh);correct=typeof v==='boolean'?v:[item.zh,...item.zh.split(/[；、;\/]/u)].map(normalize).includes(x);}catch{correct=x===item.zh;}}else correct=normalize(item.term).replace(/\s/gu,'')===x.replace(/\s/gu,'');}
    else correct=M.checkVerb(q,x);if(correct)input.readOnly=true;mark(correct);};
   st.reset=()=>{input.value='';input.readOnly=false;input.focus({preventScroll:true});action.disabled=true;};
  }else if(item.kind==='block'){
   card.append($('h3','','拼出這句韓文'),$('p','bana-step-prompt-1245',q.zh),$('p','bsc1240-note','依順序點詞塊，錯誤詞塊不會放進答案區。'));
   const slots=$('div','bana-step-slots-1245'),bank=$('div','bana-step-bank-1245');slots.setAttribute('aria-label','積木造句作答區');bank.setAttribute('aria-label','韓文詞塊');card.append(slots,bank);
   let placed=[];const order=q.words.map((_,i)=>i).reverse();
   // Deterministic scramble, not original sentence order.
   const shift=Array.from(q.sentence||q.words.join('')).reduce((a,c)=>a+c.codePointAt(0),0)%order.length;
   const shuffled=order.slice(shift).concat(order.slice(0,shift));
   if(shuffled.every((n,i)=>n===i))shuffled.reverse();
   function paint(){
    slots.replaceChildren();bank.replaceChildren();
    for(let i=0;i<q.words.length;i++){const slot=$('span','bana-step-slot-1245',placed[i]===undefined?'　':q.words[placed[i]]);slot.dataset.slot=String(i);slot.setAttribute('aria-label','第 '+(i+1)+' 格');slot.classList.toggle('filled',placed[i]!==undefined);slot.lang='ko';slots.append(slot);}
    for(const id of shuffled){const tile=btn(q.words[id],()=>{if(!live()||st.correct||placed.includes(id))return;
      if(q.words[id]!==q.words[placed.length]){tile.dataset.wrong='1';status.dataset.result='incorrect';status.textContent='再試一次';setTimeout(()=>{if(tile.isConnected)delete tile.dataset.wrong;},550);return;}
      placed.push(id);delete status.dataset.result;status.textContent='';paint();if(placed.length===q.words.length)mark(M.checkBlock(q,placed.map(i=>q.words[i])));
     },'bana-step-tile-1245');tile.lang='ko';tile.dataset.tile=String(id);tile.disabled=placed.includes(id)||st.correct;bank.append(tile);}
   }
   paint();action.disabled=true;action.textContent='下一步';st.reset=()=>{placed=[];paint();action.disabled=true;action.textContent='下一步';};
  }else if(item.kind==='particle'){
   card.append($('h3','','選出合適的助詞'),$('p','bana-step-prompt-1245',q.zh||'選擇與句意相符的助詞。'));
   const line=$('p','bsc1240-ko');line.lang='ko';line.append(document.createTextNode(q.before||''),$('span','bsc1240-blank','＿＿'),document.createTextNode(q.after||''));card.append(line);
   const opts=$('div','bana-step-options-1245');let picked=null;for(const [i,c] of q.choices.entries()){
    const option=btn(c,()=>{if(!live()||st.correct)return;picked=i;for(const o of opts.children)o.setAttribute('aria-pressed',String(o===option));delete status.dataset.result;status.textContent='';st.retry=false;action.textContent='核對答案';action.disabled=false;},'bana-step-option-1245');option.lang='ko';option.dataset.choice=String(i);option.setAttribute('aria-pressed','false');opts.append(option);
   }card.append(opts);action.disabled=true;
   st.check=()=>{if(picked===null)return;const ok=M.checkParticle(q,picked);if(ok)for(const o of opts.children)o.disabled=true;mark(ok);};
   st.reset=()=>{picked=null;for(const o of opts.children)o.setAttribute('aria-pressed','false');action.disabled=true;};
  }
  scroll();
 }
 return section;
}
""")
 # Remove the duplicate old all-at-once context pane from story score routes only.
 span("function storyContextMount1240(b,v,story,targets,phase){","function storyContextCorrection1240(b,v){", "function storyContextMount1240(b,v,story,targets,phase){return null;}\n")
 once(" function storyContextReading1244(b,v,story,targets){"," function storyContextReading1244(b,v,story,targets,onFinish=null){")
 once("  if(!guard())return;\n  let snapshot=null;try{if(!v.demo&&root.banaDailyMustCloud?.uid?.()&&guard())snapshot=root.banaCourseP0?.snapshot?.()||null;}catch{}\n  try{const exercise=root.BanaStoryPractice1240?.mountReadingPractice1244?.(b,{story,targets,snapshot,guard,stop:()=>root.BanaStoryAudio?.stopWithin?.(getDialog())});if(exercise)b.append(exercise);}catch{}","  if(!guard())return false;\n  let snapshot=null;try{if(!v.demo&&root.banaDailyMustCloud?.uid?.()&&guard())snapshot=root.banaCourseP0?.snapshot?.()||null;}catch{}\n  try{const exercise=root.BanaStoryPractice1240?.mountReadingPractice1244?.(b,{story,targets,snapshot,guard,onFinish,stop:()=>root.BanaStoryAudio?.stopWithin?.(getDialog())});if(exercise){b.append(exercise);return true;}}catch{}return false;")
 once("function show(v){\n const batch=v.job.batch,phase=v.job.phase,short=shortPhase1230(phase);",r"""// BANA_STORY_SEQUENTIAL_1245 — one current question, original receipt submission.
function storyScorePages1245(b,v,qwrap,items,submit){
 if(!items.length||!submit)return;
 const fields=[...qwrap.querySelectorAll(':scope > fieldset')];if(fields.length!==items.length)return;
 const guard=()=>view===v&&storyContextOwner1240(v)&&qwrap.isConnected;
 qwrap.dataset.banaScoredPages1245='1';
 const meta=tag('div','','bana-step-meta-1245'),counter=tag('span');meta.append(tag('strong','故事原本作答'),counter);
 const progress=tag('progress','','bana-step-progress-1245');progress.max=items.length;progress.setAttribute('aria-label','故事原本題目進度');
 const feedback=tag('p','','bana-step-feedback-1245');feedback.setAttribute('role','status');
 let pos=0,picked=false,wrong=false;
 const nav=button('下一步',()=>{if(!guard())return;if(wrong){wrong=false;feedback.textContent='';delete feedback.dataset.result;nav.textContent='下一步';nav.disabled=true;for(const ctl of fields[pos].querySelectorAll('input'))ctl.checked=false;return;}if(!picked)return;if(pos===items.length-1){submit.click();return;}pos++;render();},'bws-btn primary bana-step-action-1245');
 qwrap.prepend(meta,progress);qwrap.append(feedback,nav);submit.hidden=true;submit.style.display='none';submit.tabIndex=-1;
 function render(){
  if(!guard())return;
  fields.forEach((f,i)=>{f.hidden=i!==pos;f.style.display=i===pos?'':'none';f.inert=i!==pos;});
  counter.textContent=(pos+1)+' / '+items.length;progress.value=pos+1;
  const {q,i}=items[pos];picked=v.responses?.[i]===q.answer;wrong=false;delete feedback.dataset.result;feedback.textContent=picked?'✓ 正確':'';
  for(const ctl of fields[pos].querySelectorAll('input')){ctl.checked=picked&&Number(ctl.dataset.originalOption1245)===q.answer;ctl.disabled=picked;}
  nav.disabled=!picked;nav.textContent=pos===items.length-1?'交卷':'下一步';
  qwrap.scrollIntoView({block:'start'});
 }
 fields.forEach((f,n)=>[...f.querySelectorAll('input')].forEach((ctl,j)=>{
  ctl.dataset.originalOption1245=String(j);ctl.addEventListener('change',()=>{
   if(!guard()||n!==pos||picked)return;
   const {q,i}=items[pos];picked=j===q.answer;wrong=!picked;
   if(wrong){delete v.responses[i];v.errors??={};v.errors['q:'+i]='mix';feedback.textContent='再試一次';feedback.dataset.result='incorrect';nav.textContent='再試一次';}
   else{v.responses[i]=j;feedback.textContent='✓ 正確';feedback.dataset.result='correct';for(const n of fields[pos].querySelectorAll('input'))n.disabled=true;nav.textContent=pos===items.length-1?'交卷':'下一步';}
   nav.disabled=false;
  });
 }));
 render();
}

function show(v){
 const batch=v.job.batch,phase=v.job.phase,short=shortPhase1230(phase);""")
 once("const before=v.story;v.story=original;v.glossary=null;drawWords(b,v);passages(b,v,{marked:true});v.story=before;storyContextReading1244(b,v,original,batch.targets);\n   b.append(button('已重讀，回到短考',()=>{root.BanaStoryAudio?.stopWithin?.(getDialog());v.glossary=null;v.stage=v.remedialReturn||'quiz';show(v);},'bws-btn primary'));","const before=v.story;v.story=original;v.glossary=null;drawWords(b,v);passages(b,v,{marked:true});v.story=before;\n   const next=()=>{root.BanaStoryAudio?.stopWithin?.(getDialog());v.glossary=null;v.stage=v.remedialReturn||'quiz';show(v);};\n   if(!storyContextReading1244(b,v,original,batch.targets,next))b.append(button('下一步',next,'bws-btn primary'));")
 once("drawWords(b,v);passages(b,v,{marked:true});storyContextReading1244(b,v,v.story,batch.targets);\n   if(!v.demo)b.append(tag('p',idolTeaser1231(batch,v.story),'idol-cliff-1231'));\n  b.append(button(v.demo?'取消高亮，開始作答':'作答解鎖下一集',()=>{root.BanaStoryAudio?.stopWithin?.(getDialog());v.glossary=null;v.stage='quiz';show(v);},'bws-btn primary'));return;","drawWords(b,v);passages(b,v,{marked:true});\n   if(!v.demo)b.append(tag('p',idolTeaser1231(batch,v.story),'idol-cliff-1231'));\n   const next=()=>{root.BanaStoryAudio?.stopWithin?.(getDialog());v.glossary=null;v.stage='quiz';show(v);};\n   if(!storyContextReading1244(b,v,v.story,batch.targets,next))b.append(button('下一步',next,'bws-btn primary'));return;")
 once("if(v.stage==='quiz'){\n  if(!short)passages(b,v);\n  const qwrap=tag('section','','bsf-questions');","if(v.stage==='quiz'){\n  const qwrap=tag('section','','bsf-questions');")
 once("const status=tag('p');status.setAttribute('role','status');if(short&&typeof idolPerch1231==='function')idolPerch1231(b,qwrap);else b.append(qwrap);","const status=tag('p');status.setAttribute('role','status');if(typeof idolPerch1231==='function')idolPerch1231(b,qwrap);else b.append(qwrap);")
 once("  },'bws-btn primary'));return;\n }\n if(v.stage==='practice'){","  },'bws-btn primary'));if(!short)storyScorePages1245(b,v,qwrap,items,b.lastElementChild);return;\n }\n if(v.stage==='practice'){")
 # Imported/saved historical stories and makeup retain same owner/attempt.
 once("  if(typeof idolPerch1231==='function')idolPerch1231(b,paper);else b.append(paper);\n  if(reading||answered)storyContextReading1244(b,v,story,targets);\n  if(reading){b.append(button('取消高亮，開始作答',()=>{root.BanaStoryAudio?.stopWithin?.(getDialog());v.glossary=null;v.reviewStage='quiz';drawReview(v);},'bws-btn primary'));return;}","  if(reading||answered){if(typeof idolPerch1231==='function')idolPerch1231(b,paper);else b.append(paper);}\n  if(reading){const next=()=>{root.BanaStoryAudio?.stopWithin?.(getDialog());v.glossary=null;v.reviewStage='quiz';drawReview(v);};if(!storyContextReading1244(b,v,story,targets,next))b.append(button('下一步',next,'bws-btn primary'));return;}\n  if(answered)storyContextReading1244(b,v,story,targets);")
 once(" b.append(qwrap);const extra=typeof storyContextMount1240==='function'?storyContextMount1240(b,v,story,targets,'D1'):null;"," if(typeof idolPerch1231==='function')idolPerch1231(b,qwrap);else b.append(qwrap);const extra=typeof storyContextMount1240==='function'?storyContextMount1240(b,v,story,targets,'D1'):null;")
 once("  root.BanaStoryPractice1240?.submitted?.(v);v.attempt={...r,answers:answer};drawReview(v);\n },'bws-btn primary'));\n}","  root.BanaStoryPractice1240?.submitted?.(v);v.attempt={...r,answers:answer};drawReview(v);\n },'bws-btn primary'));storyScorePages1245(b,v,qwrap,story.questions.map((q,i)=>({q,i})),b.lastElementChild);\n}")
 # Legacy textbook reader uses the same sequential reading experience; an
 # already completed article retains its existing persisted quizResult.
 once("function legacyStoryReadingPractice1244(host,article,guard,stop){","function legacyStoryReadingPractice1244(host,article,guard,stop,onFinish=null){")
 once("try{const practice=window.BanaStoryPractice1240?.mountReadingPractice1244?.(host,{story:article.story,targets:article.targets,snapshot,guard:sameOwner,stop});if(practice)host.append(practice);}catch{}","try{const practice=window.BanaStoryPractice1240?.mountReadingPractice1244?.(host,{story:article.story,targets:article.targets,snapshot,guard:sameOwner,stop,onFinish});if(practice){host.append(practice);return true;}}catch{}return false;")
 once("const readingPlan=currentPlan;legacyStoryReadingPractice1244(host,article,()=>currentPlan===readingPlan&&viewIndex===index&&!quiz&&readingPlan.articles[index]===article,stopAudio);","const readingPlan=currentPlan;")
 once("footer.append(info,test);host.append(footer);\nif(!missing.length)","footer.append(info,test);host.append(footer);\nif(!missing.length&&legacyStoryReadingPractice1244(host,article,()=>currentPlan===readingPlan&&viewIndex===index&&!quiz&&readingPlan.articles[index]===article,stopAudio,article.quizResult?null:()=>test.click())){footer.hidden=true;footer.style.display='none';}\nif(!missing.length)")
 # Legacy score questions already advance one at a time. Remove answer reveal
 # on errors; original stored scores are not modified except explicit new quiz.
 once("host.append(node('p','bws-eyebrow','韓翻中 · '+(q.pos+1)+' / '+q.order.length),node('h3','bws-quiz-word',w.term));","const progress=node('progress','bana-step-progress-1245');progress.max=q.order.length;progress.value=q.pos+1;progress.setAttribute('aria-label','故事題目進度');host.append(node('p','bws-eyebrow','韓翻中 · '+(q.pos+1)+' / '+q.order.length),progress,node('h3','bws-quiz-word',w.term));")
 once("if(!distractors.length){host.append(node('p','','想一想這個字的中文意思，再翻開答案。'),button('顯示答案',()=>{const answer=node('div','bws-answer',w.definition);host.append(answer);for(const [label,ok]of[['記得',true],['還不熟',false]])answer.append(button(label,()=>{q.results.push({id,correct:ok});q.pos++;renderQuiz()}))}));return}","if(!distractors.length){const input=node('input','bsc1240-input');input.placeholder='輸入中文意思';input.autocomplete='off';const status=node('p','');let passed=false;const next=button('核對答案',()=>{if(passed){q.results.push({id,correct:true});q.pos++;renderQuiz();return;}const x=input.value.trim();if(!x)return;const ok=window.banaChineseMeaning?.compare?.(x,w.definition)===true||[w.definition,...w.definition.split(/[；、;]/u)].includes(x);if(!ok){status.textContent='再試一次';return;}passed=true;input.readOnly=true;status.textContent='✓ 正確';next.textContent='下一步';},'bws-btn primary');host.append(input,status,next);return}")
 once("choices.forEach(choice=>opts.append(button(choice,()=>{opts.querySelectorAll('button').forEach(b=>b.disabled=true);const correct=choice===w.definition;q.results.push({id,correct});host.append(node('p',correct?'bws-ok':'bws-wrong',correct?'答對了！':'答案：'+w.definition),button(q.pos+1===q.order.length?'查看結果':'下一題',()=>{q.pos++;renderQuiz()},'bws-btn primary'))})));host.append(opts)","const feedback=node('p','');feedback.setAttribute('role','status');choices.forEach(choice=>opts.append(button(choice,()=>{if(choice!==w.definition){feedback.textContent='再試一次';feedback.className='bws-wrong';return;}opts.querySelectorAll('button').forEach(b=>b.disabled=true);q.results.push({id,correct:true});feedback.textContent='答對了！';feedback.className='bws-ok';host.append(button(q.pos+1===q.order.length?'查看結果':'下一步',()=>{q.pos++;renderQuiz()},'bws-btn primary'))})));host.append(opts,feedback)")
 # Only new presentation CSS; actual font families and mascot images stay intact.
 once('<script id="bana-story-context-1240-ui">',r"""<style id="bana-story-sequential-1245-css">
:is(#banaStoryFlowDialog,#bwsMask) .bana-story-steps-1245{width:100%;box-sizing:border-box}
:is(#banaStoryFlowDialog,#bwsMask) .bana-story-steps-1245>button{width:100%;min-height:48px}
:is(#banaStoryFlowDialog,#bwsMask) .bana-story-steps-1245.active{padding:6px 0 12px;display:flex;flex-direction:column;gap:12px}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-meta-1245{display:flex;justify-content:space-between;align-items:center;color:#55785c;gap:10px;font-size:15px}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-progress-1245{width:100%;height:10px;accent-color:#8eaf88;display:block;border-radius:10px;overflow:hidden;margin:0}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-progress-1245::-webkit-progress-bar{background:#dfe9d9;border-radius:10px}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-progress-1245::-webkit-progress-value{background:#8eaf88;border-radius:10px}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-dolls-1245{display:block;width:min(58%,245px);height:auto;object-fit:contain;margin:0 auto -27px;position:relative;z-index:1;pointer-events:none}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-card-1245{border:2px solid #b4cdb0;border-radius:21px;background:#fffef9;padding:25px 18px 18px;min-height:240px;display:flex;flex-direction:column;gap:16px;box-sizing:border-box}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-card-1245 h3{margin:2px 0;font-weight:700;font-size:1.25em}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-prompt-1245{font-size:1.24em;line-height:1.6;margin:0;color:#344f3a;overflow-wrap:anywhere}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-slots-1245,:is(#banaStoryFlowDialog,#bwsMask) .bana-step-bank-1245{display:flex;gap:9px;flex-wrap:wrap;min-height:48px}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-slots-1245{border:1px solid #b4cdb0;border-radius:15px;padding:10px;background:#f7faf4}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-slot-1245{display:grid;place-items:center;min-width:48px;min-height:40px;padding:4px 10px;flex:0 1 auto;background:#e7efe2;border-radius:12px;font-size:1.12em}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-slot-1245.filled{background:#d7e7d0}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-tile-1245,:is(#banaStoryFlowDialog,#bwsMask) .bana-step-option-1245{min-height:44px;min-width:58px;padding:9px 13px;font-size:1.12em;color:#344f3a;border:1.5px solid #b4cdb0;border-radius:14px;background:#fcfdf8}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-tile-1245[data-wrong="1"]{border-color:#d28b9d;background:#f9e5e9}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-options-1245{display:grid;gap:10px}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-option-1245{text-align:left;width:100%}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-option-1245[aria-pressed=true]{border-color:#6d996b;background:#e1efdb}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-feedback-1245{margin:0;border-radius:14px;padding:0;min-height:0}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-feedback-1245[data-result=incorrect]{color:#9b5663;background:#f9e5e9;padding:12px}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-feedback-1245[data-result=correct]{color:#466f49;background:#e8f2df;padding:12px}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-action-1245{width:100%;min-height:48px}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-action-1245:disabled{opacity:.62}
@media(min-width:1024px){:is(#banaStoryFlowDialog,#bwsMask) .bana-step-card-1245{min-height:270px;padding:26px;gap:18px}}
</style>
<script id="bana-story-context-1240-ui">""")
 return s
if __name__=='__main__':
 for filename in sys.argv[1:]:
  p=Path(filename);p.write_text(revise(p.read_text()))
