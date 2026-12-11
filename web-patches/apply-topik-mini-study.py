"""Add a native-shell-only study view to the existing TOPIK renderer."""
from pathlib import Path
import sys

here = Path(__file__).resolve().parent
target = Path(sys.argv[1] if len(sys.argv) > 1 else 'index.html')
page = target.read_text()
marker = '<style id="bana-topik-mini-style">'
if marker in page:
    sys.exit(0)
start = page.index('<script id="bana-topik-script">')
end = page.index('</script>', start)
script = page[start:end]
anchor = "if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',prepDashboardInit"
if script.count(anchor) != 1 or 'function museQuietDraw(' not in script or 'const muse17Goal=30;' not in script:
    raise RuntimeError('Mini study must follow the 30-word TOPIK and quiet-reading patches')
script = script.replace(anchor, (here/'topik-mini-study.js').read_text()+'\n'+anchor, 1)
page = page[:start]+marker+(here/'topik-mini-study.css').read_text()+'</style>\n'+script+page[end:]
target.write_text(page)
