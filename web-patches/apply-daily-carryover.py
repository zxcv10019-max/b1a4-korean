from pathlib import Path
import sys
p=Path(sys.argv[1])
source=p.read_text()
marker='<!-- BANA_DAILY_CARRYOVER_STYLE -->'
a=source.index('<script id="bwpScript">')
b=source.index('</script>',a)
x=source[a:b]
if 'const bwpCarryStart=' in x:
    raise SystemExit(0)
def swap(old,new, n=1):
    global x
    assert x.count(old)==n, (old,x.count(old),n)
    x=x.replace(old,new)
swap("  const normalize = word", """  const bwpCarryStart='2026-12-15';
  let bwpCarryDay='';
  function bwpLessonDay(){return bwpCarryDay&&bwpValidDay(bwpCarryDay)?bwpCarryDay:date();}
  const normalize = word""")
swap("      miniHost = host;", "      bwpCarryDay='';\n      miniHost = host;")
swap("activeDate = date();","activeDate = bwpLessonDay();",3)
swap("    const data = load(), day = date();","    const data = load(), day = bwpLessonDay();")
swap("const previous = data.days[date(-1)], pool = poolFor(previous);","const prior = new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10);\n      const previous = data.days[prior], pool = poolFor(previous);")
swap("if (oldDay < date(-6)) delete data.days[oldDay].custom;","if (oldDay < date(-6) && data.days[oldDay].passed?.length===limit) delete data.days[oldDay].custom;")
swap("    bwpGeneration++;bwpSynced=false;","    bwpCarryDay='';\n    bwpGeneration++;bwpSynced=false;")
swap("      const current=local.days[date()],incoming=next.days[date()];","      const lessonDay=bwpLessonDay(),current=local.days[lessonDay],incoming=next.days[lessonDay];")
swap("local.bubbleDays?.[date()])!==JSON.stringify(next.bubbleDays?.[date()]","local.bubbleDays?.[lessonDay])!==JSON.stringify(next.bubbleDays?.[lessonDay]")
swap("if(current)data.days[date()]=current;","if(current)data.days[lessonDay]=current;")
swap("if(bubbleView&&bubbleChanged&&local.bubbleDays?.[date()])data.bubbleDays={...data.bubbleDays,[date()]:local.bubbleDays[date()]};","if(bubbleView&&bubbleChanged&&local.bubbleDays?.[lessonDay])data.bubbleDays={...data.bubbleDays,[lessonDay]:local.bubbleDays[lessonDay]};")
swap("      if(changed)bwpRefresh();","      if(changed)bwpRefresh();\n      else summary();".replace("\n      else summary();","\n      if(!changed)summary();"))
# Keep the normal sync status branch a sibling to the refresh.
swap("      if(!changed)summary();\n      else {","      else {\n        summary();")
swap("const dailyBubblePassed=()=>bubbleClean(load().bubbleDays?.[date()])?.passed.length||0;","const dailyBubblePassed=(day=bwpLessonDay())=>bubbleClean(load().bubbleDays?.[day])?.passed.length||0;")
swap("const today=date(),[data,core]=model();","const today=bwpLessonDay(),[data,core]=model();")
swap("date()!==today","bwpLessonDay()!==today",2)
swap("  function progress(passed) {\n    const bubblePassed = dailyBubblePassed();","  function progress(passed, day=bwpLessonDay()) {\n    const bubblePassed = dailyBubblePassed(day);")
swap("    const pending = bwpRequiredTasks().pending;","    const pending = day===date()&&bwpRequiredTasks().pending;")
swap("  function summary() {\n    const [, item] = model();","""  function bwpCarryRows(data){
    const out=[], yesterday=date(-1);
    if(yesterday<bwpCarryStart)return out;
    const days=[...new Set([yesterday,...Object.keys(data.days||{})])].filter(d=>d>=bwpCarryStart&&d<=yesterday&&bwpValidDay(d)).sort().reverse();
    for(const day of days){
      const core=data.days?.[day]?.passed?.length||0;
      const bubble=bubbleClean(data.bubbleDays?.[day])?.passed.length||0;
      if(core===limit&&bubble===bubbleSize)continue;
      out.push({day,core,bubble});
    }
    return out;
  }
  function bwpCarrySummary(data){
    const list=document.querySelector('#banaTopikToday > ul');
    if(!list)return;
    const items=bwpCarryRows(data), old=list.parentElement.querySelector('.bwp-carry-list');
    if(!items.length){old?.remove();return;}
    const stamp=JSON.stringify(items);
    if(old?.dataset.carryStamp===stamp)return;
    const group=els('div','bwp-carry-list');group.dataset.carryStamp=stamp;
    group.append(els('b','','🦊 小狐狸補進度'));
    for(const {day,core,bubble} of items){
      const remain=limit+ bubbleSize-core-bubble;
      const link=button((day===date(-1)?'補昨天的每日必背':('補 '+day.slice(5).replace('-','/')+' 的每日必背'))+'・還有 '+remain+' 字',()=>open('home',day),'bwp-carry-link');
      link.dataset.bwpCarryDay=day;group.append(link);
    }
    if(old)old.replaceWith(group);else list.after(group);
  }
  function summary() {
    const data=load(),item=data.days?.[date()];
    bwpCarrySummary(data);""")
