from pathlib import Path
import sys

TIDY=r'''function tidySheetFields(sheet){
 if(!sheet)return sheet;const next=copy(sheet);next.overview=S(next.overview);const oldOverview=next.overview;
 for(const group of next.groups||[]){
  const oldCondition=S(group.condition).trim(),previous=(next.previousConditions||[]).filter(x=>x.groupId===group.id),labels=[...new Set((group.rows||[]).map(r=>S(r.label).trim()).filter(x=>/收尾音|母音|받침/.test(x)))];
  if(!group.ruleNoteConfigured){const labelRule=labels.length===1?labels[0]:'',recovered=labelRule||oldCondition||previous.at(-1)?.text||'';if(!S(group.ruleNote).trim())group.ruleNote=recovered;group.ruleNoteHighlights=group.ruleNoteHighlights||(labelRule&&labelRule!==oldCondition&&labelRule!==previous.at(-1)?.text?[]:oldCondition?group.conditionHighlights:previous.at(-1)?.highlights)||[];group.ruleNoteConfigured=true}
  if(oldCondition){next.previousConditions??=[];if(!previous.some(p=>p.text===oldCondition))next.previousConditions.push({groupId:group.id,base:group.base,text:group.condition,highlights:group.conditionHighlights||[]});group.condition='';group.conditionHighlights=[]}
  for(const row of group.rows||[])if(S(row.label).trim()&&S(row.label).trim()===S(group.ruleNote).trim()&&/收尾音|母音|받침/.test(row.label)){group.previousRuleLabels??=[];group.previousRuleLabels.push({rowId:row.id,label:row.label});row.label=''}
  for(const p of previous){const generated=group.base+'：'+p.text;next.overview=next.overview.split('\n').filter(line=>line!==generated).join('\n')}
 }
 if(oldOverview!==next.overview&&window.banaGrammarRuleColors)next.overviewHighlights=banaGrammarRuleColors.rebase(oldOverview,next.overview,next.overviewHighlights||[]);return next;
}'''

def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8');r=Path(__file__).resolve().parent
 if 'bana-sheet-group-rules-script' in s:
  start=s.index('function tidySheetFields(');end=s.index('\nfunction create(',start);s=s[:start]+TIDY+s[end:];p.write_bytes(s.encode('utf-8'));return
 start=s.index('function tidySheetFields(');end=s.index('\nfunction create(',start);s=s[:start]+TIDY+s[end:]
 old='window.banaChangeSheets={create,fromRules,html,mount};'
 assert s.count(old)==1;s=s.replace(old,'window.banaChangeSheets={normalize:tidySheetFields,create,fromRules,html,mount};',1)
 s=s.replace('</head>','<style id="bana-sheet-group-rules-style">'+(r/'sheet-group-rules.css').read_text(encoding='utf-8')+'</style>\n</head>',1)
 s=s.replace('</body>','<script id="bana-sheet-group-rules-script">'+(r/'sheet-group-rules.js').read_text(encoding='utf-8')+'</script>\n</body>',1);p.write_bytes(s.encode('utf-8'))

if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
