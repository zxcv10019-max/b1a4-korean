from pathlib import Path
import sys
for n in sys.argv[1:]:
 f=Path(n);s=f.read_text()
 def rep(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a))
  s=s.replace(a,b)
 rep('function tdWords(d,pool=muse17WordPool()) {','function tdWords(d,pool=muse17WordPool(muse17WordDay??muse17Day())) {')
 rep("  const retry=weak.filter(w=>!v.retrySeen.includes(w.ko));","""  // BANA_TOPIK_CARRY_RETRY_1173: after a retry round, continue with only still-unpassed words.
  const remaining=weak.filter(w=>!v.retrySeen.includes(w.ko));
  const retry=remaining.length?remaining:weak;""")
 rep("  }else v.retrySeen.push(word.ko);","  }else if(!v.retrySeen.includes(word.ko))v.retrySeen.push(word.ko);")
 rep("  const retry=weak.filter(w=>!retest.retrySeen.includes(w.ko));","  const remaining=weak.filter(w=>!retest.retrySeen.includes(w.ko));\n  const retry=remaining.length?remaining:weak;")
 rep("  if(session.day!==muse17Day()){tpGroupBack();return;}","  if(session.day!==muse17WordDay){tpGroupSession=null;return;}")
 rep("if(!data||session.day!==muse17Day()||scope.map", "if(!data||session.day!==muse17WordDay||scope.map")
 rep("if(at&&at.day===muse17Day()){tpFoxGroup=at.index;tpFoxDay=at.day;}","if(at&&at.day===muse17WordDay){tpFoxGroup=at.index;tpFoxDay=at.day;}")
 rep("  if(session.retrying)retest.retrySeen.push(word.ko);\n  else{","  if(session.retrying){if(!retest.retrySeen.includes(word.ko))retest.retrySeen.push(word.ko);}\n  else{")
 rep("all.title='一次默寫今天的全部單字';\n      all.textContent='默寫今天全部';","all.title='續練本日原本的單字，不另派新字';\n      all.textContent=day===muse17Day()?'默寫今天全部':'續練這天的默寫';")
 f.write_text(s)
