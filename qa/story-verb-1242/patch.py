from pathlib import Path
import sys
helper=(Path(__file__).resolve().parent/'verb.js').read_text()
for file in sys.argv[1:]:
 p=Path(file); s=p.read_text()
 old='<script id="bana-story-context-1240-source">\n'
 assert s.count(old)==1
 assert 'BanaStoryVerb1242=' not in s
 s=s.replace(old,old+helper+'\n',1)
 old='if(view.contextPractice1240?.key!==key)view.contextPractice1240=blankState(key,M.build(story,snapshot,{targets,templates:root.BanaLanguageLabData1239}));'
 new="""if(view.contextPractice1240?.key!==key){
   const model=M.build(story,snapshot,{targets,templates:root.BanaLanguageLabData1239});
   if(!model.verb){
    const fallback=root.BanaStoryVerb1242?.qForStory?.(story,targets,snapshot);
    if(fallback){model.verb=fallback;model.reasons.verb=null;}else if(root.BanaStoryVerb1242){model.reasons.verb=root.BanaStoryVerb1242.diagnostic(targets);}
   }
   view.contextPractice1240=blankState(key,model);
  }"""
 assert s.count(old)==1
 s=s.replace(old,new,1)
 old="miss.dataset.reason=String(model.reasons?.[t]||'SOURCE_UNAVAILABLE');section.append(miss);"
 new="miss.dataset.reason=String(model.reasons?.[t]||'SOURCE_UNAVAILABLE');if(t==='verb'&&miss.dataset.reason.startsWith('STORY_'))miss.textContent+='（'+miss.dataset.reason+'）';section.append(miss);"
 assert s.count(old)==2
 s=s.replace(old,new)
 p.write_text(s)
 print('BANA 1242 exact story verb fallback:',file)
