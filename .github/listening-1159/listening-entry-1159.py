"""Point all ordinary TOPIK listening entries at the existing synced original bank."""
import pathlib,re,sys
from html.parser import HTMLParser

def patch(page):
    s=page.read_text(encoding='utf-8')
    if 'BANA_DAILY_LISTENING_ENTRY_1159' in s:
        return
    def swap(old,new):
        nonlocal s
        if s.count(old)!=1: raise ValueError(f'Unexpected 1158 source anchor: {old[:90]}')
        s=s.replace(old,new,1)
    # No required daily link to an official booklet; weekly mock links are unchanged.
    swap("""muse17Button('muse17-listen','站內聽力')+muse17Link(muse17Past(officialEdition,'listen'),'官方聽力')""",
         """muse17Button('muse17-listen','站內逐題聽力 · 5 題')""")
    swap("""if(entry)entry.textContent='歷屆聽力 · 需另開題本';""",
         """if(entry)entry.textContent='站內逐題聽力 · 5 題';""")
    swap("""  const split=tpSplitState(), held=split.paused.listen;
  if(split.done.listen||(held?.attempt&&held.millis>0))
    return tpFivePriorSplitStart.apply(this,arguments);
  if(tpSplitSection(state.attempt))tpSplitPark();
  tpFiveOffset=0;tpFiveForSplit=true;tpFiveRender();""",
         """  return window.banaCourseP1?.openDailyListening?.();""")
    swap("""  if(title&&!held?.attempt)title.textContent='TOPIK 練習｜閱讀 10 題・官方聽力 5 題';
  if(listen&&!(held?.attempt&&held.millis>0)){
    listen.textContent='開始官方聽力';
    const text=listen.closest('article')?.querySelector('p');
    if(text)text.textContent='官方真題 · 一回 5 題 · 原卷錄音';
  }""",
         """  if(title)title.textContent='TOPIK 練習｜閱讀 10 題・站內聽力 5 題';
  if(listen){
    listen.textContent='站內逐題聽力 · 5 題';
    const text=listen.closest('article')?.querySelector('p');
    if(text)text.textContent='原創仿 TOPIK I · 每題獨立音檔 · 交卷後看解析';
  }""")
    swap("""  if(act==='muse17-listen'||act==='muse17-read'){muse17Practice(act.slice(7));return true}""",
         """  if(act==='muse17-listen'){window.banaCourseP1?.openDailyListening?.();return true}
  if(act==='muse17-read'){muse17Practice('read');return true}""")
    # Never demand an unstarted legacy official pack as past-due daily work.
    swap("""    if(!e.listen&&(!olNewDay(d,x)||olDayRow(d,x)))parts.push('listen');""",
         """    if(!e.listen&&olDayRow(d,x))parts.push('listen');""")
    swap("""  if(task==='listen'&&olNewDay(load(),day)){
    if(topik.originalBlocked()){issue='先繼續先前未交卷的 TOPIK 測驗，這一項不會覆蓋原本作答。';render();return;}
    if(!olEngine().plan(load().start,day)){issue='這天沒有排原創聽力。';render();return;}
    void olOpen(day);return;
  }
  if(task==='listen'||task==='read')ok=topik.testOpen(day,task);""",
         """  if(task==='listen'){
    if(!olNewDay(load(),day)){issue='這天的站內聽力尚未載入。請重新開啟本頁，舊作答不變。';render();return;}
    if(topik.originalBlocked()){issue='先繼續手邊未交卷的 TOPIK 測驗，不會覆蓋原本的作答。';render();return;}
    if(!olEngine().plan(load().start,day)){issue='這天沒有排原創聽力。';render();return;}
    void olOpen(day);return;
  }
  if(task==='read')ok=topik.testOpen(day,task);""")
    swap("""'歷屆原卷 5 題，交卷後自動計入，可下班後完成。',""",
         """'站內聽力尚未載入；每日作答不需要另開官方題本。',""")
    swap("""if(kind==='listen'||kind==='read')actionRow(li,kind,p.day,p.state[kind]?'再練一回':kind==='listen'&&olNewDay(load(),p.day)?'開始／繼續站內聽力 5 題':'開始／繼續作答',p.blocked);""",
         """if(kind==='listen'||kind==='read')actionRow(li,kind,p.day,kind==='listen'?(p.state[kind]?'查看這回聽力':'開始／繼續站內聽力 5 題'):(p.state[kind]?'再練一回':'開始／繼續作答'),p.blocked);""")
    swap("""window.banaCourseP1=Object.freeze({render,attachListeningForm,owner,ready,""",
         """// BANA_DAILY_LISTENING_ENTRY_1159
function openDailyListening(){
  const p=ready()?model():null;
  if(p?.active&&!p.blocked&&!p.review){launch('listen',p.day);return true;}
  window.banaTopik?.open?.();
  issue=!p?'正在確認登入的帳號與紀錄。':!p.active?'先啟用今日學習清單，再開始站內聽力。':
    p.review?'今天只排複習和補進度。':'先完成上方補進度與到期題，再開始今天的聽力。';
  render();
  (by('banaCourseP1Station')||by('banaCourseP1Home'))?.scrollIntoView({block:'start'});
  return true;
}
window.banaCourseP1=Object.freeze({render,openDailyListening,attachListeningForm,owner,ready,""")
    swap("""  if(!['muse17-vocab','muse17-listen','muse17-read','muse17-read-again','tpdg-open','prep-words','skill'].includes(action))return;""",
         """  if(!['muse17-vocab','muse17-listen','muse17-read','muse17-read-again','tpdg-open','prep-words','skill'].includes(action))return;
  if(action==='muse17-listen'){event.preventDefault();event.stopImmediatePropagation();openDailyListening();return;}""")
    s,n=re.subn(r'(<meta name="bana-content-version" content=")1158(")',r'\g<1>1159\2',s)
    if n!=1: raise ValueError('Expected content version 1158')
    page.write_text(s,encoding='utf-8')
for path in sys.argv[1:]:
    patch(pathlib.Path(path))
