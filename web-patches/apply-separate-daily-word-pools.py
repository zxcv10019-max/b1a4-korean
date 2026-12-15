from pathlib import Path
import sys
p=Path(sys.argv[1])
s=p.read_text()
topik_ready="function banaDailyDistinctKey(" in s
daily_ready="function bwpDraftDailyPool(" in s
if topik_ready and daily_ready:
    raise SystemExit(0)
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a),n)
    s=s.replace(a,b)
if not topik_ready:
    rep("function muse17Vocab(startQuiz=false){", r"""function banaDailyDistinctKey(value){
  return String(value||'').normalize('NFC').replace(/\s+/gu,'').toLowerCase();
}
function banaDistinctDailyDate(day){return new Date(day*86400000).toISOString().slice(0,10);}
window.banaTopikAssignedDailyKeys=iso=>{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(iso)||iso<'2026-12-15')return [];
  return [...(muse17Store.wordDays?.[Date.parse(iso+'T00:00:00Z')/86400000]?.keys||[])];
};
function muse17Vocab(startQuiz=false){""")
    rep("  const pool=muse17WordPool(), day=muse17Day();\n  const days=muse17Store.wordDays ||= {};", """  const pool=muse17WordPool(), day=muse17Day(), iso=banaDistinctDailyDate(day);
  const reserve=iso>='2026-12-15'?(window.banaDailyWords?.reservedKeys?.(iso)||[]):[];
  const other=new Set(reserve.map(banaDailyDistinctKey));
  const unused=term=>!other.has(banaDailyDistinctKey(term));
  const days=muse17Store.wordDays ||= {};""")
    rep("    const proposed=[...pool.keys()].filter(term=>!seen.has(term)).slice(0,muse17Goal);","    const proposed=[...pool.keys()].filter(term=>!seen.has(term)&&unused(term)).slice(0,muse17Goal);")
    rep("    d.keys=active.concat([...pool.keys()].filter(term=>!seen.has(term)).slice(0,muse17Goal-active.length));","    d.keys=active.concat([...pool.keys()].filter(term=>!seen.has(term)&&unused(term)).slice(0,muse17Goal-active.length));")
if daily_ready:
    p.write_text(s)
    raise SystemExit(0)
# The Daily Must dry-run is read-only. TOPIK can reserve those same candidates even when opened first.
a=s.index('  function model(make = false) {')
b=s.index('  // BANA_DAILY_WORD_WEEKLY_START',a)
old=s[a:b]
assert 'bwpLessonDay()' in old
x=old[old.index('      const prior'):old.index('      data.seen')]
x=x.replace('      const separate = new Set(bubblePick(day));',"""      const separate = new Set([...bwpDailyBubbleIds(data,day),...bwpOtherTopikKeys(day)].map(bwpDailyDistinctKey));""")
x=x.replace('const allowed = word => !separate.has(word);','const allowed = word => !separate.has(bwpDailyDistinctKey(word));')
x=x.replace('filter(w => pool.has(w)).slice(0, maxRedo)','filter(w => pool.has(w)&&allowed(w)).slice(0, maxRedo)')
x=x.replace("""      const ids = [...redo], custom = {};
      let seen""","""      const ids = [], custom = {};
      const chosen=new Set();
      let seen""")
x=x.replace("""        if (ids.length < limit && !ids.includes(word)) { ids.push(word); seen.add(word); }""","""        const key=bwpDailyDistinctKey(word);
        if (ids.length<limit&&!chosen.has(key)){ids.push(word);chosen.add(key);seen.add(word);}""")
x=x.replace("      const own =","      redo.forEach(add);\n      const own =")
s=s[:a]+"""  function bwpDailyDistinctKey(value){return String(value||'').normalize('NFC').replace(/\\s+/gu,'').toLowerCase();}
  function bwpOtherTopikKeys(day){
    return day>='2026-12-15'?(window.banaTopikAssignedDailyKeys?.(day)||[]):[];
  }
  function bwpDailyBubbleIds(data,day,core=[]){
    const saved=bubbleClean(data.bubbleDays?.[day]);
    if(saved)return saved.ids;
    return bubblePick(day,[...core,...bwpOtherTopikKeys(day)]);
  }
  function bwpDraftDailyPool(data,day) {
"""+x+"""    return {ids,redo:redo.filter(w=>ids.includes(w)),custom,seen:[...seen]};
  }
  function model(make = false) {
    const data=load(),day=bwpLessonDay();
    if(make&&!data.days[day]){
      const {ids,redo,custom,seen}=bwpDraftDailyPool(data,day);
      data.seen=seen;
      data.days[day]={ids,redo,queues:[[],[],[]],passed:[],missed:[],started:[false,false,false],group:0,custom};
      for (const oldDay of Object.keys(data.days)) if (oldDay < date(-6) && data.days[oldDay].passed?.length===limit) delete data.days[oldDay].custom;
      save(data);
    }
    return [data,data.days[day]];
  }
"""+s[b:]
rep("  window.banaDailyWords = {", """  window.banaDailyWords = {
    reservedKeys(day){
      if(day!==date())return [];
      const data=load(),core=data.days?.[day]?.ids||bwpDraftDailyPool(data,day).ids;
      return [...core,...bwpDailyBubbleIds(data,day,core)];
    },""")
rep("    const ids=saved?.ids||bubblePick(today,core.ids);","    const ids=saved?.ids||bwpDailyBubbleIds(data,today,core.ids);")
# Normalize the exclusion keys without changing the stored pool or the displayed Korean.
rep("    return [...bubbleWords.slice(offset),...bubbleWords.slice(0,offset)].filter(w=>!exclude.includes(w)).slice(0,bubbleSize);","""    const skip=new Set(exclude.map(bwpDailyDistinctKey));
    return [...bubbleWords.slice(offset),...bubbleWords.slice(0,offset)].filter(w=>!skip.has(bwpDailyDistinctKey(w))).slice(0,bubbleSize);""")
p.write_text(s)
