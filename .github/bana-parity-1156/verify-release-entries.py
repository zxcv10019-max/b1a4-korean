#!/usr/bin/env python3
"""Offline BANA renderer/release gate; never writes or publishes."""
import argparse
import hashlib
import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile

class Entry(HTMLParser):
    def __init__(self, script_id):
        super().__init__(convert_charrefs=False)
        self.script_id=script_id
        self.versions=[]
        self.scripts=[]
        self.buf=None
    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs)
        if tag=='meta' and attrs.get('name')=='bana-content-version':
            self.versions.append(attrs.get('content'))
        if self.script_id is not None and tag=='script' and attrs.get('id')==self.script_id:
            if 'src' in attrs:raise ValueError('Shared script identity check requires an inline script.')
            self.buf=[]
    def handle_data(self, data):
        if self.buf is not None:self.buf.append(data)
    def handle_endtag(self, tag):
        if tag=='script' and self.buf is not None:
            self.scripts.append(''.join(self.buf))
            self.buf=None

p=argparse.ArgumentParser(description=__doc__)
for name in ('site','desktop','ota','manifest'):p.add_argument('--'+name,type=Path,required=True)
p.add_argument('--expected-version',type=int,required=True)
p.add_argument('--marker',action='append',default=[],help='Require exact marker once in each renderer; repeat for feature and warning.')
p.add_argument('--script-id',help='Require byte-identical bodies for the given inline runtime script.')
p.add_argument('--shell-max-min',type=int,default=58,help='The oldest installed Android shell code intended to receive this release.')
a=p.parse_args()
errors=[]
sha=lambda b:hashlib.sha256(b).hexdigest()
def need(condition,reason):
    if not condition:errors.append(reason)
m=json.loads(a.manifest.read_text())
bundle=a.ota.read_bytes()
bundle_sha=sha(bundle)
need(m.get('schema')==1,'Android manifest schema differs from 1.')
need(m.get('versionCode')==a.expected_version,'Android advertised version differs from expected.')
need(type(m.get('minShellVersion')) is int and 58<=m['minShellVersion']<=a.shell_max_min,'Minimum Android shell is invalid or excludes an intended shell.')
need(m.get('bytes')==len(bundle) and len(bundle)<=64*1024**2,'Android OTA length mismatch or exceeds shell limit.')
need(m.get('sha256')==bundle_sha,'Android OTA hash mismatch.')
need(isinstance(m.get('bundleUrl'),str) and Path(urlsplit(m['bundleUrl']).path).name==a.ota.name,'Android OTA file name differs from manifest URL.')
with ZipFile(a.ota) as archive:
    entries=archive.infolist()
    names=[x.filename for x in entries]
    need(len(names)<=2048 and len(names)==len(set(names)),'Too many or duplicate OTA entries.')
    need(sum(x.file_size for x in entries)<=120*1024**2,'Expanded Android OTA exceeds shell limit.')
    need(names.count('index.html')==1,'Android OTA must contain exactly one root index.html.')
    android=archive.read('index.html') if 'index.html' in names else b''
need(a.desktop.stat().st_size<5*1024**2,'Desktop HTML reaches/exceeds the 5 MiB build limit.')
out={}
for name,raw in [('website',a.site.read_bytes()),('windows',a.desktop.read_bytes()),('android-ota',android)]:
    text=raw.decode('utf-8')
    entry=Entry(a.script_id);entry.feed(text);entry.close()
    need(entry.versions==[str(a.expected_version)],f'{name}: actual renderer stamp {entry.versions}; expected {[str(a.expected_version)]}.')
    counts={m:text.count(m) for m in a.marker}
    for marker,count in counts.items():
        need(count==1,f'{name}: marker {marker!r} occurs {count}; expected one.')
    script=None
    if a.script_id:
        if len(entry.scripts)!=1 or not entry.scripts[0].strip():
            errors.append(f'{name}: missing, empty or non-unique script {a.script_id!r}.')
        else:script=sha(entry.scripts[0].encode('utf-8'))
    out[name]={'rendererVersion':entry.versions,'sha256':sha(raw),'bytes':len(raw),'scriptSha256':script,'markers':counts}
if a.script_id:
    hashes={r['scriptSha256'] for r in out.values()}
    need(len(hashes)==1 and None not in hashes,'Inline runtime hashes differ across rendered entries.')
print(json.dumps({'ok':not errors,'expectedVersion':a.expected_version,'otaSha256':bundle_sha,'entries':out,'failures':errors},ensure_ascii=False,indent=2))
raise SystemExit(bool(errors))
