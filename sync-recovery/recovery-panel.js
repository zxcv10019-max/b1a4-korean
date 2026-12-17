/* Testable UI. The host must supply the authenticated same-origin read and current device/build. */
(function(g){
'use strict';
const failure=Object.freeze({
 PASSWORD:'備份密碼長度不符，請輸入至少 12 字元，且不要超過 1,024 字元。',
 ACCOUNT:'登入帳號不符或已切換。請用原本的 BANA Forest 帳號重新開啟本頁。',
 AUTH_TOKEN:'BANA Forest 登入已失效。請在同一個瀏覽器重新登入。',
 NETWORK:'無法連到備份服務。請確認這個瀏覽器能連到 Firebase。',
 NETWORK_TIMEOUT:'讀取雲端備份超時。沒有下載到完整資料。',
 CLOUD_DENIED:'Firestore 拒絕讀取這筆備份。未改動雲端規則。',
 CLOUD_MISSING:'在雲端找不到原本的備份文件。',
 CLOUD_RATE:'備份服務暫時限制讀取，請稍後再試。',
 CLOUD_SERVER:'備份服務回傳錯誤，這次沒有讀取成功。',
 CLOUD_RAW_CAP:'雲端回應超過這個工具的 24 MiB 讀取上限，未截斷或製作檔案。',
 CLOUD_JSON:'收到的雲端回應不是有效的備份資料。',
 CLOUD_DOCUMENT:'雲端回傳的文件與指定帳號的備份不相符。',
 CLOUD_FIELDS:'備份裡有無法確認的 Firestore 欄位格式，未略過欄位。',
 LOCAL_DB:'瀏覽器目前不允許讀取本機備援資料庫。',
 LOCAL_DB_TIMEOUT:'本機備援資料庫讀取逾時。請先存好作答，再關閉其他 BANA 分頁。',
 LOCAL_DB_BLOCKED:'本機備援資料庫被其他分頁占用。請先存好作答，再關閉其他 BANA 分頁。',
 LOCAL_DB_SCHEMA:'本機備援資料庫格式不符合這版工具。未刪除或略過資料。',
 LOCAL_VAULT_SCOPE:'本機的舊還原檔有無法確認歸屬的欄位，未略過或匯出。',
 LOCAL_JSON:'本機有一筆紀錄無法解析，沒有製作不完整備份。',
 LOCAL_SCOPE_FORMAT:'本機有一筆跨帳號紀錄格式無法辨識，未混合或略過資料。',
 LOCAL_OTHER_ACCOUNT:'這個瀏覽器的本機紀錄曾綁定另一個帳號。未混合、未清除資料。',
 LOCAL_CHANGED:'讀取時本機紀錄有更新。請先存好作答，再暫停其他 BANA 分頁上的練習。',
 SHARD_CAP:'試切後有分片超過容許大小或數量，未寫入任何分片。',
 SHARD_INVALID:'試切的資料結構或校驗值不符，未寫入任何分片。',
 ARCHIVE_CAP:'完整備份超過 64 MiB。沒有製作截斷的備份檔。',
 DECRYPT:'解密失敗：備份密碼不符，或檔案已損毀。',
 FILE:'選取的檔案不是可讀的 BANA 加密備份，或檔案過大。'
});
const stageFailure=Object.freeze({
 read:'無法讀取雲端備份。',
 capture:'無法整理或確認完整本機資料。',
 plan:'試切或分片核對沒有完成。',
 encrypt:'瀏覽器加密失敗，沒有產生下載檔。',
 download:'瀏覽器無法準備下載檔。',
 file:'無法讀取剛選取的備份檔。',
 decrypt:'檔案格式不符或無法解密。',
 restore:'暫存還原或逐筆核對失敗，原始資料未覆蓋。'
});
const fail=code=>Object.assign(Error(code),{banaCode:code});
const fileDigest=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');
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
 const reportBox=append('section','');reportBox.hidden=true;reportBox.setAttribute('aria-label','本機紀錄處理報告');
 function showReport(rows,verified=false){
  reportBox.replaceChildren();reportBox.hidden=!rows?.length;if(!rows?.length)return;
  create('h4','本機紀錄處理報告（'+rows.length+' 筆）',reportBox);
  for(const row of rows){
   const line=create('p','',reportBox);
   create('strong',row.category+'｜'+row.key,line);
   create('span','：'+row.reason+' '+row.action,line);
  }
  create('p',(verified?'以上隔離項目的保存狀態已重新核對。':'下載後請重新選檔核對隔離項目。')+' 本機原件未修改；這不是正式同步驗收。',reportBox);
 }
 const diagnosis=append('button','只檢查本機紀錄');diagnosis.type='button';
 const scan=append('button','唯讀試切並製作備份');scan.type='button';
 const link=append('a','下載加密備份');link.hidden=true;
 const fileLabel=append('label','選取剛下載的備份檔');const file=create('input','',fileLabel);file.type='file';file.accept='.bana-backup,application/json';
 const check=append('button','試讀並核對備份');check.type='button';
 let linkUrl, running=false, last;
 const safe=()=>[...password.value].length>=12&&password.value.length<=1024;
 function setNote(message,code=''){status.textContent=message;status.dataset.code=code;}
 function report(stage,e){const code=e?.banaCode;setNote((failure[code]||stageFailure[stage])+' 正式資料未被修改。',failure[code]?code:stage.toUpperCase());}
 function forget(){showReport([]);last=null;link.hidden=true;if(linkUrl)URL.revokeObjectURL(linkUrl);linkUrl=null;link.removeAttribute('href');}
 function wait(b){running=b;scan.disabled=b;check.disabled=b;diagnosis.disabled=b;}
 function still(uid){return !!uid&&currentUid()===uid;}
 diagnosis.onclick=()=>{
  if(running)return;
  const uid=currentUid();
  if(!uid){report('capture',fail('ACCOUNT'));return;}
  try{
   const rows=archive.diagnose(uid);showReport(rows);
   setNote(rows.length?'已唯讀辨識 '+rows.length+' 筆；尚未變更或刪除資料。':'未在這四類本機紀錄找到格式問題。沒有讀取雲端或修改紀錄。');
  }catch(e){showReport([]);report('capture',e);}
 };
 scan.onclick=async()=>{
  if(running)return;
  const uid=currentUid();
  if(!uid||!safe()){report('read',fail(uid?'PASSWORD':'ACCOUNT'));return;}
  let stage='read';const key=password.value;wait(true);forget();setNote('正在唯讀讀取雲端備份…');
  try{
   const rawDocumentText=await readDocument(uid);
   const active=()=>still(uid);
   if(!active())throw fail('ACCOUNT');
   stage='capture';setNote('正在核對雲端欄位及本機資料…');
   const data=await archive.capture({rawDocumentText,uid,appBuild,device,active});
   const document=archive.validate(data);
   stage='plan';setNote('正在試切與核對分片…');
   const p=await planner.build(uid,document.fields);
   const parts=new Map(p.docs.map(d=>[d.path,d.data]));
   await planner.verify(p,path=>parts.get(path));
   if(!active())throw fail('ACCOUNT');
   stage='encrypt';setNote('正在本機加密備份…');
   const encrypted=await archive.seal(data,key);
   if(!active())throw fail('ACCOUNT');
   stage='download';
   const blob=new Blob([JSON.stringify(encrypted)],{type:'application/json'});
   const hash=await fileDigest(blob);
   if(!active())throw fail('ACCOUNT');
   linkUrl=URL.createObjectURL(blob);
   link.href=linkUrl;link.download='BANA-切換前-'+device+'-'+new Date().toISOString().slice(0,10)+'.bana-backup';link.hidden=false;
   last={uid,revision:p.revision,raw:document.updateTime,hash};
   showReport(archive.inspect(data));
   setNote('唯讀試切完成：'+p.docs.length+' 筆，最大 '+Math.max(...p.docs.map(d=>d.bytes))+' bytes。請下載加密備份後重新選取試讀。');
  }catch(e){forget();report(stage,e);}
  finally{password.value='';wait(false);}
 };
 check.onclick=async()=>{
  if(running)return;
  const uid=currentUid(), picked=file.files?.[0];
  if(!uid||!picked||!safe()){report('file',fail(!uid?'ACCOUNT':!picked?'FILE':'PASSWORD'));return;}
  let stage='file';const key=password.value;wait(true);setNote('正在試讀加密備份…');
  try{
   if(picked.size>92*1024*1024)throw fail('FILE');
   const hash=await fileDigest(picked),envelope=JSON.parse(await picked.text());
   if(envelope?.format!=='bana-migration-encrypted-v1')throw fail('FILE');
   stage='decrypt';
   const data=await archive.unseal(envelope,key),document=archive.validate(data);
   if(!still(uid)||data.source.uid!==uid)throw fail('ACCOUNT');
   stage='restore';
   const p=await planner.build(uid,document.fields),verified=await archive.verifyTemporaryRestore(data);
   if(!still(uid))throw fail('ACCOUNT');
   if(!verified.verified)throw fail('SHARD_INVALID');
   const current=last&&last.uid===uid&&last.revision===p.revision&&last.raw===document.updateTime&&last.hash===hash;
   showReport(verified.isolated,true);
   setNote((current?'這次下載的備份已通過試讀。':'備份檔可讀，但不是本次下載的已驗證切換備份。')+' 雲端 '+verified.cloudFields+' 欄、本機 '+verified.localEntries+' 項、資料庫 '+verified.idbRecords+' 筆；未寫入正式資料。');
  }catch(e){report(stage,e);}
  finally{file.value='';password.value='';wait(false);}
 };
 return {onAuthChanged:()=>{forget();file.value='';password.value='';setNote('帳號狀態已變更，請重新確認。');}};
}
g.BanaRecoveryPanel=Object.freeze({mount});
})(globalThis);
