from pathlib import Path
import sys
folder=Path(__file__).parent
for f in map(Path,sys.argv[1:]):
 s=f.read_text()
 def replace(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a))
  s=s.replace(a,b,1)
 assert 'BANA_FOREST_SCENE_1161' in s
 replace('<meta name="bana-content-version" content="1161">','<meta name="bana-content-version" content="1162">')
 replace('</head>','<style>\n'+(folder/'lower.css').read_text()+'\n</style>\n</head>')
 replace('function forestSceneDraw(panel,p){',(folder/'lower.js').read_text()+'\nfunction forestSceneDraw(panel,p){')
 replace("title.append(node('strong','☀ 白天核心 '+completed+'／'+rows.length));","const available=rows.filter(([k])=>p.e.available?.[k]===true);\n  title.append(node('strong','☀ 白天核心 '+available.filter(([k])=>p.state[k]===true).length+'／'+available.length));")
 replace("const plot=node('span',isDone?'✓':'✿');plot.dataset.done=String(isDone);","const scheduled=p.e.available?.[k]===true;const plot=node('span',!scheduled?'·':isDone?'✓':'✿');plot.dataset.done=String(scheduled&&isDone);plot.dataset.optional=String(!scheduled);")
 replace("const status=isDone?'✓ 已完成':(!p.e.available?.[k]?({grammar:'待 P2',dialogue:'待 P2',redo:'無待重做'}[k]||'未開放'):'待練習');","const status=forestTaskStatus(k,p);\n    card.dataset.done=String(isDone);card.dataset.locked=String(!!p.blocked&&k!=='redo'&&p.e.available?.[k]===true);")
 replace("""card.addEventListener('click',()=>{
      const target=panel.querySelector('[data-course-p1-item="'+k+'"]');
      if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'center'});}
    });""","card.addEventListener('click',()=>forestUseCard(panel,k,p));")
 replace("      if(action){action.focus({preventScroll:true});action.scrollIntoView({block:'center'});}","      if(action){action.click();target.querySelector('[data-course-p1-sprint-pane]:not([hidden])')?.scrollIntoView({block:'start'});}")
 replace("  panel.append(check,courseSprintPanel(p));","  const sprintPanel=courseSprintPanel(p);sprintPanel.hidden=!p.coreDone;\n  panel.append(check,sprintPanel);")
 replace("  forestSceneDraw(panel,p);\n}\nfunction render(){","  forestSceneDraw(panel,p);\n  forestDecorateDetails(panel,p,list,check);\n}\nfunction render(){")
 f.write_text(s)
