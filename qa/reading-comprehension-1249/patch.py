from pathlib import Path
import sys
def once(s,a,b):
    assert s.count(a)==1,(a[:150],s.count(a))
    return s.replace(a,b,1)
helper=Path(__file__).with_name('reading.js').read_text()
def patch(s):
    s=once(s,"function ensureStory(id,job,{onlyMissing=false,localOnly=false}={}){",helper+"\nfunction ensureStory(id,job,{onlyMissing=false,localOnly=false}={}){")
    s=once(s,"  const story=await ensureStory(v.id,v.job);\n  if(view!==v)return;v.story=story;","  const story=await ensureStory(v.id,v.job);\n  if(view!==v)return;v.story=upgradeReading1249(v,story);")
    s=once(s," story=grammarQuestion1230(story);\n const attempt={key,scope:record.scope"," story=readingOnly1249(grammarQuestion1230(story),knownStoryGrammar1249(id));\n const attempt={key,scope:record.scope")
    # Do not mutate a prior completed review or one with a cloud answer receipt.
    s=once(s,"function drawReview(v){\n const r=v.attempt,story=","""function drawReview(v){
 if(v.reviewStage!=='quiz'&&!Array.isArray(v.attempt?.answers)&&!Object.keys(v.responses||{}).length&&storyContextOwner1240(v)&&!hasCloudStoryReceipt1249(v.id,null,null,v.attempt?.id)){
  const history=reviewLoad(v.id),old=history.find(x=>x.id===v.attempt.id),next=old&&!Array.isArray(old.answers)?readingOnly1249(old.story,knownStoryGrammar1249(v.id)):null;
  if(next&&next!==old.story&&JSON.stringify(next)!==JSON.stringify(old.story)){
   const revised={...old,story:next};
   if(reviewSave(v.id,history.map(x=>x.id===old.id?revised:x)))v.attempt=revised;
  }
 }
 const r=v.attempt,story=""")
    # Cloud story library remains append-only. When only unattempted question-only
    # variants accompany one uniquely answered D1 narrative, restore that exact
    # completed version. Conflicting answered variants still stop. No schema change.
    s=once(s,"   if(variants.length!==1){conflicts++;continue;}","""   const questionVariant1249=phase==='D1'&&variants.length>1&&r.story.questions.length>0&&r.story.questions.every(q=>q.kind==='comprehension')&&
     variants.every(([other,q])=>sameNarrative1249(q.story,r.story)&&(other===key||!receipts.some(x=>x.storyId===other)));
   if(variants.length!==1&&!questionVariant1249){conflicts++;continue;}""")
    s=once(s,"   if(b.answered?.[phase]&&Object.keys(b.answered[phase]).length||b.stories?.[phase]&&!same(b.stories[phase],r.story)){conflicts++;continue;}","""   if(b.answered?.[phase]&&Object.keys(b.answered[phase]).length||b.stories?.[phase]&&!same(b.stories[phase],r.story)&&
     !(phase==='D1'&&r.story.questions.length>0&&r.story.questions.every(q=>q.kind==='comprehension')&&sameNarrative1249(b.stories[phase],r.story))){conflicts++;continue;}""")
    s=once(s," let prompt=promptFor(targets,phase,previous),timer;if(idolEpisode"," let prompt=promptFor(targets,phase,previous),timer;if(phase==='D1')prompt+='\\n第1天請另寫三題真正的閱讀理解：人物、情節、原因、先後順序、主旨，使用韓文題幹與四個合理選項，不可把詢問指定單字中文意思當成理解題。每題需能由原文唯一確認。原本必備的 context 題仍供後續流程驗證。';if(idolEpisode")
    s=once(s,"meta.append(tag('strong','故事原本作答'),counter);","meta.append(tag('strong',items.every(({q})=>q.kind==='comprehension')?'閱讀理解':'故事原本作答'),counter);")
    # In word and verb recall only, reveal the actual expected answer and move
    # on. The existing block/particle behavior and scored quiz remain unchanged.
    s=once(s,"guard,onFinish,stop:()=>root.BanaStoryAudio?.stopWithin?.(getDialog())","guard,onFinish,onMiss:miss=>recordStoryMiss1249(v,miss),stop:()=>root.BanaStoryAudio?.stopWithin?.(getDialog())")
    s=once(s,"function mountReadingPractice1244(body,{story,targets,snapshot=null,guard=()=>true,stop=()=>{},onFinish=null}={}){","function mountReadingPractice1244(body,{story,targets,snapshot=null,guard=()=>true,stop=()=>{},onFinish=null,onMiss=null}={}){")
    s=once(s,"if(!alive()||done||!current?.correct)return;","if(!alive()||done||!(current?.correct||current?.acceptedWrong))return;")
    s=once(s,"const st={correct:false,retry:false,check:null,reset:null};current=st;","const st={correct:false,acceptedWrong:false,retry:false,check:null,reset:null};current=st;")
    s=once(s,"if(st.correct)next();else if(st.retry)reset();else st.check?.();","if(st.correct||st.acceptedWrong)next();else if(st.retry)reset();else st.check?.();")
    s=once(s,"if(!live()||st.correct)return;if(st.retry){st.retry=false;","if(!live()||st.correct||st.acceptedWrong)return;if(st.retry){st.retry=false;")
    s=once(s,"else correct=M.checkVerb(q,x);if(correct)input.readOnly=true;mark(correct);};","""else correct=M.checkVerb(q,x);
    input.readOnly=true;
    if(correct){mark(true);return;}
    const answer=isWord?(toChinese?item.zh:item.term):q.answer;
    let saved=false;try{saved=onMiss?.({mode:toChinese?'zh':'ko',prompt,answer})===true;}catch{}
    st.correct=false;st.acceptedWrong=true;st.retry=false;status.dataset.result='incorrect';
    status.textContent='正解：'+answer+(saved?'（加入下次故事短考複習）':'');
    action.textContent=index===items.length-1&&typeof onFinish!=='function'?'完成練習':'下一步';action.disabled=false;};""")
    s=once(s,"  if(view===v&&storyContextOwner1240(v)&&getDialog().open){void finish(v);return;}","  if(short&&drawStoryMiss1249(b,v))return;\n  if(view===v&&storyContextOwner1240(v)&&getDialog().open){void finish(v);return;}")
    # Latest user direction: verb changes are teaching cards, never dictation.
    s=once(s,"item.kind==='verb'?'動詞默寫':names[item.kind];","item.kind==='verb'?'動詞變化教學':names[item.kind];")
    s=once(s,"if(!alive()||done||!(current?.correct||current?.acceptedWrong))return;","if(!alive()||done||!(current?.correct||current?.acceptedWrong||current?.infoRead))return;")
    s=once(s,"if(st.correct||st.acceptedWrong)next();else if(st.retry)reset();else st.check?.();","if(st.correct||st.acceptedWrong||st.infoRead)next();else if(st.retry)reset();else st.check?.();")
    s=once(s,"  if(item.kind==='word'||item.kind==='verb'){","""  if(item.kind==='verb'){
   card.append($('h3','','動詞變化教學'),$('p','bsc1240-note',q.meaning+'｜'+q.tense));
   const form=$('p','bana-step-prompt-1245',q.base+' → '+q.answer);form.lang='ko';card.append(form);
   if(/하다$/u.test(q.base)&&q.tenseCode==='past-polite')card.append($('p','bsc1240-note','하다 的過去禮貌式變成 했어요。'));
   else if(/하다$/u.test(q.base)&&q.tenseCode==='present-polite')card.append($('p','bsc1240-note','하다 的現在禮貌式變成 해요。'));
   else if(q.why)card.append($('p','bsc1240-note',q.why));
   status.textContent='看懂變化即可，不計分、不需要默寫。';st.infoRead=true;action.textContent=index===items.length-1&&typeof onFinish!=='function'?'完成練習':'下一步';action.disabled=false;
  }else if(item.kind==='word'){""")
    # Keep legacy scoring, quiz sequence and future D2/D3/D7 unchanged.
    return s
for p in sys.argv[1:]:
    path=Path(p);path.write_text(patch(path.read_text()))
