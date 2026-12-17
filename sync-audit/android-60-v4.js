/* Android local archive audit only. No I/O, upload, localStorage, Firebase, or score repair. */
(function(root){
'use strict';
const SLOT='bana_daily_word_pocket_v1', SCHEMA='bana-device-local-backup-v1';
const OWNER_KEYS=['banaDailyMustLegacyOwnerV1','banaSyncOwner','banaTopikTodayOwnerV1'];
const namedObject=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const list=x=>Array.isArray(x)?x:[];
const own=(o,key)=>namedObject(o)&&Object.hasOwn(o,key);
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const stamp=(x,asOf)=>Number.isSafeInteger(x)&&x>0&&x<=asOf+300000;
const taipei=x=>new Date(x+28800000).toISOString().slice(0,10);
const word=x=>typeof x==='string'&&x.length<=30&&/^[가-힣]+(?: [가-힣]+){0,3}$/u.test(x);
const uidTag=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const fail=why=>Object.assign(Error(why),{code:why});
const parse=s=>{try{return typeof s==='string'?JSON.parse(s):null;}catch{return null;}};
const tagMap=t=>Array.isArray(t)&&t[0]==='object'&&Array.isArray(t[1])?new Map(t[1].filter(row=>Array.isArray(row)&&row.length===2&&typeof row[0]==='string')):null;
const tagStr=t=>Array.isArray(t)&&t[0]==='string'&&typeof t[1]==='string'?t[1]:null;

function scan(archive,{day='2026-12-16',expectedUid}={}){
 if(!date(day))throw fail('target-day');
 const source=archive?.source,uid=source?.uid;
 if(archive?.format!==SCHEMA||!uidTag(uid)||expectedUid!==undefined&&expectedUid!==uid||
   source.device!=='android-webview'||source.origin!=='https://appassets.androidplatform.net'||
   !iso(source.capturedAt)||!list(archive?.local?.entries).length&&!Array.isArray(archive?.local?.entries))throw fail('android-source');
 const cap=Date.parse(source.capturedAt), slot=SLOT+':'+encodeURIComponent(uid);
 const entries=new Map();
 for(const pair of archive.local.entries){
  if(!Array.isArray(pair)||typeof pair[0]!=='string'||typeof pair[1]!=='string'||entries.has(pair[0]))throw fail('archive-entries');
  entries.set(...pair);
 }
 if(OWNER_KEYS.some(k=>entries.has(k)&&entries.get(k)!==''&&entries.get(k)!==uid))throw fail('conflicting-owner');
 const result={
  source:{device:source.device,contentVersion:/^[1-9]\d{0,7}$/.test(source.appBuild)?source.appBuild:null,capturedAt:source.capturedAt,
   capturedTaipeiDay:taipei(cap),freshness:'encrypted snapshot at capturedAt; not a live read'},
  targetDay:day, localRecord:{current:[],historic:[],wrongOnly:[]},
  coverage:{scopedSlot:entries.has(slot), legacySlot:entries.has(SLOT)?'present-unattributed':'absent',
   guestNotCaptured:true, vault:'not-captured', invalidDailyPacketCount:0,
   malformed60CandidateCount:0, ignoredLegacy45ForTargetCount:0, latestCurrentAnswerDay:null},
  sync:{daily60:'unknown-from-local-archive',mainJournalPending:null}
 };
 const journal=parse(entries.get('banaSyncJournal:'+uid));
 if(typeof journal?.pending==='boolean')result.sync.mainJournalPending=journal.pending;
 const latest={current:0,historic:0};

 function visitCycle(row,anchor,place,ordinal,live,readAt){
  if(!namedObject(row))return;
  if(anchor===day&&own(row,'check45'))result.coverage.ignoredLegacy45ForTargetCount++;
  if(!own(row,'check60'))return;
  const c=row.check60, r=c?.run;
  const days=[...new Set(list(c?.days).filter(date))].sort();
  const keys=new Set(), meanings=new Set();
  for(const pair of list(c?.rows).slice(0,90)){
   if(!Array.isArray(pair)||!word(pair[0])||typeof pair[1]!=='string'||!pair[1].trim()||keys.has(pair[0])||meanings.has(pair[1]))continue;
   keys.add(pair[0]);meanings.add(pair[1]);
  }
  const ids=[...new Set(list(r?.ids).filter(x=>keys.has(x)))];
  if(!namedObject(c)||days.length!==3||days[0]<'2026-12-13'||days[2]!==anchor||
    !Number.isSafeInteger(r?.round)||r.round<1||ids.length!==60||keys.size<60){
   if(anchor===day||days.includes(day))result.coverage.malformed60CandidateCount++;
   return;
  }
  const idSet=new Set(ids), seen=new Map();
  for(const a of list(r.answers)){
   if(!Array.isArray(a)||!idSet.has(a[0])||typeof a[1]!=='boolean'||!stamp(a[2],readAt))continue;
   const previous=seen.get(a[0]);
   if(!previous||a[2]<previous[2]||a[2]===previous[2]&&!a[1])seen.set(a[0],a);
  }
  const answers=[...seen.values()], times=answers.map(a=>a[2]), last=times.length?Math.max(...times):0;
  latest[live?'current':'historic']=Math.max(latest[live?'current':'historic'],last);
  const answeredOnTarget=times.filter(t=>taipei(t)===day).length;
  if(!days.includes(day)&&!answeredOnTarget)return;
  const incorrect=answers.reduce((sum,a)=>sum+Number(!a[1]),0);
  result.localRecord[live?'current':'historic'].push({
   location:place,index:ordinal,anchorDay:anchor,studyDays:days,round:r.round,total:60,answered:answers.length,incorrect,
   status:answers.length===60?(incorrect<=5?'passed':'retry-required'):answers.length?'partial':'not-started',
   answeredOnTarget,lastAnswerAt:last?new Date(last).toISOString():null,lastAnswerTaipeiDay:last?taipei(last):null,
   historicalCaptureAt:live?null:new Date(readAt).toISOString(),
   matchedBy:{anchorDay:anchor===day,studyDay:days.includes(day),answerDay:answeredOnTarget>0}
  });
 }
 function visitPacket(raw,loc,live,readAt){
  const p=parse(raw);
  if(!namedObject(p?.days)){result.coverage.invalidDailyPacketCount++;return;}
  for(const [anchor,row] of Object.entries(p.days)){
   if(date(anchor))visitCycle(row,anchor,loc+'/primary',0,live,readAt);
  }
  for(const [anchor,variants] of Object.entries(namedObject(p.dailyMustAlternates)?p.dailyMustAlternates:{})){
   if(date(anchor))list(variants).forEach((row,i)=>visitCycle(row,anchor,loc+'/alternate',i+1,live,readAt));
  }
  const grouped=new Map();
  for(const hint of list(p.check60Wrong)){
   if(!Array.isArray(hint)||!word(hint[0]))continue;
   for(const proof of list(hint[2])){
    if(!Array.isArray(proof)||!date(proof[0])||!Number.isSafeInteger(proof[1])||proof[1]<1||!stamp(proof[2],readAt))continue;
    const answerDay=taipei(proof[2]);
    if(proof[0]!==day&&answerDay!==day)continue;
    const key=JSON.stringify([proof[0],proof[1]]), previous=grouped.get(key)||{last:0,words:new Set()};
    previous.last=Math.max(previous.last,proof[2]);previous.words.add(hint[0]);grouped.set(key,previous);
   }
  }
  for(const [key,value] of grouped){
   const [anchorDay,round]=JSON.parse(key);
   result.localRecord.wrongOnly.push({location:loc,anchorDay,round,wrongWordEvidence:value.words.size,
    latestWrongAnswerAt:new Date(value.last).toISOString(),latestWrongTaipeiDay:taipei(value.last),usableAsScore:false});
  }
 }
 if(entries.has(slot))visitPacket(entries.get(slot),'scoped-current',true,cap);
 if(entries.has(SLOT)&&OWNER_KEYS.some(k=>entries.get(k)===uid)){
  result.coverage.legacySlot='matched-owner-historical';
  visitPacket(entries.get(SLOT),'legacy-unscoped',false,cap);
 }

 const vault=list(archive.local.stores).find(db=>db?.database==='BanaForestSyncVault'&&db.store==='snapshots');
 if(vault){
  result.coverage.vault=vault.status==='not-present'?'not-present':'no-owner-daily-copy';
  const tag=tagMap(list(vault.records).find(row=>Array.isArray(row)&&row[0]==='before-cloud:'+uid)?.[1]);
  if(tag&&tagStr(tag.get('uid'))===uid){
   const vaultAt=tagStr(tag.get('at')), raw=tagMap(tag.get('raw'));
   if(raw&&iso(vaultAt)&&stamp(Date.parse(vaultAt),cap)){
    const historicalCap=Date.parse(vaultAt);
    if(raw.has(slot)){
     result.coverage.vault='owner-daily-copy';
     visitPacket(tagStr(raw.get(slot)),'before-cloud-vault',false,historicalCap);
    }
    if(raw.has(SLOT)&&OWNER_KEYS.some(k=>tagStr(raw.get(k))===uid)&&
       !OWNER_KEYS.some(k=>tagStr(raw.get(k))&&tagStr(raw.get(k))!==uid)){
     result.coverage.vault='owner-daily-copy';
     visitPacket(tagStr(raw.get(SLOT)),'before-cloud-vault-legacy',false,historicalCap);
    }
   }
  }
 }
 if(latest.current)result.coverage.latestCurrentAnswerDay=taipei(latest.current);
 return result;
}
root.BanaAndroidDaily60Evidence=Object.freeze({scan});
if(typeof module==='object')module.exports=root.BanaAndroidDaily60Evidence;
})(globalThis);
(function(g){
'use strict';
const sourceNames={'scoped-current/primary':'主要紀錄','scoped-current/alternate':'備選紀錄','legacy-unscoped/primary':'舊版主要紀錄','legacy-unscoped/alternate':'舊版備選紀錄','before-cloud-vault/primary':'本機備援主要紀錄','before-cloud-vault/alternate':'本機備援備選紀錄','before-cloud-vault-legacy/primary':'舊版備援主要紀錄','before-cloud-vault-legacy/alternate':'舊版備援備選紀錄'};
const states={'passed':'通過','retry-required':'答完，錯超過 5 題','partial':'未答完','not-started':'未作答'};
const q=x=>Number.isSafeInteger(x)&&x>=0?x:0;
const day=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)?x:'未觀察到';
function lines(r){
 const list=[];
 for(const [k,title] of [['current','當時現存'],['historic','歷史備援']]){
  const rows=r.localRecord[k]||[];
  if(!rows.length)list.push(title+'：未觀察到對應 12/16 的有效 60 字輪次。');
  for(const o of rows){
   const passOnTarget=o.status==='passed'&&o.lastAnswerTaipeiDay==='2026-12-16';
   list.push(title+' '+(sourceNames[o.location]||'來源待核對')+(o.index?' '+q(o.index):'')+'：題組第三天 '+day(o.anchorDay)+'；第 '+q(o.round)+' 輪；'+q(o.answered)+'/60，錯 '+q(o.incorrect)+'；最後作答 '+day(o.lastAnswerTaipeiDay)+'；'+(states[o.status]||'待核對')+(passOnTarget?'（最後作答落在 12/16）':'')+'。');
  }
 }
 const wrong=(r.localRecord.wrongOnly||[]).length;
 if(wrong)list.push('另有 '+wrong+' 組只有錯字的線索；不能當成得分或交卷。');
 if(r.coverage.malformed60CandidateCount||r.coverage.invalidDailyPacketCount)list.push('另有 '+(q(r.coverage.malformed60CandidateCount)+q(r.coverage.invalidDailyPacketCount))+' 筆格式無法確認，保留原件。');
 const vault={'owner-daily-copy':'含可歸屬的歷史每日資料','no-owner-daily-copy':'未涵蓋帳號每日資料','not-present':'備份當時無此本機備援','not-captured':'此檔未涵蓋該備援'};
 const pending=r.sync.mainJournalPending;
 list.push('一般同步標記：'+(pending===true?'待同步':pending===false?'沒有待同步標記':'未涵蓋')+'。它不能用來證明 60 字已上傳。覆蓋前備援：'+(vault[r.coverage.vault]||'待核對')+'。');
 return list;
}
g.BanaAndroidAudit60=Object.freeze({scan:({archive,uid,focusDay})=>g.BanaAndroidDaily60Evidence.scan(archive,{day:focusDay,expectedUid:uid}),lines});
})(globalThis);
