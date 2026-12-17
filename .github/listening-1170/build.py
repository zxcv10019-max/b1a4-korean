import hashlib,json,shutil,sys,tempfile,zipfile
from pathlib import Path,PurePosixPath
r=Path(sys.argv[1]).resolve()
player='bana-original-listening/player.js'
old='ec68e5acb9151fd1d06a3d9127c36815e0cd4be35c5dc43d2d5c88081578d9a7'
p=Path(__file__).with_name('player.js').read_bytes()
assert hashlib.sha256((r/player).read_bytes()).hexdigest()==old
assert b'preparePractice' in p and b'clearStall' in p and b"fox.querySelector('.phones')?.remove()" in p
mf=r/'updates/latest.json'; m=json.loads(mf.read_text())
assert m['versionCode']==1169
base=mf.parent/m['bundleUrl']
assert base.stat().st_size==m['bytes'] and hashlib.sha256(base.read_bytes()).hexdigest()==m['sha256']
def page(b):
 marker=b'<meta name="bana-content-version" content="1169">'
 assert b.count(marker)==1 and b'BANA_FOREST_SEPARATE_TAB_1169' in b
 return b.replace(marker,marker.replace(b'1169',b'1170'))
name='bana-web-1170-2026.12.17.1170.zip'
t=r/'.listening-test-mobile';t.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as td:
 out=Path(td)/name
 with zipfile.ZipFile(base) as a, zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as b:
  ns=a.namelist()
  assert len(set(ns))==len(ns) and len(ns)<=2048 and a.testzip() is None
  assert all(not PurePosixPath(n).is_absolute() and '..' not in PurePosixPath(n).parts for n in ns)
  assert hashlib.sha256(a.read(player)).hexdigest()==old
  for n in ns:
   v=a.read(n)
   if n=='index.html':v=page(v);(t/n).write_bytes(v)
   if n==player:v=p
   b.writestr(n,v)
 with zipfile.ZipFile(out) as z, zipfile.ZipFile(base) as a:
  assert z.testzip() is None and z.namelist()==a.namelist()
  assert {n for n in ns if z.getinfo(n).CRC!=a.getinfo(n).CRC}=={player,'index.html'}
  for n in [player,'bana-original-listening/player-art.js','bana-original-listening/player.css']:
   f=t/n;f.parent.mkdir(exist_ok=True);f.write_bytes(z.read(n))
 assert out.stat().st_size<64*1024*1024
 shutil.copyfile(out,mf.parent/name)
 for n in ['index.html','desktop.html']:
  f=r/n;f.write_bytes(page(f.read_bytes()))
 (r/player).write_bytes(p)
 m.update(versionCode=1170,version='2026.12.17.1170',bundleUrl=name,bytes=out.stat().st_size,sha256=hashlib.sha256(out.read_bytes()).hexdigest(),notes='練習聽力預載音檔，播放卡住可重播並保留答案；移除狐狸耳機。')
 mf.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
 print(m['sha256'])
