from pathlib import Path
import sys
p=Path(sys.argv[1])
h=p.read_text()
marker='// BANA_TOPIK_PERSONAL_GRAMMAR_DAILY_V1'
if marker in h:sys.exit(0)
point='// BANA_TOPIK_DAILY_GRAMMAR_END'
assert h.count(point)==1
h=h.replace(point,point+'\n'+(Path(__file__).parent/'topik-personal-grammar-daily.js').read_text(),1)
old="for(const k of sides){\n      const mark="
assert h.count(old)==1
h=h.replace(old,"for(const k of [...sides,'personalGrammar']){\n      const mark=",1)
old="if(result&&['read','listen'].includes(piece))try{"
assert h.count(old)==1
h=h.replace(old,"if(result&&['read','listen','personalGrammar'].includes(piece))try{",1)
old="    shell.append(head);\n    if(bwpMeaningState&&"
assert h.count(old)==1
h=h.replace(old,'''    shell.append(head);
    const personal=!miniHost&&!bwpCarryDay&&!bubbleView&&view==='study'&&window.banaPersonalGrammarDaily?.status();
    if(personal){
      const text=personal.done?'我的文法 · 今日已完成':personal.available?'我的文法 · 每日必做':'我的文法 · 尚無可練內容';
      const launch=button(text,()=>window.banaPersonalGrammarDaily.open(),'bwp-review');
      launch.dataset.bwpPersonalGrammar='';shell.append(launch);
    }
    if(bwpMeaningState&&''',1)
old="""      if (label.textContent !== next.textContent) label.replaceWith(next);
    }
  }
  // BANA_DAILY_CARRY_MINI_V1"""
assert h.count(old)==1
h=h.replace(old,"""      if (label.textContent !== next.textContent) label.replaceWith(next);
      if(where==='home'){
        const personal=window.banaPersonalGrammarDaily?.status();
        let task=host.querySelector('[data-bwp-personal-slot]');
        if(!personal){task?.remove();}
        else{
          if(!task){
            task=els('li','bwp-plan-slot');task.dataset.bwpPersonalSlot='';
            const launch=button('',()=>window.banaPersonalGrammarDaily.open(),'bwp-plan-entry btp-task');
            launch.append(els('b','','我的文法'),els('small','',''));task.append(launch);
            card.closest('li').after(task);
          }
          task.querySelector('small').textContent=personal.done?'今日已完成':personal.available?'每日必做 · 你的題庫':'尚無可練文法';
        }
      }
    }
  }
  // BANA_DAILY_CARRY_MINI_V1""",1)
old="  window.banaDailyWords = {\n    previousMastered(day){"
assert h.count(old)==1
h=h.replace(old,"  window.banaDailyWords = {\n    refreshPersonalSummary(){summary();},\n    previousMastered(day){",1)
old="    state=nextState;muse17Store=nextMuse;tpdgStore=nextGrammar;tpwgStore=nextWeekly;prepPlan=nextPrep;"
assert h.count(old)==1
h=h.replace(old,"""    const personalBefore=!!muse17Store.days?.[current.day]?.personalGrammar;
"""+old+"""
    if(personalBefore!==!!muse17Store.days?.[current.day]?.personalGrammar){
      window.banaDailyWords?.refreshPersonalSummary?.();
      const task=el('banaDailyWordsPage')?.querySelector('[data-bwp-personal-grammar]');
      if(task&&muse17Store.days?.[current.day]?.personalGrammar)task.textContent='我的文法 · 今日已完成';
    }""",1)
p.write_text(h)
