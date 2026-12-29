from pathlib import Path
import json,sys
pack=json.loads(Path(__file__).with_name('scenes.json').read_text())
for f in sys.argv[1:]:
 p=Path(f);s=p.read_text()
 def swap(a,b):
  global s
  assert s.count(a)==1,(a[:150],s.count(a))
  s=s.replace(a,b,1)
 swap('const norm1228=x=>','// BANA_IDOL_CONTEXT_GRAMMAR_1233 — exact source groups only.\nnaturalPack1228.push(...'+json.dumps(pack,ensure_ascii=False,separators=(',',':'))+');\nconst norm1228=x=>')
 swap("   out.push({id:g.id,lesson:g.sourceLesson,title:g.title,explanation:", "   out.push({id:g.id,lesson:g.sourceLesson,title:g.title,original:g.raw,explanation:")
 swap("   if(!detail.length||seen.has(g.id))continue;","   if((!detail.length&&!g.raw?.notebookBlocks?.length&&!g.raw?.examples?.length&&!g.raw?.patterns?.length)||seen.has(g.id))continue;")
 swap("  const pane=tag('span','','bsf-grammar-explain');pane.setAttribute('role','group');\n  pane.append(tag('strong','大家的韓國語・第 '+m.g.lesson+' 課｜'+m.g.title),tag('span',m.g.explanation));\n  control.after(pane);", """  const pane=tag('div','','bsf-grammar-explain');pane.setAttribute('role','group');
  pane.append(tag('strong','大家的韓國語・第 '+m.g.lesson+' 課｜'+m.g.title));
  const raw=m.g.original;
  if(raw){
   if(raw.meaning)pane.append(tag('div',raw.meaning,'bgn-main-meaning'));
   const content=tag('div','','bsf-original-grammar-note');
   if((raw.contentBlocksVersion===1||raw.notebookBlocks?.length)&&root.banaGrammarNotebook?.html){
    content.innerHTML=root.banaGrammarNotebook.html(raw.notebookBlocks,raw.examples);
   }else{
    if(raw.patterns?.length){content.append(tag('b','句型'));for(const x of raw.patterns)if(x.kr||x.zh)content.append(tag('p',[x.kr,x.zh].filter(Boolean).join('\\n')));}
    if(raw.rule){const r=tag('p');if(root.banaGrammarRuleColors?.html)r.innerHTML=root.banaGrammarRuleColors.html(raw.rule,raw.ruleHighlights);else r.textContent=raw.rule;content.append(r);}
    if(raw.examples?.length){content.append(tag('b','例句'));for(const x of raw.examples)if(x.kr||x.zh)content.append(tag('p',[x.kr,x.zh,x.pronunciation].filter(Boolean).join('\\n')));}
    for(const x of [raw.explanation,raw.note])if(x)content.append(tag('p',x));
   }
   if(root.banaGrammarTipsHtml){const tips=tag('div');tips.innerHTML=root.banaGrammarTipsHtml(raw);content.append(tips);}
   pane.append(content);
  }else pane.append(tag('span',m.g.explanation));
  (control.closest('p.bws-kr')||control).after(pane);""")
 swap(" const note=tag('small','第 '+m.g.lesson+' 課・'+m.g.title,'bsf-grammar-label');control.append(note);\n","")
 start=s.index(' for(const m of grammar){\n  // Keep the yellow word')
 end=s.index('\n events.sort',start)
 s=s[:start]+""" for(const m of grammar){
  // No inserted badge, chapter title or duplicated Korean. The whole original
  // eojeol remains together; yellow target words retain priority if overlapping.
  let start=m.start;
  while(start>0&&/[가-힣]/u.test(plain[start-1]))start--;
  if(marks.some(w=>w.start<m.end&&w.end>start))continue;
  events.push({...m,start,form:plain.slice(start,m.end)});
 }"""+s[end:]
 swap("   if(grammarSeen.has(key)){if(!m.badge)kr.append(document.createTextNode(plain.slice(m.start,m.end)));}\n   else{kr.append(grammarButton1230(v,m,m.badge?'文法・'+m.form:m.form));grammarSeen.add(key);}","   if(grammarSeen.has(key))kr.append(document.createTextNode(plain.slice(m.start,m.end)));\n   else{kr.append(grammarButton1230(v,m,m.form));grammarSeen.add(key);}")
 # not extra layout overlay; replace original CSS where possible.
 swap("cursor:pointer;white-space:normal}\n #banaStoryFlowDialog .bsf-grammar-label","cursor:pointer;white-space:nowrap}\n #banaStoryFlowDialog .bsf-grammar-label")
 swap(" #banaStoryFlowDialog .bsf-grammar-label{font-size:.72em;margin-left:3px;color:#8d4c64;white-space:normal;text-decoration:none}"," #banaStoryFlowDialog .bws-kr{word-break:keep-all;overflow-wrap:break-word}\n #banaStoryFlowDialog .bsf-original-grammar-note{font-size:inherit;white-space:normal;overflow-wrap:break-word}\n #banaStoryFlowDialog .bsf-original-grammar-note p{white-space:pre-wrap}\n #banaStoryFlowDialog .bsf-original-grammar-note table{width:100%;max-width:100%;table-layout:auto}")
 swap(" #banaStoryFlowDialog .bsf-grammar-explain strong,#banaStoryFlowDialog .bsf-grammar-explain span{display:block}"," #banaStoryFlowDialog .bsf-grammar-explain > strong,#banaStoryFlowDialog .bsf-grammar-explain > span{display:block}\n #banaStoryFlowDialog .bsf-original-grammar-note .gbn-reading{display:grid;gap:12px;margin-top:10px}\n #banaStoryFlowDialog .bsf-original-grammar-note .gbn-read-block{border-top:1px solid #edc1d0;padding-top:8px}")
 p.write_text(s)
