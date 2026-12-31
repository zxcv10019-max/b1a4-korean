from pathlib import Path
import sys, re

def revise(s):
    def once(old,new):
        nonlocal s
        if s.count(old)==1:
            s=s.replace(old,new,1)
            return
        pattern=r"\n".join(r"[ \t]*"+re.escape(line.lstrip(" \t")) if i or line.startswith((' ','\t')) else re.escape(line) for i,line in enumerate(old.split("\n")))
        matches=list(re.finditer(pattern,s))
        assert len(matches)==1,(old[:120],len(matches))
        m=matches[0]
        s=s[:m.start()]+new+s[m.end():]

    # Reuse the exact validated and ephemeral quiz controls. Reading mode uses a
    # new disposable local state instead of the scored story view state.
    once("function mount(body,view,{story,targets,phase='D1',snapshot=null,guard=()=>true}={}){",
         "function mount(body,view,{story,targets,phase='D1',snapshot=null,guard=()=>true,readingKind=null,preparedModel=null}={}){")
    once("const model=verifiedModel1243(story,targets,snapshot);\n    view.contextPractice1240=blankState(key,model);",
         "const model=preparedModel||verifiedModel1243(story,targets,snapshot);\n    view.contextPractice1240=blankState(key,model);")
    once("const model=state.model,section=$('section','bsc1240-shell');section.dataset.banaStoryContext1240='';\n  section.append($('h3','','故事句型活用'),$('p','bsc1240-note','對話＝這篇故事本身。以下直接用原句練習，不另外增加今日任務；既有作答分數保持不變。'));",
         """const model=state.model,section=$('section','bsc1240-shell');
  if(readingKind){section.dataset.banaReadingPractice1244='';section.append($('h3','','故事句型活用・自由練習'),$('p','bsc1240-note','積木造句、助詞、動詞默寫使用本篇原句；自由練習、不計分，不改故事成績、掌握進度與每日任務。'));}
  else{section.dataset.banaStoryContext1240='';section.append($('h3','','故事句型活用'),$('p','bsc1240-note','對話＝這篇故事本身。以下直接用原句練習，不另外增加今日任務；既有作答分數保持不變。'));}""")
    once("function begin(){if(!guard())return false;if(!state.hide){state.hide=true;paintReference();}return true;}\n  reference.append(toggle,refStatus);section.append(reference);paintReference();\n  const items=['block','particle','verb'];",
         """function begin(){if(!guard())return false;if(!state.hide){state.hide=true;paintReference();}return true;}
  reference.append(toggle,refStatus);section.append(reference);paintReference();
  const items=['block','particle','verb'];""")
    # Original skip logic remains; when reading one category, the explanation
    # states its evidence boundary, even if the other two categories exist.
    once("section.append($('p','bsc1240-note','這篇暫無可核實的活用題，照常完成原故事題目。'));for(const t of items){const miss=$('p','bsc1240-skip',names[t]+'：沒有可核實的原句或題庫來源，本篇略過。');miss.dataset.reason=String(model.reasons?.[t]||'SOURCE_UNAVAILABLE');if(t==='verb'&&miss.dataset.reason.startsWith('STORY_'))miss.textContent+='（'+miss.dataset.reason+'）';section.append(miss);}reference.hidden=true;return section;",
         """if(!readingKind)section.append($('p','bsc1240-note','這篇暫無可核實的活用題，照常完成原故事題目。'));for(const t of items){const miss=$('p','bsc1240-skip',names[t]+'：沒有可核實的原句或題庫來源，本篇略過。');miss.dataset.reason=String(model.reasons?.[t]||'SOURCE_UNAVAILABLE');if(readingKind||t==='verb'&&miss.dataset.reason.startsWith('STORY_'))miss.textContent+='（'+miss.dataset.reason+'）';section.append(miss);}reference.hidden=true;return section;""")
    once("live.textContent=state.block.length===item.words.length?'原句已排好，交卷後一起訂正。':'✓ 第 '+state.block.length+' 格正確';",
         "live.textContent=state.block.length===item.words.length?(readingKind?'原句已排好，按核對答案。':'原句已排好，交卷後一起訂正。'):'✓ 第 '+state.block.length+' 格正確';")
    once("b.closest('dialog')?.append(drag.ghost);","(b.closest('dialog')||b.closest('#bwsMask'))?.append(drag.ghost);")
    once("card.append(input,$('p','bsc1240-note','交卷後才顯示正解。'));section.append(card);",
         "card.append(input,$('p','bsc1240-note',readingKind?'核對後才顯示正解。':'交卷後才顯示正解。'));section.append(card);")
    once("  section.append($('p','bsc1240-note','本頁與原題一起交卷。這些活用題只作本次訂正、不覆寫原故事成績。'));\n  return section;",
         """  if(readingKind){
   for(const k of items){
   const q=model[k],card=section.querySelector('[data-context-type='+k+']');
   if(q&&card){
    const result=$('div','bsc1240-note');result.setAttribute('role','status');
    const check=()=>{
     if(!guard())return;result.replaceChildren();delete result.dataset.correct;
     const answer=k==='block'?state.block.map(i=>q.words[i]):k==='particle'?state.particle:state.verb;
     const filled=k==='block'?answer.length===q.words.length:k==='particle'?Number.isInteger(answer):Boolean(String(answer).trim());
     if(!filled){result.append($('p','','請先完成這一題。'));return;}
     const correct=k==='block'?M.checkBlock(q,answer):k==='particle'?M.checkParticle(q,answer):M.checkVerb(q,answer);
     const expected=k==='block'?q.words.join(' '):k==='particle'?q.choices[q.answer]:q.answer;
     result.dataset.correct=String(correct);result.append($('p','',correct?'✓ 正確':'再練習一次'),$('p','bsc1240-ko','原句：'+(q.sentence||expected)),$('p','','正解：'+expected),$('p','',explain(q)));
    };
    const input=card.querySelector('input');if(input)input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();check();}});
    card.append(btn('核對答案',check),result);
   }}
  }else section.append($('p','bsc1240-note','本頁與原題一起交卷。這些活用題只作本次訂正、不覆寫原故事成績。'));
  return section;""")

    once("if(t==='verb'&&miss.dataset.reason.startsWith('STORY_'))miss.textContent+='（'+miss.dataset.reason+'）';section.append(miss);continue;",
         "if(readingKind||t==='verb'&&miss.dataset.reason.startsWith('STORY_'))miss.textContent+='（'+miss.dataset.reason+'）';section.append(miss);continue;")
    # Add one direct same-page practice panel; no collapsible entry or new
    # study state. Keep the old function for compatibility with historical
    # tests/consumers, but the actual reader invokes this new all-card helper.
    once("root.BanaStoryPractice1240=Object.freeze({mount,submitted,correction,mountHistoricalVerb1243,verifiedModel1243,verbLabel1243});",
         """function mountReadingPractice1244(body,{story,targets,snapshot=null,guard=()=>true,stop=()=>{}}={}){
  if(!story||!guard())return null;
  try{story=root.BanaSourceSpellingFix?.story?.(story,targets)??story;}catch{}
  let model;try{model=verifiedModel1243(story,targets,snapshot);}catch{model={reasons:{block:'STORY_SOURCE_UNAVAILABLE',particle:'STORY_SOURCE_UNAVAILABLE',verb:'STORY_SOURCE_UNAVAILABLE'}};}
  let initializing=true,section;
  const live=()=>guard()&&(initializing||section?.isConnected);
  section=mount(body,{},{story,targets,phase:'D1',snapshot:null,guard:live,readingKind:'all',preparedModel:model});
  initializing=false;
  if(section)section.addEventListener('click',()=>{if(live())try{stop();}catch{}},true);
  return section;
 }
 root.BanaStoryPractice1240=Object.freeze({mount,submitted,correction,mountHistoricalVerb1243,mountReadingPractice1244,verifiedModel1243,verbLabel1243});""")
    # Keep original passage visible on entry. When optional practice begins,
    # hide it and use the existing explicit Re-read control; only this local
    # view is affected. Legacy story text uses a different class.
    once("const papers=()=>[...body.querySelectorAll('.bws-story')].filter(x=>!section.contains(x));",
         "const papers=()=>[...body.querySelectorAll(readingKind?'.bws-story,.bws-reading-paper':'.bws-story')].filter(x=>!section.contains(x));")
    once("function paintReference(){for(const p of papers())p.hidden=state.hide;",
         "function paintReference(){for(const p of papers()){p.hidden=state.hide;if(readingKind)p.style.display=state.hide?'none':'';}")
    # Integrated story reader: owner/stage guard, no sync writes.
    once("function storyContextCorrection1240(b,v){\n  try{const x=root.BanaStoryPractice1240?.correction?.(v,()=>storyContextOwner1240(v));if(x)b.append(x);}catch{}\n }",
         """function storyContextCorrection1240(b,v){
  try{const x=root.BanaStoryPractice1240?.correction?.(v,()=>storyContextOwner1240(v));if(x)b.append(x);}catch{}
 }
 function storyContextReading1244(b,v,story,targets){
  const stage=v.stage,guard=()=>view===v&&v.stage===stage&&storyContextOwner1240(v)&&b.isConnected;
  if(!guard())return;
  let snapshot=null;try{if(!v.demo&&root.banaDailyMustCloud?.uid?.()&&guard())snapshot=root.banaCourseP0?.snapshot?.()||null;}catch{}
  try{const exercise=root.BanaStoryPractice1240?.mountReadingPractice1244?.(b,{story,targets,snapshot,guard,stop:()=>root.BanaStoryAudio?.stopWithin?.(getDialog())});if(exercise)b.append(exercise);}catch{}
 }""")
    once("const before=v.story;v.story=original;v.glossary=null;drawWords(b,v);passages(b,v,{marked:true});v.story=before;",
         "const before=v.story;v.story=original;v.glossary=null;drawWords(b,v);passages(b,v,{marked:true});v.story=before;storyContextReading1244(b,v,original,batch.targets);")
    once("drawWords(b,v);passages(b,v,{marked:true});\n   if(!v.demo)b.append(tag('p',idolTeaser1231(batch,v.story),'idol-cliff-1231'));",
         "drawWords(b,v);passages(b,v,{marked:true});storyContextReading1244(b,v,v.story,batch.targets);\n   if(!v.demo)b.append(tag('p',idolTeaser1231(batch,v.story),'idol-cliff-1231'));")
    once("if(!short)passages(b,v,{zh:true});\n   const correct=correctQuestions(v), grade=tag('details');",
         "if(!short){passages(b,v,{zh:true});storyContextReading1244(b,v,v.story,batch.targets);}\n   const correct=correctQuestions(v), grade=tag('details');")
    once("  // 1243: historical same-story verb practice is independent of the original attempt.\n  try{\n   const guard=()=>view===v&&v.stage==='history-reading'&&storyContextOwner1240(v);\n   let snapshot=null;try{if(guard()&&root.banaDailyMustCloud?.uid?.())snapshot=root.banaCourseP0?.snapshot?.()||null;}catch{}\n   const verbPractice=root.BanaStoryPractice1240?.mountHistoricalVerb1243?.(b,{story:row.story,targets,snapshot,guard});\n   if(verbPractice)b.append(verbPractice);\n  }catch{}\n",
         "")
    once("  if(typeof idolPerch1231==='function')idolPerch1231(b,paper);else b.append(paper);\n  if(row.score!==null",
         "  if(typeof idolPerch1231==='function')idolPerch1231(b,paper);else b.append(paper);\n  storyContextReading1244(b,v,row.story,targets);\n  if(row.score!==null")
    once("  if(typeof idolPerch1231==='function')idolPerch1231(b,paper);else b.append(paper);\n  if(reading){b.append(button('取消高亮，開始作答'",
         "  if(typeof idolPerch1231==='function')idolPerch1231(b,paper);else b.append(paper);\n  if(reading||answered)storyContextReading1244(b,v,story,targets);\n  if(reading){b.append(button('取消高亮，開始作答'")

    # Single saved-story route now names the combined reader, without changing
    # date-specific vocabulary back navigation or regeneration controls.
    once("box.append(button('重讀這篇',()=>{if(owner()!==id)", "box.append(button('開啟故事與練習',()=>{if(owner()!==id)")
    once("origin+'・純閱讀，不更新進度。'", "origin+'・閱讀與自由練習，不更新進度。'")
    # The original textbook-bank reader also renders a full saved passage.
    # Use the current owner's original snapshot only, never a prior UID.
    once("function renderArticle(index){const article=currentPlan.articles[index];",
         """function legacyStoryReadingPractice1244(host,article,guard,stop){
  let uid=null,localOwner=null;try{uid=window.banaDailyMustCloud?.uid?.()||null;localOwner=localStorage.getItem('banaSyncOwner');}catch{return;}
  const sameOwner=()=>{try{
   const active=window.banaDailyMustCloud?.uid?.()||null,stored=localStorage.getItem('banaSyncOwner');
   return guard()&&host.isConnected&&uid===active&&stored===localOwner&&(uid?stored===uid&&['banaDailyMustLegacyOwnerV1','banaTopikTodayOwnerV1','banaTopikPracticeOwnerV1'].every(k=>!localStorage.getItem(k)||localStorage.getItem(k)===uid):!stored);
  }catch{return false;}};
  if(!sameOwner())return;
  let snapshot=null;try{if(uid&&sameOwner())snapshot=window.banaCourseP0?.snapshot?.()||null;}catch{}
  try{const practice=window.BanaStoryPractice1240?.mountReadingPractice1244?.(host,{story:article.story,targets:article.targets,snapshot,guard:sameOwner,stop});if(practice)host.append(practice);}catch{}
 }
 function renderArticle(index){const article=currentPlan.articles[index];""")
    once("if(typeof legacyStoryPerch1240==='function')legacyStoryPerch1240(host,paper);else host.append(paper);\n const vocab=",
         "if(typeof legacyStoryPerch1240==='function')legacyStoryPerch1240(host,paper);else host.append(paper);\n const readingPlan=currentPlan;legacyStoryReadingPractice1244(host,article,()=>currentPlan===readingPlan&&viewIndex===index&&!quiz&&readingPlan.articles[index]===article,stopAudio);\n const vocab=")
    # Reuse the same styling, touching only the newly introduced controls in
    # the textbook reader. The original story layout/fonts/mascot rules are untouched.
    a=s.index('<style id="bana-story-context-1240-css">')
    b=s.index('/* Compact original story reading only.',a)
    css=s[a:b]
    assert css.count('#banaStoryFlowDialog .bsc1240-')>10
    s=s[:a]+css.replace('#banaStoryFlowDialog .bsc1240-',':is(#banaStoryFlowDialog,#bwsMask) .bsc1240-')+s[b:]
    return s

if __name__=='__main__':
 for filename in sys.argv[1:]:
  p=Path(filename);p.write_text(revise(p.read_text()))
