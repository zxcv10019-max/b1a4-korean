"""Create one offline HTML/CSS/JS release plus latest.json. Does not publish or sign APKs."""
from pathlib import Path
from html.parser import HTMLParser
import argparse, hashlib, json, re, zipfile

ROOT=Path(__file__).resolve().parent
EXCLUDED={'bana-updates.js','bana-updates.css','updates-config.json','web-version.json','release.json'}
ALLOWED={'.html','.js','.css','.json','.png','.jpg','.jpeg','.gif','.webp','.svg','.ico','.woff','.woff2','.ttf','.otf','.mp3','.wav','.txt'}

class _ReleaseMarker(HTMLParser):
    def __init__(self):
        super().__init__()
        self.codes=[]

    def handle_starttag(self, tag, attrs):
        if tag!='meta':
            return
        names=[value for key,value in attrs if key=='name']
        if 'bana-content-version' not in names:
            return
        contents=[value for key,value in attrs if key=='content']
        if len(names)!=1 or len(contents)!=1 or not re.fullmatch(r'[1-9][0-9]{0,9}',contents[0] or ''):
            raise ValueError('Invalid BANA content version marker in index.html')
        self.codes.append(int(contents[0]))

def _guard_release(index,output,code):
    latest=output/'latest.json'
    previous=None
    if latest.exists() or latest.is_symlink():
        try:
            if latest.is_symlink() or not latest.is_file() or latest.stat().st_size>65536:
                raise ValueError('invalid manifest file')
            data=json.loads(latest.read_text(encoding='utf-8-sig'))
            previous=data['versionCode']; name=data['bundleUrl']; size=data['bytes']; sha=data['sha256']
            if type(data['schema']) is not int or data['schema']!=1 or type(previous) is not int or previous<1:
                raise ValueError('invalid published version')
            if not isinstance(name,str) or not re.fullmatch(rf'bana-web-{previous}-[A-Za-z0-9._-]+[.]zip',name):
                raise ValueError('invalid published bundle name')
            if type(size) is not int or not 0<size<=64*1024*1024 or not isinstance(sha,str) or not re.fullmatch(r'[0-9a-f]{64}',sha):
                raise ValueError('invalid checksum or size')
            archive=output/name
            if archive.is_symlink() or not archive.is_file() or archive.stat().st_size!=size:
                raise ValueError('published bundle missing or wrong size')
            with archive.open('rb') as stream:
                if hashlib.file_digest(stream,'sha256').hexdigest()!=sha:
                    raise ValueError('published bundle checksum mismatch')
        except (OSError,TypeError,ValueError,KeyError) as exc:
            raise ValueError('Cannot verify existing latest.json; refusing to replace it') from exc
        if code<=previous:
            raise ValueError(f'New version code {code} must exceed the verified published code {previous}')
    with index.open(encoding='utf-8') as stream:
        marker=_ReleaseMarker()
        while chunk:=stream.read(65536):
            marker.feed(chunk)
        marker.close()
    if marker.codes!=[code] and (marker.codes or previous is not None):
        raise ValueError(f'Version code {code} must match the single BANA content version marker in index.html')

def create_release(assets, output, code, version, notes='', minimum_shell=58):
    assets=Path(assets).resolve(); output=Path(output).resolve()
    if type(code) is not int or code<1 or not version.strip() or len(version)>80:
        raise ValueError('Version code must be a positive integer and version must be 1–80 characters')
    if type(minimum_shell) is not int or minimum_shell<58:
        raise ValueError('This update protocol requires shell version 58 or newer')
    if not (assets/'index.html').is_file() or (assets/'index.html').stat().st_size<1000:
        raise ValueError('Missing application index.html')
    if output==assets or assets in output.parents:
        raise ValueError('Output directory must be outside app assets')
    _guard_release(assets/'index.html',output,code)
    output.mkdir(parents=True,exist_ok=True)
    version_tag=re.sub(r'[^a-zA-Z0-9._-]','_',version)
    bundle=output/f'bana-web-{code}-{version_tag}.zip'
    files=[p for p in sorted(assets.rglob('*')) if p.is_file() and p.name not in EXCLUDED]
    if len(files)>2048 or sum(p.stat().st_size for p in files)>120*1024*1024:
        raise ValueError('Release exceeds device extraction limits')
    for p in files:
        if p.is_symlink() or not p.resolve().is_relative_to(assets) or p.suffix.lower() not in ALLOWED:
            raise ValueError('Unsupported asset: '+p.name)
    with zipfile.ZipFile(bundle,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for p in files:
            z.write(p,p.relative_to(assets).as_posix())
    size=bundle.stat().st_size
    if size>64*1024*1024:
        raise ValueError('Release ZIP exceeds 64 MiB')
    digest=hashlib.sha256(bundle.read_bytes()).hexdigest()
    manifest={'schema':1,'versionCode':code,'version':version,'minShellVersion':minimum_shell,
              'bundleUrl':bundle.name,'bytes':size,'sha256':digest,'notes':notes}
    temporary=output/'latest.json.tmp'
    temporary.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    temporary.replace(output/'latest.json')
    return manifest

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--assets',type=Path,default=ROOT/'app/src/main/assets')
    p.add_argument('--output',type=Path,default=ROOT/'dist/web')
    p.add_argument('--version-code',required=True,type=int)
    p.add_argument('--version',required=True)
    p.add_argument('--notes',default='')
    args=p.parse_args()
    result=create_release(args.assets,args.output,args.version_code,args.version,args.notes)
    print(json.dumps(result,ensure_ascii=False,indent=2))

if __name__=='__main__': main()
