from pathlib import Path
import argparse,re
p=argparse.ArgumentParser()
p.add_argument('source', type=Path)
p.add_argument('dest', type=Path)
p.add_argument('--content-version',required=True,help='Numeric content versionCode assigned for this build; not a shell version')
a=p.parse_args()
if not re.fullmatch('[1-9][0-9]{0,8}',a.content_version): raise SystemExit('Invalid numeric content versionCode')
source,dest=a.source,a.dest
root=Path(__file__).parent
assert source.resolve()!=dest.resolve()
text=source.read_bytes()
def remove_managed(data,start,end):
    if start not in data and end not in data: return data
    assert data.count(start)==data.count(end)==1, 'Duplicate or incomplete managed visual block'
    begin=data.index(start); finish=data.index(end,begin)+len(end)
    return data[:begin]+data[finish:]
managed=[
 (b'<!-- BANA_V2_CONTENT_HEAD_START -->\n',b'<!-- BANA_V2_CONTENT_HEAD_END -->\n'),
 (b'<!-- BANA_V2_CONTENT_FOOTER_START -->\n',b'<!-- BANA_V2_CONTENT_FOOTER_END -->\n'),
 (b'// BANA_FOREST_VISUAL_V2_START\n',b'// BANA_FOREST_VISUAL_V2_END\n'),
]
def strip(data):
    for begin,end in managed: data=remove_managed(data,begin,end)
    return data
text=strip(text)
assert b'BANA_FOREST_VISUAL_V2_START' not in text and b'name="bana-content-version"' not in text
marker=b'// BANA_TOPIK_GROUPED_WORDS_END\n// BANA_TOPIK_CLEAN_LAYOUT_END\n})();'
assert text.count(marker)==1
head=b'</head>'
assert text.count(head)==1
start=text.index(b'<section id="profile" class="page profile-page">')
profile_end=text.index(b'</section>', start)
assert b'id="voiceSpeedRangeVisible"' in text[start:profile_end]
stamp=('<meta name="bana-content-version" content="'+a.content_version+'">\n').encode()
style=b'<style id="bana-forest-visual-v2">\n'+(root/'visual.css').read_bytes()+b'</style>\n'
# This runs only against the bundled document, independent of online manifest or shell APIs.
footer='''<footer id="bana-content-version-footer" aria-label="內容版本"><p>目前內容版本：<span id="bana-content-version-value">尚無資料</span></p></footer>
<script>(function(){var m=document.querySelector('meta[name="bana-content-version"]');var t=document.getElementById('bana-content-version-value');if(m&&t&&/^[1-9][0-9]{0,8}$/.test(m.content))t.textContent=m.content;})();</script>
'''.encode()
script=(root/'visual.js').read_bytes()
header=managed[0][0]+stamp+style+managed[0][1]
footer=managed[1][0]+footer+managed[1][1]
assert script.startswith(managed[2][0]) and script.endswith(managed[2][1])
out=text[:profile_end]+footer+text[profile_end:]
out=out.replace(marker,script+marker,1).replace(head,header+head,1)
assert strip(out)==text
dest.write_bytes(out)
print('Byte isolation verified; bundled content version:',a.content_version)
