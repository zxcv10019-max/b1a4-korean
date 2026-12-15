from pathlib import Path
import sys
p=Path(sys.argv[1])
s=p.read_text()
topik_ready="window.banaPreviousTopikMastered=" in s
daily_ready="function bwpPreviousMustMastered(" in s
if topik_ready and daily_ready:
    raise SystemExit(0)
def rep(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a))
    s=s.replace(a,b)
if not topik_ready:
    rep("function muse17Vocab(startQuiz=false){", """window.banaPreviousTopikMastered=iso=>{
  if(iso<'2026-12-15')return [];
  const day=Date.parse(iso+'T00:00:00Z')/86400000;
  if(!Number.isInteger(day))return [];
  const d=muse17Store.wordDays?.[day-1];
  return [...(d?.passesByMode?.dictation||[])];
};
function muse17Vocab(startQuiz=false){""")
    rep("  const other=new Set(reserve.map(banaDailyDistinctKey));", """  const yesterday=iso>='2026-12-15'?(window.banaDailyWords?.previousMastered?.(iso)||[]):[];
  const other=new Set([...reserve,...yesterday,...window.banaPreviousTopikMastered(iso)].map(banaDailyDistinctKey));""")
if daily_ready:
    p.write_text(s)
    raise SystemExit(0)
rep("    reservedKeys(day){","""    previousMastered(day){
      if(day!==date())return [];
      return bwpPreviousMustMastered(load(),day);
    },
    reservedKeys(day){""")
rep("  function bwpOtherTopikKeys(day){", """  function bwpPreviousMustMastered(data,day){
    if(day<'2026-12-15')return [];
    const yesterday=new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10);
    return [...(data.days?.[yesterday]?.passed||[]),...(bubbleClean(data.bubbleDays?.[yesterday])?.passed||[])];
  }
  function bwpAlreadyMastered(data,day){
    return [...bwpPreviousMustMastered(data,day),...(window.banaPreviousTopikMastered?.(day)||[])];
  }
  function bwpOtherTopikKeys(day){""")
rep("    return bubblePick(day,[...core,...bwpOtherTopikKeys(day)]);","    return bubblePick(day,[...core,...bwpOtherTopikKeys(day),...bwpAlreadyMastered(data,day)]);")
rep("new Set([...bwpDailyBubbleIds(data,day),...bwpOtherTopikKeys(day)].map(banaDailyDistinctKey))","new Set([...bwpDailyBubbleIds(data,day),...bwpOtherTopikKeys(day),...bwpAlreadyMastered(data,day)].map(banaDailyDistinctKey))") if "new Set([...bwpDailyBubbleIds(data,day),...bwpOtherTopikKeys(day)].map(banaDailyDistinctKey))" in s else rep("new Set([...bwpDailyBubbleIds(data,day),...bwpOtherTopikKeys(day)].map(bwpDailyDistinctKey))","new Set([...bwpDailyBubbleIds(data,day),...bwpOtherTopikKeys(day),...bwpAlreadyMastered(data,day)].map(bwpDailyDistinctKey))")
# Preserve the normal themed rotation; touch fallback familiar conversation cards only when necessary.
rep("  const bubbleSize=10;", """  const bubbleFallback='推薦하다 뿌듯하다 부럽다 솔직하다 사진첩 산책 동네 도착하다 챙기다 깜빡하다 간식 따뜻하다 매콤하다 고소하다 우산 쌀쌀하다 흐리다 포근하다 잠들다 깨다 늦잠 예약하다 듣다 연습하다 틀리다 기억나다 미루다 서두르다 천천히 편하다 편집하다 충전하다 메모 확인하다 고르다 바꾸다 가까이 멀다 헤매다 걸리다 남다 부족하다 달다 정리하다 별로 어차피'.split(' ').filter(w=>byWord.has(w));
  const bubbleAllowed=new Set([...bubbleWords,...bubbleFallback]);
  const bubbleSize=10;""".replace('推薦하다','추천하다'))
rep("row.ids.filter(w=>bubbleWords.includes(w))","row.ids.filter(w=>bubbleAllowed.has(w))")
rep("    return [...bubbleWords.slice(offset),...bubbleWords.slice(0,offset)].filter(w=>!skip.has(bwpDailyDistinctKey(w))).slice(0,bubbleSize);","    return [...new Set([...bubbleWords.slice(offset),...bubbleWords.slice(0,offset),...bubbleFallback])].filter(w=>!skip.has(bwpDailyDistinctKey(w))).slice(0,bubbleSize);")
p.write_text(s)
