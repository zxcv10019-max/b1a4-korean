"""Add the quiet daily reading view and project its progress in the TOPIK plan."""
from pathlib import Path
import sys

here=Path(__file__).resolve().parent
target=Path(sys.argv[1] if len(sys.argv)>1 else "index.html")
page=target.read_text()
if '<style id="bana-topik-quiet-style">' in page:
    raise SystemExit(0)

def once(s, old, new):
    if s.count(old)!=1:
        raise RuntimeError("Missing or ambiguous quiet-reading anchor: "+old[:140])
    return s.replace(old,new,1)

script='<script id="bana-topik-script">'
start=page.index(script)
end=page.index('</script>',start)
s=page[start:end]
anchor="if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',prepDashboardInit"
s=once(s,anchor,(here/"topik-quiet.js").read_text()+"\n"+anchor)
s=once(s,"今天已通過 '+Math.min(stats,20)+'/20 字。'", "已讀 '+museQuietCount()+'/20；已通過 '+Math.min(stats,20)+'/20 字。'")
s=once(s,"muse17Button('muse17-vocab','練 20 個新字','primary')+muse17Button('muse17-review','複習這週')",
    "muse17Button('muse17-vocab','練 20 個新字','primary')+muse17Button('muse17-quiet','安靜讀')+muse17Button('muse17-review','複習這週')")
s=once(s,"每天挑 1 個句型，寫 3 句。',muse17Button('grammar'", "每天挑 1 個句型，寫 3 句。'+(museQuietStored().grammar?' <b>✓ 文法已讀</b>':''),muse17Button('grammar'")
css=(here/"topik-quiet.css").read_text()
page=page[:start]+'<style id="bana-topik-quiet-style">'+css+'</style>\n'+s+page[end:]
target.write_text(page)
