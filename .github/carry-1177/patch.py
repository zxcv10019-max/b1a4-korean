from pathlib import Path
import sys
for n in sys.argv[1:]:
 p=Path(n);s=p.read_text()
 def rep(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a))
  s=s.replace(a,b)
 rep("""      const item=bwpValidDay(day)?load().days[day]:null;
      const assigned=item?.ids?.length===limit;""","""      const data=bwpValidDay(day)?load():null;
      const item=data?.days[day];
      const assigned=item?.ids?.length===limit;""")
 rep("""      return {assigned,core,passed:run?.answers?.length||0,done:!!run&&bwpCheckPassed(run)};
    },
    courseP1Open(day){""","""      return {assigned,core,passed:run?.answers?.length||0,done:!!run&&bwpCheckPassed(run),
        wordPassed:(item?.passed?.length||0)+(bubbleClean(data?.bubbleDays?.[day])?.passed.length||0),
        wordGoal:limit+bubbleSize};
    },
    courseP1Open(day,{studyOnly=false}={}){""")
 rep("      if(this.courseP1Status(day).core){bubbleView=false;bwpCheckOpen('check15');}","      if(!studyOnly&&this.courseP1Status(day).core){bubbleView=false;bwpCheckOpen('check15');}")
 rep("""  else if(task==='daily-word'){
    window.banaTopik?.close?.(false);
    ok=window.banaDailyWords?.courseP1Open(stamp(day));
  }""","""  else if(task==='daily-word'||task==='daily-word-study'){
    window.banaTopik?.close?.(false);
    ok=window.banaDailyWords?.courseP1Open(stamp(day),{studyOnly:task==='daily-word-study'});
  }""")
 rep("""    const card=node('button');card.type='button';card.className='bfs-task';card.dataset.kind=k;
    const status=forestTaskStatus(k,p);""","""    // BANA_FOREST_WORD_PAIR_1177: word practice has two independently clickable rows.
    if(k==='word'&&!p.review){
      grid.classList.add('bfs-has-word-pair');
      const card=node('section');card.className='bfs-task bfs-word-pair';card.dataset.kind=k;
      card.dataset.done=String(isDone);card.setAttribute('aria-label','單字');
      const friend=node('span');friend.className='bfs-full-mascot';friend.setAttribute('aria-hidden','true');
      const head=node('div');head.className='bfs-word-head';head.append(node('strong','單字'),friend);
      const choices=node('div');choices.className='bfs-word-entries';
      for(const [task,title,value,total] of [
        ['daily-word-study','每日必背',p.e.dw.wordPassed||0,p.e.dw.wordGoal||40],
        ['topik-word','TOPIK 原單字',p.e.tw.passed||0,30]
      ]){
        const entry=node('button');entry.type='button';entry.dataset.wordTask=task;entry.onclick=()=>launch(task,p.day);
        const caption=node('span');caption.className='bfs-word-label';
        const count=Math.min(total,Math.max(0,value));
        caption.append(node('b',title),node('small',count+'/'+total+' 字'));
        const meter=node('progress');meter.max=total;meter.value=count;meter.setAttribute('aria-hidden','true');
        const arrow=node('span','›');arrow.className='bfs-word-arrow';arrow.setAttribute('aria-hidden','true');
        caption.append(arrow);entry.append(caption,meter);choices.append(entry);
      }
      card.append(head,choices);grid.append(card);continue;
    }
    const card=node('button');card.type='button';card.className='bfs-task';card.dataset.kind=k;
    const status=forestTaskStatus(k,p);""")
 rep(".bfs-grid .bfs-task[data-kind=word]{--bfs-sprite-x:0%;--bfs-sprite-y:0%}",""".bfs-grid .bfs-task[data-kind=word]{--bfs-sprite-x:0%;--bfs-sprite-y:0%}
.bfs-grid .bfs-task.bfs-word-pair{height:auto;min-width:0;display:block;padding:3px 7px 5px;}
.bfs-grid.bfs-has-word-pair .bfs-task[data-kind=grammar]{height:100%;}
.bfs-word-head{display:flex;align-items:center;justify-content:space-between;min-height:28px;}
.bfs-word-head strong{margin:0;}
.bfs-grid .bfs-word-head .bfs-full-mascot{width:30px;}
.bfs-word-entries{display:grid;gap:2px;}
.bfs-grid .bfs-word-entries button{display:grid;align-content:center;gap:4px;width:100%;min-width:0;min-height:44px;padding:2px;border:0;border-radius:6px;background:transparent;color:#40281c;text-align:left;line-height:1.17;cursor:pointer;box-shadow:none;}
.bfs-grid .bfs-word-entries button:hover,.bfs-grid .bfs-word-entries button:focus-visible{background:#fff8ee;}
.bfs-word-label{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:3px;min-width:0;}
.bfs-word-label b{overflow-wrap:anywhere;}
.bfs-word-label small{white-space:nowrap;}
.bfs-word-arrow{color:#6e4033;font-size:1.16em;}
.bfs-word-entries progress{appearance:none;width:100%;height:7px;border:1px solid #cfa99a;border-radius:9px;overflow:hidden;background:#fff7ed;accent-color:#9b5b47;pointer-events:none;}
.bfs-word-entries progress::-webkit-progress-bar{background:#fff7ed;}
.bfs-word-entries progress::-webkit-progress-value{background:#9b5b47;border-radius:9px;}
.bfs-word-entries progress::-moz-progress-bar{background:#9b5b47;border-radius:9px;}
.bfs-word-entries button:focus-visible{outline:2px solid #684732;outline-offset:-2px;}""")
 p.write_text(s)
