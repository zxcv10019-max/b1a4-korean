/* Host checks existing signed-in owner. This page has no Firestore SDK, write adapter, or form. */
(function(g){'use strict';
const panel=document.getElementById('audit-reader'), status=document.getElementById('audit-auth');
const config=g.BanaRecoveryFirebaseConfig, ownerHash='20597defbdb768a562cc5bc4f72b069d81b60f744d1a0f3562cab8befce697fe';
function note(s){status.textContent=s;}
if(!config||!g.firebase||!g.BanaReconciliationReader||!g.BanaArchive||!g.BanaDeviceArchive||!g.BanaReconciliation){
 note('核對工具未完整載入，沒有開啟任何備份檔。');return;
}
let allowed=null, epoch=0;
async function fingerprint(s){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(n=>n.toString(16).padStart(2,'0')).join('');}
try{
 if(!firebase.apps.length)firebase.initializeApp(config);
 const auth=firebase.auth();
 const controller=BanaReconciliationReader.mount(panel,{
  currentUid:()=>allowed&&auth.currentUser?.uid===allowed?allowed:null,
  expectedProjectId:config.projectId
 });
 const copy=document.createElement('button'),copied=document.createElement('p');
 copy.type='button';copy.textContent='複製核對摘要（只有數字和狀態）';copy.hidden=true;
 copied.setAttribute('role','status');
 panel.append(copy,copied);
 const result=()=>panel.querySelector('[aria-label="僅顯示計數的核對結果"]');
 const refresh=()=>{copy.hidden=!allowed||!result()?.querySelector('h3');};
 new MutationObserver(refresh).observe(panel,{childList:true,subtree:true});
 copy.onclick=async()=>{
  if(!allowed||auth.currentUser?.uid!==allowed||!result()?.querySelector('h3'))return;
  try{await navigator.clipboard.writeText(result().innerText);copied.textContent='已複製，不含原始資料、檔案或密碼。';}
  catch{copied.textContent='瀏覽器不允許複製，可以手動選取報告摘要。';}
 };
 auth.onAuthStateChanged(async u=>{
  const t=++epoch;allowed=null;panel.hidden=true;copied.textContent='';controller.onAuthChanged();
  if(!u){note('請在同一個瀏覽器先登入 BANA Forest，再開啟此頁。');return;}
  try{
   if(await fingerprint(u.uid)!==ownerHash){
    if(t===epoch)note('目前登入的帳號不是備份擁有者。未讀取檔案。');return;
   }
   if(t!==epoch||auth.currentUser?.uid!==u.uid)return;
   allowed=u.uid;panel.hidden=false;
   note('已確認 BANA Forest 帳號。這頁只在本機讀取你選的檔案，不會上傳備份或變更同步。');
  }catch{if(t===epoch)note('無法確認帳號。未讀取檔案。');}
 },()=>{++epoch;allowed=null;panel.hidden=true;copied.textContent='';controller.onAuthChanged();note('無法確認網站登入。');});
}catch{note('無法確認網站登入，沒有開啟任何檔案。');}
})(globalThis);
