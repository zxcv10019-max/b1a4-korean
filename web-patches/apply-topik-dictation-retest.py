from pathlib import Path
import sys

path=Path(sys.argv[1])
page=path.read_text(encoding='utf-8')
start=page.index('<script id="bana-topik-script">')
end=page.index('</script>',start)
code=page[start:end]
markers=('// BANA_TOPIK_DICTATION_RETEST_START','// BANA_TOPIK_DICTATION_RETEST_END')
if markers[0] in code:
    a=code.index(markers[0])
    b=code.index(markers[1],a)+len(markers[1])
    code=code[:a].rstrip()+'\n'+code[b:].lstrip('\n')
anchor="['muse17-vocab-answer','muse17-vocab-next'].includes(btn.dataset.tp)"
mini_actions="['muse17-vocab-answer','muse17-vocab-next','muse17-vocab-list','muse17-vocab-start','muse17-vocab-retest'].includes(btn.dataset.tp)"
if mini_actions not in code:
    if code.count(anchor)!=1:
        raise RuntimeError('Missing mini-study action handler')
    code=code.replace(anchor,mini_actions,1)
closing=code.rfind('})();')
if closing<0:
    raise RuntimeError('Missing TOPIK closure')
src=Path(__file__).with_name('topik-dictation-retest.js').read_text(encoding='utf-8')
merged=(page[:start]+code[:closing].rstrip()+'\n'+markers[0]+'\n'+src+markers[1]+'\n'+code[closing:]+page[end:])
css_open='<style id="bana-topik-dictation-retest-style">'
if css_open not in merged:
    css=css_open+'#tpMask .tp17-dictation-preview-actions{position:sticky;bottom:0;z-index:1;padding:6px 0;background:#fffdf5;border-top:1px solid #e5e8d8}</style>'
    merged=merged.replace('<script id="bana-topik-script">',css+'\n<script id="bana-topik-script">',1)
path.write_text(merged,encoding='utf-8')
