from pathlib import Path
import sys,re
base=Path(__file__).parent
js=(base/'forest.js').read_text().replace('__FOREST_ART__',(base/'art.json').read_text())
css=(base/'forest.css').read_text()
for f in map(Path,sys.argv[1:]):
 s=f.read_text()
 assert 'BANA_SHARED_DICTATION_1160' in s and 'BANA_FOREST_SCENE_1161' not in s
 def sub(a,b):
  global s
  assert s.count(a)==1,(f,a,s.count(a))
  s=s.replace(a,b)
 sub('<meta name="bana-content-version" content="1160">','<meta name="bana-content-version" content="1161">')
 sub('</head>','<style>\n'+css+'\n</style>\n</head>')
 sub('function renderPanel(panel,p){',js+'\nfunction renderPanel(panel,p){')
 sub('if(control)courseCheckSet(control,p);\n    return;', 'if(control)courseCheckSet(control,p);\n    forestSceneDraw(panel,p);\n    return;')
 # Hook only after the existing course UI, buttons, and authoritative evidence render.
 mark="  panel.append(node('p','連續 '+streak+' 個完成日。每日核心與已開放的衝刺任務都完成才計；複習日不打斷。'));"
 sub(mark,mark+'\n  forestSceneDraw(panel,p);')
 sub('if(check)courseCheckSet(check,courseReady(model()));','if(check){const view=courseReady(model());courseCheckSet(check,view);forestSceneDraw(by(id),view);}')
 f.write_text(s)
