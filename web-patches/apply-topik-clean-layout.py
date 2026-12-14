from pathlib import Path
import re
import sys

page=Path(sys.argv[1])
root=Path(__file__).parent
start='// BANA_TOPIK_CLEAN_LAYOUT_START\n'
end='// BANA_TOPIK_CLEAN_LAYOUT_END\n'
anchor='// BANA_TOPIK_READING_REVIEW_ENTRY_END\n'
html=re.sub(re.escape(start)+r'.*?'+re.escape(end), '', page.read_text(encoding='utf-8'), flags=re.S)
html=re.sub(r'<style id="bana-topik-clean-layout-style">.*?</style>\n?', '', html, flags=re.S)
assert html.count(anchor)==1
js=(root/'topik-clean-layout.js').read_text(encoding='utf-8').rstrip()
html=html.replace(anchor,anchor+start+js+'\n'+end,1)
tag='<script id="bana-topik-script">'
assert html.count(tag)==1
css=(root/'topik-clean-layout.css').read_text(encoding='utf-8')
html=html.replace(tag,'<style id="bana-topik-clean-layout-style">'+css+'</style>\n'+tag,1)
page.write_text(html,encoding='utf-8')
