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
 swap('for(const [i,g] of bulkGroups(r.rows).entries()){','for(const [i,g] of historicalArchiveGroups1242(id,r).entries()){')
 swap("const chunks=bulkGroups(raw),signature=recordKey(scope,day)+'|'+makeupSignature(raw);","const chunks=typeof historicalArchiveGroups1242==='function'&&historicalDate1241(day)?historicalArchiveGroups1242(id,{...r,source:scope==='topik'?'topik':'daily',rows:raw}):bulkGroups(raw),signature=recordKey(scope,day)+'|'+makeupSignature(raw);")
 swap(" return {records,errors};\n}\nasync function bulkGenerateItem(id,item){"," return {records:typeof historicalBulkRecords1242==='function'?await historicalBulkRecords1242(id,records,errors):records,errors};\n}\nasync function bulkGenerateItem(id,item){")
 swap("async function bulkGenerateItem(id,item){\n bulkAssertLocal(id);","async function bulkGenerateItem(id,item){\n bulkAssertLocal(id);\n if(typeof historicalBulkGenerate1242==='function'&&historicalDate1241(item.day))return historicalBulkGenerate1242(id,item);")
 swap("const oldStory=batch.stories?.[phase]||histKeys.has(JSON.stringify([scope,day,phase,makeupSignature(batch.targets)]));","const oldStory=batch.stories?.[phase]||histKeys.has(JSON.stringify([scope,day,phase,makeupSignature(batch.targets)]))||(typeof historicalExact1242==='function'&&historicalDate1241(day)&&history.some(x=>x.day===day&&x.scope===scope&&x.story&&!String(x.story.title||'').startsWith('短考・')&&historicalExact1242(x.rows,batch.targets,scope)));")
 swap(" async function sync(id,local){\n  guard(id);const today=now(),before=server(await refs(id).get({source:'server'}),id);"," async function readHistorical(id,before){\n  guard(id);check(dayOK(before)&&before<=now()+1);const doc=server(await refs(id).get({source:'server'}),id),records=[];\n  for(const [key,value] of Object.entries(doc)){if(!key.startsWith(PREFIX)||!/^\\d{4}_\\d{2}$/.test(key.slice(PREFIX.length)))continue;const packet=await validate(value,key,now());guard(id);for(const r of Object.values(packet.records))if(r.day<before&&['daily','topik','bubble'].includes(r.scope))records.push(r);}\n  return records;\n }\n async function sync(id,local){\n  guard(id);const today=now(),before=server(await refs(id).get({source:'server'}),id);")
 swap("return Object.freeze({active,readDay,sync,sourceRows});","return Object.freeze({active,readDay,readHistorical,sync,sourceRows});")
 p.write_text(s);print('BANA 1242 historical cloud reading and deterministic supplemental source:',p)
