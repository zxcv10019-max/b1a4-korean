/* Standalone website-only backup page staging. Do not bundle as the Android/Windows adapter. */
(function(g){'use strict';
const status=document.getElementById('recovery-login'), root=document.getElementById('recovery-root');
const config=g.BanaRecoveryFirebaseConfig;
const ownerHash='20597defbdb768a562cc5bc4f72b069d81b60f744d1a0f3562cab8befce697fe';
function note(s){status.textContent=s;}
const fail=code=>Object.assign(Error(code),{banaCode:code});
if(!config||!g.firebase||!g.BanaRecoveryPanel||!g.BanaArchive||!g.BanaShardPlan){note('備份服務沒有完整載入，未讀取資料。');return;}
let auth, allowed=null, epoch=0;
const currentUid=()=>auth?.currentUser?.uid===allowed?allowed:null;
const fingerprint=async(value)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))].map(n=>n.toString(16).padStart(2,'0')).join('');
async function readDocument(uid){
 const u=auth.currentUser,t=epoch;
 if(!u||u.uid!==uid||currentUid()!==uid)throw fail('ACCOUNT');
 const path='projects/'+config.projectId+'/databases/(default)/documents/b1a4StudyData/'+uid;
 let token;try{token=await u.getIdToken();}catch(e){throw fail(e?.code==='auth/network-request-failed'?'NETWORK':'AUTH_TOKEN');}
 if(t!==epoch||currentUid()!==uid)throw fail('ACCOUNT');
 const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),20000);
 try{
  const response=await fetch('https://firestore.googleapis.com/v1/'+path+'?prettyPrint=false',{method:'GET',headers:{Authorization:'Bearer '+token},credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:ctrl.signal});
  if(response.status===401)throw fail('AUTH_TOKEN');
  if(response.status===403)throw fail('CLOUD_DENIED');
  if(response.status===404)throw fail('CLOUD_MISSING');
  if(response.status===429)throw fail('CLOUD_RATE');
  if(!response.ok)throw fail('CLOUD_SERVER');
  const raw=await response.text();
  let doc;try{doc=JSON.parse(raw);}catch{throw fail('CLOUD_JSON');}
  if(t!==epoch||currentUid()!==uid)throw fail('ACCOUNT');
  if(doc?.name!==path)throw fail('CLOUD_DOCUMENT');
  return raw;
 }catch(e){throw e?.banaCode?e:fail(ctrl.signal.aborted?'NETWORK_TIMEOUT':'NETWORK');}
 finally{clearTimeout(timeout);}
}
try{
 if(!firebase.apps.length)firebase.initializeApp(config);
 auth=firebase.auth();
 const panel=BanaRecoveryPanel.mount(root,{currentUid,readDocument,device:'web',appBuild:'website-recovery-v3'});
 auth.onAuthStateChanged(async user=>{
  const t=++epoch;allowed=null;panel.onAuthChanged();root.hidden=true;
  if(!user){note('請在同一個瀏覽器先登入 BANA Forest，再開本頁。');return;}
  try{
   const sig=await fingerprint(user.uid);
   if(t!==epoch||auth.currentUser?.uid!==user.uid)return;
   if(sig!==ownerHash){note('目前帳號不是這筆備份的擁有者。沒有讀取資料。');return;}
   allowed=user.uid;root.hidden=false;
   note('已確認 BANA Forest 帳號。完成此步只會保存這個網站瀏覽器的本機紀錄，不會抓到 Windows App 或 Android App 的本機紀錄。');
  }catch {if(t===epoch)note('無法驗證目前帳號，未讀取資料。');}
 },()=>{++epoch;allowed=null;panel.onAuthChanged();root.hidden=true;note('無法驗證目前帳號，未讀取資料。');});
}catch{note('無法載入備份服務，未讀取資料。');}
})(globalThis);
