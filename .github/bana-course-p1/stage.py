from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
from datetime import date
import io, json, shutil, subprocess, sys, tarfile, re
source=Path(__file__).resolve().parent
root=Path(sys.argv[1]).resolve()
out=root/'work/course-p1-release'
out.mkdir(parents=True,exist_ok=True)
live=json.loads((root/'updates/latest.json').read_text())
assert live['versionCode'] in (1154,1155)
assert 'BANA_P1_ORIGINAL_LISTENING_COURSE_V1' not in (root/'index.html').read_text()
android=out/'app'
android.mkdir(exist_ok=True)
bundle=root/'updates'/live['bundleUrl']
assert sha256(bundle.read_bytes()).hexdigest()==live['sha256']
with ZipFile(bundle) as z:
    assert z.testzip() is None and 'index.html' in z.namelist()
    assert b'BANA_P1_ORIGINAL_LISTENING_COURSE_V1' not in z.read('index.html')
    z.extractall(android)
paths=sorted((root/'web-patches/course-p1/media').glob('part-*'))
assert [p.name for p in paths]==[f'part-{i:03}' for i in range(48)]
packed=b''.join(p.read_bytes() for p in paths)
assert sha256(packed).hexdigest()=='58b487040c4b56e1df366f6936b80509f9c063c182dc326d188845a04209edc1'
with tarfile.open(fileobj=io.BytesIO(packed),mode='r:gz') as tar:
    members=tar.getmembers()
    assert all((p.isfile() or p.isdir()) and Path(p.name).parts[0]=='bana-original-listening' and '..' not in Path(p.name).parts and not Path(p.name).is_absolute() for p in members)
    tar.extractall(out,filter='data')
media=out/'bana-original-listening'
manifest=media/'manifest.js'
manifest_prefix='window.BanaOriginalListeningManifest='
raw=manifest.read_text().strip()
assert raw.startswith(manifest_prefix) and raw.endswith(';')
data=json.loads(raw[len(manifest_prefix):-1])
assert data['releaseApproved'] is False
assert data['activeFromDay']==(date(2026,12,17)-date(1970,1,1)).days
assert len(data['questions'])==len({q['id'] for q in data['questions']})==510
assert len(list((media/'images').glob('*.png')))==340
assert len(list((media/'audio').glob('*.mp3')))==510
audio=set()
for q in data['questions']:
    a=q['audio']
    assert a['verified'] is True and a['seconds']>0 and re.fullmatch(r'audio/[a-z0-9-]+\.mp3',a['src'])
    assert sha256((media/a['src']).read_bytes()).hexdigest()==a['sha256'] and a['sha256'] not in audio
    audio.add(a['sha256'])
    assert len(q['options'])==4 and 0<=q['answerIndex']<=3
    if q['type']=='images':
        for o in q['options']:
            p=o['visual']['src']
            assert re.fullmatch(r'images/[a-z0-9-]+\.png',p) and (media/p).read_bytes().startswith(b'\x89PNG')
data['releaseApproved']=True
manifest.write_text(manifest_prefix+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
shutil.copytree(media,root/media.name,dirs_exist_ok=True)
shutil.copytree(media,android/media.name,dirs_exist_ok=True)
for html in (root/'index.html',android/'index.html'):
    for name,extra in [
        ('apply-course-p1.py',[]),('apply-course-p1-sync.py',[]),
        ('apply-course-p1-completion.py',[source/'p1-sprint-full-listening-resilient.js']),
        ('apply-native-history-render.py',[]),('apply-p1-original-listening.py',[])]:
        subprocess.run([sys.executable,str(source/name),str(html),*map(str,extra)],check=True)
    # Stamp the content that this job just assembled, never the latest online
    # manifest at view time. The workflow packages this same next version.
    release_code=live['versionCode']+1
    text=html.read_text()
    pattern=r'(<meta name="bana-content-version" content=")[1-9][0-9]{0,8}(">)'
    text,n=re.subn(pattern,lambda m:f'{m[1]}{release_code}{m[2]}',text)
    assert n==1,('version stamp',html,n)
    html.write_text(text)
    for marker in ('BANA_COURSE_P0_V1','BANA_FOREST_VISUAL_V2_START','BANA_CHINESE_MEANING_DICTATION_V1','BANA_DAILY_CHECK_VISIBLE_KEYBOARD_START','BANA_TOPIK_INLINE_NOTE_SCROLL_V1','BANA_TOPIK_REVISIT_FOX_V1','BANA_DAILY_60_REPEAT_WRONG_V1_START','BANA_P1_ORIGINAL_LISTENING_COURSE_V1'):
        assert marker in text,marker
print('Validated both entry points, all 510 original audio hashes, and 340 images')
