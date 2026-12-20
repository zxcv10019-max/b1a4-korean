from pathlib import Path
import sys
def patch(s):
 def rep(a,b):
  nonlocal s
  assert s.count(a)==1,a[:150]
  s=s.replace(a,b)
 rep('const d=muse17Store.wordDays?.[muse17WordDay], pool=muse17WordPool();','const d=muse17Store.wordDays?.[muse17WordDay], pool=muse17WordPool(muse17WordDay);')
 rep('const d=muse17Store.wordDays?.[muse17WordDay], pool=muse17WordPool(), question=muse17WordQuestion;','const d=muse17Store.wordDays?.[muse17WordDay], pool=muse17WordPool(muse17WordDay), question=muse17WordQuestion;')
 rep("const shell='<button type=\"button\" data-tp=\"forest-return\">‹ 回備考森林</button><h3>今天的 30 個新字</h3>';",
 """const shell='<button type="button" data-tp="forest-return">‹ 回備考森林</button><h3>'+
    (muse17WordDay===muse17Day()?'今天的 30 個新字':'補做 '+muse17Date(muse17WordDay)+' 的 TOPIK 單字')+'</h3>';""")
 rep("const body=el('tpBody'), label='今天的單字', round=tdRound(d,rows);",
 """const body=el('tpBody'), label=muse17WordDay===muse17Day()?'今天的單字':'補做 '+muse17Date(muse17WordDay)+' 的 TOPIK 單字', round=tdRound(d,rows);""")
 rep('return {assigned:!!record?.keys?.length,done:progress.dictation>=muse17Goal,total:progress.total,passed:progress.dictation};',
 """// BANA_TOPIK_BILINGUAL_CARRY_1181: today's existing check-in rule is unchanged.
    return {assigned:!!record?.keys?.length,done:progress.dictation>=muse17Goal,total:progress.total,
      assignedCount:new Set(record?.keys||[]).size,passed:progress.dictation,recognition:progress.recognition};
  },
  wordCarryDates(day){
    return Object.entries(muse17Store.wordDays||{}).filter(([n,r])=>Number(n)>=day-14&&Number(n)<day&&r?.keys?.length).map(([n])=>Number(n));""")
 rep('  wordOpen(day){','  wordOpen(day,mode){')
 rep("""    if(!muse17Store.wordDays?.[day]?.keys?.length)return false;
    muse17WordDay=day;muse17WordQuestion=muse17WordFeedback=null;tdPreview=true;muse17DrawVocab();""",
 """    const record=muse17Store.wordDays?.[day];
    if(!record?.keys?.length||!tdWords(record,muse17WordPool(day)).length)return false;
    muse17WordDay=day;muse17WordQuestion=muse17WordFeedback=null;tdPreview=!mode;
    if(['recognition','dictation'].includes(mode)&&muse17WordState(record)!==mode){
      muse17SwitchWordMode(mode);
      if(record.mode!==mode)return false;
    }else muse17DrawVocab();""")
 rep("""  return dates.flatMap(x=>{
    const e=evidence(d,x), parts=[];
    if(e.tw.assigned&&!e.tw.done)parts.push('topik-word');""",
 """  const ordinary=new Set(dates);
  const wordDates=(topik.wordCarryDates?.(day)||[]).filter(x=>Number.isSafeInteger(x)&&x>=d.start&&x<day&&!reviewDay(x));
  const all=[...new Set([...dates,...wordDates])].sort((a,b)=>a===day-1?-1:b===day-1?1:a-b);
  return all.flatMap(x=>{
    const e=evidence(d,x), parts=[], w=e.tw;
    if(w.assigned&&w.total){
      if(w.passed<w.assignedCount)parts.push('topik-word-ko');
      if(w.recognition<w.assignedCount)parts.push('topik-word-zh');
    }
    if(!ordinary.has(x))return parts.map(task=>({day:x,task}));""")
 rep("else if(task==='topik-word')ok=topik.wordOpen(day);",
 """else if(task==='topik-word')ok=topik.wordOpen(day);
  else if(task==='topik-word-ko'||task==='topik-word-zh')ok=topik.wordOpen(day,task==='topik-word-ko'?'dictation':'recognition');""")
 rep("'topik-word':'TOPIK 原單字', 'daily-word'", "'topik-word':'TOPIK 原單字','topik-word-ko':'TOPIK・默寫韓文','topik-word-zh':'TOPIK・默寫中文', 'daily-word'")
 return s
if __name__=='__main__':
 Path(sys.argv[2]).write_text(patch(Path(sys.argv[1]).read_text()))
