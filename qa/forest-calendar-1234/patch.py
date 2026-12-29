from pathlib import Path
import sys
d=Path(__file__).parent
cs=(d/'calendar_story.js').read_text()
cf=(d/'calendar_forest.js').read_text()
style=(d/'calendar.css').read_text()
for f in sys.argv[1:]:
 p=Path(f);s=p.read_text()
 def swap(a,b):
  global s
  assert s.count(a)==1,(a[:150],s.count(a))
  s=s.replace(a,b,1)
 # Place within original stylesheet context. Keep original font and styles unchanged.
 anchor='<style id="bana-desktop-wide-1204">' if '<style id="bana-desktop-wide-1204">' in s else '</head>'
 swap(anchor,'<style id="bana-forest-calendar-1234">\n'+style+'\n</style>\n'+anchor)
 swap('function storyStats1230(source,d=today()){',cs+'\nfunction storyStats1230(source,d=today()){')
 swap('root.BanaIntegratedStories=Object.freeze({storyStats:storyStats1230,','root.BanaIntegratedStories=Object.freeze({calendarSummary:calendarSummary1234,calendarOpen:calendarOpen1234,calendarMakeup:calendarMakeup1234,storyStats:storyStats1230,')
 swap(" const days=[...new Set(rows.map(x=>x.day))];\n const select=tag('select');"," const days=[...new Set(rows.map(x=>x.day))];\n if(Number.isInteger(selectedDay)&&!days.includes(selectedDay))days.push(selectedDay);\n days.sort((a,b)=>b-a);\n const select=tag('select');")
 swap("  for(const row of orderedHistory1232(rows.filter(r=>r.day===Number(select.value)))){","  const chosen=orderedHistory1232(rows.filter(r=>r.day===Number(select.value)));\n  if(!chosen.length)list.append(tag('p','這一天沒有保存的可讀故事；不會跳到其他日期。'));\n  for(const row of chosen){")
 swap("dlg.addEventListener('close',()=>{const old=view;view=null;root.BanaStoryAudio?.stopWithin?.(dlg);old?.trigger?.focus({preventScroll:true});});","dlg.addEventListener('close',()=>{const old=view;view=null;root.BanaStoryAudio?.stopWithin?.(dlg);old?.trigger?.focus({preventScroll:true});if(typeof Event==='function')root.dispatchEvent?.(new Event('bana-story-calendar-refresh'));});")
 swap("   libraryCache={id,archive:result.archive};\n   const restored=restoreLibrary1230(id,result.archive);","   libraryCache={id,archive:result.archive};\n   const restored=restoreLibrary1230(id,result.archive);\n   if(typeof Event==='function')root.dispatchEvent?.(new Event('bana-story-calendar-refresh'));")
 # Original carry actions, closures, disabled/error state remain; add numeric date metadata.
 swap("    li.append(b);list.append(li);\n  }\n  section.append(list,status);return section;","    li.dataset.calendarDay=String(x.day);li.append(b);list.append(li);\n  }\n  section.append(list,status);return section;")
 swap("      const li=node('li');actionRow(li,x.task,x.day,short(x.day)+'・'+taskName[x.task]);list.append(li);","      const li=node('li');li.dataset.calendarDay=String(x.day);actionRow(li,x.task,x.day,short(x.day)+'・'+taskName[x.task]);list.append(li);")
 swap('function forestSceneDraw(panel,p){',cf+'\nfunction forestSceneDraw(panel,p){')
 swap("  day.append(wideProgress,trail,grid,listenMsg);scene.append(day);","  day.append(wideProgress,trail,grid,listenMsg);scene.append(day);\n  const calendar=forestCalendar1234(panel,p,old);if(calendar)scene.append(calendar);")
 swap("    panel.append(wrap,node('p','週末不安排故事、聽力、閱讀、文法或對話；到期短考順延至平日，原紀錄不變。'));\n    return;","    panel.append(wrap,node('p','週末不安排故事、聽力、閱讀、文法或對話；到期短考順延至平日，原紀錄不變。'));\n    const calendar=forestCalendar1234(panel,p);if(calendar)panel.append(calendar);\n    return;")
 swap("    panel.append(stories,forestTopikTools());\n    return;","    const calendar=forestCalendar1234(panel,p);if(calendar)panel.append(calendar);\n    panel.append(stories,forestTopikTools());\n    return;")
 p.write_text(s)

