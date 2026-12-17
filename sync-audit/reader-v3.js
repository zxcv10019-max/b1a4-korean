/* Local-only reader: no network, upload, credential entry, sync, persistence, download, or cutover. */
(function(g){
'use strict';
const types=[
 ['web','網站雲端備份','web','bana-migration-encrypted-v1'],
 ['windows','Windows 單機備份','windows-webview','bana-device-local-encrypted-v1'],
 ['android','Android 單機備份','android-webview','bana-device-local-encrypted-v1']
];
const DEFAULT_MAX=96*1024*1024;
const error=code=>Object.assign(new Error(code),{code});
function mount(target,{currentUid,expectedProjectId}={}){
 if(typeof currentUid!=='function'||typeof expectedProjectId!=='string'||!/^[A-Za-z0-9-]{1,63}$/.test(expectedProjectId))throw error('host-not-owner-bound');
 const d=target.ownerDocument;
 const node=(tag,text,parent=target)=>{const n=d.createElement(tag);if(text)n.textContent=text;parent.append(n);return n;};
 node('h2','一次核對｜三份備份');
 node('p','請選取網站、Windows 和 Android 的加密備份，在本機輸入各自的備份密碼。檔案和密碼不上傳，也不會改動任何紀錄。其餘手機／平板不在這三份核對內。');
 const controls=types.map(([key,title,device,format])=>{
  const group=node('fieldset',''),legend=node('legend',title,group);
  const fileLabel=node('label','選取備份檔',group),file=node('input','',fileLabel);
  file.type='file';file.accept=key==='web'?'.bana-backup,application/json':'.bana-device-backup,application/octet-stream,application/json';
  const passLabel=node('label','備份密碼',group),pass=node('input','',passLabel);
  pass.type='password';pass.autocomplete='off';pass.maxLength=1024;pass.minLength=12;
  return {key,title,device,format,file,pass};
 });
 const button=node('button','開始一次唯讀核對');button.type='button';
 const status=node('p','尚未核對。');status.setAttribute('role','status');
 const result=node('section','');result.setAttribute('aria-label','本機核對結果');
 let sequence=0,busy=false;
 const uid=()=>{try{const u=currentUid();return typeof u==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(u)?u:null;}catch{return null;}};
 function clear(clearFiles){for(const entry of controls){entry.pass.value='';if(clearFiles)entry.file.value='';}}
 function disabled(on){for(const c of controls)c.file.disabled=c.pass.disabled=on;button.disabled=on;}
 function extra(recon,topik){
   const safe=d.createElement('section');safe.className='copy-safe-v3';
   node('h3','一次唯讀核對｜可貼回的結果',safe);
   node('p','結果只代表選取的備份，不是即時裝置狀態；沒有上傳檔案、寫入 Firestore 或切換同步。',safe);
   const write=(label,rows)=>{
    const section=node('details','',safe);section.open=true;node('summary',label,section);
    const list=node('ul','',section);for(const line of rows)node('li',line,list);
   };
   write('1／2．句子逐欄差異、逐庫題庫與單字',recon.lines);
   write('3．Android 待同步與候選差異',recon.pending);
   write('4／5．12/16 的 60 字、TOPIK 與每日必背',topik);
   return safe;
 }
 button.onclick=async()=>{
  if(busy)return;
  result.replaceChildren();
  const who=uid();
  if(!who){status.textContent='找不到已確認的備份擁有者。未開啟任何檔案。';clear(false);return;}
  if(!g.BanaAuditDetails||!g.BanaAuditSignature||!g.BanaAuditTopik?.audit){status.textContent='新版核對程式未完整載入，沒有讀取備份。請重新開啟此頁。';clear(false);return;}
  const files=controls.map(c=>c.file.files?.[0]);
  const passwords=controls.map(c=>c.pass.value);
  if(files.some(f=>!f)||passwords.some(p=>[...p].length<12||p.length>1024)){
   status.textContent='請選好三份檔案，並輸入各自至少 12 字元的備份密碼。';return;
  }
  if(files.reduce((n,f)=>n+f.size,0)>DEFAULT_MAX){
   status.textContent='此核對頁最多同時核對合計 96 MiB；檔案沒有被讀取或截斷。';clear(false);return;
  }
  const turn=++sequence;
  const still=()=>turn===sequence&&uid()===who;
  let named=null,stage='read';const captures={};const checked={};
  busy=true;disabled(true);clear(false);status.textContent='正在這個瀏覽器內試讀三份加密備份…';
  try{
   for(let i=0;i<controls.length;i++){
    const c=controls[i];named=c.title;stage='format';
    if(!still())throw error('owner-changed');
    const envelope=JSON.parse(await files[i].text());
    if(!still())throw error('owner-changed');
    if(envelope?.format!==c.format)throw error('wrong-envelope');
    const codec=c.key==='web'?g.BanaArchive:g.BanaDeviceArchive;
    if(!codec)throw error('missing-codec');
    stage='decrypt';
    const data=await codec.unseal(envelope,passwords[i]);passwords[i]='';
    if(!still()||data.source?.uid!==who)throw error('owner-changed-or-different-file');
    if(data.source.device!==c.device)throw error('wrong-device');
    if(c.key==='web'){
     const wire=codec.validate(data);
     const expected='projects/'+expectedProjectId+'/databases/(default)/documents/b1a4StudyData/'+who;
     if(wire.name!==expected)throw error('wrong-project');
    }
    stage='verify';
    const check=await codec.verifyTemporaryRestore(data);
    if(!still())throw error('owner-changed');
    if(check?.verified!==true)throw error('readback-not-verified');
    captures[c.key]=data;checked[c.key]=true;
   }
   if(!still())throw error('owner-changed');
   stage='count';named=null;
   const aggregate=g.BanaReconciliation.auditCounts({uid:who,cloudArchive:captures.web,windowsArchive:captures.windows,androidArchive:captures.android,checked});
    try{aggregate.shards=await g.BanaReconciliation.localShardReadback(captures.web,who);}
   catch{aggregate.shards=null;}
   if(!still())throw error('owner-changed');
   const recon=g.BanaAuditDetails.check({uid:who,captures});
   let topik;
   try{topik=await g.BanaAuditTopik.audit({uid:who,cloud:recon.cloud,entries:recon.entries,captures,unavailable:recon.unavailable});}catch{}
   if(!Array.isArray(topik)||topik.some(x=>typeof x!=='string'))topik=['60 字／TOPIK 欄位未完成判讀，原件保留，不視為空白或已同步。'];
   if(!still())throw error('owner-changed');
   result.replaceChildren();
   const safe=extra(recon,topik);result.append(safe);
   const captureInfo=node('p','備份時間（台灣）：'+Object.entries(captures).map(([role,a])=>{
    const time=Date.parse(a.source.capturedAt),label=types.find(e=>e[0]===role)?.[1]||'備份';
    return label+' '+(Number.isFinite(time)?new Date(time+28800000).toISOString().slice(0,16).replace('T',' '):'未知');
   }).join('／'),safe);
   const report=node('details','',safe);report.open=true;node('summary','6．分片驗證',report);
   node('p',aggregate.shards?'本機分片 '+aggregate.shards.count+' 筆；最大 '+aggregate.shards.max+' bytes；ID、校驗值、全欄位一致。':'本機分片未通過完整性或大小檢查，未丟棄任何內容。',report);
   node('p','正式 Firestore 未啟用分片：尚未寫入或讀回，不算通過。',report);
   const other=node('details','',safe);node('summary','其他檢查摘要（不在前五項內）',other);
   const grammar=aggregate.lanes.grammar;
   if(grammar)node('p','原始文法筆記：雲端 '+grammar.recordCounts.cloud+'、Windows '+grammar.recordCounts.windows+'、Android '+grammar.recordCounts.android+'。',other);
   node('p','資料有未辨識、任何不一致、只在一端、未確認覆蓋範圍或待同步來源未證明，都不能自動合併。',other);
   const copied=node('button','複製可回傳結果',result);
   copied.type='button';
   const receipt=node('p','',result);receipt.setAttribute('role','status');
   copied.onclick=async()=>{
    if(!still()||!safe.isConnected)return;
    const safeText=[...safe.querySelectorAll('h3,p,summary,li')].map(n=>n.textContent).join('\n');
    try{await navigator.clipboard.writeText(safeText);receipt.textContent='已複製，不含原文、翻譯、筆記內容、路徑、帳號、備份檔或密碼。';}
    catch{receipt.textContent='無法自動複製，請只手動選取上方「可貼回的結果」。';}
   };
   const privateBox=node('details','',result);
   node('summary','只在本機看：逐欄內容與題庫路徑（不會被複製）',privateBox);
   let rendered=false;
   privateBox.ontoggle=()=>{
     if(!privateBox.open||rendered||!still())return;rendered=true;
     for(const r of recon.local){
      const part=node('details','',privateBox);node('summary',r.title,part);
      for(const d of r.cells){
       node('h4',d.label+(d.localField?' · '+d.localField:''),part);
       node('pre','雲端：'+d.cloud+'\n此裝置：'+d.device,part);
      }
     }
   };
   status.textContent='完成一次本機唯讀核對，沒有切換或寫入正式資料。';
  }catch(e){
   result.replaceChildren();
   const code=e.code||e.banaCode;
   if(code==='owner-changed'||code==='owner-changed-or-different-file'||!still())
    status.textContent='備份帳號不符或已切換，沒有顯示任何內容。';
   else if(code==='wrong-project')
    status.textContent='網站備份不屬於此 BANA 專案，未顯示任何核對結果。';
   else if(code==='wrong-device'||code==='wrong-envelope'||stage==='format')
    status.textContent=named+'的類型不符，未顯示任何核對結果。';
   else if(stage==='decrypt')
    status.textContent=named+'未能開啟，請檢查這份檔案與它的密碼。';
   else if(stage==='verify')
    status.textContent=named+'未通過本機復原核對，沒有顯示任何核對結果。';
   else status.textContent='本機核對尚未完成，所有原始檔案與資料都不變。';
  }finally{
   passwords.fill('');
   for(const k of Object.keys(captures))delete captures[k];
   clear(false);busy=false;disabled(false);
  }
 };
 return {onAuthChanged(){++sequence;clear(true);result.replaceChildren();status.textContent='帳號狀態已改變。請重新確認。';}};
}
g.BanaReconciliationReader=Object.freeze({mount});
})(globalThis);


