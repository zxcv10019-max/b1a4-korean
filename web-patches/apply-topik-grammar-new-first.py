from pathlib import Path
import sys

p = Path(sys.argv[1])
html = p.read_text()
marker = '// BANA_TOPIK_GRAMMAR_NEW_FIRST_V1'
if marker in html:
    sys.exit(0)
start = html.index('// BANA_TOPIK_DAILY_GRAMMAR_START')
end = html.index('// BANA_TOPIK_DAILY_GRAMMAR_END', start)
js = html[start:end]

def replace(old, new):
    global js
    assert js.count(old) == 1, old
    js = js.replace(old, new, 1)

replace('function tpdgIds(week,day){', 'function tpdgLegacyIds(week,day){')
point = 'function tpdgIsReview(week,day,id){'
replace(point, marker + """
const tpdgNewFirstDay=Math.floor(Date.UTC(2026,11,16)/86400000);
const tpdgLessonOrder=[...new Set(tpwgCourse.weeks.flat())];
function tpdgIds(week,day){
  const date=tpdgDate(week,day);
  if(day>=6||date<tpdgNewFirstDay)return tpdgLegacyIds(week,day);
  const started=d=>Object.keys(tpdgStore[d]||{}).filter(id=>Object.hasOwn(tpdgBank,id)&&
    (tpdgStore[d][id]?.read||tpdgStore[d][id]?.records?.some(rows=>Array.isArray(rows)&&rows.length)));
  const used=new Set(), reserved=new Set();
  // Don't move lessons that another device already started, even on later dates.
  for(const raw of Object.keys(tpdgStore)){
    const d=Number(raw);
    if(!Number.isInteger(d)||d<muse17Period||d>=muse17Period+119)continue;
    for(const id of started(d))(d<tpdgNewFirstDay?used:reserved).add(id);
  }
  for(let d=muse17Period;d<=date;d++){
    const w=Math.floor((d-muse17Period)/7)+1,offset=d-tpdgPeriod(w);
    if(offset>=6)continue;
    const legacy=tpdgLegacyIds(w,offset);
    if(d<tpdgNewFirstDay){
      legacy.forEach(id=>used.add(id));
      continue;
    }
    const order=[...new Set([...legacy,...tpdgLessonOrder])];
    const keep=started(d);
    const fresh=tpdgLessonOrder.filter(id=>!used.has(id)&&!reserved.has(id));
    const assigned=[...keep,...fresh.slice(0,Math.max(0,2-keep.length))].sort((a,b)=>order.indexOf(a)-order.indexOf(b));
    if(d===date)return assigned;
    assigned.forEach(id=>used.add(id));
  }
  return [];
}
""" + point)
replace("  if(week>=13)return true;", "  if(week>=13&&tpdgDate(week,day)<tpdgNewFirstDay)return true;")
replace("  const mastered=tpdgIds(week,day).filter(id=>tpdgMastered(tpdgState(week,day,id))).length;", """  const ids=tpdgIds(week,day), total=ids.length;
  const mastered=ids.filter(id=>tpdgMastered(tpdgState(week,day,id))).length;""")
replace("const label=review?'複習本週文法'", "const label=review||!total?'複習本週文法'")
replace("' 天 · 讀 2 個文法';", "' 天 · 讀 '+total+' 個文法';")
replace("""(review?'複習日不排新文法，可回看本週內容。':'每天 2 個，新練習每個先考 10 題。沒答對的換題再考。已掌握 '+mastered+'/2'+(mastered===2?' · 今日完成':''))""", """(review?'複習日不排新文法，可回看本週內容。':!total?'題庫已排完，不把舊文法當新課；可回看之前的課程。':'新文法優先，每個先考 10 題。沒答對的換題再考。已掌握 '+mastered+'/'+total+(mastered===total?' · 今日完成':''))""")
replace("""    const completed=i!==6&&tpdgDomain(i).every(p=>tpdgMastered(p.state));""", """    const lessons=tpdgDomain(i), completed=i!==6&&lessons.length>0&&lessons.every(p=>tpdgMastered(p.state));""")
replace("+' 天 · '+done+'/2</b>", "+' 天 · '+done+'/'+rows.length+'</b>")
replace("  if(tpdgDay===6){\n    const plans=", """  if(tpdgDay!==6&&!points.length){
    tpdgFrame('今天沒有新文法',tpdgDayNav()+'<p>題庫已排完。可以回看已學的課程，不用把複習當新課。</p>'+tpdgButton('tpdg-day','回看本週文法',{id:6})+tpdgArchiveEntry(),focus);
    return;
  }
  if(tpdgDay===6){
    const plans=""")
replace("""const heading=preview?'先試做 '+muse17Date(tpdgPeriod(1))+' 的 2 個文法':today?'今天的 2 個文法':'第 '+(tpdgDay+1)+' 天的 2 個文法';""","""const heading=preview?'先試做 '+muse17Date(tpdgPeriod(1))+' 的 '+points.length+' 個文法':today?'今天的 '+points.length+' 個文法':'第 '+(tpdgDay+1)+' 天的 '+points.length+' 個文法';""")
replace("mastered+'/2'+(mastered===2?", "mastered+'/'+points.length+(mastered===points.length?")
p.write_text(html[:start]+js+html[end:])
