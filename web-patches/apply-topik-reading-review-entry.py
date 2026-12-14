from pathlib import Path
import re
import sys

page=Path(sys.argv[1])
root=Path(__file__).parent
start='// BANA_TOPIK_READING_REVIEW_ENTRY_START\n'
end='// BANA_TOPIK_READING_REVIEW_ENTRY_END\n'
anchor='// BANA_TOPIK_OFFICIAL_MISTAKES_END\n'
html=re.sub(re.escape(start)+r'.*?'+re.escape(end), '', page.read_text(encoding='utf-8'), flags=re.S)
assert html.count(anchor)==1
js=(root/'topik-reading-review-entry.js').read_text(encoding='utf-8').rstrip()
html=html.replace(anchor,anchor+start+js+'\n'+end,1)
page.write_text(html,encoding='utf-8')
