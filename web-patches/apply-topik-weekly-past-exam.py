"""Apply BANA Forest's standalone weekly TOPIK I official-past-exam patch."""
from pathlib import Path
import sys

path = Path(sys.argv[1])
source = path.read_text(encoding='utf-8')
start = source.index('<script id="bana-topik-script">')
end = source.index('</script>', start)
section = source[start:end]
marker = '// BANA_TOPIK_WEEKLY_PAST_START'
stop = '// BANA_TOPIK_WEEKLY_PAST_END'
if marker in section:
    first = section.index(marker)
    last = section.index(stop, first) + len(stop)
    section = section[:first].rstrip() + '\n' + section[last:].lstrip('\n')
closing = section.rfind('})();')
if closing < 0:
    raise RuntimeError('TOPIK script closure not found')
src = Path(__file__).with_name('topik-weekly-past-exam.js').read_text(encoding='utf-8')
merged = source[:start]+section[:closing].rstrip()+'\n'+marker+'\n'+src.rstrip()+'\n'+stop+'\n'+section[closing:]+source[end:]
css_id = '<style id="bana-topik-weekly-past-style">'
css = css_id + '''#tpMask .tp-weekly-past{box-sizing:border-box;margin:12px 0;padding:10px 12px;border:1px solid #dbe4cd;border-radius:12px;background:#f7f8ea;display:grid;gap:7px}
#tpMask .tp-weekly-past h4,#tpMask .tp-weekly-past p{margin:0}
#tpMask .tp-weekly-past a{overflow-wrap:anywhere}
#tpMask .tp-weekly-past-score{color:#3c5d30}
#tpMask .tp-official-today{box-sizing:border-box;padding:7px 9px;border:1px solid #e2dfcf;border-radius:9px;background:#fffaf0;display:grid;gap:2px;min-width:0}
#tpMask .tp-official-today small{color:#55624a}
#tpMask .tp-official-today a,#tpMask #tpWeeklyOfficialAudio a{width:fit-content;max-width:100%;min-height:34px;display:inline-flex;align-items:center}
#tpMask #tpWeeklyOfficialAudio{display:block;font-size:.92em}
#tpMask .tp-weekly-past-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(135px,100%),1fr));gap:6px}
#tpMask .tp-weekly-past-actions div{border:1px solid #dbe4cd;border-radius:8px;padding:5px 8px;background:#fffdf6}
#tpMask .tp-weekly-past-actions small,#tpMask .tp-weekly-past-meta{display:block;color:#55624a}
#tpMask .tp-weekly-past details{border-top:1px solid #dbe4cd;padding-top:5px}
#tpMask .tp-weekly-past-field{display:grid;gap:5px;margin:5px 0}
#tpMask .tp-weekly-past-field input{width:7rem}
#tpMask .tp-weekly-past-field textarea{box-sizing:border-box;max-width:100%;width:100%;font:inherit}
#tpMask .tp-weekly-past-paste{font-size:.9em;color:#55624a}
#tpMask .tp-weekly-past-choose select{max-width:100%}
#tpMask .tp-past-catalog-list{list-style:none;margin:6px 0;padding:0;display:grid;gap:4px}
#tpMask .tp-past-catalog-list li{display:flex;align-items:center;flex-wrap:wrap;gap:2px 10px;padding:3px 8px;border-radius:7px;background:#fffdf6;border:1px solid #dbe4cd}
#tpMask .tp-past-catalog-list a{display:inline-flex;align-items:center;min-height:32px}
#tpMask .tp-weekly-past [role=status]:empty{display:none}'''+'</style>'
if css_id in merged:
    css_start = merged.index(css_id)
    css_end = merged.index('</style>',css_start)+len('</style>')
    merged = merged[:css_start]+css+merged[css_end:]
else:
    merged = merged.replace('<script id="bana-topik-script">', css+'\n<script id="bana-topik-script">',1)
path.write_text(merged,encoding='utf-8')

