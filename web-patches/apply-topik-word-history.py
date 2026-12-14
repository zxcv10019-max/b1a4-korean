from pathlib import Path
import re, sys
path=Path(sys.argv[1])
base=Path(__file__).parent
s=path.read_text(encoding='utf-8')
def rep(a,b):
    global s
    if s.count(a)!=1: raise SystemExit(f'Word History expected one anchor: {a[:110]} ({s.count(a)})')
    s=s.replace(a,b,1)
def part(name):
    return (base/name).read_text(encoding='utf-8').rstrip()+'\n'
# Generated packages run patches repeatedly: strip exactly this release's code first.
s=re.sub(r'<script id="bana-topik-word-history-core">.*?</script>','',s,flags=re.S)
s=re.sub(r'<style id="bana-topik-word-history-style">.*?</style>','',s,flags=re.S)
s=re.sub(r'// BANA_TOPIK_WORD_HISTORY(?:_TRANSPORT)?_START\n.*?// BANA_TOPIK_WORD_HISTORY(?:_TRANSPORT)?_END\n','',s,flags=re.S)
pairs=[
 ('html.bana-mini-study body > :not(#tpMask):not(#bana-desktop-tools) { display:none !important; }',
  'html.bana-mini-study body > :not(#tpMask):not(#bana-desktop-tools):not(#banaWordHistory) { display:none !important; }'),
 ("  if(next.words!==null&&next.words!==before.words)patch[topikTodayField]=next.words;",
  """  if(next.words!==null&&next.words!==before.words){
    patch[topikTodayField]=next.words;
    const keeper=await topikWordArchiveCarry(doc,before.words,next.words);
    if(keeper!==null)patch[topikWordArchiveField]=keeper;
  }"""),
 ("  const update={[topikPackedField]:encoded};","  const update={[topikPackedField]:encoded};\n  if(patch[topikWordArchiveField]!==undefined)update[topikWordArchiveField]=patch[topikWordArchiveField];"),
 ('ready:doc!==null,...record','ready:doc!==null,wordHistoryWire:doc?.[topikWordArchiveField]??null,...record'),
 ("    document.body.append(mask);\n    mask.addEventListener('click',event=>{\n      const selected=event.target.closest('[data-mini-view-button]');","    document.body.append(mask);\n    mask.querySelector('.bana-mini-head nav')?.append(tpWhBtn());\n    mask.addEventListener('click',event=>{\n      const selected=event.target.closest('[data-mini-view-button]');"),
 ("  const redraw=next=>{\n    const pane=el('tpMask').querySelector('.tp-dialog'), scroll=pane.scrollTop;","  body.querySelector('.tp-fox-nav')?.append(tpWhBtn());\n  const redraw=next=>{\n    const pane=el('tpMask').querySelector('.tp-dialog'), scroll=pane.scrollTop;"),
 ("    options.append(label,button,tip,panel.querySelector('.tp-today-sync-actions'),el('tpTodaySyncStatus'));","    panel.insertBefore(tpWhBtn(),options);\n    options.append(label,button,tip,panel.querySelector('.tp-today-sync-actions'),el('tpTodaySyncStatus'));"),
]
for a,b in pairs:
    s=s.replace(b,a,1)
anchor='<script id="bana-topik-today-sync-core">'
rep(anchor,'<style id="bana-topik-word-history-style">'+part('topik-word-history.css')+'</style><script id="bana-topik-word-history-core">'+part('topik-word-history-core.js')+'</script>'+anchor)
anchor='// BANA_TOPIK_OFFICIAL_REVIEW_TRANSPORT_END\n'
rep(anchor,anchor+part('topik-word-history-transport.js'))
anchor='// BANA_TOPIK_AUTO_SYNC_END\n'
rep(anchor,anchor+part('topik-word-history.js'))
for a,b in pairs: rep(a,b)
path.write_text(s,encoding='utf-8')
