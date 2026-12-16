from pathlib import Path
import sys
p=Path(sys.argv[1]); s=p.read_text()
if 'BANA_DAILY_CARRY_MINI_V1' in s: raise SystemExit(0)
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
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
p.write_text(s)
