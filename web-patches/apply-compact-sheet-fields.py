from pathlib import Path
import sys

JS=r'''function tidySheetFields(sheet){
 if(!sheet)return sheet;const next=copy(sheet);next.overview=S(next.overview);let added=false;
 for(const group of next.groups||[]){if(!S(group.condition).trim())continue;const text=S(group.condition).trim();if(!next.overview.includes(text)){next.overview+=(next.overview?'\n':'')+(group.base?group.base+'：':'')+text;added=true}next.previousConditions??=[];next.previousConditions.push({groupId:group.id,base:group.base,text:group.condition,highlights:group.conditionHighlights||[]});group.condition='';group.conditionHighlights=[]}
 return next;
}
'''

CSS='''<style id="bana-compact-sheet-fields-style">
#grammarEditorMask#grammarEditorMask .bcs-word-fields .bn-direct-color-input,
#grammarEditorMask#grammarEditorMask .bcs-word-fields textarea.bcs-input,
.bcs-word-fields .bn-direct-color-input,.bcs-word-fields textarea.bcs-input{box-sizing:border-box!important;min-height:36px!important;height:auto!important;max-height:150px!important;padding:6px 8px!important;line-height:1.5!important;font-size:16px!important;overflow-y:auto!important;resize:none!important}
#grammarEditorMask#grammarEditorMask .bcs-editor>.bcs-field>.bn-direct-color-input,
.bcs-editor>.bcs-field>.bn-direct-color-input{min-height:52px!important;height:auto!important;max-height:150px!important;padding:6px 8px!important;line-height:1.5!important;overflow-y:auto!important}
.bcs-word-fields{gap:8px}.bcs-word-group{padding:8px;margin:8px 0}.bcs-group-head{margin-bottom:5px}
</style>'''

def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8')
 if 'bana-compact-sheet-fields-style' in s:return
 start=s.index('<script id="bana-change-sheets-script">');end=s.index('</script>',start);part=s[start:end]
 old='function create(){'
 assert part.count(old)==1;part=part.replace(old,JS+old,1)
 old='sheet.overview=notes.join(\'\\n\');return sheet;'
 assert part.count(old)==1;part=part.replace(old,"sheet.overview=notes.join('\\n');return tidySheetFields(sheet);",1)
 old="function html(sheet){if(!sheet)return'';const cs="
 assert part.count(old)==1;part=part.replace(old,"function html(sheet){if(!sheet)return'';sheet=tidySheetFields(sheet);const cs=",1)
 old='const s=b.changeSheet,root='
 assert part.count(old)==1;part=part.replace(old,'b.changeSheet=tidySheetFields(b.changeSheet);const s=b.changeSheet,root=',1)
 old="group.append(head,info,field(g,'condition','使用條件（選填）',{placeholder:'例如：有收尾音／無收尾音'}));"
 assert part.count(old)==1;part=part.replace(old,'group.append(head,info);',1)
 s=s[:start]+part+s[end:];s=s.replace('</head>',CSS+'\n</head>',1);p.write_bytes(s.encode('utf-8'))

if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
