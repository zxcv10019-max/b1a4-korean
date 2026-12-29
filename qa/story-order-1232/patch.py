from pathlib import Path
import sys
for f in sys.argv[1:]:
 p=Path(f);s=p.read_text()
 def swap(a,b):
  global s
  assert s.count(a)==1,(str(p),a[:100],s.count(a))
  s=s.replace(a,b,1)
 swap("function openStoryHistory(source,trigger,selectedDay=null,afterSync=false){", """// BANA_STORY_ORDER_GRAMMAR_1232 — display-only order, one note per grammatical concept per story.
function orderedHistory1232(rows){
 const episode=row=>{const m=String(row.story?.title||'').match(/偶像短劇・第\\s*(\\d+)\\s*集/u);return m?Number(m[1]):Number.MAX_SAFE_INTEGER;};
 return rows.map((row,i)=>({row,i})).sort((a,b)=>b.row.day-a.row.day||String(a.row.scope).localeCompare(String(b.row.scope))||episode(a.row)-episode(b.row)||a.i-b.i).map(x=>x.row);
}
function openStoryHistory(source,trigger,selectedDay=null,afterSync=false){""")
 swap("for(const row of rows.filter(r=>r.day===Number(select.value))){","for(const row of orderedHistory1232(rows.filter(r=>r.day===Number(select.value)))){")
 swap("function renderReadableParagraph(p,v,targets,marked){","function renderReadableParagraph(p,v,targets,marked,grammarSeen=new Set()){")
 swap("  else kr.append(grammarButton1230(v,m,m.badge?'文法・'+m.form:m.form));at=m.end;}","""  else {
   const key=JSON.stringify([m.g.lesson,m.g.title]);
   if(grammarSeen.has(key)){if(!m.badge)kr.append(document.createTextNode(plain.slice(m.start,m.end)));}
   else{kr.append(grammarButton1230(v,m,m.badge?'文法・'+m.form:m.form));grammarSeen.add(key);}
  }at=m.end;}""")
 swap(" const sheet=tag('section','','bws-story bsf-paper');\n for(const p of v.story.paragraphs){\n  const kr=renderReadableParagraph(p,v,v.job.batch.targets,marked);"," const sheet=tag('section','','bws-story bsf-paper'),grammarSeen=new Set();\n for(const p of v.story.paragraphs){\n  const kr=renderReadableParagraph(p,v,v.job.batch.targets,marked,grammarSeen);")
 swap(" const paper=tag('section','','bws-story bsf-paper'),translations=[];\n for(const p of row.story.paragraphs){\n  const kr=renderReadableParagraph(p,v,targets,true);"," const paper=tag('section','','bws-story bsf-paper'),translations=[],grammarSeen=new Set();\n for(const p of row.story.paragraphs){\n  const kr=renderReadableParagraph(p,v,targets,true,grammarSeen);")
 swap(" const paper=tag('section','','bws-story bsf-paper');\n for(const p of story.paragraphs){const kr=renderReadableParagraph(p,v,targets,reading);"," const paper=tag('section','','bws-story bsf-paper'),grammarSeen=new Set();\n for(const p of story.paragraphs){const kr=renderReadableParagraph(p,v,targets,reading,grammarSeen);")
 p.write_text(s)
