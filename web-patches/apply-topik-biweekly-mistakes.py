"""Insert the isolated TOPIK I biweekly mistake review after the daily grammar patch."""
from pathlib import Path
import sys

path = Path(sys.argv[1])
html = path.read_text(encoding='utf-8')
start = html.index('<script id="bana-topik-script">')
end = html.index('</script>', start)
section = html[start:end]
marker = '// BANA_TOPIK_BIWEEKLY_MISTAKES_START'
stop = '// BANA_TOPIK_BIWEEKLY_MISTAKES_END'
if marker in section:
    first = section.index(marker)
    last = section.index(stop, first) + len(stop)
    section = section[:first].rstrip()+'\n'+section[last:].lstrip('\n')
closing = section.rfind('})();')
if closing < 0:
    raise RuntimeError('TOPIK script closure not found')
script = Path(__file__).with_name('topik-biweekly-mistakes.js').read_text(encoding='utf-8').rstrip()
html = html[:start]+section[:closing].rstrip()+'\n'+marker+'\n'+script+'\n'+stop+'\n'+section[closing:]+html[end:]
style_id = '<style id="bana-topik-biweekly-mistakes-style">'
css = style_id + '''
#tpMask .tpbi-card{display:grid;gap:7px;padding:11px 12px;margin:10px 0;border:1px solid #dbe4cd;border-radius:12px;background:#f7f8ea}
#tpMask .tpbi-card h4,#tpMask .tpbi-card p,#tpMask .tpbi-quiz p{margin:0}
#tpMask .tpbi-entry{padding:7px 9px;border-radius:8px;background:#fffdf6;border:1px solid #dbe4cd;display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:6px 9px}
#tpMask .tpbi-card details .tpbi-entry{margin:5px 0}
#tpMask .tpbi-entry small{display:block;color:#52624a}
#tpMask .tpbi-quiz{display:grid;gap:9px;overflow-wrap:anywhere}
#tpMask .tpbi-quiz h3{margin:0}
#tpMask .tpbi-quiz .tpbi-timing{color:#52624a}
#tpMask .tpbi-quiz .tpbi-prompt{font-weight:700;white-space:pre-wrap}
#tpMask .tpbi-options,#tpMask #tpbiDictation{display:grid;gap:8px}
#tpMask .tpbi-options button{min-height:44px;text-align:start}
#tpMask .tpbi-options button,#tpMask #tpbiWordAnswer{min-width:0;overflow-wrap:anywhere;max-width:100%}
#tpMask #tpbiWordAnswer{box-sizing:border-box;font:inherit;width:100%;padding:9px}
#tpMask .tpbi-corrections{padding-inline-start:1.3em}
#tpMask .tpbi-corrections li+li{margin-top:8px}
#tpMask .tpbi-card [role=status]:empty,#tpMask .tpbi-quiz [role=status]:empty{display:none}
</style>'''
if style_id in html:
    i = html.index(style_id)
    j = html.index('</style>', i) + len('</style>')
    html = html[:i] + css + html[j:]
else:
    html = html.replace('<script id="bana-topik-script">',css+'\n<script id="bana-topik-script">',1)
path.write_text(html,encoding='utf-8')
