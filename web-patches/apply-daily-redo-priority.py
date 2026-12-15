from pathlib import Path
import sys
p=Path(sys.argv[1]); s=p.read_text()
marker="BANA_DAILY_REDO_PRIORITY_V1"
if marker in s:
    raise SystemExit(0)
old="""      const separate = new Set([...bwpDailyBubbleIds(data,day),...bwpOtherTopikKeys(day),...bwpAlreadyMastered(data,day)].map(bwpDailyDistinctKey));
      const allowed = word => !separate.has(bwpDailyDistinctKey(word));
      const ordered = [...new Set([...pool.textbook.keys(), ...pool.everyday.keys(), ...byWord.keys()])].filter(allowed);
      const redo = Array.isArray(previous?.missed) ? [...new Set(previous.missed)].filter(w => pool.has(w)&&allowed(w)).slice(0, maxRedo) : [];"""
new="""      // BANA_DAILY_REDO_PRIORITY_V1: unassigned Bubble cannot displace a carried mistake.
      const fixed = new Set([...(bubbleClean(data.bubbleDays?.[day])?.ids||[]),...bwpOtherTopikKeys(day),...bwpAlreadyMastered(data,day)].map(bwpDailyDistinctKey));
      const redo = Array.isArray(previous?.missed) ? [...new Set(previous.missed)].filter(w => pool.has(w)&&!fixed.has(bwpDailyDistinctKey(w))).slice(0, maxRedo) : [];
      const separate = new Set([...fixed,...bwpDailyBubbleIds(data,day,redo).map(bwpDailyDistinctKey)]);
      const allowed = word => !separate.has(bwpDailyDistinctKey(word));
      const ordered = [...new Set([...pool.textbook.keys(), ...pool.everyday.keys(), ...byWord.keys()])].filter(allowed);"""
assert s.count(old)==1,s.count(old)
p.write_text(s.replace(old,new))
