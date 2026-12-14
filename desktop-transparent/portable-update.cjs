'use strict';
// Updater paths are ordinary files, including .asar archives. Electron's
// default fs emulates .asar directories and cannot always create/remove them.
const fs=process.versions.electron?require('original-fs'):require('node:fs');
const f=fs.promises, path=require('node:path');
const {createHash,randomBytes}=require('node:crypto');
const {Readable,Transform}=require('node:stream'), {pipeline}=require('node:stream/promises');
const REPO='zxcv10019-max/b1a4-korean', BASE='BANA-Forest-Desktop', VERSIONS='.bana-versions';
const LIMIT=350*1024*1024;
const semver=/^(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})$/;
const isVersion=s=>typeof s==='string'&&semver.test(s);
const compare=(a,b)=>{
  if(!isVersion(a)||!isVersion(b))throw Error('版本格式錯誤');
  const x=a.split('.').map(Number),y=b.split('.').map(Number);
  for(let i=0;i<3;i++) if(x[i]!==y[i]) return x[i]-y[i];
  return 0;
};
const asset=v=>BASE+'-'+v+'.zip';
const releasePrefix='https://github.com/'+REPO+'/releases/';
function payload(x){
  if(!x||x.schema!==1||x.repository!==REPO||x.platform!=='win32'||x.arch!=='x64'||!isVersion(x.version)||
      !Number.isSafeInteger(x.bytes)||x.bytes<1||x.bytes>LIMIT||typeof x.sha256!=='string'||!/^[a-f0-9]{64}$/.test(x.sha256))
    throw Error('更新清單內容不符');
  return {schema:1,repository:REPO,platform:'win32',arch:'x64',version:x.version,bytes:x.bytes,sha256:x.sha256};
}
function isReleaseURL(u,name){
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)return false;
  if(['release-assets.githubusercontent.com','objects.githubusercontent.com'].includes(u.hostname))return true;
  if(u.hostname!=='github.com')return false;
  const prefix='/'+REPO+'/releases/';
  if(!u.pathname.startsWith(prefix+'download/'))return false;
  const [tag,file,...extra]=u.pathname.slice((prefix+'download/').length).split('/');
  return !extra.length&&tag.startsWith('desktop-')&&isVersion(tag.slice(8))&&file===name&&
    name===asset(tag.slice(8));
}
async function releaseGet(url,name,fetcher,signal){
  let u=new URL(url);
  for(let i=0;i<5;i++){
    if(!isReleaseURL(u,name))throw Error('更新連結不在官方發佈位置');
    const r=await fetcher(u.href,{redirect:'manual',signal,headers:{'accept-encoding':'identity'}});
    if([301,302,303,307,308].includes(r.status)){
      const next=r.headers.get('location');await r.body?.cancel();
      if(!next)throw Error('發佈站未提供下載位置');
      u=new URL(next,u); continue;
    }
    if(!r.ok||!r.body)throw Error(r.status===404?'暫時沒有可驗證的 Windows 更新':'發佈站無法連線（'+r.status+'）');
    return r;
  }
  throw Error('發佈站重新導向過多');
}
async function verifyArchive(file,p){
  const hash=createHash('sha256');let count=0;
  for await(const b of fs.createReadStream(file)){
    count+=b.length;if(count>p.bytes)throw Error('下載檔案大小不符');hash.update(b);
  }
  if(count!==p.bytes||hash.digest('hex')!==p.sha256)throw Error('下載檔案完整性驗證失敗，沒有安裝任何檔案');
}
async function download(p,file,fetcher=fetch){
  p=payload(p);
  const name=asset(p.version), signal=AbortSignal.timeout(9*60000);
  const res=await releaseGet(releasePrefix+'download/desktop-'+p.version+'/'+name,name,fetcher,signal);
  let seen=0; const counter=new Transform({transform(b,_enc,cb){
    seen+=b.length;cb(seen>p.bytes?Error('下載檔案大小不符'):null,b);
  }});
  await pipeline(Readable.fromWeb(res.body),counter,fs.createWriteStream(file,{flags:'wx',mode:0o600}),{signal});
  await verifyArchive(file,p);
}
function checkEntry(e){
  const name=e.fileName, dir=name.endsWith('/');
  if(name.length>250||!name.startsWith(BASE+'/')||/[\\:\x00-\x1f\x7f]/.test(name))
    throw Error('更新包路徑不安全');
  const parts=(dir?name.slice(0,-1):name).split('/');
  if(parts.some(p=>!p||p==='.'||p==='..'||/[. ]$/.test(p)||/[<>\"|?*]/.test(p)||
    /^(CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])(\.|$)/i.test(p)))
    throw Error('更新包含不支援的 Windows 檔名');
  const mode=e.externalFileAttributes>>>16&0xf000;
  if((e.externalFileAttributes&0x400)||(mode&&mode!==(dir?0x4000:0x8000)))
    throw Error('更新包不能包含連結或特殊檔案');
  return {parts,dir};
}
async function extractArchive(file,target){
  // Only called for a package already checked against the verified publisher digest.
  const yauzl=require('yauzl');
  const zip=await new Promise((ok,no)=>yauzl.open(file,{lazyEntries:true,strictFileNames:true,validateEntrySizes:true},(e,z)=>e?no(e):ok(z)));
  return new Promise((resolve,reject)=>{
    let total=0,count=0,settled=false; const names=new Set();
    function stop(e){
      if(settled)return;settled=true;
      if(e){zip.close();reject(e);}else resolve(path.join(target,BASE));
    }
    zip.on('error',stop);zip.on('end',()=>stop());
    zip.on('entry',async e=>{
      try{
        const {parts,dir}=checkEntry(e), key=parts.join('/').toLowerCase();
        if(++count>4096||names.has(key)||(total+=e.uncompressedSize)>1.5*1024*1024*1024)
          throw Error('更新包檔案重複或超過安全大小');
        names.add(key);
        const out=path.join(target,...parts);
        if(dir)await f.mkdir(out,{recursive:true});
        else {
          await f.mkdir(path.dirname(out),{recursive:true});
          const stream=await new Promise((ok,no)=>zip.openReadStream(e,(error,s)=>error?no(error):ok(s)));
          await pipeline(stream,fs.createWriteStream(out,{flags:'wx',mode:0o700}));
        }
        if(!settled)zip.readEntry();
      }catch(error){stop(error);}
    });zip.readEntry();
  });
}
function regular(p,dir=false){
  const stat=fs.lstatSync(p);
  if(stat.isSymbolicLink()||!(dir?stat.isDirectory():stat.isFile()))throw Error('更新位置不是一般的本機檔案或資料夾');
  return p;
}
const exeAt=home=>path.join(home,'runtime','electron.exe');
function validHome(home){
  regular(home,true);regular(path.join(home,'runtime'),true);
  regular(exeAt(home));return home;
}
function layout(execPath){
  const home=path.dirname(path.dirname(path.resolve(execPath))), parent=path.dirname(home);
  if(path.basename(execPath).toLowerCase()!=='electron.exe'||path.basename(path.dirname(execPath)).toLowerCase()!=='runtime')return null;
  try{
    regular(home,true); regular(path.dirname(execPath),true); regular(execPath);
    const version=path.basename(parent)===VERSIONS?path.basename(home):'base';
    if(version!=='base'&&!isVersion(version))return null;
    const root=version==='base'?home:path.dirname(parent);
    validHome(root);regular(path.join(root,BASE+'.exe'));
    if(version!=='base')regular(parent,true);
    return {root,home,version};
  }catch{return null;}
}
const stateAt=root=>path.join(root,'.bana-active.txt');
const validId=v=>v==='base'||isVersion(v);
function selection(root){
  try{
    const file=stateAt(root);regular(file);
    if(fs.statSync(file).size>100)return ['base',''];
    const [active,previous='']=fs.readFileSync(file,'utf8').split(/\r?\n/);
    if(validId(active)&&(!previous||validId(previous)))return [active,previous];
  }catch{}
  return ['base',''];
}
function selectVersion(root,active,previous=''){
  if(!validId(active)||previous&&!validId(previous))throw Error('無效的版本選擇');
  validHome(active==='base'?root:path.join(regular(path.join(root,VERSIONS),true),active));
  const name=stateAt(root), tmp=name+'.'+randomBytes(12).toString('hex');
  try{
    if(fs.existsSync(name))regular(name);
    fs.writeFileSync(tmp,active+'\n'+previous+'\n',{flag:'wx',mode:0o600});
    fs.renameSync(tmp,name);
  }finally{fs.rmSync(tmp,{force:true});}
}
const installInfo=dir=>path.join(dir,'runtime','resources','app','package.json');
const intentFile=home=>path.join(home,'.bana-launch.json');
async function stage(p,install,{fetcher=fetch}={}){
  if(!install||selection(install.root)[0]!==install.version)throw Error('請從原本的 BANA Forest 捷徑啟動，再檢查更新');
  const dirs=path.join(install.root,VERSIONS);
  try{await f.mkdir(dirs);}catch(err){if(err.code!=='EEXIST')throw err;}
  regular(dirs,true);
  const scratch=await f.mkdtemp(path.join(dirs,'.stage-'));
  try{
    const archive=path.join(scratch,'payload.zip');await download(p,archive,fetcher);
    const source=await extractArchive(archive,scratch);
    validHome(source);
    for(const leaf of [BASE+'.exe','BANA-Forest-Study.exe'])regular(path.join(source,leaf));
    const info=JSON.parse(await f.readFile(regular(installInfo(source)),'utf8'));
    if(info.name!=='bana-forest-desktop'||info.version!==p.version)throw Error('更新包的程式版本不符');
    const target=path.join(dirs,p.version);
    if(fs.existsSync(target)){
      const previous=selection(install.root);
      if(previous.includes(p.version))throw Error('無法覆蓋目前使用或備用的版本');
      regular(target,true);
      // Keep a previous, unselected attempt intact; rename only a verified fixed directory.
      await f.rename(target,path.join(dirs,'.failed-'+p.version+'-'+randomBytes(6).toString('hex')));
    }
    await f.rename(source,target);
    const token=randomBytes(24).toString('hex');
    await f.writeFile(intentFile(target),JSON.stringify({token,prev:install.version,next:p.version}),{flag:'wx',mode:0o600});
    return {execPath:exeAt(target),token};
  }finally{await f.rm(scratch,{recursive:true,force:true});}
}
function promote(install,token,runningVersion){
  if(!install||install.version==='base'||install.version!==runningVersion||!/^[a-f0-9]{48}$/.test(token||''))return false;
  try{
    const file=regular(intentFile(install.home));
    if(fs.statSync(file).size>500)return false;
    const x=JSON.parse(fs.readFileSync(file,'utf8'));
    if(x.token!==token||x.next!==runningVersion||!validId(x.prev)||selection(install.root)[0]!==x.prev)return false;
    selectVersion(install.root,runningVersion,x.prev);
    try{fs.rmSync(file,{force:true});}catch{}return true;
  }catch{return false;}
}
function rollback(install){
  if(!install)return null;
  const [active,previous]=selection(install.root);
  if(active!==install.version||!previous||previous===active)return null;
  const target=previous==='base'?install.root:path.join(regular(path.join(install.root,VERSIONS),true),previous);
  validHome(target);selectVersion(install.root,previous,'');
  return exeAt(target);
}
module.exports={REPO,BASE,compare,isVersion,asset,verifyArchive,isReleaseURL,checkEntry,layout,selection,stage,extractArchive,promote,rollback};
