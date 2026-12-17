#!/usr/bin/env python3
"""Build the same study renderer three ways. No live accounts, Firebase, credentials, or deploy."""
from pathlib import Path
import hashlib, json, re, sys, shutil, subprocess
d=Path(__file__).resolve().parent
root=Path(sys.argv[1]).resolve()
stage=Path(sys.argv[2]).resolve()
stage.mkdir(parents=True,exist_ok=False)
def sha(b):return hashlib.sha256(b).hexdigest()
assert (root/'index.html').is_file() and (root/'updates/latest.json').is_file()
web=(root/'index.html').read_bytes()
assert sha(web)=='2249f3964c102724e347536df45ae3d575d88bd67d3268573126f449371f507b','Unexpected active website baseline'
manifest=json.loads((root/'updates/latest.json').read_text())
assert manifest['versionCode']==1155 and manifest['bundleUrl']=='bana-web-1155-2026.12.17.1155.zip'
assert web.count(b'<meta name="bana-content-version" content="1155">')==1
assert web.count(b'</body>')==1
embed=b''
for name,file in [('bana-device-backup-codec-1156','device-backup-codec.js'),('bana-device-backup-ui-1156','device-backup-ui.js')]:
    script=(d/file).read_bytes()
    assert b'</script' not in script.lower()
    embed+=b'<script id="'+name.encode()+b'">'+script+b'</script>\n'
site=web.replace(b'<meta name="bana-content-version" content="1155">',b'<meta name="bana-content-version" content="1156">',1).replace(b'</body>',embed+b'</body>',1)
assert site.replace(embed,b'',1).replace(b'<meta name="bana-content-version" content="1156">',b'<meta name="bana-content-version" content="1155">',1)==web
(stage/'index.html').write_bytes(site)
ota=stage/'ota'
subprocess.run([sys.executable,str(d/'prepare-parity-ota.py'),'--source',str(stage/'index.html'),'--expected-source-sha',sha(site),'--old-zip',str(root/'updates'/manifest['bundleUrl']),'--old-manifest',str(root/'updates/latest.json'),'--code','1156','--output',str(ota),'--notes','網站、Windows、Android 對齊內容 1156；保留本機資料，新增本機加密備份與試讀。不切換正式同步。'],check=True)
assert (ota/'website-source-stamped.html').read_bytes()==site
# Use the same trusted vendor bytes as the verified Android baseline for lightweight desktop.
desktopvp=stage/'android/app/src/main/assets/vendor'
desktopvp.parent.mkdir(parents=True)
shutil.copytree(ota/'android/app/src/main/assets/vendor',desktopvp)
desktopgen=root/'web-patches/prepare-desktop-page.cjs'
assert desktopgen.is_file()
subprocess.run(['node',str(desktopgen),str(stage)],check=True)
pack=json.loads((ota/'updates/latest.json').read_text())
for script in ['bana-device-backup-codec-1156','bana-device-backup-ui-1156']:
    subprocess.run([sys.executable,str(d/'verify-release-entries.py'),'--expected-version','1156','--site',str(stage/'index.html'),'--desktop',str(stage/'desktop.html'),'--ota',str(ota/'updates'/pack['bundleUrl']),'--manifest',str(ota/'updates/latest.json'),'--marker','BANA_DEVICE_LOCAL_ARCHIVE_1156','--marker','BANA_P1_ORIGINAL_LISTENING_COURSE_V1','--script-id',script],check=True)
print('PASS release parity: website, Windows renderer and actual Android ZIP at 1156; same add-on bytes and unchanged previous study behavior')
