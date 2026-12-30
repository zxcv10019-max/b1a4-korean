from pathlib import Path
import sys, re

base=Path(__file__).resolve().parent
css=(base/'lab.css').read_text()
data=(base/'data.js').read_text()
source=(base/'source.js').read_text()
sync=(base/'sync.js').read_text()
transport=(base/'transport.js').read_text()
lab=(base/'lab.js').read_text()
for arg in sys.argv[1:]:
    p=Path(arg)
    s=p.read_text()
    assert 'BANA_WORD_ARCHIVE_1238' in s and 'BANA_FOREST_COMPACT_1236' in s and 'BANA_CALENDAR_WORD_RETURN_1237' in s
    assert '<meta name="bana-content-version" content="1238">' in s
    assert 'BANA_LANGUAGE_LAB_1239' not in s
    # Reuse the exact original packaged art (no new image, network asset, crop or redesign).
    trio=re.search(r"const idolArt1231='(data:image/webp;base64,[A-Za-z0-9+/=]+)'",s)
    assert trio and len(trio.group(1))>50000 and re.search(r'--bana-friends:url\("(?:data:image/webp;base64,[A-Za-z0-9+/=]+|assets/desktop-media/0d3562f61b4ee73667bb96ca\.webp)"\)',s)
    assert lab.count('__BANA_IDOL_ART_1231__')==1
    lab_with_art=lab.replace('__BANA_IDOL_ART_1231__',trio.group(1))
    original='  renderPanel(panel,p);'
    assert s.count(original)==1, (arg,'forest render')
    s=s.replace(original,original+'\n    if(!p.vocabularyWeekend)window.BanaLanguageLab1239?.mountEntry?.(panel,p);',1)
    original="  (control.closest('p.bws-kr')||control).after(pane);control.setAttribute('aria-expanded','true');v.glossary={panel:pane,control};"
    assert s.count(original)==1,(arg,'story grammar hook')
    s=s.replace(original,"  if(root.BanaLanguageLab1239?.storyEntry)pane.append(root.BanaLanguageLab1239.storyEntry(m.g,m.form));\n"+original,1)
    original="Object.defineProperty(window,'banaWordArchiveAccount1238'"
    assert s.count(original)==1,(arg,'verified UID transport')
    s=s.replace(original,transport+'\n'+original,1)
    assert '</head>' in s and '</body>' in s
    i=s.index('</head>')
    s=s[:i]+'<style id="bana-language-lab-1239-css">\n'+css+'\n</style>\n'+s[i:]
    i=s.rindex('</body>')
    s=s[:i]+'<script id="bana-language-lab-1239-data">\n'+data+'\n</script>\n<script id="bana-language-lab-1239-source">\n'+source+'\n</script>\n<script id="bana-language-lab-1239-sync">\n'+sync+'\n</script>\n<script id="bana-language-lab-1239-ui">\n'+lab_with_art+'\n</script>\n'+s[i:]
    p.write_text(s)
    print('BANA candidate modules added:',p)
