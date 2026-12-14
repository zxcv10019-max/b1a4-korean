'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {createHash}=require('node:crypto'),{crc32}=require('node:zlib');
const provenance=require('./release-provenance.cjs');
const m=require('./portable-update.cjs'), {createNativeUpdater}=require('./native-updater.cjs');
function zip(entries){
  const locals=[],central=[];let offset=0;
  for(const [name,value] of entries){
    const n=Buffer.from(name), data=Buffer.from(value), crc=crc32(data);
    const L=Buffer.alloc(30);L.writeUInt32LE(0x04034b50);L.writeUInt16LE(20,4);L.writeUInt32LE(crc,14);
    L.writeUInt32LE(data.length,18);L.writeUInt32LE(data.length,22);L.writeUInt16LE(n.length,26);
    const C=Buffer.alloc(46);C.writeUInt32LE(0x02014b50);C.writeUInt16LE(20,4);C.writeUInt16LE(20,6);
    C.writeUInt32LE(crc,16);C.writeUInt32LE(data.length,20);C.writeUInt32LE(data.length,24);C.writeUInt16LE(n.length,28);C.writeUInt32LE(offset,42);
    locals.push(L,n,data);central.push(C,n);offset+=L.length+n.length+data.length;
  }
  const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);
  end.writeUInt32LE(Buffer.concat(central).length,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...locals,...central,end]);
}
(async()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bana-update-ci-'));
  try {
    const current='0.3.4', next='0.3.5', root=path.join(tmp,'portable');
    fs.mkdirSync(path.join(root,'runtime'),{recursive:true});
    const fixed=path.join(root,'runtime','electron.exe'), notes=path.join(tmp,'learning-data.json');
    fs.writeFileSync(fixed,'existing exe');
    fs.writeFileSync(path.join(root,m.BASE+'.exe'),'existing launcher');
    fs.writeFileSync(notes,'preserve my lesson progress');
    const content=[
      [m.BASE+'/runtime/electron.exe','test double not an executable'],
      [m.BASE+'/'+m.BASE+'.exe','launcher'],
      [m.BASE+'/BANA-Forest-Study.exe','mini launcher'],
      [m.BASE+'/runtime/resources/app/package.json',JSON.stringify({name:'bana-forest-desktop',version:next})]
    ];
    const goodZip=zip(content), p={schema:1,repository:m.REPO,platform:'win32',arch:'x64',version:next,
      bytes:goodZip.length,sha256:createHash('sha256').update(goodZip).digest('hex')};
    const name=m.asset(next), tag='desktop-'+next;
    const release={tag_name:tag,draft:false,prerelease:false,assets:[{
       name,state:'uploaded',size:p.bytes,digest:'sha256:'+p.sha256,
       browser_download_url:'https://github.com/'+m.REPO+'/releases/download/'+tag+'/'+name
    }]};
    const payload={_type:'https://in-toto.io/Statement/v1',predicateType:'https://slsa.dev/provenance/v1',
        subject:[{name,digest:{sha256:p.sha256}}]};
    const bundle={dsseEnvelope:{payloadType:'application/vnd.in-toto+json',payload:Buffer.from(JSON.stringify(payload)).toString('base64')}};
    const response={attestations:[{repository_id:provenance.REPO_ID,bundle}]};
    const url='https://api.github.com/repos/'+m.REPO;
    const host=u=>u===url?Response.json({id:provenance.REPO_ID,full_name:m.REPO,private:false}):
      u===url+'/releases?per_page=25'?Response.json([{...release,tag_name:'android-9.0.0'},release]):
      u.startsWith(url+'/attestations/sha256:')?Response.json(response):null;
    const fetched=[], goodFetch=async u=>{fetched.push(u);return host(u)||new Response(goodZip);};
    const verify=async (b,opts)=>{
       assert.deepEqual(b,bundle);
       assert.equal(opts.certificateIdentityURI,provenance.IDENTITY);
       assert.equal(opts.certificateIssuer,provenance.ISSUER);
       assert.equal(opts.ctLogThreshold,1);assert.equal(opts.tlogThreshold,1);
    };
    assert.deepEqual(await provenance.loadRelease({fetcher:goodFetch,verify}),{...p,name});
    assert.equal(await provenance.loadRelease({fetcher:goodFetch,currentVersion:next,verify}),null);
    await assert.rejects(provenance.loadRelease({fetcher:goodFetch,verify:async()=>{throw Error('wrong signer');}}),/簽章/);
    await assert.rejects(provenance.loadRelease({fetcher:async u=>u===url?Response.json({id:23,full_name:m.REPO,private:false}):goodFetch(u),verify}),/來源/);
    await assert.rejects(provenance.loadRelease({fetcher:async u=>u.includes('/attestations/')?Response.json({attestations:[]}):goodFetch(u),verify}),/驗證/);
    assert.equal(provenance.candidate({...release,assets:[{...release.assets[0],browser_download_url:'https://other.example/'+name}]}),null);
    assert.equal(provenance.subjectMatches(bundle,{name,sha256:'a'.repeat(64)}),false);
    assert.equal(m.compare('0.3.11','0.3.9'),2);
    assert.equal(m.isReleaseURL(new URL('https://evil.test/path'),name),false);
    assert.throws(()=>m.checkEntry({fileName:m.BASE+'/../outside',externalFileAttributes:0}));
    assert.throws(()=>m.checkEntry({fileName:m.BASE+'/NUL.txt',externalFileAttributes:0}));
    assert.throws(()=>m.checkEntry({fileName:m.BASE+'/link',externalFileAttributes:0xa000<<16}));
    const install=m.layout(fixed);
    assert.equal(install.version,'base');
    await assert.rejects(m.stage(p,install,{fetcher:async()=>new Response(Buffer.alloc(p.bytes,10))}),/完整性/);
    assert.deepEqual(m.selection(root),['base','']);
    const launched=[], messages=[];
    let userChoice=1, checks=0;
    const dialog={showMessageBox:async x=>{messages.push(x);return {response:userChoice};}};
    const app={getVersion:()=>current,getPath:()=>tmp,relaunch:x=>launched.push(x),quit:()=>launched.push('quit')};
    const handler=createNativeUpdater({platform:'win32',arch:'x64',execPath:fixed,app,dialog,window:()=>null,mode:()=>true,
      loadRelease:opts=>{++checks;return provenance.loadRelease({...opts,fetcher:goodFetch,verify});},
      impl:{...m,stage:(p,where)=>m.stage(p,where,{fetcher:goodFetch})}});
    await handler.check();
    assert.equal(checks,1);
    assert.deepEqual(launched,[]);
    assert.equal(messages[0].defaultId,1);
    assert.equal(fetched.filter(x=>x.endsWith('.zip')).length,0,'declining leaves the archive undownloaded');
    userChoice=0;await handler.check();
    assert.equal(launched[1],'quit');
    assert.deepEqual(m.selection(root),['base',''],'not promoted merely by downloading');
    const exe=launched[0].execPath, newInstall=m.layout(exe);
    assert.equal(newInstall.version,next);
    assert.deepEqual(launched[0].args.slice(0,1),['--mini-study']);
    const token=launched[0].args[1].split('=')[1];
    assert.equal(m.promote(newInstall,'0'.repeat(48),next),false);
    assert.equal(m.promote(newInstall,token,next),true);
    assert.deepEqual(m.selection(root),[next,'base']);
    assert.equal(m.rollback(newInstall),fixed);
    assert.deepEqual(m.selection(root),['base','']);
    assert.equal(fs.readFileSync(notes,'utf8'),'preserve my lesson progress');
    assert.equal(fs.readFileSync(fixed,'utf8'),'existing exe');
    assert.ok(fs.existsSync(exe),'rollback also leaves the other version intact');
    const evilZip=path.join(tmp,'evil.zip');
    fs.writeFileSync(evilZip,zip([[m.BASE+'/../escapes','bad']]));
    await assert.rejects(m.extractArchive(evilZip,path.join(tmp,'extract')));
    assert.equal(fs.existsSync(path.join(tmp,'escapes')),false);
    const disabled=createNativeUpdater({platform:'win32',execPath:fixed,app,dialog,mode:()=>false,window:()=>null,loadRelease:async()=>{throw Error('簽章驗證沒有通過');}});
    const previousCalls=launched.length;await disabled.check();assert.equal(launched.length,previousCalls);
    assert.match(messages.at(-1).detail,/簽章/);
    console.log('Portable updater: native entry confirmation, attested publisher policy and HTTPS asset policy, package hash and ZIP checks, side-by-side startup promotion and rollback, profile untouched.');
  }finally{fs.rmSync(tmp,{force:true,recursive:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
