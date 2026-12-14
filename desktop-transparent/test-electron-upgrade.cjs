'use strict';
const fs=require('original-fs'),p=fs.promises;
const path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{Readable}=require('node:stream');
const old=require('./compat-updater-034.cjs');
async function run(archive){
 assert.ok(process.versions.electron,'Run the upgrade regression in Windows Electron');
 const temp=await p.mkdtemp(path.join(os.tmpdir(),'BANA-升級-'));
 try{
  const base=path.join(temp,'下載','BANA-Forest-Desktop-0.3.4','BANA-Forest-Desktop');
  await p.mkdir(path.join(base,'runtime'),{recursive:true});
  const fixed=path.join(base,'runtime','electron.exe'),notes=path.join(temp,'learned.json');
  await p.writeFile(fixed,'existing runtime fixture');
  await p.writeFile(path.join(base,old.BASE+'.exe'),'existing launcher fixture');
  await p.writeFile(notes,'practice records untouched');
  const hash=createHash('sha256');
  for await(const chunk of fs.createReadStream(archive))hash.update(chunk);
  const version=require('./package.json').version;
  const info={schema:1,repository:old.REPO,platform:'win32',arch:'x64',
    version,bytes:(await p.stat(archive)).size,sha256:hash.digest('hex')};
  const site=async u=>{
    assert.ok(u.endsWith('/desktop-'+version+'/'+old.asset(version)));
    return new Response(Readable.toWeb(fs.createReadStream(archive)));
  };
  const staged=await old.stage(info,old.layout(fixed),{fetcher:site});
  const next=old.layout(staged.execPath);
  assert.equal(next.version,version);
  assert.deepEqual(old.selection(base),['base',''],'never switch before the new program is ready');
  assert.equal(old.promote(next,staged.token,version),true);
  assert.equal(old.rollback(next),fixed);
  assert.equal(await p.readFile(notes,'utf8'),'practice records untouched');
  const repaired=require('./portable-update.cjs');
  assert.equal(repaired.layout(fixed).version,'base');
  await assert.rejects(p.stat(path.join(next.home,'runtime','resources','default_app.asar')),{code:'ENOENT'});
  console.log('PASS real Windows Electron: unmodified 0.3.4 updater stages the published ZIP from a Unicode directory and can activate/rollback without changing saved records.');
  return true;
 }finally{await p.rm(temp,{recursive:true,force:true});}
}
module.exports={run};
