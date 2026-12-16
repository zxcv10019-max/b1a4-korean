from pathlib import Path
import json
import sys
p=Path(sys.argv[1])
here=Path(__file__).parent
h=p.read_text(encoding='utf-8')
style='''<style id="bana-course-p0-style">
#grammar .bcp0-inventory{grid-column:1/-1;color:#536e58;font-size:12px}
.bcp0-family{box-sizing:border-box;grid-column:1/-1;background:#fff8ee;border:1px solid #e6cdd0;border-radius:12px;padding:7px 9px;min-width:0}
.bcp0-family-title{cursor:pointer}.bcp0-family-title small{margin-inline-start:8px;color:#705b52}
.bcp0-badges,.bcp0-family-sources{display:flex;gap:5px;flex-wrap:wrap;margin-block:5px}
.bcp0-family-sources>.bgn-card{flex:1 1 225px;min-width:0}
.bcp0-source{display:inline-block;border-radius:8px;padding:2px 6px;background:#f4e8ec;color:#694852;font-size:11px;font-weight:600}
</style>'''
if 'id="bana-course-p0-data"' in h:sys.exit(0)
core=(here/'bana-course-p0-core.js').read_text()
app=(here/'bana-course-p0-app.js').read_text()
config=json.dumps(json.loads((here/'bana-course-p0-map.json').read_text()),ensure_ascii=True).replace('<','\\u003c')
assert h.count('</body>')==1
h=h.replace('</body>',style+'\n<script id="bana-course-p0-data">\n'+core+'\n'+app.replace('__BANA_COURSE_P0_MAP__',config)+'\n</script>\n</body>',1)
p.write_text(h,encoding='utf-8')
