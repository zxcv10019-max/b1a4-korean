from pathlib import Path
import sys
for arg in sys.argv[1:]:
 f=Path(arg)
 s=f.read_text(encoding='utf-8')
 def rep(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a))
  s=s.replace(a,b,1)
 assert 'BANA_LISTENING_HANDOFF_1166' in s
 rep('<meta name="bana-content-version" content="1166">','<meta name="bana-content-version" content="1167">')
 rep('</head>','''<style id="bana-one-forest">
[id="banaCourseP1Station"],#tpMask #tp17Daily .tp-daily-forest-cover,#tpMask #tp17Daily .tp17-task,
#tpMask #tp17Daily .tp-daily-forest-guide,#tpMask #tp17Daily .bfv-controls,#tpMask #tp17Daily .bfv-tail,
#tpMask #tp17Daily .tp-daily-forest-grid,#tpMask #tpStudySchedule .tp17-week-summary,
#tpMask #tpStudySchedule .tp17-nav,#tpMask #tpStudySchedule .tp17-sub,#tpMask #tpStudySchedule .tp17-kicker,#tpMask #tp17Whole{display:none!important}
.bfs-week{margin:5px 0 8px;padding:0;background:#f0f4e5;color:#374831;border:1px solid #bdcaaa;border-radius:16px;overflow:hidden}
.bfs-week summary{min-height:50px;display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:9px;align-items:center;padding:5px 10px;cursor:pointer;list-style:none}
.bfs-week summary::-webkit-details-marker{display:none}
.bfs-week summary::after{content:'⌄';color:#536748;font-weight:700}
.bfs-week[open] summary::after{content:'⌃'}
.bfs-week summary img{width:36px;height:36px;object-fit:contain}
.bfs-week summary small,.bfs-week summary strong{display:block}
.bfs-week article{padding:3px 12px 12px;border-top:1px solid #d0dac0}
.bfs-week article p{margin:7px 0}
.bfs-week .bfw-meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:9px 0}
.bfs-week .bfw-meta>div{padding:7px 9px;background:#fffdf4;border:1px solid #d5dfc8;border-radius:10px}
.bfs-week .bfw-meta small,.bfs-week .bfw-meta b{display:block}
.bfs-week .bfw-checks{margin:8px 0 0;padding-inline-start:1.35em}
.bfs-week .bfw-checks li{padding:3px 0}
.bfs-week .bfw-meter{width:100%;height:8px;accent-color:#668542}
.bfs-week .bfw-outline{border-top:1px solid #d0dac0;margin-top:9px;padding-top:4px}
.bfs-week .bfw-outline summary{padding:0;min-height:43px;display:flex;justify-content:space-between}
.bfs-week .bfw-outline ol{padding-inline-start:1.4em}
</style>
</head>''')
 rep('<h2 id="tpTitle">小狐狸的備考森林</h2>','<h2 id="tpTitle">TOPIK 題庫與紀錄</h2>')
 rep("  const schedule=tpCleanMake('tpStudySchedule','週課表與隔週複習');","  const schedule=tpCleanMake('tpStudySchedule','週考與隔週複習');")
 assert s.count("找官方真題、看成績，或回顧課表。")==2
 s=s.replace("找官方真題、看成績，或回顧課表。","找官方真題、看成績，或練週考。")
 rep("""window.banaCourseP1Topik=Object.freeze({
""","""window.banaCourseP1Topik=Object.freeze({
  forestWeek(day){
    const n=muse17Week(day), start=muse17Period+(n-1)*7;
    return {n,start,end:Math.min(start+6,muse17Exam-1),exam:muse17Exam,
       count:muse17Weeks.length,topic:muse17Weeks[n-1].title,
       outline:muse17Weeks.map((w,i)=>({dates:muse17Dates(i+1),topic:w.title}))};
  },
""")
 rep("function forestSceneDraw(panel,p){","""// BANA_ONE_FOREST_1167: visual composition reads existing calendar and check-in proofs.
function forestWeekFold(panel,p){
  const w=topik.forestWeek?.(p.day);
  if(!w)return null;
  const date=day=>stamp(day).slice(5).split('-').map(x=>Number(x)).join('/');
  const d=load(),goal=6,done=Array.from({length:w.end-w.start+1},(_,i)=>w.start+i).filter(day=>day<=p.day&&courseStamped(d,day)).length;
  const box=node('details');box.className='bfs-week';box.open=panel.dataset.forestWeekOpen==='1';
  box.ontoggle=()=>{if(box.isConnected)panel.dataset.forestWeekOpen=box.open?'1':'0';};
  const sum=node('summary'), heading=node('span');
  heading.append(node('strong','本週進度'),node('small','第 '+w.n+'／'+w.count+' 週 · '+date(w.start)+'–'+date(w.end)));
  sum.append(forestScenePicture('award','bfs-utility-friend'),heading);box.append(sum);
  const body=node('article'), focus=node('p');focus.append(node('b','本週重點：'),document.createTextNode(w.topic));
  const meta=node('div');meta.className='bfw-meta';
  for(const [label,value] of [['本週截止',date(w.end)],['TOPIK 考試日',stamp(w.exam)]]){
    const cell=node('div');cell.append(node('small',label),node('b',value));meta.append(cell);
  }
  const progress=node('progress');progress.className='bfw-meter';progress.max=goal;progress.value=done;progress.setAttribute('aria-label','本週已完成學習天數');
  const list=node('ul');list.className='bfw-checks';
  for(const txt of ['第 1 週｜基準卷：已有起步分數就不用重做','1 月底｜12 題聽讀複測','2 月底｜半回限時模考','3 月｜每週模考與訂正'])list.append(node('li',txt));
  const outline=node('details');outline.className='bfw-outline';outline.append(node('summary','查看 17 週路線'));
  const weeks=node('ol');
  for(const x of w.outline)weeks.append(node('li',x.dates+'｜'+x.topic));
  outline.append(weeks);
  body.append(focus,node('p','本週完成 '+done+'／'+goal+' 天'),progress,meta,node('strong','備考檢查點'),list,outline);
  box.append(body);return box;
}
function forestSceneDraw(panel,p){""")
 rep("""  scene.append(badge);
  if(old)""","""  scene.append(badge);
  const weekly=forestWeekFold(panel,p);if(weekly)scene.append(weekly);
  if(old)""")
 s=s.replace("node('h3','今日學習清單')","node('h3','小狐狸的備考森林')")
 rep("    card.append(label,forestScenePicture(k,'bfs-mascot'));","    const friend=node('span');friend.className='bfs-full-mascot';friend.setAttribute('aria-hidden','true');\n    card.append(label,friend);")
 rep('</head>','<style id="bana-complete-mascots">'+Path(__file__).with_name('mascots.css').read_text()+'</style></head>')
 rep("  const check=btn('', 'check-in',courseCheckIn);","  if(p.review){const weekly=forestWeekFold(panel,p);if(weekly)panel.append(weekly);}\n  const check=btn('', 'check-in',courseCheckIn);") if False else None
 rep("""    panel.append(node('p','今天不排新單字、新文法或新對話。把未完成的項目補好，或到原有題庫溫習。'));
    return;""","""    panel.append(node('p','今天不排新單字、新文法或新對話。把未完成的項目補好，或到原有題庫溫習。'));
    const weekly=forestWeekFold(panel,p);if(weekly)panel.append(weekly);
    return;""")
 f.write_text(s,encoding='utf-8')
