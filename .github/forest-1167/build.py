from pathlib import Path,PurePosixPath
import hashlib,json,os,subprocess,sys,tempfile,zipfile,shutil
root=Path(sys.argv[1]).resolve()
patch=Path(__file__).with_name('patch.py')
prior=json.loads((root/'updates/latest.json').read_text(encoding='utf-8'))
assert prior['versionCode']==1166 and prior['bundleUrl']=='bana-web-1166-2026.12.17.1166.zip'
archive=root/'updates'/prior['bundleUrl']
assert archive.stat().st_size==prior['bytes']
with archive.open('rb') as f: assert hashlib.file_digest(f,'sha256').hexdigest()==prior['sha256']
with tempfile.TemporaryDirectory() as td:
    d=Path(td)
    os.mkdir(d/'mobile')
    with zipfile.ZipFile(archive) as z:
        names=z.namelist()
        assert len(names)<=2048 and len(set(names))==len(names)
        assert sum(i.file_size for i in z.infolist())<=120*1024*1024
        assert all(not PurePosixPath(p).is_absolute() and '..' not in PurePosixPath(p).parts and '\\' not in p for p in names)
        assert z.testzip() is None
        z.extractall(d/'mobile')
    for name in ('index.html','desktop.html'):
        shutil.copyfile(root/name,d/name)
    entries=[d/'index.html',d/'desktop.html',d/'mobile/index.html']
    subprocess.run([sys.executable,patch,*entries],check=True)
    for entry in entries:
        src=entry.read_text(encoding='utf-8')
        assert 'BANA_SHARED_DICTATION_1160' in src and 'name="bana-content-version" content="1167"' in src
        assert 'BANA_DAILY_LISTENING_ENTRY_1159' in src and 'BANA_FOREST_UNIFIED_CHECKLIST' in src
        assert '歷屆聽力 · 需另開題本' not in src
        assert 'function olOpen(day,handoff=null)' in src and 'BANA_LISTENING_HANDOFF_1166' in src and 'BANA_ONE_FOREST_1167' in src and 'onSubmit:async payload' in src
    types={'response','images','place','topic','conversation-detail','announcement-detail'}
    for base in (root/'bana-original-listening',d/'mobile/bana-original-listening'):
        raw=(base/'manifest.js').read_text(encoding='utf-8').strip()
        bank=json.loads(raw.split('=',1)[1].rstrip(';'))
        assert {q['type'] for q in bank['questions']}==types and bank['releaseApproved'] is True
        assert len({q['id'] for q in bank['questions']})==len(bank['questions'])==510
        assert len({q['audio']['src'] for q in bank['questions']})==510
        for q in bank['questions']:
            assert len(q['options'])==4 and q['turns'] and q['whyZh'] and q['clueKo']
            media=[q['audio']]+[o['visual'] for o in q['options'] if q['type']=='images']
            for m in media:
                p=(base/m['src']).resolve()
                assert p.is_relative_to(base) and hashlib.sha256(p.read_bytes()).hexdigest()==m['sha256']
        for part in ('player.js','player-art.js','player.css'): assert (base/part).is_file()
    sprites=Path(__file__).with_name('sprites.png')
    assert hashlib.sha256(sprites.read_bytes()).hexdigest()=='3d6d738170594e39d4d24baa31744ac139c91d200915fbe26c57585c18f562e8'
    asset='bana-forest-sprites-v1.png'
    assert asset not in names
    shutil.copyfile(sprites,d/'mobile'/asset)
    out=root/'updates/bana-web-1167-2026.12.17.1167.zip'
    temp=d/out.name
    with zipfile.ZipFile(temp,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for p in sorted((d/'mobile').rglob('*')):
            if p.is_file(): z.write(p,p.relative_to(d/'mobile').as_posix())
    assert temp.stat().st_size<64*1024*1024
    with zipfile.ZipFile(temp) as z: assert z.testzip() is None and set(z.namelist())==set(names)|{asset}
    info={**prior,'versionCode':1167,'version':'2026.12.17.1167','bundleUrl':out.name,
          'bytes':temp.stat().st_size,'sha256':hashlib.sha256(temp.read_bytes()).hexdigest(),
          'notes':'首頁唯一入口小狐狸的備考森林，新增本週進度收合與六科完整角色；原功能、紀錄與同步不變。'}
    for name in ('index.html','desktop.html'): shutil.copyfile(d/name,root/name)
    shutil.copyfile(temp,out)
    shutil.copyfile(sprites,root/asset)
    (root/'updates/latest.json').write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    test=root/'.forest-test-mobile';test.mkdir(exist_ok=True)
    shutil.copyfile(d/'mobile/index.html',test/'index.html')
    shutil.copyfile(sprites,test/asset)
    print('Verified three entries, six question types, 510 clips and image checksums:',info['sha256'])
