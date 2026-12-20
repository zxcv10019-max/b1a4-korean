import hashlib,json,sys,tempfile,zipfile,shutil,subprocess
from pathlib import Path,PurePosixPath
r=Path(sys.argv[1]); mpath=r/'updates/latest.json'
m=json.loads(mpath.read_text())
assert m['versionCode']==1179 and m['sha256']=='afc08f9495f30e8b6ac2b9426aaa5a995243a37686ee7c548f929378e034230d'
a=mpath.parent/m['bundleUrl']
assert a.stat().st_size==m['bytes'] and hashlib.sha256(a.read_bytes()).hexdigest()==m['sha256']
stage=r/'stage';stage.mkdir(exist_ok=False)
for n in ('index.html','desktop.html'): shutil.copyfile(r/n,stage/n)
name='bana-web-1180-2026.12.20.1180.zip'
with tempfile.TemporaryDirectory() as td:
 out=Path(td)/name
 with zipfile.ZipFile(a) as za:
  ns=za.namelist()
  assert len(set(ns))==len(ns) and len(ns)<=2048 and za.testzip() is None
  assert all(not PurePosixPath(n).is_absolute() and '..' not in PurePosixPath(n).parts for n in ns)
  (stage/'android.html').write_bytes(za.read('index.html'))
  pages=[stage/n for n in ('index.html','desktop.html','android.html')]
  from patch import patch
  for page in pages: page.write_text(patch(page.read_text()))
  before=b'<meta name="bana-content-version" content="1179">'
  after=before.replace(b'1179',b'1180')
  for f in pages:
   v=f.read_bytes()
   assert v.count(before)==1 and b'BANA_TOPIK_CARRY_DEDUPE_1176' in v and b'BANA_FOREST_WORD_PAIR_MOBILE_1179' in v
   f.write_bytes(v.replace(before,after))
  with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as zb:
   for n in ns: zb.writestr(n,(stage/'android.html').read_bytes() if n=='index.html' else za.read(n))
  with zipfile.ZipFile(out) as zb:
   assert zb.testzip() is None and zb.namelist()==ns
   assert {n for n in ns if za.getinfo(n).CRC!=zb.getinfo(n).CRC}=={'index.html'}
 assert out.stat().st_size<64*1024*1024
 for n in ('index.html','desktop.html'): shutil.copyfile(stage/n,r/n)
 shutil.copyfile(out,mpath.parent/name)
 m.update(versionCode=1180,version='2026.12.20.1180',bundleUrl=name,bytes=out.stat().st_size,sha256=hashlib.sha256(out.read_bytes()).hexdigest(),notes='舊字回訪使用同類選項；答對直接換題，答錯保留訂正。')
 mpath.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')


