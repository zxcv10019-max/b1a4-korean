"""Add the April 2027 TOPIK plan to the existing version's shared entry."""
import json
import re
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
target = Path(sys.argv[1] if len(sys.argv)>1 else "index.html")
page = target.read_text(encoding="utf-8")
def once(text, old, new):
    if text.count(old)!=1:
        raise RuntimeError("Expected one occurrence: "+old[:140])
    return text.replace(old,new,1)

def script(text, name, fn):
    opening=f'<script id="{name}">'
    pattern=re.compile(re.escape(opening)+r"(.*?)</script>",re.S)
    if len(list(pattern.finditer(text)))!=1:
        raise RuntimeError("Missing or duplicate script: "+name)
    return pattern.sub(lambda m:opening+fn(m[1])+"</script>",text,count=1)

def plan(src):
    if "const muse17Key=" in src:
        return src
    an="if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',prepDashboardInit"
    js=(here/'topik-17.js').read_text()
    markup=json.dumps((here/'topik-17-panel.html').read_text(),ensure_ascii=False)
    data=json.loads((here/'topik-17-data.json').read_text())
    assert len(data)==17
    js=js.replace("/*__MUSE17_HTML__*/",markup).replace("/*__MUSE17_WEEKS__*/",json.dumps(data,ensure_ascii=False))
    js=(here/'topik-17-words.js').read_text()+"\n"+js
    src=once(src,an,js+"\n"+an)
    src=once(src, "state.history.unshift(result);", "muse17RecordAttempt(result);state.history.unshift(result);")
    src=once(src, "mode.startsWith('prep-')?10:mode==='full'?", "mode==='muse17-listen'?15:mode==='muse17-read'?10:mode.startsWith('prep-')?10:mode==='full'?")
    src=once(src, "h.mode==='prep-read'?'每日閱讀':'短練習'", "h.mode==='prep-read'?'每日閱讀':h.mode==='muse17-listen'?'17 週聽力':h.mode==='muse17-read'?'17 週閱讀':h.mode==='muse17-check'?'12 題複測':'短練習'")
    return src

def fox(src):
    if "window.banaTopik17AlreadyLearned" in src:
        return src
    anchor="  let topikGroupOverride = null;"
    return once(src,anchor,(here/'topik-17-fox.js').read_text()+"\n"+anchor)

page=script(page,"bana-topik-script",plan)
page=script(page,"fox-script",fox)
tag='<style id="bana-topik-17-style">'
page=re.sub(re.escape(tag)+r".*?</style>\s*","",page,flags=re.S)
page=once(page,'<script id="bana-topik-script">',tag+(here/'topik-17.css').read_text()+"</style>\n"+'<script id="bana-topik-script">')
target.write_text(page,encoding="utf-8")
