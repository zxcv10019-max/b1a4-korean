#!/usr/bin/env python3
"""Build a LOCAL content-only OTA against a verified public baseline; never publishes, restores, or signs."""
from pathlib import Path, PurePosixPath
import argparse, hashlib, importlib.util, json, re, shutil, stat, zipfile
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parent
META=re.compile(r'(<meta name="bana-content-version" content=")([0-9]+)(">)')
KNOWN_ENTRY='0e226228b35abb8647167c59e4ed1b09959b6435c033a2fbbfb9b35d2719b5c1'
KNOWN_TOOLS={'update-web-entry.py':'6b47c497398be314b8628e96839196b43fc00a80',
             'make-web-release.py':'9ad5bb75c0495fc83fde2e3c309a95b48ad2d879'}

def sha(b):return hashlib.sha256(b).hexdigest()
def git_blob(data):return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
def module(path,name):
    spec=importlib.util.spec_from_file_location(name,path)
    result=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result
def check(ok, message):
    if not ok:raise ValueError(message)

p=argparse.ArgumentParser(description=__doc__)
for x in ('source','old-zip','old-manifest','output'):
    p.add_argument('--'+x,type=Path,required=True)
p.add_argument('--expected-source-sha',required=True)
p.add_argument('--code',required=True,type=int)
p.add_argument('--date',default='2026.12.17')
p.add_argument('--notes',default='Android 與網站內容對齊；不清除本機資料，未切換同步版本。請先確認另外存妥本機備份再套用。')
a=p.parse_args()
source=a.source.read_bytes()
check(sha(source)==a.expected_source_sha,'Source SHA mismatch: verify final website again.')
text=source.decode('utf-8')
matches=list(META.finditer(text))
check(len(matches)==1,'There must be a single website content version.')
source_code=int(matches[0][2])
old_manifest=json.loads(a.old_manifest.read_text(encoding='utf-8'))
old_bytes=a.old_zip.read_bytes()
check(old_manifest.get('schema')==1 and old_manifest['bytes']==len(old_bytes) and old_manifest['sha256']==sha(old_bytes),
      'Baseline OTA is not the verified published archive.')
check(old_manifest.get('versionCode')==1155,'Wrong baseline; investigate the currently active release.')
check(a.code>old_manifest['versionCode'] and a.code>=source_code,'Android update must be monotonic, not an equal-code replacement or downgrade.')
check(re.fullmatch(r'20[0-9]{2}\.[0-9]{2}\.[0-9]{2}',a.date) is not None,'Invalid version date.')
for name,pin in KNOWN_TOOLS.items():
    check(git_blob((ROOT/name).read_bytes())==pin,'Checked-in builder SHA differs: '+name)
dest=a.output.resolve()
check(not dest.exists(),'Choose an empty, unique staging output.')
asset_dir=dest/'android/app/src/main/assets'
asset_dir.mkdir(parents=True)
for name in KNOWN_TOOLS:shutil.copyfile(ROOT/name,dest/'android'/name)
hashes={}
with zipfile.ZipFile(a.old_zip) as old:
    names=old.namelist()
    check(len(names)==len(set(names)) and len(names)<=2048,'Baseline archive unusual.')
    check('index.html' in names and sha(old.read('index.html'))==KNOWN_ENTRY,'Legacy Android baseline index not recognized.')
    for info in old.infolist():
        path=PurePosixPath(info.filename.rstrip('/'))
        check(not path.is_absolute() and '..' not in path.parts and '\\' not in info.filename and path.parts,'Archive path is unsafe.')
        check(not stat.S_ISLNK(info.external_attr>>16),'Archive has a symlink.')
        if info.is_dir():continue
        target=asset_dir.joinpath(*path.parts)
        check(target.resolve().is_relative_to(asset_dir.resolve()),'Archive entry outside assets.')
        target.parent.mkdir(parents=True,exist_ok=True)
        data=old.read(info)
        target.write_bytes(data)
        hashes[info.filename]=sha(data)

source_stamped= META.sub(lambda m:f'{m[1]}{a.code}{m[3]}',text,count=1)
staged_site=dest/'website-source-stamped.html'
staged_site.write_bytes(source_stamped.encode('utf-8'))
android_generated=module(dest/'android/update-web-entry.py','prepare_current_android').prepare(staged_site)
generated=android_generated.read_text(encoding='utf-8')

