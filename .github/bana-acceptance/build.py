from pathlib import Path, PurePosixPath
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib,json,sys
from story_patch import patch
root=Path(sys.argv[1]).resolve()
out=root/'stage-1185';out.mkdir(exist_ok=False)
meta=json.loads((root/'updates/latest.json').read_text())
assert meta['versionCode']==1184 and meta['bundleUrl']=='bana-web-1184-2026.12.21.1184.zip'
bundle=root/'updates'/meta['bundleUrl']
assert bundle.stat().st_size==meta['bytes'] and hashlib.sha256(bundle.read_bytes()).hexdigest()==meta['sha256']=='77c6dbda8651646ed6c8ac2c2ea0be2bc28243d3335305aab2c7cc9979064518'
expected='<meta name="bana-content-version" content="1184">'
replacement=expected.replace('1184','1185')
def build(before):
    assert before.count(expected)==1
    new=patch(before).replace(expected,replacement)
    assert new.count(replacement)==1 and all(x in new for x in ('bana-story-flow-style','BANA_WORD_CARD_FIT_1182','banaOfficialStoryReadingErrors','story-progress-writes-off','BANA_DAILY_PRACTICE_DEDUP_1184','BANA_CROSS_VOCAB_1185'))
    return new
for name in ('index.html','desktop.html'):
    (out/name).write_text(build((root/name).read_text()))
name='bana-web-1185-2026.12.21.1185.zip'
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
meta.update(versionCode=1185,version='2026.12.21.1185',bundleUrl=name,bytes=(out/name).stat().st_size,sha256=hashlib.sha256((out/name).read_bytes()).hexdigest(),notes='每日與 TOPIK 跨清單去重、故事四階段驗收；只開放六字接續驗收，不重排既有清單。')
(out/'latest.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
assert json.loads((root/'bana-story-write.json').read_text())=={'schema':1,'storyProgressWrite':False,'storyMainFlow':False,'storyDailyGate':False}
(out/'bana-story-write.json').write_text(json.dumps({"schema":1,"storyProgressWrite":True,"storyMainFlow":True,"storyDailyGate":False},indent=2)+'\n')
print('1185 staged; activate only after all local and CI acceptance checks')
