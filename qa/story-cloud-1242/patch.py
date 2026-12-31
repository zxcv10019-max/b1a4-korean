from pathlib import Path
import sys
helper=(Path(__file__).resolve().parent/'helper.js').read_text()
for file in sys.argv[1:]:
 p=Path(file);s=p.read_text()
 assert 'BANA_HISTORICAL_MAKEUP_1241:' in s and 'BANA_HISTORICAL_CLOUD_1242:' not in s
 def swap(a,b):
  global s
  assert s.count(a)==1,(file,s.count(a),a[:150])
  s=s.replace(a,b,1)
 swap('async function historicalLaunch1241(v,item){',helper+'\nasync function historicalLaunch1241(v,item){')
 start=s.index('  const existing=reviewLoad(v.id).find(x=>x.key===item.key&&x.story);',s.index('async function historicalLaunch1241(v,item){'))
 end=s.index('  v.attempt=attempt;',start)
 s=s[:start]+'''  const result=await historicalGenerate1242(v.id,item);
  if(view!==v||!historicalOwner1241(v.id))return;
  if(result.row){drawStoryHistory(v,result.row);return;}
  const attempt=result.attempt;
'''+s[end:]
 swap('return {jobs,errors,history,conflicts:data.conflicts,warnings:data.warnings};','return {jobs:jobs.flatMap(item=>historicalPartition1242(id,item)),errors,history,conflicts:data.conflicts,warnings:data.warnings};')
 swap("historyScopeName(item.scope)+'・補做第 '+(item.index||i+1)+' 組（'+item.rows.length+' 字）'","historyScopeName(item.scope)+'・補做第 '+(item.index||i+1)+' 組'+(item.parts1242?'・第 '+item.part1242+'/'+item.parts1242+' 篇原組情境':'')+'（'+item.rows.length+' 字）'")
 p.write_text(s);print('BANA 1242 historical cloud reading and deterministic supplemental source:',p)
