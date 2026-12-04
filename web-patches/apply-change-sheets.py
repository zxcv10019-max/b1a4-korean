from pathlib import Path
import sys

HELPERS=r'''function changeSheetReading(b){let html=banaChangeSheets.html(b.changeSheet);if(b.type==='rules'){const original=copy(b);delete original.changeSheet;delete original.changeSheetEnabled;html+='<details class="bcs-legacy-note"><summary>原有內容（保留備查）</summary>'+ruleSectionsHTML(original)+'</details>'}return html}
function changeSheetEditor(ctx,b,body){banaChangeSheets.mount(body,b,{onChange:()=>changed(ctx),onStructure:run=>structural(ctx,run),registerColor:(field,record,key,rangeHolder)=>{if(rangeHolder){const proxy={text:field.value,textHighlights:rangeHolder[key]||[]};ctx.exampleColors.push({field,record:proxy,key:'text',commit:()=>{record[key]=field.value;rangeHolder[key]=banaTipTextColors.collect(field)}})}else ctx.exampleColors.push({field,record,key})}});if(b.type==='rules'){const original=copy(b);delete original.changeSheet;delete original.changeSheetEnabled;const more=el('details','bcs-legacy-note');more.append(el('summary','','原有內容（保留備查）'));const view=el('div');view.innerHTML=ruleSectionsHTML(original);more.append(view,button('回到原本編輯',()=>structural(ctx,()=>b.changeSheetEnabled=false)));body.append(more)}}
'''

def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8');r=Path(__file__).resolve().parent
 if 'bana-change-sheets-script' in s:return
 old="conjugation:'動詞變化表'"
 assert s.count(old)==1;s=s.replace(old,"conjugation:'變化對照表'",1)
 old="const b=newBlock(type);if(kind.startsWith('tip:')"
 assert s.count(old)==1;s=s.replace(old,"const b=newBlock(type);if(type==='conjugation'&&window.banaChangeSheets){b.changeSheet=banaChangeSheets.create();b.changeSheetEnabled=true;b.title='變化對照表'}if(kind.startsWith('tip:')",1)
 old="['text','rules','examples'];for(const type of commonTypes)"
 assert s.count(old)==1;s=s.replace(old,"['text','rules','conjugation'];for(const type of commonTypes)",1)
 old="['單字與表格',['vocab','conjugation','comparison']],['對照與補充',['contrast','equivalent','extra','notice','custom']]"
 assert s.count(old)==1;s=s.replace(old,"['例句與對照',['examples','contrast','equivalent']],['單字與補充',['vocab','comparison','extra','notice','custom']]",1)
 old='function tableEditor(ctx,b,body){'
 assert s.count(old)==1;s=s.replace(old,HELPERS+old+"if(b.changeSheet&&b.changeSheetEnabled!==false&&window.banaChangeSheets){changeSheetEditor(ctx,b,body);return}",1)
 old='function ruleSectionsEditor(ctx,b,body){'
 new="""function ruleSectionsEditor(ctx,b,body){
 if(b.changeSheet&&b.changeSheetEnabled!==false&&window.banaChangeSheets){changeSheetEditor(ctx,b,body);return}
 if(window.banaChangeSheets){const help=el('div','bcs-convert-callout');help.append(el('div','','多時態或多種說法，可以放在同一張對照表。'),button(b.changeSheet?'回到變化對照表':'整理成變化對照表',()=>structural(ctx,()=>{if(!b.changeSheet)b.changeSheet=banaChangeSheets.fromRules(b);b.changeSheetEnabled=true})));body.append(help)}"""
 assert s.count(old)==1;s=s.replace(old,new,1)
 old="let body='';if(b.type==='conjugation'||b.type==='comparison')"
 new="let body='';if(b.changeSheet&&b.changeSheetEnabled!==false&&window.banaChangeSheets)body=changeSheetReading(b);else if(b.type==='conjugation'||b.type==='comparison')"
 assert s.count(old)==1;s=s.replace(old,new,1)
 old="return b.type==='rules'&&!str(b.text).trim()"
 assert s.count(old)==1;s=s.replace(old,"return b.type==='rules'&&!(b.changeSheet&&b.changeSheetEnabled!==false)&&!str(b.text).trim()",1)
 old='for(const {field,record,key} of ctx?.exampleColors||[])'
 assert s.count(old)==1;s=s.replace(old,'for(const {field,record,key,commit} of ctx?.exampleColors||[])',1)
 old="record[key+'Highlights']=ranges;}}"
 assert s.count(old)==1;s=s.replace(old,"record[key+'Highlights']=ranges;if(commit)commit();}}",1)
 s=s.replace('</head>','<style id="bana-change-sheets-style">'+(r/'change-sheets.css').read_text(encoding='utf-8')+'</style>\n</head>',1)
 s=s.replace('</body>','<script id="bana-change-sheets-script">'+(r/'change-sheets.js').read_text(encoding='utf-8')+'</script>\n</body>',1);p.write_bytes(s.encode('utf-8'))

if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
