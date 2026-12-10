from pathlib import Path
import sys
p=Path(sys.argv[1])
s=p.read_text(encoding='utf-8')
if 'function splitStorySentences(' in s:
    print('Story sentence view already applied')
    raise SystemExit(0)
a=s.index('<script id="bana-word-stories-script">')
b=s.index('</script>',a)
part=s[a:b]
import json
pairs=json.loads("[[\"function playArticle(article,startAt=0){\",\"function splitStorySentences(text,locale='ko'){\\n const result=[];\\n for(const line of String(text||'').split(/\\\\r?\\\\n/)){\\n  if(!line.trim())continue;\\n  if(typeof Intl.Segmenter==='function'){\\n   for(const part of new Intl.Segmenter(locale,{granularity:'sentence'}).segment(line)){\\n    if(part.segment.trim())result.push(part.segment.trim());\\n   }\\n  }else{\\n   const parts=line.match(/.*?(?:[.!?。！？]+(?=\\\\s|$)|$)/g)||[];\\n   result.push(...parts.map(x=>x.trim()).filter(Boolean));\\n  }\\n }\\n return result;\\n}\\nfunction storyReadingRows(story){\\n return (story.paragraphs||[]).flatMap(p=>{\\n  const kr=splitStorySentences(p.kr),zh=splitStorySentences(p.zh,'zh-Hant');\\n  return kr.map((sentence,i)=>({kr:sentence,zh:kr.length===zh.length?zh[i]:(i===kr.length-1?p.zh:''),wholeParagraph:kr.length!==zh.length&&kr.length>1}));\\n });\\n}\\n\\nfunction playArticle(article,startAt=0){\"],[\"const run=audioRun,play=$('bwsPlay');\",\"const rows=storyReadingRows(article.story),run=audioRun,play=$('bwsPlay');\"],[\"if(i>=article.story.paragraphs.length)\",\"if(i>=rows.length)\"],[\"tokens(article.story.paragraphs[i].kr,article.targets)\",\"tokens(rows[i].kr,article.targets)\"],[\"article.story.paragraphs.forEach((p,i)=>{const section\",\"storyReadingRows(article.story).forEach((p,i)=>{const section\"],[\"paragraphPlay.title='從這一段開始朗讀';\",\"paragraphPlay.title='從這一句開始朗讀';\"],[\"' 段開始朗讀'\",\"' 句開始朗讀'\"],[\"const zh=node('p','bws-inline-zh',p.zh);zh.hidden=true;section.append(paragraphPlay,kr,zh);\",\"section.append(paragraphPlay,kr);if(p.zh){const zh=node('p','bws-inline-zh',(p.wholeParagraph?'本段完整翻譯：':'')+p.zh);zh.hidden=true;section.append(zh);}\"],[\"全文約3至5個韓文句子，分1至2段；\",\"全文約3至5個韓文句子；paragraphs陣列每筆只能放一個完整韓文句子及該句中文翻譯，一句一筆；\"],[\"逐段附準確、自然的繁體中文翻譯。\",\"每句分別附準確、自然的繁體中文翻譯，不要將多句合併在同一筆kr或zh。\"],[\"\\\"kr\\\":\\\"韓文段落\\\"\",\"\\\"kr\\\":\\\"一個完整韓文句子\\\"\"],[\"1至2個新段落，附準確繁體中文。\",\"1至2個新句子，每句各一筆paragraphs，附該句準確繁體中文。\"],[\"paragraphs僅放新段落。\",\"paragraphs僅放新句子，每筆只放一句。\"],[\"window.banaWordStories={open,\",\"window.banaWordStories={splitStorySentences,storyReadingRows,open,\"]]")
for old,new in pairs:
    if old not in part: raise RuntimeError('Missing sentence anchor: '+old)
    part=part.replace(old,new)
s=s[:a]+part+s[b:]
p.write_text(s,encoding='utf-8')
