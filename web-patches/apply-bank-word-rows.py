from pathlib import Path
import sys

page = Path(sys.argv[1])
source = page.read_text(encoding='utf-8')
marker = '<style id="bana-bank-word-rows">'
if marker in source:
    raise SystemExit(0)

old_number = "'wf-word-number','WORD ♡ '+String(idx+1).padStart(2,'0')"
new_number = "'wf-word-number',String(idx+1).padStart(2,'0')"
if source.count(old_number) != 1 or source.count('</body>') != 1:
    raise RuntimeError('Bank word list markers are missing or ambiguous')

style = """
<style id="bana-bank-word-rows">
#wlBody.wf-bank-word-grid{
  grid-template-columns:minmax(0,1fr);max-width:800px;gap:7px;
  padding:12px 0 84px;
}
#wlBody .word-card.wf-bank-word.bn-compact-word{
  display:grid;grid-template-columns:2.6ch minmax(0,1fr) 36px;
  align-items:center;gap:7px;min-height:46px!important;
  padding:3px 6px 3px 10px!important;border:1px solid #e5dbca!important;
  border-radius:12px!important;box-shadow:none!important;background:#fbf6eb!important;
  text-align:left;
}
#wlBody .word-card.wf-bank-word.bn-compact-word:nth-of-type(3n+2){background:#edf1e7!important;border-color:#dbe4d4!important}
#wlBody .word-card.wf-bank-word.bn-compact-word:nth-of-type(3n){background:#f7eee9!important;border-color:#eaded5!important}
#wlBody .bn-compact-word .wf-word-number{
  position:static;grid-column:1;grid-row:1;font-size:10px;letter-spacing:0;color:#66705d;text-align:center;
}
#wlBody .bn-compact-word .wc-main{
  grid-column:2;grid-row:1;display:grid;align-items:center;
  grid-template-columns:minmax(0,1fr) minmax(0,1fr) 36px;gap:8px;
}
#wlBody .bn-compact-word .wc-term-row{min-height:0;justify-content:flex-start}
#wlBody .bn-compact-word .wc-sub-row{display:contents}
#wlBody .bn-compact-word .bn-open-word{
  min-height:36px;width:100%;text-align:left;font-size:15px;font-weight:700;color:#385842;
}
#wlBody .bn-compact-word .wc-def{font-size:13px;line-height:1.5;color:#536253}
#wlBody .bn-compact-word .wc-icon-btn,#wlBody .bn-compact-word .wf-word-heart{
  width:36px;height:36px;margin:0;border:0;background:transparent;
}
#wlBody .bn-compact-word .wf-word-heart{
  position:static;grid-column:3;grid-row:1;font-size:18px;color:#647363;
}
#wlBody .bn-compact-word .wf-word-heart[aria-pressed=true]{color:#a33550}
</style>
"""
source = source.replace(old_number, new_number, 1)
page.write_text(source.replace('</body>', style + '</body>', 1), encoding='utf-8')
