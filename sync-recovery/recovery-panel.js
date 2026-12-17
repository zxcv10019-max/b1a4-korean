/* Testable UI. The host must supply the authenticated same-origin read and current device/build. */
(function(g){
'use strict';
function mount(target,{archive=g.BanaArchive,planner=g.BanaShardPlan,currentUid,readDocument,device,appBuild}){
 const dom=target.ownerDocument;
 const create=(tag,text,parent=target)=>{const el=dom.createElement(tag); if(text)el.textContent=text;parent.append(el);return el};
 const section=create('section','');section.className='bana-sync-panel';section.setAttribute('aria-label','切換前備份');
 const append=(tag,text)=>create(tag,text,section);
 append('h3','同步切換前備份');
 append('p','這裡只讀取舊雲端備份和本機紀錄。下載加密檔後請重新選取該檔驗證，不會匯入正式資料。各裝置的未同步進度需要分別保存。');
 const label=append('label','備份密碼（至少 12 字元，不是 Google 密碼）');
 const password=create('input','',label);password.type='password';password.autocomplete='new-password';password.minLength=12;
 const status=append('p','尚未量測。');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const scan=append('button','唯讀試切並製作備份');scan.type='button';
 const link=append('a','下載加密備份');link.hidden=true;
 const fileLabel=append('label','選取剛下載的備份檔');const file=create('input','',fileLabel);file.type='file';file.accept='.bana-backup,application/json';
 const check=append('button','試讀並核對備份');check.type='button';
 let linkUrl, running=false, last;
 const safe=()=>[...password.value].length>=12&&password.value.length<=1024;
 function setNote(message){status.textContent=message;}
 function forget(){last=null;link.hidden=true;if(linkUrl)URL.revokeObjectURL(linkUrl);linkUrl=null;link.removeAttribute('href');}
 function wait(b){running=b;scan.disabled=b;check.disabled=b;}
 function still(uid){return !!uid&&currentUid()===uid;}
 scan.onclick=async()=>{
  if(running)return;
  const uid=currentUid();
  if(!uid||!safe()){setNote('請先登入 BANA Forest 並設定至少 12 字元的備份密碼。');return;}
  const key=password.value;wait(true);forget();setNote('正在唯讀讀取並計算…');
  try{
   const rawDocumentText=await readDocument(uid);
   const active=()=>still(uid);
   const data=await archive.capture({rawDocumentText,uid,appBuild,device,active});
   const document=archive.validate(data);
   const p=await planner.build(uid,document.fields);
   if(!active())throw Error('account changed');
   const encrypted=await archive.seal(data,key);
   if(!active())throw Error('account changed');
   const blob=new Blob([JSON.stringify(encrypted)],{type:'application/json'});
   linkUrl=URL.createObjectURL(blob);
   link.href=linkUrl;link.download='BANA-切換前-'+device+'-'+new Date().toISOString().slice(0,10)+'.bana-backup';link.hidden=false;
   last={uid,revision:p.revision,raw:document.updateTime,bytes:blob.size};
   setNote('唯讀試切完成：'+p.docs.length+' 筆，最大 '+Math.max(...p.docs.map(d=>d.bytes))+' bytes。請下載加密備份後重新選取試讀。');
  }catch{forget();setNote('未完成備份。請確認帳號、網路和本機資料，未切換或覆蓋紀錄。');}
  finally{password.value='';wait(false);}
 };
 check.onclick=async()=>{
  if(running)return;
  const uid=currentUid(), picked=file.files?.[0];
  if(!uid||!picked||!safe()){setNote('請先登入、選取下載的檔案，再輸入備份密碼。');return;}
  const key=password.value;wait(true);setNote('正在試讀加密備份…');
  try{
   if(picked.size>92*1024*1024)throw Error('file too large');
   const data=await archive.unseal(JSON.parse(await picked.text()),key),document=archive.validate(data);
   if(!still(uid)||data.source.uid!==uid)throw Error('account changed');
   const p=await planner.build(uid,document.fields), verified=await archive.verifyTemporaryRestore(data);
   if(!still(uid)||!verified.verified)throw Error('restore failed');
   const current=last&&last.uid===uid&&last.revision===p.revision&&last.raw===document.updateTime&&last.bytes===picked.size;
   setNote((current?'這次下載的備份已通過試讀。':'備份檔可讀，但不是本次下載的已驗證切換備份。')+' 雲端 '+verified.cloudFields+' 欄、本機 '+verified.localEntries+' 項、資料庫 '+verified.idbRecords+' 筆；未寫入正式資料。');
  }catch{setNote('備份試讀未通過。請確認檔案、帳號與備份密碼；未覆蓋任何紀錄。');}
  finally{file.value='';password.value='';wait(false);}
 };
 return {onAuthChanged:()=>{forget();file.value='';password.value='';setNote('帳號狀態已變更，請重新確認。');}};
}
g.BanaRecoveryPanel=Object.freeze({mount});
})(globalThis);
