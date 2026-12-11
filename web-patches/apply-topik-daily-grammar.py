"""Install TOPIK I's 2-per-study-day grammar cards and 5-slot mastery quiz."""
import json
from pathlib import Path
import re
import sys

here = Path(__file__).resolve().parent
target = Path(sys.argv[1] if len(sys.argv) > 1 else "index.html")
page = target.read_text(encoding="utf-8")
def rows(name):
    return [line.split("|") for line in (here / name).read_text(encoding="utf-8").splitlines() if line]

legacy = {}
for ident, form, tip, ex, ex_zh, prompt, zh, answer, *wrong in rows("topik-weekly-grammar.txt"):
    legacy[ident] = dict(prompt=prompt,zh=zh,answer=answer,options=[answer,*wrong])
overrides = {}
for ident, idx, answer, *wrong in rows("topik-daily-grammar-overrides.txt"):
    key = ident,int(idx)
    assert ident in legacy and 1<=key[1]<=5 and key not in overrides
    overrides[key] = dict(answer=answer,options=[answer,*wrong])
bank = {}
for ident, *contexts in rows("topik-daily-grammar-questions.txt"):
    assert ident in legacy and ident not in bank and len(contexts)==5, ident
    questions=[]
    for i, pair in enumerate(contexts,1):
        prompt,zh=pair.split("^")
        source = overrides.get((ident,i),legacy[ident])
        answers = source["options"]
        assert prompt.count("___")==1 and zh and len(answers)==4 and len(set(answers))==4 and all(answers), (ident,i)
        questions.append(dict(prompt=prompt,zh=zh,answer=source["answer"],options=answers))
    all_questions=[legacy[ident],*questions]
    assert len({q["prompt"] for q in all_questions})==6 and len({q["zh"].split("：")[-1] for q in all_questions})==6, ident
    bank[ident]=dict(questions=questions)
assert bank.keys()==legacy.keys()
for ident,use,other in rows("topik-daily-grammar-uses.txt"):
    wrong=other.split(",")
    assert ident in bank and "use" not in bank[ident] and use and len(set(wrong))==3 and ident not in wrong and set(wrong)<=bank.keys()
    bank[ident].update(use=use,distractors=wrong)
assert all("use" in value for value in bank.values())
payload=json.dumps(bank,ensure_ascii=False,separators=(",",":")).replace("<",r"\u003c")
js=(here / "topik-daily-grammar.js").read_text(encoding="utf-8").replace("/*__TPDG_BANK__*/null",payload)
anchor='<script id="bana-topik-script">'
css_anchor='<style id="bana-topik-daily-grammar-style">'
css=css_anchor+"""#tpMask .tpdg header{margin:10px 0}
#tpMask .tpdg h3,#tpMask .tpdg h4{margin:4px 0}
#tpMask .tpdg-cards{margin:8px 0;padding-left:1.2rem;display:grid;gap:7px}
#tpMask .tpdg-cards li{padding:7px 9px;border:1px solid #dbe3cf;border-radius:10px;background:#fffdf6;overflow-wrap:anywhere}
#tpMask .tpdg-cards p{margin:3px 0}
#tpMask .tpdg-korean{font-weight:700;font-size:1.05rem}
#tpMask .tpdg-korean strong{border-bottom:2px solid #648653}
#tpMask .tpdg-choices,#tpMask .tpdg-actions,#tpMask #tpdgTyped{display:flex;gap:7px;flex-wrap:wrap;margin:9px 0}
#tpMask .tpdg-choices button[aria-current=true],#tpMask .tpdg-actions button[aria-pressed=true]{border-color:#527340;background:#eaf0de;color:#233826}
#tpMask #tpdgTyped label{display:flex;gap:6px;flex-wrap:wrap;align-items:center;max-width:100%}
#tpMask #tpdgTyped input{padding:7px;border:1px solid #dbe3cf;border-radius:7px;font:inherit;min-width:0;max-width:100%}
#tpMask #tpdgFeedback{background:#f2f5ea;padding:7px 9px;border-radius:9px;margin:8px 0}
#tpMask #tpdgFeedback p{margin:4px 0 0}
#tpMask #tpdgNotice:empty{display:none}"""+"</style>"
page=re.sub(re.escape(css_anchor)+r".*?</style>\n?", "", page, flags=re.S)
start=page.index(anchor)
end=page.index("</script>",start)
body=page[start:end]
marker="// BANA_TOPIK_DAILY_GRAMMAR_START"
finish="// BANA_TOPIK_DAILY_GRAMMAR_END"
body=re.sub(re.escape(marker)+r".*?"+re.escape(finish)+r"\n?", "",body,flags=re.S)
closure=body.rfind("})();")
if closure<0 or "BANA_TOPIK_WEEKLY_GRAMMAR_END" not in body:
    raise RuntimeError("Apply the 17-week weekly grammar patch before the new daily grammar patch")
wrapped=body[:closure].rstrip()+"\n"+marker+"\n"+js+"\n"+finish+"\n"+body[closure:]
target.write_text(page[:start]+css+"\n"+wrapped+page[end:],encoding="utf-8")
