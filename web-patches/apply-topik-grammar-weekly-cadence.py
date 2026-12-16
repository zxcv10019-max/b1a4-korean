from pathlib import Path
import sys

path = Path(sys.argv[1])
html = path.read_text()
marker = '// BANA_TOPIK_GRAMMAR_WEEKLY_CADENCE_V1'
if marker in html:
    sys.exit(0)
start = html.index('// BANA_TOPIK_DAILY_GRAMMAR_START')
end = html.index('// BANA_TOPIK_DAILY_GRAMMAR_END', start)
js = html[start:end]

def replace(old, new):
    global js
    assert js.count(old) == 1, old
    js = js.replace(old, new, 1)

replace('function tpdgNotice(){', marker + """
const tpdgReviewDay=6; // Keep the existing study week's seventh day, Taipei time.
const tpdgReviewDate=week=>tpdgDate(week,tpdgReviewDay);
const tpdgReviewAvailable=week=>muse17Day()>=tpdgReviewDate(week);
function tpdgNotice(){""")
replace("review=day===6||(week===17&&week===muse17Week()&&muse17DayType()==='closing')", "review=day===tpdgReviewDay")
replace("review||!total?'複習本週文法'", "review?'本週文法複習':!total?'查看文法課程'")
replace("""review?'複習日不排新文法，可回看本週內容。':!total?'題庫已排完，不把舊文法當新課；可回看之前的課程。'""",
        """review?'每週一次，複習本週學過的文法。':!total?'今天沒有新文法。複習安排在 '+muse17Date(tpdgReviewDate(week))+'。'""")
replace("""(i===6?'複習日':'第 '+(i+1)+' 天'+(completed?' ✓':''))""",
        """(i===tpdgReviewDay?(tpdgReviewAvailable(tpdgWeek)?'複習日':'回看本週'):'第 '+(i+1)+' 天'+(completed?' ✓':''))""")
replace("""const dayText=tpdgDay===6?'複習日':""",
        """const dayText=tpdgDay===tpdgReviewDay?(tpdgReviewAvailable(tpdgWeek)?'複習日':'課程回顧'):""")
replace("""tpdgFrame('今天沒有新文法',tpdgDayNav()+'<p>題庫已排完。可以回看已學的課程，不用把複習當新課。</p>'+tpdgButton('tpdg-day','回看本週文法',{id:6})+tpdgArchiveEntry(),focus);""",
        """tpdgFrame('今天沒有新文法',tpdgDayNav()+'<p>本週複習安排在 '+e(muse17Date(tpdgReviewDate(tpdgWeek)))+'。今天不用另外做一回。</p>'+tpdgArchiveEntry(),focus);""")
replace("""    tpdgFrame('本週文法複習',tpdgDayNav()+'<p>複習日不加新文法。從本週還沒掌握的項目開始即可。</p><ul class="tpdg-cards">'+plans+'</ul>'+tpdgArchiveEntry(),focus);""",
        """    const available=tpdgReviewAvailable(tpdgWeek);
    const items=new Map();
    for(let i=0;i<tpdgReviewDay;i++){
      for(const point of tpdgDomain(i)){
        if(!point.state.read&&!tpdgAttempts(point.state))continue;
        const done=tpdgMastered(point.state), previous=items.get(point.id);
        if(!previous||(!previous.done&&done)||previous.done===done)items.set(point.id,{...point,i,done});
      }
    }
    const topics=[...items.values()].sort((a,b)=>Number(a.done)-Number(b.done));
    const reviewList=!available?'':topics.length?'<ul class="tpdg-cards" id="tpdgWeeklyReviewTopics">'+topics.map(({lesson,i,done})=>
      '<li><h4 lang="ko">'+e(lesson.form)+'</h4><p>'+e(lesson.tip)+'</p><p>'+
      (done?'已掌握':'優先複習')+'</p>'+tpdgButton('tpdg-day','回到這堂文法',{id:i})+'</li>').join('')+'</ul>':
      '<p>這週還沒有已讀或做過的文法。</p>';
    tpdgFrame(available?'本週文法複習':'本週課程回顧',tpdgDayNav()+
      (available?'<p>每週集中複習一次。先看還不熟的，這裡不排新課。</p>':'<p>複習日是 '+e(muse17Date(tpdgReviewDate(tpdgWeek)))+'。現在可以回看課程，不用提前做一回。</p>')+
      reviewList+(available?'<details><summary>按日期回看課程</summary><ul class="tpdg-cards">'+plans+'</ul></details>':'<ul class="tpdg-cards">'+plans+'</ul>')+
      tpdgArchiveEntry(),focus);""")
replace("""    if(tpdgWeek===17&&tpdgWeek===muse17Week()&&muse17DayType()==='closing')tpdgDay=6;
""","")
path.write_text(html[:start]+js+html[end:])
