"""Shuffle the two active TOPIK quiz routes while keeping the study list and saved answers."""
from pathlib import Path
import sys

path=Path(sys.argv[1] if len(sys.argv)>1 else 'index.html')
page=path.read_text(encoding='utf-8')
tag='<script id="bana-topik-script">'
a=page.index(tag)+len(tag)
b=page.index('</script>',a)
src=page[a:b]

def once(old,new):
    global src
    if src.count(new)==1:return
    assert src.count(old)==1,old
    src=src.replace(old,new,1)

if 'function muse17ShuffleKeys(' not in src:
    once('function muse17ModeProgress(d, words) {',r'''// The day and mode keep the shuffle stable after returning, reloading, or switching modes.
function muse17ShuffleKeys(d, mode) {
  const original=[...new Set(d?.keys||[])], order=[...original];
  let seed=2166136261;
  const stamp=String(muse17WordDay)+'|'+mode;
  for(let i=0;i<stamp.length;i++)seed=Math.imul(seed^stamp.charCodeAt(i),16777619)>>>0;
  for(let i=order.length-1;i>0;i--){
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    const j=(seed>>>0)%(i+1);
    [order[i],order[j]]=[order[j],order[i]];
  }
  if(order.length>1&&order.every((k,i)=>k===original[i]))order.push(order.shift());
  return order;
}
function muse17QuizOrder(d, rows, mode) {
  const byKey=new Map(rows.map(row=>[row.ko,row]));
  return muse17ShuffleKeys(d,mode).map(key=>byKey.get(key)).filter(Boolean);
}
function muse17BeginShuffledQuiz(d, rows, mode) {
  if(!d.quiz||tdPreview||d.shuffleStartedV1?.[mode]||!rows.length)return;
  const known=d.passesByMode?.[mode]||[];
  const previousPos=d.pos, previousStarted=d.shuffleStartedV1;
  // On upgrade keep an already pending question. Brand new routes start in shuffled order.
  const previouslyActive=known.length>0||d.pos>0||(mode==='dictation'&&d.dictationRetestV1?.seen?.length>0);
  if(!previouslyActive)d.pos=d.keys.indexOf(rows[0].ko);
  d.shuffleStartedV1={...previousStarted,[mode]:true};
  if(!muse17Write()){d.pos=previousPos;d.shuffleStartedV1=previousStarted;}
}
function muse17ModeProgress(d, words) {''')
once('  const remain=words.filter(w=>!done.includes(w.ko));',
     """  const ordered=muse17QuizOrder(d,words,mode);
  muse17BeginShuffledQuiz(d,ordered,mode);
  const remain=ordered.filter(w=>!done.includes(w.ko));""")
once("""  const rest=d.keys.filter(k=>pool.has(k)&&!d.passesByMode[mode].includes(k));
  const next=rest.find(k=>d.keys.indexOf(k)>d.keys.indexOf(word.ko))??rest[0];""",
     """  const quizOrder=muse17ShuffleKeys(d,mode), cursor=quizOrder.indexOf(word.ko)+1;
  const next=[...quizOrder.slice(cursor),...quizOrder.slice(0,cursor)].find(k=>pool.has(k)&&!d.passesByMode[mode].includes(k));""")
once("""  const first=rows.filter(w=>!v.seen.includes(w.ko));
  const weak=rows.filter(w=>v.wrong.includes(w.ko)&&!d.passesByMode.dictation.includes(w.ko));""",
     """  const ordered=muse17QuizOrder(d,rows,'dictation');
  muse17BeginShuffledQuiz(d,ordered,'dictation');
  const first=ordered.filter(w=>!v.seen.includes(w.ko));
  const weak=muse17QuizOrder(d,rows,'dictation-retest').filter(w=>v.wrong.includes(w.ko)&&!d.passesByMode.dictation.includes(w.ko));""")
path.write_text(page[:a]+src+page[b:],encoding='utf-8')
