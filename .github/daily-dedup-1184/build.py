from pathlib import Path, PurePosixPath
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib,json,sys
from patch import patch
root=Path(sys.argv[1]).resolve()
out=root/'stage-1184';out.mkdir(exist_ok=False)
meta=json.loads((root/'updates/latest.json').read_text())
assert meta['versionCode']==1183 and meta['bundleUrl']=='bana-web-1183-2026.12.21.1183.zip'
bundle=root/'updates'/meta['bundleUrl']
assert bundle.stat().st_size==meta['bytes'] and hashlib.sha256(bundle.read_bytes()).hexdigest()==meta['sha256']=='78de3ab6edd0dfa9a1b04485b1b91f59b74b1a5fd5687185345f8db0263c633c'
expected='<meta name="bana-content-version" content="1183">'
replacement=expected.replace('1183','1184')
def build(before):
    assert before.count(expected)==1
    new=patch(before).replace(expected,replacement)
    assert new.count(replacement)==1 and all(x in new for x in ('bana-story-flow-style','BANA_WORD_CARD_FIT_1182','banaOfficialStoryReadingErrors','story-progress-writes-off','BANA_DAILY_PRACTICE_DEDUP_1184'))
    return new
for name in ('index.html','desktop.html'):
    (out/name).write_text(build((root/name).read_text()))
name='bana-web-1184-2026.12.21.1184.zip'
with ZipFile(bundle) as old:
    names=old.namelist()
    assert old.testzip() is None and len(set(names))==len(names) and len(names)<2048 and 'bana-forest-sprites-v1.png' in names
    assert all(not PurePosixPath(k).is_absolute() and '..' not in PurePosixPath(k).parts for k in names)
    android=build(old.read('index.html').decode('utf-8'))
    (out/'android.html').write_text(android)
    with ZipFile(out/name,'w',ZIP_DEFLATED,compresslevel=6) as new:
        for key in names:new.writestr(key,android.encode() if key=='index.html' else old.read(key))
    with ZipFile(out/name) as new:
        assert old.namelist()==new.namelist() and new.testzip() is None
        assert {key for key in names if old.getinfo(key).CRC!=new.getinfo(key).CRC}=={'index.html'}
assert (out/name).stat().st_size<64*1024*1024
meta.update(versionCode=1184,version='2026.12.21.1184',bundleUrl=name,bytes=(out/name).stat().st_size,sha256=hashlib.sha256((out/name).read_bytes()).hexdigest(),notes='每日單字新題組優先挑未作答字，回訪清楚標示。不重排已排題組，故事雲端寫入維持關閉。')
(out/'latest.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
assert json.loads((root/'bana-story-write.json').read_text())=={'schema':1,'storyProgressWrite':False,'storyMainFlow':False,'storyDailyGate':False}
print('1184 packaged in lockstep with existing stop flag untouched')
