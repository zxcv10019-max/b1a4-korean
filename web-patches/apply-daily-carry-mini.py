from pathlib import Path
import sys
p=Path(sys.argv[1]); s=p.read_text()
if 'BANA_DAILY_CARRY_MINI_DICTATION_V2' in s: raise SystemExit(0)
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
def apply_v1():
 rep("  function open(where, due='') {","  // BANA_DAILY_CARRY_MINI_V1\n  function open(where, due='', stayMini=false) {")
 rep('      bubbleFeedback=null;goPage(pageId);draw(true);bwpQueue(160);return;', '      bubbleFeedback=null;if(!stayMini)goPage(pageId);draw(true);bwpQueue(160);return;')
 rep('    goPage(pageId);\n    draw(true);bwpQueue(160);','    if(!stayMini)goPage(pageId);\n    draw(true);bwpQueue(160);')
 rep("    if(bwpCarryDay)shell.append(button('回今天的每日必背',()=>open(origin),'bwp-review'));","""    if(bwpCarryDay){
      shell.append(button('回今天的每日必背',()=>open(origin,'',Boolean(miniHost)),'bwp-review'));
    }else if(miniHost){
      const unfinished=bwpCarryRows(load())[0];
      if(unfinished){
        const {day,core,bubble}=unfinished;
        const label=(day===date(-1)?'補昨天':('補 '+day.slice(5).replace('-','/')))+'・剩 '+(limit+bubbleSize-core-bubble)+' 字';
        const action=button(label,()=>open(origin,day,true),'bwp-review');
        action.dataset.bwpMiniCarry=day;
        shell.append(action);
      }
    }""")

if 'BANA_DAILY_CARRY_MINI_V1' not in s: apply_v1()
# Keep the historical dictation action visible in the compact window.
rep("  function bubbleRender(shell){", """  // BANA_DAILY_CARRY_MINI_DICTATION_V2
  function bwpOpenMiniBubbleDictation(day){
    bwpCarryDay=day;
    currentView();
    const [data,item]=model();
    const saved=bubbleClean(data.bubbleDays?.[day]);
    const ids=saved?.ids||bwpDailyBubbleIds(data,day,item.ids);
    if(!saved?.started&&ids.length===bubbleSize){
      data.bubbleDays={...data.bubbleDays,[day]:{ids,passed:[],started:true,queue:shuffled(ids)}};
      save(data);
    }
    bubbleView=true;bubbleFeedback=null;draw(true);bwpQueue(160);
  }
  function bubbleRender(shell){""")
rep("""        shell.append(action);
      }
    }
    const tabs = els('nav', 'bwp-tabs');""","""        shell.append(action);
        if(bubble<bubbleSize){
          const start=button((day===date(-1)?'補昨天':'補 '+day.slice(5).replace('-','/'))+'的泡泡默寫・剩 '+(bubbleSize-bubble)+' 字',
            ()=>bwpOpenMiniBubbleDictation(day),'bwp-primary bwp-check-start');
          start.dataset.bwpMiniBubbleCarry=day;
          shell.append(start);
        }
      }
    }
    const tabs = els('nav', 'bwp-tabs');""")
rep("""      stage.append(list,status);
      if(!row.started)stage.append(button('開始泡泡默寫',()=>{put({...row,started:true,queue:shuffled(ids)});draw(true);},'bwp-primary'));""","""      const start=!row.started?button('開始泡泡默寫',()=>{put({...row,started:true,queue:shuffled(ids)});draw(true);},'bwp-primary'):null;
      if(start&&bwpCarryDay&&miniHost)stage.append(start);
      stage.append(list,status);
      if(start&&!(bwpCarryDay&&miniHost))stage.append(start);""")
rep("    stage.append(els('h2','','泡泡用語・10 字'),els('p','','已背會 '+row.passed.length+'/10'),back);",
    "    const bubbleTitle=bwpCarryDay&&miniHost?'補做 '+today.slice(5).replace('-','/')+' 的泡泡默寫':'泡泡用語・10 字';\n    stage.append(els('h2','',bubbleTitle),els('p','','已背會 '+row.passed.length+'/10'),back);")
p.write_text(s)
