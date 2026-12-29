from pathlib import Path
import sys,json
root=Path(__file__).parent
scenes=json.loads((root/'scenes.json').read_text())
custom=json.loads((root/'choices.json').read_text())
for name in sys.argv[1:]:
 p=Path(name);s=p.read_text()
 key="const norm1228=x=>"
 assert s.count(key)==1
 s=s.replace(key,"// BANA_STORY_NINE_GROUPS_1229\nnaturalPack1228.push(..."+json.dumps(scenes,ensure_ascii=False,separators=(',',':'))+");\n"+key)
 key="const alternatives=[...(context?.choices||[]),...(custom[w.term]||[]),"
 assert s.count(key)==1
 s=s.replace(key,"const extraChoices1229="+json.dumps(custom,ensure_ascii=False,separators=(',',':'))+";\n   const alternatives=[...(extraChoices1229[w.term]||[]),...(context?.choices||[]),...(custom[w.term]||[]),")
 p.write_text(s)
