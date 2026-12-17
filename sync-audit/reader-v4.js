/* Owner's browser only. No Firestore, migration or writer. */
(function(g){
'use strict';
const roles=[
 ['web','原網站雲端備份','web','bana-migration-encrypted-v1'],
 ['windows','原 Windows 單機備份','windows-webview','bana-device-local-encrypted-v1'],
 ['android','原 Android 單機備份','android-webview','bana-device-local-encrypted-v1'],
 ['fresh','新匯出的 Android 現況備份（可選；沒選就不算驗過實機現況）','android-webview','bana-device-local-encrypted-v1']
];
const MAX=96*1024*1024;
const fail=code=>Object.assign(new Error(code),{code});
const strings=xs=>Array.isArray(xs)&&xs.every(x=>typeof x==='string')?xs:['此區未完成，原件保留。'];
function mount(target,{currentUid,expectedProjectId}={}){
 if(typeof currentUid!=='function'||typeof expectedProjectId!=='string'||!/^[A-Za-z0-9-]{1,63}$/.test(expectedProjectId))throw fail('host-owner');
 const d=target.ownerDocument;
 const n=(tag,t,p=target)=>{const el=d.createElement(tag);if(t)el.textContent=t;p.append(el);return el;};
 n('h2','一次開啟備份，完成同一份核對');
 n('p','原三個檔案用於對照上次報告。若要核對 Android 現況，先在原 App 匯出新的本機加密備份，再同一次放入第四欄。沒有上傳或同步，也不會改原有紀錄。');
 const controls=roles.map(([key,title,device,format])=>{
  const box=n('fieldset',''),heading=n('legend',title,box),file=n('input','',n('label','選擇本機檔案',box));
  file.type='file';file.accept=key==='web'?'.bana-backup,application/json':'.bana-device-backup,application/octet-stream,application/json';
  const pass=n('input','',n('label','這份檔案的備份密碼',box));
  pass.type='password';pass.maxLength=1024;pass.minLength=12;pass.autocomplete='off';
  return {key,title,device,format,file,pass};
 });
 const go=n('button','開始一次唯讀核對');go.type='button';
 const status=n('p','尚未核對。');status.setAttribute('role','status');
 const result=n('section','');result.setAttribute('aria-label','V4 本機核對結果');
 let busy=false,epoch=0;
 const uid=()=>{try{const u=currentUid();return typeof u==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(u)?u:null;}catch{return null;}};
 const disable=o=>{go.disabled=o;for(const o2 of controls)o2.file.disabled=o2.pass.disabled=o;};
 const clear=files=>{for(const o of controls){o.pass.value='';if(files)o.file.value='';}};
 const group=(parent,title,lines)=>{
  const q=n('details','',parent);q.open=true;n('summary',title,q);
  const ol=n('ul','',q);for(const line of strings(lines))n('li',line,ol);
 };
 const asText=s=>typeof s==='string'?s:s===undefined?'未觀察到':JSON.stringify(s,null,2);
 function view({recon,practice,androidLines,retentionLines,bounds,shards,still}){
  const share=n('section','',result);share.className='v4-share';
  n('h3','固定編號核對｜可貼回摘要',share);
  n('p','代號固定於同一瀏覽器及同一 BANA 帳號。摘要不含原文、答案、帳號、檔案、密碼或題庫路徑。未觀察到不代表刪除。',share);
  group(share,'1．逐欄差異與舊代號對照',[...recon.lines,...practice.lines]);
  group(share,'2．Android 60 字與待同步',[...androidLines,...recon.pending]);
  group(share,'3．依來源分開保全與讀回',retentionLines);
  group(share,'4．分片路徑權限與正式寫入',[
   '暫存專用規則已用 Firestore 模擬器驗過 30/30：本人可建立與讀回、其他 UID 與未登入被拒、舊分片不可覆寫、啟用指標不能建立或更改。',
   '正式部署規則尚未核對；此頁沒有 Firestore 寫入功能，也沒有改動正式啟用指標。前置證據不完整不做第 6 項。',
   shards?'本機雲端分片 '+shards.count+' 筆，最大 '+shards.max+' bytes；校驗與原始欄位一致。':'這份雲端備份的本機分片未完整驗過，不得正式暫存。'
  ]);
  n('p','備份時間（台灣）：'+bounds.join('／'),share);
  const b=n('button','複製可回傳摘要',result);b.type='button';
  const copyStatus=n('p','',result);copyStatus.setAttribute('role','status');
  b.onclick=async()=>{
   if(!still()||!share.isConnected)return;
   const text=[...share.querySelectorAll('h3,p,summary,li')].map(e=>e.textContent).join('\n');
   try{await navigator.clipboard.writeText(text);copyStatus.textContent='已複製可回傳摘要，不含本機逐欄內容。';}
   catch{copyStatus.textContent='若不能自動複製，只選取上方「可貼回摘要」。';}
  };
  // Only this subtree receives the actual values. It is not used in clipboard serialization.
  const local=n('details','',result);n('summary','只在本機查看：逐欄內容與版本選項（不會複製）',local);
  const instruction=n('p','有歧異時先保留雙方。若要定主版本，記下固定代號和來源回覆即可；選項不是合併指令，這一頁不做任何套用。',local);
  const all=[...recon.local,...practice.local];
  let built=false;
  local.ontoggle=()=>{
   if(!still()||!local.open||built)return;built=true;
   for(const r of all){
    const section=n('details','',local);n('summary',r.title,section);
    if(r.choice)n('p','決定時可回覆：保留各來源（預設）／'+(r.roles||[]).map(s=>'以 '+s+' 為主，原件仍保留').join('／'),section);
    for(const c of r.cells){
     n('h4',c.label+(c.localField?' · '+c.localField:''),section);
     if(Array.isArray(c.values)){
      for(const v of c.values)n('pre',v.role+(v.index===undefined?'':' 版本 '+(v.index+1))+'：'+asText(v.value),section);
     }else n('pre','雲端：'+asText(c.cloud)+'\n此裝置：'+asText(c.device),section);
    }
   }
  };
 }
 function defaultAndroid(a){
  const base=g.BanaReconciliation.daily60Local(a,a.source.uid);
  return {lines:['來源是 '+a.source.capturedAt.slice(0,16)+' 備份，不是 WebView 即時讀取。',...base.rows.flatMap(d=>d.out.map(x=>d.day+'｜'+x.where+'：'+x.state+(x.answered===undefined?'':'；'+x.answered+'/60，錯 '+x.wrong)))],notFull:true};
 }
 go.onclick=async()=>{
  if(busy)return;
  result.replaceChildren();
  const who=uid();
  if(!who){status.textContent='請先在同一瀏覽器登入 BANA Forest。';clear(false);return;}
  if(!g.BanaOwnerAuditId||!g.BanaAuditDetails||!g.BanaAuditPracticeUI||!g.BanaAuditRetention||!g.BanaAndroidAudit60){status.textContent='工具未完整載入，沒有讀你的檔案。';clear(false);return;}
  const chosen=controls.map(c=>({...c,picked:c.file.files?.[0],password:c.pass.value})).filter(x=>x.key!=='fresh'||x.picked||x.password);
  if(chosen.some(c=>!c.picked||[...c.password].length<12||c.password.length>1024)){status.textContent='請選好原三份檔案，並輸入各自密碼；若選第四份，也需輸入它的密碼。';return;}
  if(chosen.reduce((s,x)=>s+x.picked.size,0)>MAX){status.textContent='最多核對合計 96 MiB，沒有讀取或截斷檔案。';clear(false);return;}
  const start=++epoch,still=()=>epoch===start&&uid()===who;
  const captures={};
  let which='',stage='open';
  busy=true;disable(true);clear(false);status.textContent='正在本機開啟加密備份，不會上傳…';
  try{
   for(const c of chosen){
    which=c.title;stage='format';
    if(!still())throw fail('account');
    const env=JSON.parse(await c.picked.text());
    if(env?.format!==c.format)throw fail('file-type');
    const codec=c.key==='web'?g.BanaArchive:g.BanaDeviceArchive;
    stage='decrypt';const a=await codec.unseal(env,c.password);c.password='';
    if(!still()||a.source.uid!==who)throw fail('account');
    if(a.source.device!==c.device)throw fail('file-type');
    if(c.key==='web'&&codec.validate(a).name!=='projects/'+expectedProjectId+'/databases/(default)/documents/b1a4StudyData/'+who)throw fail('project');
    stage='readback';if((await codec.verifyTemporaryRestore(a))?.verified!==true)throw fail('readback');
    if(!still())throw fail('account');
    captures[c.key]=a;
   }
   stage='report';
   const idsFor=await g.BanaOwnerAuditId.open(who);
   const recon=await g.BanaAuditDetails.check({uid:who,captures,idsFor});
   let practice;
   try{practice=await g.BanaAuditPracticeUI.audit({uid:who,captures,recon,idsFor});}
   catch{practice={lines:['練習逐筆對照未完成，舊代號沒有被重新指派。'],local:[],retention:[],expectedSingles:null};}
   let shards;
   try{shards=await g.BanaReconciliation.localShardReadback(captures.web,who);}catch{}
   let androidLines=[];
   const hasFresh=captures.fresh&&Date.parse(captures.fresh.source.capturedAt)>Date.parse(captures.android.source.capturedAt);
   if(!hasFresh)androidLines.push(captures.fresh?'第四份不是晚於原備份的新快照，不可算作實機現況。':'沒有新匯出的 Android 快照，不可算作實機現況。');
   for(const role of hasFresh?['android','fresh']:['android']){
    try{
     const receipt=await g.BanaAndroidAudit60.scan({archive:captures[role],uid:who,focusDay:'2026-12-16'});
     androidLines.push((role==='fresh'?'新匯出的 Android 快照':'原 Android 備份')+'：',...g.BanaAndroidAudit60.lines(receipt));
    }catch{androidLines.push('這份 Android 快照的 60 字或備援欄位未完成判讀，未判定通過或失敗。');}
   }
   let receipt;
   const retentionLines=[];
   try{
    const packet=g.BanaAuditRetention.packet({uid:who,captures,recon,practice});
    receipt=await g.BanaAuditRetention.scratch(packet.records,still);
    retentionLines.push('實際備份的本機隔離讀回通過：'+receipt.verified+' 份獨立封存項，全數 ID 與 SHA-256 一致。');
    retentionLines.push('Android 候選差異：封存 '+packet.android+'／'+packet.expectedAndroid+'；來源原件分開、統計未相加。'+(packet.android===10&&packet.expectedAndroid===10?'對應原報告十項。':'數量未能證實等於原報告十項，不算全過。'));
    retentionLines.push('僅一端可見：封存 '+packet.practiceOnly+' 筆'+(practice.expectedSingles===6?'（原摘要預期 6 筆）':'（未確認為與原報告完全相同的六筆）')+'；原始容器另驗 '+packet.raw+' 項。'+(practice.expectedSingles===6&&packet.practiceOnly===6?'已驗六筆的本機讀回。':'不可宣稱六筆全數驗證。'));
    retentionLines.push('暫存只在本機加密驗證、核對完自動清除。不是正式永久存放或切換，原本備份仍由你保管。');
   }catch{retentionLines.push('本機獨立封存讀回未完整通過；不據此判定可切換，任何原件或待同步標記未變。');}
   if(!still())throw fail('account');
   const bounds=Object.entries(captures).map(([role,a])=>{const t=Date.parse(a.source.capturedAt);return roles.find(x=>x[0]===role)[1].split('（')[0]+' '+(Number.isFinite(t)?new Date(t+28800000).toISOString().slice(0,16).replace('T',' '):'未知');});
   view({recon,practice,androidLines,retentionLines,bounds,shards,still});
   status.textContent='本機核對完成。正式 Firestore 尚未寫入或切換。';
  }catch(e){
   result.replaceChildren();
   const code=e?.code||e?.banaCode;
   if(!still()||code==='account')status.textContent='帳號切換或備份不屬於此帳號，沒有顯示內容。';
   else if(code==='file-type'||stage==='format')status.textContent=which+'：檔案格式或裝置不符。';
   else if(code==='project')status.textContent='雲端備份不是此 BANA 專案。';
   else if(stage==='decrypt')status.textContent=which+'：無法解密，請確認檔案及密碼。';
   else if(stage==='readback')status.textContent=which+'：本機試讀沒有完成，未顯示內容。';
   else if(code==='stable-key-unavailable')status.textContent='此瀏覽器無法讀取固定編號設定，沒有產生新號碼。';
   else status.textContent='本機核對未完整完成，檔案與原有資料都沒變。';
  }finally{
   for(const q of chosen)q.password='';
   for(const k of Object.keys(captures))delete captures[k];
   busy=false;disable(false);clear(false);
  }
 };
 return {onAuthChanged(){++epoch;clear(true);result.replaceChildren();status.textContent='帳號狀態已改變。請重新確認。';}};
}
g.BanaReconciliationReader=Object.freeze({mount});
})(globalThis);