swap("card.append(els('b', '', '每日必背'), progress(0));","card.append(els('b', '', '每日必背'), progress(0,date()));")
swap("card.append(art(), text, progress(0),","card.append(art(), text, progress(0,date()),")
swap("const next = progress(passed);","const next = progress(passed,date());")
swap("  function open(where) {","""  function open(where, due='') {
    bwpCarryDay=due&&due<date()&&bwpValidDay(due)?due:'';
    origin = where;
    if(bwpCarryDay){
      currentView();
      const [data,item]=model();
      const first=[0,1,2].find(g=>!groupDoneFor(item,g));
      if(first===undefined)bubbleView=true;
      else {
        bubbleView=false;
        if(first!==item.group){
          item.group=first;save(data);currentView();
        }
      }
      bubbleFeedback=null;goPage(pageId);draw(true);bwpQueue(160);return;
    }
""".replace("!groupDoneFor(item,g)","groupPassed(item,g)<groupWords(item,g).length"))
swap("    if (date() !== activeDate)", "    if (bwpLessonDay() !== activeDate)",2)
swap("    const heading = els('h1', '', '小狐狸的每日必背');","    const heading = els('h1', '', bwpCarryDay?'補做 '+bwpLessonDay().slice(5).replace('-','/')+' 的每日必背':'小狐狸的每日必背');")
swap("    shell.append(head);","""    shell.append(head);
    if(bwpCarryDay)shell.append(button('回今天的每日必背',()=>open(origin),'bwp-review'));""")
swap("      shell.append(tabs,bwpRequiredPanel(host));","      shell.append(tabs);if(!bwpCarryDay)shell.append(bwpRequiredPanel(host));")
swap("      if(done&&item.ids.length===limit&&!feedback){","      if(!bwpCarryDay&&done&&item.ids.length===limit&&!feedback){")
swap("      shell.append(bwpRequiredPanel(host));","      if(!bwpCarryDay)shell.append(bwpRequiredPanel(host));")
swap("&& date() !== activeDate","&& bwpLessonDay() !== activeDate",2)
css="""<style>
#banaTopikToday .bwp-carry-list{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0;color:#684e48;font-size:12px}
#banaTopikToday .bwp-carry-link{min-height:40px;border-radius:10px;border:1px solid #ead4bf;background:#fff7eb;padding:4px 9px;color:#684e48}
</style>"""
p.write_text(source[:a]+x+source[b:])
s=p.read_text()
if marker not in s:
    p.write_text(s.replace('</head>',marker+css+'</head>',1))
