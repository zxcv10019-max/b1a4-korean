from pathlib import Path
import sys
def patch(s):
 def replace(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:100],s.count(a))
  s=s.replace(a,b)
 def cut(a,b,new=''):
  nonlocal s
  i=s.index(a);j=s.index(b,i+len(a));s=s[:i]+new+s[j:]
 # Remove obsolete visible night/badge UI only, retaining study storage and ordinary task functions.
 cut("  const night=node('section');night.className='bfs-night';","  const weekly=forestWeekFold(panel,p);")
 replace("function forestSceneDraw(panel,p){","// BANA_FOREST_COMPACT_1236 — calendar-only completion display; no manual check-in or award cards.\nfunction forestSceneDraw(panel,p){")
 cut("  const sprint=panel.querySelector('[data-course-p1-sprint-pane]');","  panel.replaceChildren();")
 replace("首次啟用後會顯示核心六項與衝刺三項。","首次啟用後會顯示核心六項與故事日曆。")
 replace("可先開今天的練習。下列項目補完前不能打卡；補單字只接續原本那份。","可先開今天的練習；補單字只接續原本那份。")
 replace("可先做其他科，未完成的補進度和到期複習仍須做完才能打卡。","可先做其他科，待補進度與到期複習仍可接續。")
 replace("12/29–12/31 暫停新字；舊紀錄與補做入口保留。聽力每日 5 題、閱讀每日 10 題照常。","12/29–31 暫停新字・聽力每日 5 題、閱讀每日 10 題照常")
 # Keep nonempty errors visible. Position compact sync/pause lines below tools, not above the calendar.
 replace("const status=node('p',issue);status.setAttribute('role','status');panel.append(status);","const status=node('p',issue);status.dataset.forestStatus1236='1';status.setAttribute('role','status');panel.append(status);")
 replace("if(paused)panel.append(node('p','12/29–31 暫停新字・聽力每日 5 題、閱讀每日 10 題照常'));","if(paused){const notice=node('small','12/29–31 暫停新字・聽力每日 5 題、閱讀每日 10 題照常');notice.dataset.forestPause1236='1';panel.append(notice);}")
 cut("  const why=node('p',p.missing.length?","}\nfunction render(){","  forestSceneDraw(panel,p);\n  forestDecorateDetails(panel,p,list);\n")
 replace("function forestDecorateDetails(panel,p,list,check){","function forestDecorateDetails(panel,p,list){")
 cut("  const why=panel.querySelector('[data-course-p1-missing]');","  const rail=node('div');")
 cut("  const fold=node('details');fold.className='bfs-check-in bfs-utility-fold';","  if(panel.dataset.bfsExpanded","  const status=node('div');status.className='bfs-compact-status';\n  for(const item of panel.querySelectorAll(':scope > [data-course-p1-sync],:scope > [data-forest-pause1236],:scope > [data-forest-status1236]'))status.append(item);\n  options.after(status);\n")
 # Maintain weekly visual completion from real stored historical stamps or real calendar completion.
 replace("const d=load(),goal=6,done=Array.from({length:w.end-w.start+1},(_,i)=>w.start+i).filter(day=>day<=p.day&&courseStamped(d,day)).length;","const d=load(),goal=Math.max(1,w.end-w.start+1),summary=window.BanaIntegratedStories?.calendarSummary?.(w.start,Math.min(w.end,p.day))||{},done=Array.from({length:w.end-w.start+1},(_,i)=>w.start+i).filter(day=>day<=p.day&&(courseStamped(d,day)||(forestCalendarReview1234(day,p.day)?.status||summary[day]?.status)==='passed')).length;")
 # The week card retains its original art and data-verified completion, while the standalone award is absent.
 css="""<style id="bana-forest-compact-1236">
/* The whole scene is three rows, not the old named night/badge tracks. */
html.bana-wide-desktop #forest #banaCourseP1Home>.bfs-scene:has(>.bfc-calendar),
html.bana-tablet-wide #forest #banaCourseP1Home>.bfs-scene:has(>.bfc-calendar){grid-template-columns:minmax(0,1fr)!important;grid-template-areas:"day" "calendar" "weekly"!important;grid-template-rows:auto auto auto!important;grid-auto-rows:auto!important}
#forest #banaCourseP1Home>.bfs-scene>.bfs-week{grid-area:weekly;min-width:0;width:100%;box-sizing:border-box}
html:not(.bana-wide-desktop):not(.bana-tablet-wide) #forest #banaCourseP1Home>.bfs-scene>.bfs-week{grid-area:auto!important}
.bfs-unified .bfs-utility-rail{grid-template-columns:minmax(0,1fr);gap:0}
.bfs-unified .bfs-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:5px 0 2px}
.bfs-unified .bfs-options>button{min-width:0;min-height:42px;width:100%;margin:0;white-space:normal}
.bfs-compact-status{display:flex;flex-wrap:wrap;gap:4px 10px;margin:6px 0 2px;color:#786e59;line-height:1.45;min-width:0}
.bfs-compact-status>small,.bfs-compact-status>p{margin:0;font-size:inherit;overflow-wrap:anywhere}
.bfs-compact-status>[data-forest-status1236]:empty{display:none}
</style>
"""
 replace('</body>',css+'</body>')
 return s
for f in sys.argv[1:]:
 p=Path(f);old=p.read_text();new=patch(old);p.write_text(new);print(f,'compact display patch applied')
