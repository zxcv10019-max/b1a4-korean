"""Update the TOPIK I target to 30 new words while preserving existing daily records."""
import sys
from pathlib import Path

target=Path(sys.argv[1] if len(sys.argv)>1 else "index.html")
page=target.read_text(encoding="utf-8")
start=page.index('<script id="bana-topik-script">')
end=page.index('</script>',start)
s=page[start:end]
if 'const muse17Goal=30;' in s:
    raise SystemExit(0)
def once(s, old, new):
    if s.count(old)!=1:
        raise RuntimeError("Expected one quota anchor: "+old[:140])
    return s.replace(old,new,1)
edits=[
 ('const muse17Goal=20;', 'const muse17Goal=30;'),
 ('if(active.length<d.keys.length){', 'if(active.length<d.keys.length||active.length<muse17Goal){'),
 ('今天的 20 個新字','今天的 30 個新字'),
 ('20 個新字，預設看中文默寫韓文；也可切換認讀。已讀 ', '30 個新字，預設看中文默寫韓文；也可切換認讀。已讀 '),
 ("museQuietCount()+'/20；已通過 '+Math.min(stats,20)+'/20 字。'", "museQuietCount()+'/'+muse17Goal+'；已通過 '+Math.min(stats,muse17Goal)+'/'+muse17Goal+' 字。'"),
 ("muse17Button('muse17-vocab','練 20 個新字'","muse17Button('muse17-vocab','練 30 個新字'"),
 ("words.querySelector('b').textContent='練 20 個新字';", "words.querySelector('b').textContent='練 30 個新字';"),
 ("(done>=20?'✓ ':'')+Math.min(done,20)+'/20 字';", "(done>=muse17Goal?'✓ ':'')+Math.min(done,muse17Goal)+'/'+muse17Goal+' 字';"),
 ('words.dataset.done=String(done>=20);','words.dataset.done=String(done>=muse17Goal);'),
 ("if(ordinary&&!muse17Store.wordDays?.[muse17Day()])muse17Vocab();","if(ordinary)muse17Vocab();"),
 ("count+'/20':'')+", "count+'/'+muse17Goal:'')+"),
]
for old,new in edits:
    s=once(s,old,new)
target.write_text(page[:start]+s+page[end:],encoding="utf-8")
