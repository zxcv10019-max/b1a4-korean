from pathlib import Path
import sys
def revise(s):
 def once(old,new):
  nonlocal s
  assert s.count(old)==1, (old[:100],s.count(old))
  s=s.replace(old,new,1)
 # A legacy saved story can omit its Chinese paragraph. Exact marked or
 # attested target with its original assigned gloss remains independently
 # verifiable; non-target verbs still require the paragraph's Chinese context.
 once("if(!plain||!zh||raw&&strip(raw)!==plain||/\\{\\{|\\}\\}/u.test(plain))continue;",
      "if(!plain||raw&&strip(raw)!==plain||/\\{\\{|\\}\\}/u.test(plain))continue;")
 old="const makeKey=(story,phase)=>JSON.stringify([phase,story?.title,story?.paragraphs?.map(p=>[p.plain,p.kr,p.zh]),story?.questions?.length]);"
 once(old,"""const targetKey1243=target=>[String(target?.ko||target?.term||''),String(target?.zh||target?.definition||'')];
const makeKey=(story,phase,targets)=>JSON.stringify([phase,story?.title,story?.paragraphs?.map(p=>[p.plain,p.kr,p.zh]),story?.questions?.length,(Array.isArray(targets)?targets:[]).map(targetKey1243)]);
const targetProof1243=q=>['VETTED_EXACT_FORM_IN_STORY','STORY_TARGET_EXACT_ATTESTED_FORM','STORY_MARKED_TARGET_VETTED_STANDARD_FORM'].includes(q?.tenseProof);
const verbLabel1243=q=>targetProof1243(q)?'本組目標動詞':'故事原句中的動詞（不是本組單字）';
function verifiedModel1243(story,targets,snapshot){
 const model=M.build(story,snapshot,{targets,templates:root.BanaLanguageLabData1239});
 const fallback=root.BanaStoryVerb1242?.qForStory?.(story,targets,snapshot);
 if(fallback&&(!model.verb||targetProof1243(fallback)&&!targetProof1243(model.verb))){model.verb=fallback;model.reasons.verb=null;}
 else if(!model.verb&&root.BanaStoryVerb1242)model.reasons.verb=root.BanaStoryVerb1242.diagnostic(targets);
 return model;
}
""")
 once("const key=makeKey(story,phase);","const key=makeKey(story,phase,targets);")
 old="""   const model=M.build(story,snapshot,{targets,templates:root.BanaLanguageLabData1239});
   if(!model.verb){
    const fallback=root.BanaStoryVerb1242?.qForStory?.(story,targets,snapshot);
    if(fallback){model.verb=fallback;model.reasons.verb=null;}else if(root.BanaStoryVerb1242){model.reasons.verb=root.BanaStoryVerb1242.diagnostic(targets);}
   }"""
 once(old,"   const model=verifiedModel1243(story,targets,snapshot);")
 once("$('h4','','③ 動詞變化・自己寫'),$('small','bsc1240-note',lessonOf(item)),","$('h4','','③ 動詞變化・自己寫'),$('small','bsc1240-note',verbLabel1243(item)+'・'+lessonOf(item)),")
 old="root.BanaStoryPractice1240=Object.freeze({mount,submitted,correction});"
 once(old,"""// Historical practice is opt-in and only for the same saved passage. It has
// its own temporary input and never calls submitted(), reviewSave() or remember().
function mountHistoricalVerb1243(body,{story,targets,snapshot=null,guard=()=>true}={}){
 if(!story||!guard())return null;
 let model;try{model=verifiedModel1243(story,targets,snapshot);}catch{return null;}
 const q=model.verb,wrap=$('section','');wrap.dataset.banaHistoryVerb1243='';
 const card=$('section','bsc1240-shell');card.hidden=true;card.style.display='none';
 let previous=[];
 const toggle=btn('練習這篇動詞（不計分）',()=>{
  if(!guard())return;
  card.hidden=!card.hidden;card.style.display=card.hidden?'none':'';toggle.textContent=card.hidden?'練習這篇動詞（不計分）':'收起動詞練習';
  if(card.hidden){for(const [p,h,d] of previous){p.hidden=h;p.style.display=d;}previous=[];return;}
  if(q){previous=[...body.querySelectorAll('.bws-story')].map(p=>[p,p.hidden,p.style.display]);for(const [p] of previous){p.hidden=true;p.style.display='none';}}
 },'bws-btn');toggle.setAttribute('aria-expanded','false');
 toggle.addEventListener('click',()=>toggle.setAttribute('aria-expanded',String(!card.hidden)));
 card.append($('h3','','原故事・動詞默寫'),$('p','bsc1240-note','只練這篇已保存的原句；不更新原分數、掌握進度或每日任務。'));
 if(!q){const miss=$('p','bsc1240-skip','本篇沒有可安全核實的動詞題（'+String(model.reasons?.verb||'STORY_SENTENCE_VERB_NOT_VERIFIED')+'）');miss.dataset.reason=String(model.reasons?.verb||'STORY_SENTENCE_VERB_NOT_VERIFIED');card.append(miss);}
 else{
  card.append($('small','bsc1240-note',verbLabel1243(q)+'・'+lessonOf(q)),$('p','bsc1240-prompt','「'+q.base+'」（'+q.meaning+'）請寫出 '+q.tense));
  const line=$('p','bsc1240-ko');line.lang='ko';line.append(document.createTextNode(q.before||''),$('span','bsc1240-blank','＿＿'),document.createTextNode(q.after||''));card.append(line);
  const input=$('input','bsc1240-input');input.type='text';input.lang='ko';input.autocomplete='off';input.spellcheck=false;input.maxLength=100;input.placeholder='輸入韓文變化';input.setAttribute('aria-label','故事動詞默寫');
  const result=$('div','bsc1240-note');result.setAttribute('role','status');
  const check=()=>{if(!guard())return;result.replaceChildren();const typed=input.value;delete result.dataset.correct;if(!typed.trim()){result.append($('p','','請先填答。'));return;}const correct=M.checkVerb(q,typed);result.dataset.correct=String(correct);result.append($('p','',correct?'✓ 正確':'再練習一次'),$('p','bsc1240-ko','原句：'+q.sentence),$('p','','正解：'+q.answer),$('p','',explain(q)));};
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();check();}});
  card.append(input,btn('核對答案',check),result);
 }wrap.append(toggle,card);return wrap;
}
root.BanaStoryPractice1240=Object.freeze({mount,submitted,correction,mountHistoricalVerb1243,verifiedModel1243,verbLabel1243});""")
 old=" b.append(button('重新產生故事',()=>{const g=(row.rows||[]).map(w=>({ko:w.ko||w.term,zh:w.zh||w.definition}));"
 new=""" // 1243: historical same-story verb practice is independent of the original attempt.
 try{
  const guard=()=>view===v&&v.stage==='history-reading'&&storyContextOwner1240(v);
  let snapshot=null;try{if(guard()&&root.banaDailyMustCloud?.uid?.())snapshot=root.banaCourseP0?.snapshot?.()||null;}catch{}
  const verbPractice=root.BanaStoryPractice1240?.mountHistoricalVerb1243?.(b,{story:row.story,targets,snapshot,guard});
  if(verbPractice)b.append(verbPractice);
 }catch{}
 b.append(button('重新產生故事',()=>{const g=(row.rows||[]).map(w=>({ko:w.ko||w.term,zh:w.zh||w.definition}));"""
 once(old,new)
 return s
if __name__=='__main__':
 for f in sys.argv[1:]:
  p=Path(f);p.write_text(revise(p.read_text()))
