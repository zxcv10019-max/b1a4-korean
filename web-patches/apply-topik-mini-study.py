"""Install or refresh the native-shell-only view in the existing TOPIK renderer."""
from pathlib import Path
import sys

here = Path(__file__).resolve().parent
target = Path(sys.argv[1] if len(sys.argv) > 1 else 'index.html')
page = target.read_text()
marker = '<style id="bana-topik-mini-style">'
body_start = '/* The same renderer and progress model are used in the normal and mini shells. */'
body_end = 'window.banaTopik.setMiniStudy=setMiniStudy;'
start = page.index('<script id="bana-topik-script">')
end = page.index('</script>', start)
script = page[start:end]
anchor = "if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',prepDashboardInit"
if script.count(anchor) != 1 or 'function museQuietDraw(' not in script or 'const muse17Goal=30;' not in script:
    raise RuntimeError('Mini study must follow the 30-word TOPIK and quiet-reading patches')
js = (here / 'topik-mini-study.js').read_text().rstrip() + '\n'
style = marker + (here / 'topik-mini-study.css').read_text().rstrip() + '</style>\n'
if marker in page:
    if page.count(marker) != 1 or script.count(body_start) != 1 or script.count(body_end) != 1:
        raise RuntimeError('Could not locate the existing mini study code to refresh')
    old_start = script.index(body_start)
    old_end = script.index(body_end, old_start) + len(body_end)
    script = script[:old_start] + js + script[old_end:].lstrip('\n')
    css_start = page.index(marker)
    css_end = page.index('</style>', css_start) + len('</style>')
    tail_start = css_end + (page[css_end:css_end + 1] == '\n')
    page = page[:css_start] + style + page[tail_start:start] + script + page[end:]
else:
    script = script.replace(anchor, js + anchor, 1)
    page = page[:start] + style + script + page[end:]
target.write_text(page)
