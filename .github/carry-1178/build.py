import hashlib,json,sys,tempfile,zipfile,shutil,subprocess
from pathlib import Path,PurePosixPath
r=Path(sys.argv[1]); mpath=r/'updates/latest.json'
m=json.loads(mpath.read_text())
assert m['versionCode']==1177
a=mpath.parent/m['bundleUrl']
assert a.stat().st_size==m['bytes'] and hashlib.sha256(a.read_bytes()).hexdigest()==m['sha256']
stage=r/'stage';stage.mkdir(exist_ok=False)
for n in ('index.html','desktop.html'): shutil.copyfile(r/n,stage/n)
name='bana-web-1178-2026.12.18.1178.zip'
with tempfile.TemporaryDirectory() as td:
 out=Path(td)/name
 with zipfile.ZipFile(a) as za:
  ns=za.namelist()
  assert len(set(ns))==len(ns) and len(ns)<=2048 and za.testzip() is None
  assert all(not PurePosixPath(n).is_absolute() and '..' not in PurePosixPath(n).parts for n in ns)
  (stage/'android.html').write_bytes(za.read('index.html'))
  pages=[stage/n for n in ('index.html','desktop.html','android.html')]
  subprocess.run([sys.executable, str(Path(__file__).with_name('patch.py')), *pages],check=True)
  before=b'<meta name="bana-content-version" content="1177">'
  after=before.replace(b'1177',b'1178')
  for f in pages:
   v=f.read_bytes()
   assert v.count(before)==1 and b'BANA_TOPIK_CARRY_DEDUPE_1176' in v and b'BANA_FOREST_WORD_PAIR_COMPACT_1178' in v
   f.write_bytes(v.replace(before,after))
  with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as zb:
   for n in ns: zb.writestr(n,(stage/'android.html').read_bytes() if n=='index.html' else za.read(n))
  with zipfile.ZipFile(out) as zb:
   assert zb.testzip() is None and zb.namelist()==ns
   assert {n for n in ns if za.getinfo(n).CRC!=zb.getinfo(n).CRC}=={'index.html'}
 assert out.stat().st_size<64*1024*1024
 for n in ('index.html','desktop.html'): shutil.copyfile(stage/n,r/n)
 shutil.copyfile(out,mpath.parent/name)
 m.update(versionCode=1178,version='2026.12.18.1178',bundleUrl=name,bytes=out.stat().st_size,sha256=hashlib.sha256(out.read_bytes()).hexdigest(),notes='備考森林單字卡恢復原尺寸，保留狐狸、每日單字與 TOPIK 單字雙入口。')
 mpath.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')


