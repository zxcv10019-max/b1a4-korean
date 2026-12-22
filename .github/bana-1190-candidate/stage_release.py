from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256
import json, sys
from story_patch import patch as story
from story_locked import patch as locked
from daily_integration import patch as daily

base=Path(sys.argv[1])
stage=base/'stage-1190'
stage.mkdir(exist_ok=True)
updates=base/'updates'
manifest=json.loads((updates/'latest.json').read_text())
assert manifest['versionCode']==1189
assert all(json.loads((base/'bana-story-write.json').read_text()).get(k) is False for k in ('storyProgressWrite','storyMainFlow','storyDailyGate'))
previous=updates/manifest['bundleUrl']
assert previous.stat().st_size==manifest['bytes'] and sha256(previous.read_bytes()).hexdigest()==manifest['sha256']
def upgrade(payload,target):
 s=payload.decode()
 old='<meta name="bana-content-version" content="1189">'
 assert s.count(old)==1 and '<meta name="bana-content-target" content="'+target+'">' in s
 out=locked(daily(story(s))).replace(old,old.replace('1189','1190'),1)
 assert 'STORY_CONTEXT_AMBIGUOUS' in out and '這個階段已存本機，等待同步。' in out
 return out.encode()
for f,t in [('index.html','web'),('desktop.html','windows')]:
 (stage/f).write_bytes(upgrade((base/f).read_bytes(),t))
new=stage/'bana-web-1190-2026.12.22.1190.zip'
with ZipFile(previous) as before, ZipFile(new,'w',ZIP_DEFLATED,compresslevel=6) as after:
 names=before.namelist()
 assert len(names)==len(set(names)) and before.testzip() is None
 for n in names:
  v=before.read(n)
  after.writestr(n,upgrade(v,'android') if n=='index.html' else v)
with ZipFile(previous) as before, ZipFile(new) as after:
 assert after.testzip() is None and after.namelist()==before.namelist()
 assert [n for n in names if before.getinfo(n).CRC!=after.getinfo(n).CRC]==['index.html']
 (stage/'android.html').write_bytes(after.read('index.html'))
assert new.stat().st_size<64*1024*1024
manifest.update(versionCode=1190,version='2026.12.22.1190',bundleUrl=new.name,bytes=new.stat().st_size,sha256=sha256(new.read_bytes()).hexdigest(),notes='單字故事支援本機作答待同步；每日新字修正候選，TOPIK 和既有紀錄保留。')
(stage/'latest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
