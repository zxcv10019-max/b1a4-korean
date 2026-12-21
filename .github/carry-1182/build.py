import hashlib,json,sys,tempfile,zipfile,shutil,subprocess
from pathlib import Path,PurePosixPath
r=Path(sys.argv[1]); mpath=r/'updates/latest.json'
m=json.loads(mpath.read_text())
assert m['versionCode']==1181 and m['sha256']=='4abed6ce44a91359d9ee8dad6067103f3f8a96366e7f72ba0f0b8bb4debb06d6'
a=mpath.parent/m['bundleUrl']
assert a.stat().st_size==m['bytes'] and hashlib.sha256(a.read_bytes()).hexdigest()==m['sha256']
stage=r/'stage';stage.mkdir(exist_ok=False)
for n in ('index.html','desktop.html'): shutil.copyfile(r/n,stage/n)
name='bana-web-1182-2026.12.21.1182.zip'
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
  before=b'<meta name="bana-content-version" content="1181">'
  after=before.replace(b'1181',b'1182')
  for f in pages:
   v=f.read_bytes()
   assert v.count(before)==1 and b'BANA_WORD_CARD_FIT_1182' in v and b'BANA_TOPIK_BILINGUAL_CARRY_1181' in v and b'BANA_SPACING_CORRECT_ADVANCE_1180' in v and b'BANA_FOREST_WORD_PAIR_MOBILE_1179' in v
   f.write_bytes(v.replace(before,after))
  with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as zb:
   for n in ns: zb.writestr(n,(stage/'android.html').read_bytes() if n=='index.html' else za.read(n))
  with zipfile.ZipFile(out) as zb:
   assert zb.testzip() is None and zb.namelist()==ns
   assert {n for n in ns if za.getinfo(n).CRC!=zb.getinfo(n).CRC}=={'index.html'}
 assert out.stat().st_size<64*1024*1024
 for n in ('index.html','desktop.html'): shutil.copyfile(stage/n,r/n)
 shutil.copyfile(out,mpath.parent/name)
 m.update(versionCode=1182,version='2026.12.21.1182',bundleUrl=name,bytes=out.stat().st_size,sha256=hashlib.sha256(out.read_bytes()).hexdigest(),notes='修正備考森林單字卡：每日單字、TOPIK 單字兩列完整顯示。')
 mpath.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')


