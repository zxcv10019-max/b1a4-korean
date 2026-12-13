"""Add the user-operated official TOPIK mistake notebook to the existing modal."""
from pathlib import Path
import re
import json
import sys

page = Path(sys.argv[1])
here = Path(__file__).parent
html = page.read_text(encoding='utf-8')
html = re.sub(r'// BANA_TOPIK_OFFICIAL_MISTAKES_START\n.*?// BANA_TOPIK_OFFICIAL_MISTAKES_END\n', '', html, flags=re.S)
html = re.sub(r'<style id="bana-topik-official-mistakes-style">.*?</style>\n?', '', html, flags=re.S)
anchor = '// BANA_TOPIK_AUTO_SYNC_END\n'
assert html.count(anchor) == 1
# Only links to publisher papers or copies of the original papers, not paper contents.
html = re.sub(r'// BANA_TOPIK_TRANSCRIPT_LINKS_START\n.*?// BANA_TOPIK_TRANSCRIPT_LINKS_END\n', '', html, flags=re.S)
before = '// BANA_TOPIK_WEEKLY_PAST_START\n'
assert html.count(before) == 1
catalog = json.loads((here/'topik-official-transcript-links.json').read_text(encoding='utf-8'))
assert set(catalog) == {'35','36','37','41','47','52','60','64','83','91','96','102'}
assert all(url.startswith('https://') for url in catalog.values())
html = html.replace(before, '// BANA_TOPIK_TRANSCRIPT_LINKS_START\nconst tpOfficialTranscripts=Object.freeze('+
                    json.dumps(catalog, ensure_ascii=True,separators=(',',':'))+');\n// BANA_TOPIK_TRANSCRIPT_LINKS_END\n'+before, 1)
js = (here/'topik-official-mistakes.js').read_text(encoding='utf-8').rstrip()+'\n'+(here/'topik-official-partial-scores.js').read_text(encoding='utf-8').rstrip()
html = html.replace(anchor, anchor+'// BANA_TOPIK_OFFICIAL_MISTAKES_START\n'+js+'\n// BANA_TOPIK_OFFICIAL_MISTAKES_END\n', 1)
tag = '<script id="bana-topik-script">'
assert html.count(tag) == 1
css = (here/'topik-official-mistakes.css').read_text(encoding='utf-8').rstrip()
html = html.replace(tag, '<style id="bana-topik-official-mistakes-style">'+css+'</style>\n'+tag, 1)
page.write_text(html,encoding='utf-8')
