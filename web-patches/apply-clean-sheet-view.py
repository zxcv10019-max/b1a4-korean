from pathlib import Path
import sys

EDITOR=r'''function changeSheetEditor(ctx,b,body){banaChangeSheets.mount(body,b,{onChange:()=>changed(ctx),onStructure:run=>structural(ctx,run),registerColor:(field,record,key,rangeHolder)=>{if(rangeHolder){const proxy={text:field.value,textHighlights:rangeHolder[key]||[]};ctx.exampleColors.push({field,record:proxy,key:'text',commit:()=>{record[key]=field.value;rangeHolder[key]=banaTipTextColors.collect(field)}})}else ctx.exampleColors.push({field,record,key})}})}'''

def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8')
 if 'bana-clean-sheet-view-style' in s:return
 for name,source in [('changeSheetReading',"function changeSheetReading(b){return banaChangeSheets.html(b.changeSheet)}"),('changeSheetEditor',EDITOR)]:
  start=s.index('function '+name+'(');end=s.index('\nfunction ',start+1);s=s[:start]+source+s[end:]
 s=s.replace('</head>','<style id="bana-clean-sheet-view-style">.bcs-editor{margin-bottom:5px}</style>\n</head>',1);p.write_bytes(s.encode('utf-8'))

if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
