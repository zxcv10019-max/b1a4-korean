from pathlib import Path
import sys
base=Path(__file__).parent
src=(base/'scenes.js').read_text()+(base/'review-alternates.js').read_text()
for arg in sys.argv[1:]:
 p=Path(arg);s=p.read_text()
 def rep(a,b):
  global s
  assert s.count(a)==1,(a[:80],s.count(a),p)
  s=s.replace(a,b)
 rep("if(phase!=='D1'||previous)return null;\n const map=new Map(targets.map((w,i)=>[w.term,i]));\n const item=reviewedScenes1223.find", "if(phase==='D3')return null;\n const map=new Map(targets.map((w,i)=>[w.term,i]));\n const candidates=(previous?[...alternateScenes1227,...reviewedScenes1223]:[...reviewedScenes1223,...alternateScenes1227]).filter")
 rep("if(!item)return null;\n // Each target", "if(!candidates.length)return null;\n // Each target")
 rep("const [scene,title,lines,prompt,choices,explanation]=item;\n const paragraphs=lines.map", "for(const item of candidates){\n const [scene,title,lines,prompt,choices,explanation]=item;\n const paragraphs=lines.map")
 rep("return G.shuffleChoices(G.validate({title:'單字故事・'+title,scene,paragraphs,questions},{targets,phase,previous}));\n}\n\nfunction dailyReviewFallback", "try{return G.shuffleChoices(G.validate({title:'生活故事・'+title,scene,paragraphs,questions},{targets,phase,previous}));}catch{}\n }return null;\n}\n\nfunction dailyReviewFallback")
 rep("function curated(targets,phase){\n if(phase!=='D1')return null;",""+(base/'offline-alternates.js').read_text()+"\nfunction curated(targets,phase,previous){\n if(phase==='D3')return null;")
 rep("const scene=storyScenes.find(x=>x[0].length===targets.length&&x[0].every(k=>byTerm.has(k)));","const scene=(previous?[...offlineAlternates1227,...storyScenes]:[...storyScenes,...offlineAlternates1227]).find(x=>x[0].length===targets.length&&x[0].every(k=>byTerm.has(k))&&(!previous||(x[2]!==previous.scene&&!x[3].some(([kr])=>previous.paragraphs?.some(p=>p.plain===kr.replace(/\\[\\[([^\\]]+)\\]\\]/gu,'$1'))))));")
 rep("const planned=curated(targets,phase),","const planned=curated(targets,phase,previous),")
 if "if(choiceCount===4&&!cloze){\n  const extra" in s:rep("if(choiceCount===4&&!cloze){\n  const extra","if(choiceCount===4&&!cloze&&where.length<4){\n  const extra")
 rep('function dailyReviewFallback(record,rows,targets,phase,previous,wide,variant){',src+'\nfunction dailyReviewFallback(record,rows,targets,phase,previous,wide,variant){\n const home=coherentHome1227(targets,phase,previous,wide?4:3,variant);if(home)return home;')
 rep("async function createReview(id,record,rows,{onlyMissing=false,localOnly=false,initial=false}={})","async function createReview(id,record,rows,{onlyMissing=false,localOnly=false,initial=false,previousOverride=null}={})")
 rep("const previous=initial?null:prior.at(-1)?.story||reviewOriginal(id,rows);","const previous=initial?null:prior.at(-1)?.story||previousOverride||reviewOriginal(id,rows);")
 rep("async function launchReview(v,r,rows){","async function launchReview(v,r,rows,previousOverride=null){")
 rep("const attempt=await createReview(v.id,r,rows);","const attempt=await createReview(v.id,r,rows,{previousOverride});")
 rep('let story;\n const hasProvider=!localOnly','let story=coherentHome1227(targets,phase,previous,wide?4:3,reviewVariant);\n const hasProvider=!localOnly')
 rep('if(hasProvider)try{story=await G.generate','if(!story&&hasProvider)try{story=await G.generate')
 rep("}else if(record.source==='topik'){\n   try{story=root.BanaOfflineLockedStory.generate","}else if(record.source==='topik'){\n   if(!initial){try{const local=dailyReviewFallback(record,rows,targets,phase,previous,wide,reviewVariant);if(!storyTemplate1227(local))story=local;}catch{}}\n   if(!story)try{story=root.BanaOfflineLockedStory.generate")

 # A valid curated/readback story must not be a rephrasing of the original mechanical chat.
 rep('if(owner()!==id)throw Object.assign(Error(\'帳號已切換\'),{code:\'STORY_REVIEW_ACCOUNT\'});\n if(onlyMissing){','if(!initial&&(storyTemplate1227(story)||/^小狐狸本機短篇・(?:出門辦事的一天|週末和家人出遊|忙碌的上午|充實的一天|去看醫生|陪家人看診|健康檢查|回想就醫經過)$/u.test(story?.title||String())))throw Object.assign(Error(\'這組目前缺少可核對的完整新情境，未用固定例句冒充故事。\'),{code:\'STORY_REVIEW_NATURAL_CONTEXT\'});\n if(initial&&story.title.startsWith(\'生活故事・\'))story={...story,title:story.title.replace(/^生活故事・/u,\'單字故事・\')};\n if(!initial&&!story.title.startsWith(\'生活故事・\'))story={...story,title:\'生活故事・\'+story.title.replace(/^[^・]+・/u,\'\')};\n if(owner()!==id)throw Object.assign(Error(\'帳號已切換\'),{code:\'STORY_REVIEW_ACCOUNT\'});\n if(onlyMissing){')
 # Reject repeated provider output while the provider still has a retry available.
 if "const result=validate(raw,{targets,phase,previous});if(choiceCount===4" in s:rep("const result=validate(raw,{targets,phase,previous});if(choiceCount===4", "const result=validate(raw,{targets,phase,previous});const ps=result.paragraphs.map(p=>p.plain);if(ps.filter(t=>/다른 친구는.{0,150}라고 말했어요/u.test(t)).length>=2||(ps.join(' ').match(/집에\\s+[가-힣 ]{1,30}(?:이|가) 있어요/gu)||[]).length>=3)throw Error('不可把同一句型反覆套入不同單字');if(choiceCount===4")
 else:rep("return shuffleChoices(validate(raw,{targets,phase,previous}),rng);","const result=validate(raw,{targets,phase,previous});const ps=result.paragraphs.map(p=>p.plain);if(ps.filter(t=>/다른 친구는.{0,150}라고 말했어요/u.test(t)).length>=2||(ps.join(' ').match(/집에\\s+[가-힣 ]{1,30}(?:이|가) 있어요/gu)||[]).length>=3)throw Error('不可把同一句型反覆套入不同單字');return shuffleChoices(result,rng);")
 # Bulk fallback remains functional for existing users, honestly labelled rather than story.
 rep("title:(phase==='D1'?'單字故事・':'舊字回訪・')+title,scene,paragraphs,questions","title:'例句串讀・'+title,scene,paragraphs,questions")
 rep('const rows=historyEntries(id,source);\n if(!rows.length)','const rows=visibleStoryRows1227(historyEntries(id,source));\n if(!rows.length)')
 rep("frame('歷史故事','重讀原篇和每次回訪，不計入新字、不修改作答或掌握度。')","frame('歷史故事','重讀原篇與新情境；已被新故事取代的固定例句不再顯示，原作答紀錄不變。')")
 # Permit direct regeneration from the historical entry itself.
 rep("b.append(button('返回歷史故事',()=>openStoryHistory(v.source,v.trigger,row.day),'bws-btn primary'));","b.append(button('重新產生故事',()=>{const g=(row.rows||[]).map(w=>({ko:w.ko||w.term,zh:w.zh||w.definition}));const r={scope:row.scope,source:row.scope==='topik'?'topik':'daily',day:row.day,rows:g};void launchReview(v,r,g,row.story);},'bws-btn'),button('返回歷史故事',()=>openStoryHistory(v.source,v.trigger,row.day),'bws-btn primary'));")
 rep('不要以尋找單字卡、翻閱字表或讀詞彙筆記為故事主軸；','不要以尋找單字卡、翻閱字表或讀詞彙筆記為故事主軸；禁止用朋友聊天轉述六句獨立例句、反覆套「집에 X가 있어요」或同一動詞句型。每句須推動同一事件，有起因與結果，重產需改變事件而非人名地點。')
 p.write_text(s)