# Cross-check the exact repository wrapper transformation, independently of the generator.
BOOT='\n<script src="android-boot.js"></script>'
CSP='''<meta http-equiv="Content-Security-Policy" content="frame-src 'self' https://b1a4-cc0af.firebaseapp.com; object-src 'none'; base-uri 'self'">\n'''
TAIL='<link rel="stylesheet" href="android-app.css"><script src="android-app.js"></script><link rel="stylesheet" href="focus-gate.css"><script src="focus-gate.js"></script>\n'
external=re.compile(r"""(<script\b[^>]*\bsrc=["'])(https://[^"']+)(["'][^>]*>)""")
rewritten={}
def to_vendor(m):
    name=urlsplit(m[2]).path.rsplit('/',1)[-1]
    check((asset_dir/'vendor'/name).is_file(),'Missing offline vendor: '+name)
    check(rewritten.get(name,m[2])==m[2],'Vendor basename collision: '+name)
    rewritten[name]=m[2]
    return m[1]+'vendor/'+name+m[3]
links=re.compile(r'<link[^>]+(?:rel="manifest"|href="icon-192.png")[^>]*>')
reference=external.sub(to_vendor,source_stamped)
reference=links.sub('',reference)
reference=reference.replace('if ("serviceWorker" in navigator)','if (!window.BanaAndroid && "serviceWorker" in navigator)')
for old,new in (('<head>','<head>'+BOOT),('</head>',CSP+'</head>'),('</body>',TAIL+'</body>')):
    check(reference.count(old)==1,'Android wrapper anchor not unique: '+old)
    reference=reference.replace(old,new,1)
check(generated==reference,'Generated Android output differs from audited source+wrapper transformation.')

# Published site 1155 uses a different service-worker syntax than the original transformer
# recognizes. Android serves its own OTA, so explicitly disable website-worker registration,
# without clearing caches, storage, workers, or data on the device.
raw_condition='if (location.protocol === "https:" && "serviceWorker" in navigator) {\n  window.addEventListener("load", () => {\n    navigator.serviceWorker.register("service-worker.js")'
safe_condition=raw_condition.replace('if (','if (!window.BanaAndroid && ',1)
changes=[]
if raw_condition in reference:
    check(reference.count(raw_condition)==1,'Unexpected Android service-worker anchor.')
    generated=generated.replace(raw_condition,safe_condition,1)
    changes.append('Android only: do not register website service worker (already offline OTA renderer)')
else:
    check('navigator.serviceWorker.register("service-worker.js")' not in generated or
          'if (!window.BanaAndroid && "serviceWorker" in navigator)' in generated,
          'Inspect service-worker guard before building.')
android_generated.write_bytes(generated.encode('utf-8'))
built=module(dest/'android/make-web-release.py','pack_current_ota').create_release(
    asset_dir,dest/'updates',a.code,f'{a.date}.{a.code}',a.notes,minimum_shell=old_manifest['minShellVersion'])
archive=dest/'updates'/built['bundleUrl']
with zipfile.ZipFile(archive) as z:
    other={k:sha(z.read(k)) for k in z.namelist() if k!='index.html'}
    original={k:v for k,v in hashes.items() if k!='index.html'}
    check(other==original,'Parity release must preserve every non-entry asset byte.')
    check(z.read('index.html')==generated.encode('utf-8'),'Packed entry differs from verified renderer.')
    info={'archiveFiles':len(z.namelist()),'expandedBytes':sum(i.file_size for i in z.infolist())}
check(archive.stat().st_size==built['bytes'] and sha(archive.read_bytes())==built['sha256'],'Archive verification failed.')
report={
    'status':'LOCAL_ONLY_DO_NOT_PUBLISH','oldManifestVersion':old_manifest['versionCode'],
    'sourceOriginalContentCode':source_code,'sourceOriginalSha256':sha(source),
    'candidateContentCode':a.code,'stampedSharedSourceSha256':sha(staged_site.read_bytes()),
    'androidHtmlSha256':sha(android_generated.read_bytes()),'unchangedOtherAssetCount':len(other),
    'approvedWrappers':['version meta stamp','platform boot/app/focus wrapper','offline local vendor paths',
                        'Android frame/object/base CSP','remove web-only manifest/favicon link']+changes,
    'websiteSourceAndPrefabParityVerified':True,'ota':built,**info,
    'dataMode':'same WebView origin; no clear, restore, delete, data schema or Firebase policy change',
    'realDeviceOrAccountBackupVerified':False
}
(dest/'PARITY-EVIDENCE.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(report,ensure_ascii=False,indent=2))
