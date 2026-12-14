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
reading = json.loads((here/'topik-official-reading-links.json').read_text(encoding='utf-8'))
assert set(reading) == set(catalog)
for entry in reading.values():
    assert entry['url'].startswith('https://') and '#' not in entry['url']
    starts = entry['starts']
    assert not starts or starts[0][0] == 31
    assert all(31<=q<=70 and p>0 for q,p in starts)
    assert all(q1<q2 and p1<p2 for (q1,p1),(q2,p2) in zip(starts,starts[1:]))
pdf_help = """function tpOfficialReadingPdf(edition,question=31){
  const paper=tpOfficialReadings[edition];
  if(!paper)return '';
  let page=0;
  for(const [starts,number] of paper.starts){if(starts>question)break;page=number;}
  return paper.url+(page?'#page='+page:'');
}
"""
local=(here/'topik-listening-transcript-local.js').read_text(encoding='utf-8').rstrip()
html = html.replace(before, '// BANA_TOPIK_TRANSCRIPT_LINKS_START\nconst tpOfficialReadings=Object.freeze('+
                    json.dumps(reading, ensure_ascii=True,separators=(',',':'))+');\n'+pdf_help+local+
                    '\n// BANA_TOPIK_TRANSCRIPT_LINKS_END\n'+before, 1)
# Wire the private packet storage into the existing authenticated backup closure.
html = re.sub(r'// BANA_TOPIK_OFFICIAL_REVIEW_TRANSPORT_START\n.*?// BANA_TOPIK_OFFICIAL_REVIEW_TRANSPORT_END\n', '', html, flags=re.S)
transport_anchor='// BANA_TOPIK_AUTO_TRANSPORT_END\n'
assert html.count(transport_anchor)==1
transport=(here/'topik-official-review-transport.js').read_text(encoding='utf-8').rstrip()
html=html.replace(transport_anchor,transport_anchor+'// BANA_TOPIK_OFFICIAL_REVIEW_TRANSPORT_START\n'+transport+'\n// BANA_TOPIK_OFFICIAL_REVIEW_TRANSPORT_END\n',1)
js = (here/'topik-official-mistakes.js').read_text(encoding='utf-8').rstrip()+'\n'+(here/'topik-official-partial-scores.js').read_text(encoding='utf-8').rstrip()
pack=(here/'topik-official-review-packs.js').read_text(encoding='utf-8').rstrip()
format_note=(here/'topik-official-note-format.js').read_text(encoding='utf-8').rstrip()
assert pack.count('/* BANA_OFFICIAL_NOTE_FORMAT */')==1
pack=pack.replace('/* BANA_OFFICIAL_NOTE_FORMAT */',format_note,1)
vocab_cards=(here/'topik-official-vocab-cards.js').read_text(encoding='utf-8').rstrip()
annotation=(here/'topik-official-annotations.js').read_text(encoding='utf-8').rstrip()
assert pack.count('/* BANA_OFFICIAL_ANNOTATIONS */')==1
pack=pack.replace('/* BANA_OFFICIAL_ANNOTATIONS */',annotation,1)
assert pack.count('/* BANA_OFFICIAL_VOCAB_CARDS */')==1
pack=pack.replace('/* BANA_OFFICIAL_VOCAB_CARDS */',vocab_cards,1)
taken=(here/'topik-official-taken-first.js').read_text(encoding='utf-8').rstrip()
assert js.count('/* BANA_OFFICIAL_TAKEN_FIRST */')==1
js=js.replace('/* BANA_OFFICIAL_TAKEN_FIRST */',taken,1)
assert js.count('/* BANA_OFFICIAL_REVIEW_PACKS */')==1
js=js.replace('/* BANA_OFFICIAL_REVIEW_PACKS */',pack,1)
html = html.replace(anchor, anchor+'// BANA_TOPIK_OFFICIAL_MISTAKES_START\n'+js+'\n// BANA_TOPIK_OFFICIAL_MISTAKES_END\n', 1)
tag = '<script id="bana-topik-script">'
assert html.count(tag) == 1
css = (here/'topik-official-mistakes.css').read_text(encoding='utf-8').rstrip()
html = html.replace(tag, '<style id="bana-topik-official-mistakes-style">'+css+'</style>\n'+tag, 1)
page.write_text(html,encoding='utf-8')
