"""Make dictation a selectable TOPIK vocabulary exercise without altering user data."""
import re
import sys
from pathlib import Path

here=Path(__file__).resolve().parent
path=Path(sys.argv[1] if len(sys.argv)>1 else "index.html")
page=path.read_text(encoding="utf-8")
def once(text, old, new):
    if text.count(old)!=1:
        raise RuntimeError("Expected one match: "+old[:140])
    return text.replace(old,new,1)

def update(source):
    if "function muse17SwitchWordMode(" in source:
        return source
    start=source.index("function muse17DrawVocab(){")
    end=source.index("function muse17WeeklyWords(){",start)
    source=source[:start]+(here/"topik-dictation.js").read_text()+"\n"+source[end:]
    source=once(source,"  if(act==='muse17-vocab-answer'){","  if(act==='muse17-vocab-mode'){muse17SwitchWordMode(btn.dataset.mode);return true}\n  if(act==='muse17-vocab-answer'){")
    source=once(source,"20 個新字，只練看懂中文意思，不用拼寫。","20 個新字，預設看中文默寫韓文；也可切換認讀。")
    source=once(source,"muse17Button('muse17-vocab','認 20 個新字','primary')","muse17Button('muse17-vocab','練 20 個新字','primary')")
    source=once(source,"words.querySelector('b').textContent='認 20 個新字';","words.querySelector('b').textContent='練 20 個新字';")
    return source

opening='<script id="bana-topik-script">'
matcher=re.compile(re.escape(opening)+r"(.*?)</script>",re.S)
if len(list(matcher.finditer(page)))!=1:
    raise RuntimeError("Missing or duplicate TOPIK script.")
page=matcher.sub(lambda m: opening+update(m[1])+"</script>",page,count=1)
tag='<style id="bana-topik-dictation-style">'
page=re.sub(re.escape(tag)+r".*?</style>\s*","",page,flags=re.S)
page=once(page,opening,tag+(here/"topik-dictation.css").read_text()+"</style>\n"+opening)
path.write_text(page,encoding="utf-8")
