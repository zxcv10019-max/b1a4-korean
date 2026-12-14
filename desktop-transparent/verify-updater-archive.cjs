'use strict';
const fs=require('node:fs'),p=fs.promises,os=require('node:os'),path=require('node:path');
const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {extractArchive}=require('./portable-update.cjs');
const {verifyAsset,REPO_ID}=require('./release-provenance.cjs');
(async()=>{
 const input=process.argv[2];assert.ok(input);
 const temp=await p.mkdtemp(path.join(os.tmpdir(),'bana-release-check-'));
 try{
  if(process.argv[3]){
   const hash=createHash('sha256');
   for await(const chunk of fs.createReadStream(input))hash.update(chunk);
   const digest=hash.digest('hex');
   const bundle=JSON.parse(await p.readFile(process.argv[3],'utf8'));
   const chosen=await verifyAsset({attestations:[{repository_id:REPO_ID,bundle}]},{name:path.basename(input),sha256:digest},
     {tufCachePath:path.join(temp,'sigstore-trust')});
   assert.equal(chosen.sha256,digest);
   console.log('Verified pinned repository workflow signature, exact ZIP name and digest');
  }else{
   const dir=await extractArchive(input,temp);
   const pkg=path.join(dir,'runtime','resources','app');
   const {version}=JSON.parse(await p.readFile(path.join(pkg,'package.json'),'utf8'));
   assert.equal(path.basename(input),'BANA-Forest-Desktop-'+version+'.zip');
   for(const file of ['BANA-Forest-Desktop.exe','BANA-Forest-Study.exe','runtime/electron.exe']){
    const fd=await p.open(path.join(dir,file),'r');try{const b=Buffer.alloc(2);await fd.read(b);assert.equal(b.toString(),'MZ');}finally{await fd.close();}
   }
   for(const file of ['release-provenance.cjs','native-updater.cjs','portable-update.cjs','node_modules/sigstore/package.json','node_modules/yauzl/package.json'])
    assert.ok((await p.stat(path.join(pkg,file))).isFile(),file);
   console.log('Packaged archive extracted using installed updater path/size checks');
  }
 }finally{await p.rm(temp,{recursive:true,force:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
