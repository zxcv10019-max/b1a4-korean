/* Local-only reader: no network, upload, credential entry, sync, persistence, download, or cutover. */
(function(g){
'use strict';
const types=[
 ['web','網站雲端備份','web','bana-migration-encrypted-v1'],
 ['windows','Windows 單機備份','windows-webview','bana-device-local-encrypted-v1'],
 ['android','Android 單機備份','android-webview','bana-device-local-encrypted-v1']
];
const DEFAULT_MAX=96*1024*1024;
const laneNames={'folders':'題庫／資料夾','grammar':'文法','one-on-one':'上課紀錄','materials':'閱讀、句子和對話','study-records':'學習及位置進度','topik-current':'TOPIK 作答','topik-review':'官方歷屆錯題與選項筆記','topik-history':'TOPIK 字彙歷史','topik-course':'TOPIK 課程','weekly':'每週／歷屆','daily-must':'每日必背','workbook':'單字練習本','legacy-extra':'其他舊資料','local-control':'本機同步狀態','local-drafts':'本機草稿','local-recovery':'本機備援','private-local-listening':'本機聽力逐字稿'};
const statuses={'matched':'同一內容','baseline-unproven-hold':'基準未確認，保留差異','identity-or-coverage-hold':'未能對齊身分或部分裝置未觀察到','order-only-review':'順序不同，待確認','unverified-device-hold':'裝置備份未核對','manual-delete-hold':'疑似刪除，保留各版本','manual-conflict-hold':'多邊修改待人工比對','one-source-change-review':'單一修改來源，待人工比對','matching-edits-review':'多邊有相同修改，待核對','position-or-schema-hold':'位置或格式不明，整份保留','opaque-exact-preserve':'維持舊資料原樣、不解讀','isolated-local-hold':'單機或隔離資料，先保留、不合併'};
const error=code=>Object.assign(new Error(code),{code});
function mount(target,{currentUid,expectedProjectId}={}){
 if(typeof currentUid!=='function'||typeof expectedProjectId!=='string'||!/^[A-Za-z0-9-]{1,63}$/.test(expectedProjectId))throw error('host-not-owner-bound');
 const d=target.ownerDocument;
 const node=(tag,text,parent=target)=>{const n=d.createElement(tag);if(text)n.textContent=text;parent.append(n);return n;};
 node('h2','本機核對三份備份');
 node('p','請選取網站、Windows 和 Android 的加密備份，在本機輸入各自的備份密碼。檔案和密碼不上傳，也不會改動任何紀錄。其餘手機／平板不在這三份核對內。');
 const controls=types.map(([key,title,device,format])=>{
  const group=node('fieldset',''),legend=node('legend',title,group);
  const fileLabel=node('label','選取備份檔',group),file=node('input','',fileLabel);
  file.type='file';file.accept=key==='web'?'.bana-backup,application/json':'.bana-device-backup,application/octet-stream,application/json';
  const passLabel=node('label','備份密碼',group),pass=node('input','',passLabel);
  pass.type='password';pass.autocomplete='off';pass.maxLength=1024;pass.minLength=12;
  return {key,title,device,format,file,pass};
 });
 const button=node('button','只在本機讀取並核對');button.type='button';
 const status=node('p','尚未核對。');status.setAttribute('role','status');
 const result=node('section','');result.setAttribute('aria-label','僅顯示計數的核對結果');
 let sequence=0,busy=false;
 const uid=()=>{try{const u=currentUid();return typeof u==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(u)?u:null;}catch{return null;}};
 function clear(clearFiles){for(const entry of controls){entry.pass.value='';if(clearFiles)entry.file.value='';}}
 function disabled(on){for(const c of controls)c.file.disabled=c.pass.disabled=on;button.disabled=on;}
 function show(summary){
  result.replaceChildren();
  node('h3','本機試讀通過，尚未切換',result);
  node('p','這些是可辨識紀錄的數量。少一項不代表刪除；看到 0 也可能是本機檔沒有涵蓋或仍待確認。',result);
  const summaryList=node('ul','',result);
  for(const row of summary.devices){const label=types.find(x=>x[0]===row.role)?.[1]||'備份';
   const pending=row.journal==='pending'?'有待同步標記':row.journal==='no-pending-flag'?'一般筆記未見待同步標記':'沒有可確認的一般同步標記';
   node('li',label+'：已試讀；'+pending+'。',summaryList);
  }
  const overview=node('div','',result);
  for(const [lane,p] of Object.entries(summary.lanes)){
   const section=node('section','',overview);
   node('h4',laneNames[lane]||'其他隔離資料',section);
   if(Object.values(p.recordCounts).some(n=>n>0))
    node('p','已辨識筆數：雲端 '+p.recordCounts.cloud+'、網站 '+p.recordCounts.web+'、Windows '+p.recordCounts.windows+'、Android '+p.recordCounts.android,section);
   if(p.unmeasuredFields)node('p','尚未跨裝置對齊的欄位：'+p.unmeasuredFields,section);
   const per=Array.isArray(p.distinctFields)?p.distinctFields:[];
   if(per.length) {
    const details=node('details','',section);details.open=true;node('summary','逐欄位核對（網站未涵蓋不視為空）',details);
    for(const f of per)node('p',f.knownField+'：同 ID 同內容 '+f.sameIdSame+'；同 ID 不同內容 '+f.sameIdDifferent+'；僅裝置可見 '+f.notInCloudSnapshot+'；僅雲端可見 '+f.cloudOnlyObserved+'；比對證據不足 '+f.insufficientComparison+'；無法辨識／重複 ID 列 '+f.unkeyedRows,details);
   }
   const list=node('ul','',section);
   for(const [key,value] of Object.entries(p.holdsAndComparisons))if(value)node('li',(statuses[key]||'先保留待確認')+'：'+value,list);
  }
  if(summary.shards)node('p','雲端備份本機分片試讀：'+summary.shards.count+' 筆；最大 '+summary.shards.max+' bytes；ID、校驗值與全欄位一致。只在本機記憶體試讀，未寫入或讀回 Firestore 新版。',result);
  for(const [device,receipt] of Object.entries(summary.daily60||{})){
   const label=types.find(x=>x[0]===device)?.[1]||device;
   node('p',label+'｜60 字：'+receipt.state+(receipt.rows?.length?'':'，備份內未能確認通過紀錄。'),result);
   for(const row of receipt.rows||[])for(const out of row.out)
    node('p',row.day+'｜'+out.where+'紀錄：'+out.state+(out.days?'（學習日 '+out.days+'，'+out.answered+'/60 題，錯 '+out.wrong+' 題）':''),result);
  }
  node('p','三份檔案沒有共同編輯基準的證明。核對結果不能拿來直接合併或覆蓋任何資料。',result);
 }
 button.onclick=async()=>{
  if(busy)return;
  result.replaceChildren();
  const who=uid();
  if(!who){status.textContent='找不到已確認的備份擁有者。未開啟任何檔案。';clear(false);return;}
  const files=controls.map(c=>c.file.files?.[0]);
  const passwords=controls.map(c=>c.pass.value);
  if(files.some(f=>!f)||passwords.some(p=>[...p].length<12||p.length>1024)){
   status.textContent='請選好三份檔案，並輸入各自至少 12 字元的備份密碼。';return;
  }
  if(files.reduce((n,f)=>n+f.size,0)>DEFAULT_MAX){
   status.textContent='這個測試版最多同時核對合計 96 MiB；檔案沒有被讀取或截斷。';clear(false);return;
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
   aggregate.daily60=Object.fromEntries(Object.entries(captures).map(([role,archive])=>[role,g.BanaReconciliation.daily60Local(archive,who)]));
   aggregate.shards=await g.BanaReconciliation.localShardReadback(captures.web,who);
   if(!still())throw error('owner-changed');
   show(aggregate);status.textContent='三份備份都已本機試讀，沒有切換或寫入正式資料。';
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

