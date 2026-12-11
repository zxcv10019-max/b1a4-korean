"""Install the TOPIK I 17-week grammar reading and quiz only."""
import json
from pathlib import Path
import re
import sys

here = Path(__file__).resolve().parent
target = Path(sys.argv[1] if len(sys.argv) > 1 else "index.html")
page = target.read_text(encoding="utf-8")
lessons = {}
for raw in (here / "topik-weekly-grammar.txt").read_text(encoding="utf-8").splitlines():
    lesson, form, tip, example, example_zh, prompt, prompt_zh, answer, *wrong = raw.split("|")
    options = [answer, *wrong]
    if not all(raw.split("|")) or lesson in lessons or len(options) != 4 or len(set(options)) != 4 or prompt.count("___") != 1:
        raise ValueError(f"Invalid grammar question: {lesson}")
    lessons[lesson] = dict(id=lesson,form=form,tip=tip,example=example,exampleZh=example_zh,prompt=prompt,
                           promptZh=prompt_zh,answer=answer,options=options)
weeks = json.loads((here / "topik-weekly-grammar-weeks.json").read_text(encoding="utf-8"))
if len(weeks) != 17 or any(len(set(week)) != 5 or len(week) != 5 or not set(week) <= lessons.keys() for week in weeks):
    raise ValueError("Expected 17 weeks of five distinct valid grammar points")
payload = json.dumps(dict(weeks=weeks,lessons=lessons),ensure_ascii=False).replace("<",r"\u003c")
js = (here / "topik-weekly-grammar.js").read_text(encoding="utf-8").replace("/*__TPWG_COURSE__*/null",payload)
anchor = '<script id="bana-topik-script">'
css_anchor = '<style id="bana-topik-weekly-grammar-style">'
css = css_anchor + """#tpMask .tpwg header{margin:12px 0}
#tpMask .tpwg h3,#tpMask .tpwg h4{margin:4px 0}
#tpMask .tpwg-cards{margin:8px 0;padding-left:1.2rem;display:grid;gap:7px}
#tpMask .tpwg-cards li{padding:7px 9px;border:1px solid #dbe3cf;border-radius:10px;background:#fffdf6;overflow-wrap:anywhere}
#tpMask .tpwg-cards p{margin:3px 0}
#tpMask .tpwg-prompt{font-weight:700;font-size:1.05rem}
#tpMask .tpwg-choices,#tpMask .tpwg-actions{display:flex;gap:7px;flex-wrap:wrap;margin:9px 0}
#tpMask .tpwg-choices button[aria-current=true]{border-color:#527340;background:#eaf0de;color:#233826}
#tpMask #tpwgFeedback{background:#f2f5ea;padding:7px 9px;border-radius:9px;margin:8px 0}
#tpMask #tpwgFeedback p{margin:4px 0 0}
#tpMask #tpwgNotice:empty{display:none}""" + "</style>"
page = re.sub(re.escape(css_anchor)+r".*?</style>\n?", "", page, flags=re.S)
start = page.index(anchor)
end = page.index("</script>", start)
body = page[start:end]
marker = "// BANA_TOPIK_WEEKLY_GRAMMAR_START"
finish = "// BANA_TOPIK_WEEKLY_GRAMMAR_END"
body = re.sub(re.escape(marker)+r".*?"+re.escape(finish)+r"\n?", "", body, flags=re.S)
closure = body.rfind("})();")
if closure < 0 or "function muse17DrawDaily(" not in body:
    raise RuntimeError("Expected an installed 17-week TOPIK script")
wrapped = body[:closure].rstrip()+"\n"+marker+"\n"+js+"\n"+finish+"\n"+body[closure:]
target.write_text(page[:start]+css+"\n"+wrapped+page[end:],encoding="utf-8")
