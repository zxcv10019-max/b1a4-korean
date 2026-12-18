from pathlib import Path
import sys
for name in sys.argv[1:]:
 p=Path(name); s=p.read_text()
 def rep(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a))
  s=s.replace(a,b)
 rep('      else muse17Vocab(waiting.startQuiz);','      else muse17Vocab(waiting.startQuiz,waiting.mode);')
 rep('  muse17WordDay=day;muse17WordQuestion=null;muse17WordFeedback=null;\n  muse17DrawVocab();','  muse17WordDay=day;muse17WordQuestion=null;muse17WordFeedback=null;\n  if(mode===\'forest-word\')tdPreview=true;\n  muse17DrawVocab();')
 rep("    if(day===muse17Day()&&!muse17Store.wordDays?.[day]?.keys?.length){muse17Vocab();return true;}", """    // BANA_TOPIK_CARRY_DEDUPE_1176: a cached deck must not bypass checks on entry.
    if(day===muse17Day()){muse17Vocab(false,'forest-word');return true;}""")
 rep(' const keys=ordered(candidate.filter(x=>available.has(x)),pool,blocked);',""" // Keep every eligible assigned word in place; only fill ineligible slots.
 const retained=new Set();
 const slots=candidate.slice(0,30).map(ko=>{
  const k=term(ko);
  if(!k||!available.has(ko)||blocked.has(k)||retained.has(k))return null;
  retained.add(k);return ko;
 });
 const fill=ordered([],pool,new Set([...blocked,...retained]),30-retained.size);
 const keys=[...slots.map(ko=>ko??fill.shift()).filter(Boolean),...fill];""")
 rep('function ordered(source, pool, exclusions, max=30){\n const out', 'function ordered(source, pool, exclusions, max=30){\n if(max<=0)return [];\n const out')
 p.write_text(s)
