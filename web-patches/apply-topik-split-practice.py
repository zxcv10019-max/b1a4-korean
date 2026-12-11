from pathlib import Path
import sys

path = Path(sys.argv[1])
source = path.read_text(encoding='utf-8')
start = source.index('<script id="bana-topik-script">')
end = source.index('</script>',start)
section = source[start:end]
marker = '// BANA_TOPIK_SPLIT_PRACTICE_START'
stop = '// BANA_TOPIK_SPLIT_PRACTICE_END'
if marker in section:
    first = section.index(marker)
    last = section.index(stop,first) + len(stop)
    section = section[:first].rstrip()+'\n'+section[last:].lstrip('\n')
src = Path(__file__).with_name('topik-split-practice.js').read_text(encoding='utf-8')
closure = section.rfind('})();')
if closure < 0:
    raise RuntimeError('TOPIK script closure not found')
merged = source[:start]+section[:closure].rstrip()+'\n'+marker+'\n'+src+stop+'\n'+section[closure:]+source[end:]
css_start = '<style id="bana-topik-split-practice-style">'
css = css_start + '''#tpMask .tp-split-practice{margin:16px 0;padding:12px;border:1px solid #dbe4cd;border-radius:13px;background:#faf7eb}
#tpMask .tp-split-practice h3{margin:0 0 6px}
#tpMask .tp-split-parts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:8px}
#tpMask .tp-split-parts article{display:grid;justify-items:start;align-content:start;gap:5px;padding:9px;border:1px solid #dbe4cd;border-radius:10px;background:#fffdf6}
#tpMask .tp-split-parts h4,#tpMask .tp-split-parts p{margin:0}
#tpMask .tp-split-practice button{margin-top:5px}
#tpMask #tpSplitNotice:empty{display:none}
#tpMask .tp-split-result{font-weight:700;color:#38523c}''' + '</style>'
if css_start not in merged:
    merged = merged.replace('<script id="bana-topik-script">',css+'\n<script id="bana-topik-script">',1)
path.write_text(merged,encoding='utf-8')
