/* BANA_DEVICE_LOCAL_ARCHIVE_1156. Exports and verifies the current app origin only; no sync activation. */
(function(g){
'use strict';
const archive=g.BanaDeviceArchive, nav=document;
const version=()=>nav.querySelector('meta[name="bana-content-version"]')?.content||'未知';
const uid=()=>{try{return g.firebase?.apps?.length?g.firebase.auth().currentUser?.uid||null:null;}catch{return null;}};
const desktop=location.pathname.endsWith('/desktop.html')||!!g.banaDesktop;
const android=!!g.BanaAndroid?.saveFile;
const surface=android?'android-webview':desktop?'windows-webview':'web';
const name=android?'Android':desktop?'Windows':'網站';
const known={
 ACCOUNT:'請在這個 BANA Forest 程式裡用原帳號登入後再備份。',
 LOCAL_OTHER_ACCOUNT:'本機資料曾與另一個帳號連動。沒有匯出混合資料。',
 LOCAL_CHANGED:'備份期間本機紀錄有更新。先存好作答，暫停其他視窗練習後重試。',
 LOCAL_DB_BLOCKED:'本機資料庫被其他視窗占用。先存好作答，再關閉其他練習視窗。',
 LOCAL_DB_TIMEOUT:'讀取本機資料庫逾時，沒有產生不完整的檔案。',
 LOCAL_VAULT_SCOPE:'本機的舊還原檔有無法確認歸屬的欄位，未略過或匯出。',
 DECRYPT:'密碼錯誤或檔案已損毀。'
};
function mount(){
 const place=nav.getElementById('profile');
 if(!place||nav.getElementById('banaDeviceRecovery1156'))return;
 const el=(tag,text,parent)=>{const n=nav.createElement(tag);if(text)n.textContent=text;parent.append(n);return n;};
 const box=el('details','',place);box.id='banaDeviceRecovery1156';box.className='bana-sync-panel';box.style.marginTop='1rem';
 el('summary','切換前備份這台裝置（'+name+'）',box);
 el('p','實際載入內容版本：'+version()+'。新版同步尚未啟用，原本同步方式未改。只備份這台的本機練習，不讀取雲端。',box);
 const password=el('input','',el('label','備份密碼（至少 12 字元，勿用登入密碼）',box));
 password.type='password';password.autocomplete='new-password';password.style.display='block';password.style.maxWidth='100%';
 const make=el('button','製作本機加密備份',box);make.type='button';
 const save=el('button','儲存加密備份檔',box);save.type='button';save.hidden=true;
 const picker=el('input','',el('label','選回儲存的檔案試讀（不會匯入）',box));
 picker.type='file';picker.accept='.bana-device-backup,.json,application/json';picker.style.display='block';picker.style.maxWidth='100%';
 const verify=el('button','試讀並核對本機備份',box);verify.type='button';
 const note=el('p','請先存好正在作答的練習。',box);note.setAttribute('role','status');note.setAttribute('aria-live','polite');
 const report=el('ul','',box);report.hidden=true;
 let pending=null,busy=false;
 const valid=()=>[...password.value].length>=12&&password.value.length<=1024;
 const lock=val=>{busy=val;make.disabled=verify.disabled=save.disabled=val;};
 const error=(fallback,e)=>note.textContent=known[e?.banaCode]||fallback;
 const digest=async text=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(n=>n.toString(16).padStart(2,'0')).join('');
 function rows(a){
  report.replaceChildren();report.hidden=!a.length;
  for(const q of a)el('li',q.category+'｜'+q.key+'：'+q.reason+' '+q.action,report);
 }
 make.onclick=async()=>{
  if(busy)return;
  const who=uid();if(!who){error('',{banaCode:'ACCOUNT'});return;}
  if(!valid()){note.textContent='請輸入至少 12 字元的備份密碼。';return;}
  const pw=password.value;lock(true);pending=null;save.hidden=true;rows([]);note.textContent='正在讀取並加密這台裝置的本機資料…';
  try{
   const a=await archive.captureDevice({uid:who,appBuild:version(),device:surface,active:()=>uid()===who});
   const text=JSON.stringify(await archive.seal(a,pw)), hash=await digest(text);
   if(uid()!==who)throw Object.assign(Error(),{banaCode:'ACCOUNT'});
   pending={who,text,hash};save.hidden=false;rows(archive.inspect(a));
   note.textContent='加密檔已製作，請按「儲存加密備份檔」，再選回檔案試讀。尚未完成備份驗證。';
  }catch(e){error('本機資料無法完整讀取或加密；原始紀錄未修改。',e);}
  finally{password.value='';lock(false);}
 };
 save.onclick=()=>{
  if(busy||!pending||pending.who!==uid())return;
  const filename='BANA-'+name+'-本機備份-'+new Date().toISOString().slice(0,10)+'.bana-device-backup';
  try{
   if(android){
    if(pending.text.length>23000000){note.textContent='這台的加密檔超過 Android 儲存介面上限，沒有截斷檔案。';return;}
    // JSON envelope is ASCII; archive contents are encrypted before crossing the native bridge.
    g.BanaAndroid.saveFile(filename,'application/octet-stream',btoa(pending.text),'device-recovery');
   }else{
    const blob=new Blob([pending.text],{type:'application/octet-stream'}),url=URL.createObjectURL(blob),a=el('a','',box);
    a.href=url;a.download=filename;a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
   }
   note.textContent='請保存檔案，再選回同一個檔案試讀。只有通過試讀才算完成。';
  }catch(e){error('無法開啟本機儲存介面，原始紀錄未修改。',e);}
 };
 verify.onclick=async()=>{
  if(busy)return;
  const f=picker.files?.[0],who=uid();
  if(!who){error('',{banaCode:'ACCOUNT'});return;}
  if(!f||!valid()){note.textContent='請選取備份檔並輸入同一個備份密碼。';return;}
  const pw=password.value;lock(true);note.textContent='正在重新開檔並比對這台裝置的備份…';
  try{
   if(f.size>92*1024*1024)throw Error();
   const text=await f.text(),a=await archive.unseal(JSON.parse(text),pw);
   if(a.source.uid!==who||uid()!==who)throw Object.assign(Error(),{banaCode:'ACCOUNT'});
   if(a.source.device!==surface||a.source.origin!==location.origin){note.textContent='這是另一個裝置來源的檔案，不能算本機備份。';return;}
   const v=await archive.verifyTemporaryRestore(a),h=await digest(text);
   if(uid()!==who)throw Object.assign(Error(),{banaCode:'ACCOUNT'});
   rows(v.isolated);
   const dims='本機 '+v.localEntries+' 項、資料庫 '+v.idbRecords+' 筆、隔離 '+v.isolated.length+' 筆；沒有寫入正式資料。';
   note.textContent=pending?.who===who&&pending?.hash===h?'本機備份已通過試讀。'+dims:'檔案可讀，但不是本次在這台裝置製作的同一份備份。'+dims;
  }catch(e){error('本機備份未通過試讀，檔案或格式無法確認。',e);}
  finally{picker.value='';password.value='';lock(false);}
 };
}
if(nav.readyState==='loading')nav.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(globalThis);
