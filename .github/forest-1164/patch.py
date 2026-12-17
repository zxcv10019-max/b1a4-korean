from pathlib import Path
import sys
for f in map(Path,sys.argv[1:]):
 s=f.read_text(encoding='utf-8')
 def rep(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a),str(f))
  s=s.replace(a,b,1)
 assert 'BANA_FOREST_DIALOGUE_ROUTE_1163' in s
 rep('<meta name="bana-content-version" content="1163">','<meta name="bana-content-version" content="1164">')
 rep('function launch(task,day){','// BANA_FOREST_DIRECT_TASKS_1164: allow opening a task without marking overdue work complete.\nfunction launch(task,day){')
 rep('  if(!p.active||today&&p.review||!today&&!isCarry||today&&p.blocked)return;', '  if(!p.active||today&&p.review||!today&&!isCarry)return;')
 rep('    if(!olEngine().plan(load().start,day))','    if(!olEngine()?.plan(load().start,day))')
 rep('    },p.blocked||p.review));','    },p.review));')
 rep("    if(k==='redo')return '無待重做';","    if(k==='redo')return '無待重做';")
 rep("  if(k==='grammar')return '今日練習';","  if(k==='grammar')return '今日練習';\n  if(k==='redo'&&p.e.localDue)return p.e.localDue+' 字到期';")
 rep("  if(action){action.click();return;}\n  forestShowDetails(panel,k);","  const reference=k==='grammar'?row?.querySelector('[data-course-p1-action=grammar-note]:enabled'):null;\n  if(action||reference){(action||reference).click();return;}\n  forestShowDetails(panel,k);")
 rep("card.dataset.locked=String(!!p.blocked&&k!=='redo'&&p.e.available?.[k]===true);","card.dataset.locked=String(k==='redo'&&!p.e.available?.[k]);")
 rep('    if(li.querySelector(\'button:disabled\'))li.prepend(node(\'p\',forestLockReason(p)));','')
 rep("    carry.append(title,node('p','先補下列項目，再開始今天的新內容。單字只接續原本那份，不補發另一份新字。'));","    carry.append(title,node('p','可先開今天的練習。下列項目補完前不能打卡；補單字只接續原本那份。'));")
 rep("  redo.append(node('h4','先做錯題與到期複習'));","  redo.append(node('h4','錯題與到期複習'));\n  if(p.blocked)redo.append(node('p','可先做其他科，未完成的補進度和到期複習仍須做完才能打卡。'));")
 rep("""      actionRow(li,'topik-word',p.day,'TOPIK 30 字',p.blocked);
      actionRow(li,'daily-word',p.day,'每日必背測驗',p.blocked);
      if(e.lesson.wordItems.length)actionRow(li,'textbook',p.day,'考第 '+e.lesson.lesson+' 課單字',p.blocked);""","""      actionRow(li,'topik-word',p.day,'TOPIK 30 字');
      actionRow(li,'daily-word',p.day,'每日必背測驗');
      if(e.lesson.wordItems.length)actionRow(li,'textbook',p.day,'考第 '+e.lesson.lesson+' 課單字');""")
 rep("    if(kind==='grammar'&&e.grammarPlan)actionRow(li,kind,p.day,'做今日既有文法測驗',p.blocked);","    if(kind==='grammar'&&e.grammarPlan)actionRow(li,kind,p.day,'做今日既有文法測驗');")
 rep(":'開始／繼續作答'),p.blocked);",":'開始／繼續作答'));")
 rep("  if(p?.active&&!p.blocked&&!p.review){launch('listen',p.day);return true;}","  if(p?.active&&!p.review){launch('listen',p.day);return true;}")
 rep("    p.review?'今天只排複習和補進度。':'先完成上方補進度與到期題，再開始今天的聽力。';","    '今天只排複習和補進度。';")
 rep('// These original buttons remain visible for the existing route but cannot bypass the daily carry gate.','// Keep the scheduled review-only day on both the original and the checklist routes.')
 rep("  if(!p.active||!p.blocked&&!p.review)return;","  if(!p.active||!p.review)return;")
 rep("  issue=p.review?'今天只安排複習與補進度。':'先完成每日清單上方的補進度與到期題。';render();","  issue='今天只安排複習與補進度。';render();")
 f.write_text(s,encoding='utf-8')
