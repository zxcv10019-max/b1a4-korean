from pathlib import Path
import sys

def revise(s):
 def once(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:160],s.count(a))
  s=s.replace(a,b,1)
 anchor="const canonical=(ko,gloss)=>samePair(ko,gloss)?correct:ko;"
 once(anchor,anchor+"""
 // 1244: immutable reading projection. The two spellings have equal UTF-16
 // length; marker offsets, target IDs, question indices and receipts stay intact.
 const known=targets=>Array.isArray(targets)&&targets.some(w=>{
  const ko=key(w?.ko??w?.term??w?.[0]),gloss=key(w?.zh??w?.definition??w?.[1]);
  return (ko===old||ko===correct)&&gloss===zh;
 });
 const text=(value,targets)=>typeof value==='string'&&known(targets)?value.replaceAll(old,correct):value;
 const paragraph=(p,targets)=>!p||!known(targets)?p:{...p,
  ...(typeof p.kr==='string'?{kr:text(p.kr,targets)}:{}),
  ...(typeof p.plain==='string'?{plain:text(p.plain,targets)}:{}),
  ...(Array.isArray(p.marks)?{marks:p.marks.map(m=>({...m,form:text(m.form,targets)}))}:{})};
 const story=(s,targets)=>!s||!known(targets)?s:{...s,
  ...(typeof s.title==='string'?{title:text(s.title,targets)}:{}),
  ...(typeof s.scene==='string'?{scene:text(s.scene,targets)}:{}),
  ...(Array.isArray(s.paragraphs)?{paragraphs:s.paragraphs.map(p=>paragraph(p,targets))}:{}),
  ...(Array.isArray(s.questions)?{questions:s.questions.map(q=>({...q,prompt:text(q.prompt,targets),explanation:text(q.explanation,targets),choices:Array.isArray(q.choices)?q.choices.map(c=>text(c,targets)):q.choices}))}:{})};
""")
 once("canonical,samePair,plan,eq});","canonical,samePair,plan,eq,text,paragraph,story});")
 once("function readableParagraph(p,targets){\n const raw=", "function readableParagraph(p,targets){\n p=root.BanaSourceSpellingFix?.paragraph?.(p,targets)??p;\n const raw=")
 once("  return w;\n });\n}\nfunction readableParagraph","  return {...w,ko:displayKo(w)};\n });\n}\nfunction readableParagraph")
 once("function idolBridge1231(story,targets,{episode=1,seed='',review=false,prior=null}={}){","function idolBridge1231(story,targets,{episode=1,seed='',review=false,prior=null}={}){\n story=root.BanaSourceSpellingFix?.story?.(story,targets)??story;")
 once("function shortItems1230(v){return v.story.questions.map((q,i)=>({q,i}))","function shortItems1230(v){const story=root.BanaSourceSpellingFix?.story?.(v.story,v.job.batch.targets)??v.story;return story.questions.map((q,i)=>({q,i}))")
 once("f.append(tag('legend',(position+1)+'. '+prompt));","f.append(tag('legend',(position+1)+'. '+(root.BanaSourceSpellingFix?.text?.(prompt,batch.targets)??prompt)));")
 once("b.append(tag('h3',v.story.title));","b.append(tag('h3',root.BanaSourceSpellingFix?.text?.(v.story.title,batch.targets)??v.story.title));")
 once("tag('h3',row.story.title||'單字故事'),","tag('h3',root.BanaSourceSpellingFix?.text?.(row.story.title||'單字故事',row.rows)||row.story.title||'單字故事'),")
 once("tag('p',(row.rows||[]).map(w=>String(w.ko||w.term||'')).filter(Boolean).join('、'),'bws-kr')","tag('p',(row.rows||[]).map(w=>String(root.BanaSourceSpellingFix?.canonical?.(w.ko||w.term||'',w.zh||w.definition)||w.ko||w.term||'')).filter(Boolean).join('、'),'bws-kr')")
 once("function drawStoryHistory(v,row){\n if(owner()!==v.id){getDialog().close();return;}","function drawStoryHistory(v,row){\n if(owner()!==v.id){getDialog().close();return;}\n row={...row,story:root.BanaSourceSpellingFix?.story?.(row.story,row.rows)??row.story};")
 once("const r=v.attempt,story=r.story,answered=Array.isArray(r.answers);","const r=v.attempt,story=root.BanaSourceSpellingFix?.story?.(r.story,r.rows)??r.story,answered=Array.isArray(r.answers);")
 once("tag('p',item.rows.map(w=>w.ko).join('、'),'bws-kr')","tag('p',item.rows.map(w=>displayKo(w)).join('、'),'bws-kr')")
 # Existing scored practice model is built on the exact original passage; pass a view-only projection.
 once("function verifiedModel1243(story,targets,snapshot){","function verifiedModel1243(story,targets,snapshot){\n story=root.BanaSourceSpellingFix?.story?.(story,targets)??story;")
 return s
if __name__=='__main__':
 for f in sys.argv[1:]:
  p=Path(f);p.write_text(revise(p.read_text()))
