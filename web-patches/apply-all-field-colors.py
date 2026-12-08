from pathlib import Path
import sys,re
def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8');root=Path(__file__).resolve().parent
 if 'bana-all-field-colors-script' in s:return
 def change(old,new,count=1):
  nonlocal s
  assert s.count(old)==count,'All-field colors anchor: '+old
  s=s.replace(old,new)
 # Persist and render titles in the reminder model.
 change("card.querySelectorAll('[data-tip-field]').forEach(input=>x[input.dataset.tipField]=input.value);","card.querySelectorAll('[data-tip-field]').forEach(input=>{const key=input.dataset.tipField;x[key]=input.value;if(input.banaColorEditor)x[key+'Highlights']=banaTipTextColors.collect(input)});")
 change("banaTipTextColors.mount(card.querySelector('[data-tip-field=\"content\"]'),rows[i].contentHighlights||[]);","card.querySelectorAll('input[data-tip-field],textarea[data-tip-field]').forEach(f=>banaTipTextColors.mount(f,rows[i][f.dataset.tipField+'Highlights']||[]));")
 change("if(x.kind==='similar'){x.similarExamples=","for(const key of ['title','wrong','right','kr','reading','zh'])if(raw[key+'Highlights'])x[key+'Highlights']=x[key]===raw[key]?raw[key+'Highlights']:banaTipTextColors.trim(raw[key],raw[key+'Highlights']);if(x.kind==='similar'){x.similarExamples=")
 # Add colors to the existing controls without changing their layout or field types.
 a=s.index('function input(ctx');s=s[:a]+"function colorPlainInput(ctx,record,key,field){if(!field||field.banaColorEditor)return;if(['krStageLabel','label'].includes(key))field.dataset.ruleExampleKey=key;banaTipTextColors.mount(field,record[key+'Highlights']||[]);field.banaColorEditor.editor.classList.add('bana-color-single');ctx.exampleColors.push({field,record,key});const keep=()=>{record[key]=field.value;record[key+'Highlights']=banaTipTextColors.collect(field);changed(ctx)};field.addEventListener('input',keep);field.parentElement.addEventListener('click',keep);field.parentElement.addEventListener('keyup',keep)}\n"+s[a:]
 a=s.index("const fields=el('div','cb-formula-fields');");b=s.index('\n const ops=',a)
 s=s[:b]+"\n for(const [i,f]of [...fields.querySelectorAll('textarea')].entries()){colorPlainInput(ctx,r,i===0?'kr':'zh',f);f.parentElement.addEventListener('click',promote)}"+s[b:]
 change("if((['contrast','equivalent'].includes(b.type)||b.type==='examples'&&ctx.kind!=='daily'&&['kr','zh'].includes(key))&&window.banaTipTextColors)","if(ctx.kind!=='daily'&&window.banaTipTextColors)")
 change(";firstLabel.classList.add('cb-first-step-label');",";colorPlainInput(ctx,r,'krStageLabel',firstLabel.querySelector('input'));firstLabel.classList.add('cb-first-step-label');")
 change("chain.append(box)});","colorPlainInput(ctx,step,'label',box.querySelector('input'));chain.append(box)});")
 change('compactRuleExample(e.krStageLabel,[])','compactRuleExample(e.krStageLabel,e.krStageLabelHighlights||[])')
 change('compactRuleExample(step.label,[])','compactRuleExample(step.label,step.labelHighlights||[])')
 # Free text uses the same palette as every other content field.
 a=s.index('function textEditor(ctx,');b=s.index('\nfunction ',a+1);part=s[a:b];x=part.index(' if(window.banaGrammarRuleColors)for');y=part.index('body.append(tools,text);',x)
 part=part[:x]+" body.append(tools,text);if(window.banaTipTextColors){banaTipTextColors.mount(text,b.highlights||[]);const record={text:b.text,textHighlights:b.highlights||[]};ctx.exampleColors.push({field:text,record,key:'text',commit:()=>{b.text=text.value;b.highlights=banaTipTextColors.collect(text)}})}"+part[y+len('body.append(tools,text);'):];s=s[:a]+part+s[b:]
 # Generic table headings and cells.
 change("th.append(input(ctx,c.name,v=>c.name=v,{label:'欄位名稱 '+(i+1)}));","th.append(equivalentField(ctx,c,'name','欄位名稱 '+(i+1)));")
 change("td.append(input(ctx,r.cells?.[c.id]||'',v=>{r.cells??={};r.cells[c.id]=v},{multi:true,label:'第 '+(i+1)+' 列 '+c.name}));","r.cells??={};r.cellHighlights??={};const adapter={text:r.cells[c.id]||'',textHighlights:r.cellHighlights[c.id]||[]},box=equivalentField(ctx,adapter,'text','第 '+(i+1)+' 列 '+c.name),f=box.querySelector('textarea');ctx.exampleColors.push({field:f,record:adapter,key:'text',commit:()=>{r.cells[c.id]=f.value;r.cellHighlights[c.id]=banaTipTextColors.collect(f)}});td.append(box);")
 a=s.index('function reading(items,');b=s.index('\nfunction ',a+1);part=s[a:b]
 part=part.replace('esc(c.name)','rich(c.name,c.nameHighlights||[])').replace("rich(r.cells?.[c.id]||'')","rich(r.cells?.[c.id]||'',r.cellHighlights?.[c.id]||[])").replace('esc(r.kr)','rich(r.kr,r.krHighlights||[])').replace('esc(r.zh)','rich(r.zh,r.zhHighlights||[])').replace('rich(r.kr)','rich(r.kr,r.krHighlights||[])').replace('rich(r.zh)','rich(r.zh,r.zhHighlights||[])');s=s[:a]+part+s[b:]
 # Legacy rule text fields also retain their colors in reading.
 a=s.index('function ruleContentsHTML(');b=s.index('\nfunction ',a+1);part=s[a:b]
 for key in ['part','form','description','exampleZh']:part=part.replace('rich(r.'+key+')','rich(r.'+key+',r.'+key+'Highlights||[])')
 part=part.replace("rich(r.example||'')","rich(r.example||'',r.exampleHighlights||[])");s=s[:a]+part+s[b:]
 # Equivalent-column labels.
 a=s.index("labels.append(labeled(key==='firstLabel'");b=s.index(';body.append(labels',a)
 s=s[:a]+"labels.append(equivalentField(ctx,b,key,key==='firstLabel'?'左欄名稱（選填）':'右欄名稱（選填）'))"+s[b:]
 change("'<small>'+esc(label)+'</small>'","'<small>'+rich(label,b[side+'LabelHighlights']||[])+'</small>'")
 # Latest worksheet reader overrides its original renderer.
 a=s.index('<script id="bana-sheet-group-rules-script">');b=s.index('</script>',a);part=s[a:b].replace('esc(c.name)','rich(c.name,c.nameHighlights||[])').replace('esc(r.label)','rich(r.label,r.labelHighlights||[])');s=s[:a]+part+s[b:]
 # Main title/meaning are plain-text metadata plus highlight ranges.
 change('  const meaning = document.getElementById("gramMeaning").value.trim();','  const titleHighlights=banaTipTextColors.trim(document.getElementById("gramTitle").value,banaTipTextColors.collect(document.getElementById("gramTitle")));\n  const meaningHighlights=banaTipTextColors.trim(document.getElementById("gramMeaning").value,banaTipTextColors.collect(document.getElementById("gramMeaning")));\n  const meaning = document.getElementById("gramMeaning").value.trim();')
 change('title, meaning, categoryId, level, rule, ruleHighlights, notebookBlocks','title, meaning, titleHighlights, meaningHighlights, categoryId, level, rule, ruleHighlights, notebookBlocks',2)
 for key in ['title','meaning']:s=s.replace('esc(g.'+key+')',"(window.banaAllFieldColors?.rich(g."+key+',g.'+key+'Highlights)||esc(g.'+key+'))')
 for tag,marker,name in [('style','bana-all-field-colors-style','all-field-colors.css'),('script','bana-all-field-colors-script','all-field-colors.js')]:
  block='<'+tag+' id="'+marker+'">'+(root/name).read_text(encoding='utf-8')+'</'+tag+'>'
  s=s.replace('</head>' if tag=='style' else '</body>',block+('\n</head>' if tag=='style' else '\n</body>'),1)
 # Refresh the floating palette after removing its label/textarea-only assumptions.
 content=(root/'floating-palette.js').read_text(encoding='utf-8');s=re.sub('<script id="bana-floating-palette-script">[\\s\\S]*?</script>',lambda _:'<script id="bana-floating-palette-script">'+content+'</script>',s,count=1)
 p.write_bytes(s.encode('utf-8'))
if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
