from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib, json, subprocess, sys
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path.cwd()
src=Path(__file__).resolve().parent
out=root/'stage-1186'
out.mkdir()
def generate(source,target,output):
 subprocess.run([sys.executable,str(src/'integrate.py'),'--source',str(source),'--target',target,'--output',str(output)],cwd=src,check=True)
generate(root/'index.html','web',out/'index.html')
generate(root/'desktop.html','windows',out/'desktop.html')
m=json.loads((root/'updates/latest.json').read_text())
assert m['versionCode']==1185 and m['bundleUrl']=='bana-web-1185-2026.12.21.1185.zip'
origin=root/'updates'/m['bundleUrl']
assert origin.stat().st_size==m['bytes'] and hashlib.sha256(origin.read_bytes()).hexdigest()==m['sha256']
target=out/'bana-web-1186-2026.12.21.1186.zip'
with ZipFile(origin) as old:
 assert old.testzip() is None
 assert len(old.namelist())==len(set(old.namelist()))
 original_path=out/'android-source.html'
 original_path.write_bytes(old.read('index.html'))
 generate(original_path,'android',out/'android.html')
 original_path.unlink()
 with ZipFile(target,'w',ZIP_DEFLATED,compresslevel=6) as new:
  for name in old.namelist():
   new.writestr(name,(out/'android.html').read_bytes() if name=='index.html' else old.read(name))
 with ZipFile(target) as new:
  assert new.namelist()==old.namelist() and new.testzip() is None
  assert {k for k in old.namelist() if old.getinfo(k).CRC!=new.getinfo(k).CRC}=={'index.html'}
assert target.stat().st_size<64*1024*1024
m.update(versionCode=1186,version='2026.12.21.1186',bundleUrl=target.name,bytes=target.stat().st_size,sha256=hashlib.sha256(target.read_bytes()).hexdigest(),notes='每日單軌重排與可回復三端驗證；既有作答與 TOPIK 不變。')
(out/'latest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
print('Staged all three content targets; no publication or account writes.')
