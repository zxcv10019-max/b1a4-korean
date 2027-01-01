from pathlib import Path
import sys
def once(s,a,b):
    assert s.count(a)==1,(a[:150],s.count(a))
    return s.replace(a,b,1)
helper=Path(__file__).with_name('reading.js').read_text()
def patch(s):
    s=once(s,"function ensureStory(id,job,{onlyMissing=false,localOnly=false}={}){",helper+"\nfunction ensureStory(id,job,{onlyMissing=false,localOnly=false}={}){")
    s=once(s,"  const story=await ensureStory(v.id,v.job);\n  if(view!==v)return;v.story=story;","  const story=await ensureStory(v.id,v.job);\n  if(view!==v)return;v.story=upgradeReading1249(v,story);")
    s=once(s," story=grammarQuestion1230(story);\n const attempt={key,scope:record.scope"," story=readingOnly1249(grammarQuestion1230(story));\n const attempt={key,scope:record.scope")
    # Do not mutate a prior completed review or one with a cloud answer receipt.
    s=once(s,"function drawReview(v){\n const r=v.attempt,story=","""function drawReview(v){
 if(v.reviewStage!=='quiz'&&!Array.isArray(v.attempt?.answers)&&!Object.keys(v.responses||{}).length&&storyContextOwner1240(v)&&!hasCloudStoryReceipt1249(v.id,null,null,v.attempt?.id)){
  const history=reviewLoad(v.id),old=history.find(x=>x.id===v.attempt.id),next=old&&!Array.isArray(old.answers)?readingOnly1249(old.story):null;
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
    # Keep legacy scoring, quiz sequence and future D2/D3/D7 unchanged.
    return s
for p in sys.argv[1:]:
    path=Path(p);path.write_text(patch(path.read_text()))
