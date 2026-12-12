"""Require a read-through of weak words before a large first-pass dictation retry."""
from pathlib import Path
import sys

page = Path(sys.argv[1] if len(sys.argv) > 1 else "index.html")
text = page.read_text(encoding="utf-8")
if 'const tdRereadThreshold=5;' not in text:
    start = text.index('// BANA_TOPIK_DICTATION_RETEST_START')
    stop = text.index('// BANA_TOPIK_DICTATION_RETEST_END', start)
    segment = text[start:stop]

    def replace(before, after):
        global segment
        assert segment.count(before) == 1, before
        segment = segment.replace(before, after, 1)

    replace('let tdPreview = false;', 'let tdPreview = false;\nconst tdRereadThreshold=5;')
    replace("""  const pending=isRetry?round.retry:round.first;
  if(!pending.length&&!result) {""", """  const pending=isRetry?round.retry:round.first;
  // The gate depends on saved first-pass results, so closing, switching modes
  // or syncing the same deck cannot silently bypass it. No scores are reset.
  const needsReread=!round.first.length&&!round.v.retryStarted&&round.weak.length>tdRereadThreshold;
  if(needsReread&&!result){
    const missed=rows.filter(word=>round.weak.some(weak=>weak.ko===word.ko));
    body.innerHTML=shell+'<section id="tp17WeakSummary" class="tp17-box" data-dictation-reread aria-labelledby="tp17WeakTitle">'+
      '<small>🦊 小狐狸的重讀筆記</small><h4 id="tp17WeakTitle" tabindex="-1">先重讀這 '+missed.length+' 個字</h4>'+
      '<p>這輪默寫錯超過 '+tdRereadThreshold+' 題。先看一遍這些字的韓文和中文，重考只出下面這些字。</p>'+
      '<p>默寫 '+done+'/'+rows.length+' 字通過，已通過的字保留。</p>'+tdList(missed)+
      '<div class="tp-actions">'+muse17Button('muse17-vocab-retest','讀完了，重考錯字','primary')+previewButton+'</div></section>';
    prepRefreshDashboard();
    return;
  }
  if(!pending.length&&!result) {""")
    replace("pending.length?'下一題':isRetry?'看重考結果':'看默寫結果'", "pending.length?'下一題':isRetry?'看重考結果':needsReread?'先重讀錯字':'看默寫結果'")
    replace("""  if(act==='muse17-vocab-next'&&handled)tdFocus();""", """  if(act==='muse17-vocab-next'&&handled){
    const rereadTitle=el('tpBody')?.querySelector('[data-dictation-reread] #tp17WeakTitle');
    if(rereadTitle){
      el('tpMask')?.querySelector('.tp-dialog')?.scrollTo({top:0,behavior:'instant'});
      rereadTitle.focus({preventScroll:true});
    }else tdFocus();
  }""")
    # Mini study sends actions through the same handler. The gate deliberately
    # reuses the existing retest action, so desktop parity needs no new routing.
    text = text[:start] + segment + text[stop:]
    style = """<style id="bana-topik-dictation-reread-css">
#tpMask [data-dictation-reread]{background:#fff8f3;border:1px solid #efd8d0}
#tpMask [data-dictation-reread] small{display:block;color:#834e55;font-weight:750}
#tpMask [data-dictation-reread] h4{margin:4px 0 6px;color:#603f43}
#tpMask [data-dictation-reread] .tp17-words li{background:#fffdf9;border:1px solid #f4e3da}
</style>
"""
    assert text.count('</body>') == 1
    page.write_text(text.replace('</body>', style + '</body>', 1), encoding="utf-8")
