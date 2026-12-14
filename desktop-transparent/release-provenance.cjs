'use strict';
const REPO='zxcv10019-max/b1a4-korean';
const REPO_ID=1251965258;
const ISSUER='https://token.actions.githubusercontent.com';
const IDENTITY='https://github.com/'+REPO+'/.github/workflows/desktop-transparent.yml@refs/heads/main';
const API='https://api.github.com/repos/'+REPO;
const DIGEST=/^sha256:[0-9a-f]{64}$/;
const VERSION=/^(?:0|[1-9][0-9]{0,5})\.(?:0|[1-9][0-9]{0,5})\.(?:0|[1-9][0-9]{0,5})$/;
const LIMIT=350*1024*1024;
const version=a=>a.split('.').map(Number);
function compare(a,b){const x=version(a),y=version(b);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2];}
function candidate(r){
 if(r?.draft!==false||r.prerelease!==false||typeof r.tag_name!=='string'||!r.tag_name.startsWith('desktop-'))return null;
 const v=r.tag_name.slice(8);
 if(!VERSION.test(v)||compare(v,'0.3.4')<0||!Array.isArray(r.assets))return null;
 const name='BANA-Forest-Desktop-'+v+'.zip';
 const found=r.assets.filter(a=>a?.name===name);
 const a=found[0],href='https://github.com/'+REPO+'/releases/download/'+r.tag_name+'/'+name;
 if(found.length!==1||a.state!=='uploaded'||a.browser_download_url!==href||!DIGEST.test(a.digest)||!Number.isSafeInteger(a.size)||a.size<1||a.size>LIMIT)return null;
 return {schema:1,repository:REPO,platform:'win32',arch:'x64',version:v,bytes:a.size,sha256:a.digest.slice(7),name};
}
async function githubJSON(url,fetcher,signal,limit=2500000){
 const r=await fetcher(url,{redirect:'error',signal,headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});
 if(!r.ok||!r.body)throw Error('無法核對官方發佈資訊（'+r.status+'）');
 let text='',size=0;const dec=new TextDecoder('utf-8',{fatal:true});
 for await(const part of r.body){if((size+=part.length)>limit)throw Error('發佈資訊超過可讀大小');text+=dec.decode(part,{stream:true});}
 return JSON.parse(text+dec.decode());
}
function subjectMatches(bundle,asset){
 try{
  const blob=bundle?.dsseEnvelope?.payload;
  if(typeof blob!=='string'||blob.length>393216||bundle.dsseEnvelope.payloadType!=='application/vnd.in-toto+json')return false;
  const v=JSON.parse(Buffer.from(blob,'base64'));
  return v._type==='https://in-toto.io/Statement/v1'&&v.predicateType==='https://slsa.dev/provenance/v1'&&
    Array.isArray(v.subject)&&v.subject.some(x=>x?.digest?.sha256===asset.sha256&&(x.name===asset.name||x.name?.endsWith('/'+asset.name)));
 }catch{return false;}
}
async function verifyAsset(repoResult, d, {verify, tufCachePath}={}){
 if(!Array.isArray(repoResult?.attestations)||!repoResult.attestations.length)throw Error('新版沒有通過官方發佈驗證');
 const check=verify??require('sigstore').verify;
 for(const a of repoResult.attestations.slice(0,10)){
  if(a?.repository_id!==REPO_ID||!subjectMatches(a.bundle,d))continue;
  try{
   await check(a.bundle,{certificateIdentityURI:IDENTITY,certificateIssuer:ISSUER,
    ctLogThreshold:1,tlogThreshold:1,retry:1,timeout:8000,...(tufCachePath?{tufCachePath}:{})});
   return d;
  }catch{}
 }
 throw Error('新版的發佈簽章無法驗證，沒有安裝任何檔案');
}
async function loadRelease(options={}){
 const {fetcher=fetch,arch='x64',currentVersion='0.3.4'}=options;
 if(arch!=='x64'||!VERSION.test(currentVersion))throw Error('這個電腦的架構或版本不支援更新');
 const signal=AbortSignal.timeout(25000);
 const repo=await githubJSON(API,fetcher,signal,150000);
 if(repo.id!==REPO_ID||repo.full_name!==REPO||repo.private!==false)throw Error('發佈來源不符');
 const releases=await githubJSON(API+'/releases?per_page=25',fetcher,signal);
 if(!Array.isArray(releases))throw Error('發佈清單格式不符');
 const list=releases.map(candidate).filter(Boolean).sort((a,b)=>compare(b.version,a.version));
 if(!list.length){
   if(releases.some(r=>r?.draft===false&&r?.prerelease===false&&typeof r.tag_name==='string'
      &&r.tag_name.startsWith('desktop-')&&VERSION.test(r.tag_name.slice(8))&&compare(r.tag_name.slice(8),currentVersion)>0))
     throw Error('找到新版，但沒有可驗證的 Windows 下載檔');
   return null;
 }
 const d=list[0];
 if(compare(d.version,currentVersion)<=0)return null;
 const attest=await githubJSON(API+'/attestations/sha256:'+d.sha256+'?per_page=10',fetcher,signal);
 return verifyAsset(attest,d,options);
}
module.exports={REPO,REPO_ID,IDENTITY,ISSUER,candidate,subjectMatches,verifyAsset,loadRelease};
