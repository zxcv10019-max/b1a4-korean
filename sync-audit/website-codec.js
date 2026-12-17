(function(root){
'use strict';
// Recovery codec only. No network, Firebase SDK or production restore method.
const FORMAT='bana-migration-backup-v1', SEALED='bana-migration-encrypted-v1';
const ROUNDS=600000, CEILING=64*1024*1024, enc=new TextEncoder(), dec=new TextDecoder('utf-8',{fatal:true});
const selected=new Set(('b1a4ActivityLog b1a4DailyChallenge b1a4DialogueCategories b1a4Dialogues b1a4Favorites b1a4FlashSeenData b1a4FolderPracticeStats b1a4GraduationData b1a4GrammarCategories b1a4GrammarPoints b1a4LastBackupAt b1a4LastLocalChangeAt b1a4LastSongId b1a4LyricsSongs b1a4MasteryData b1a4NovelChapters b1a4Novels b1a4SentenceEntries b1a4SituationalContent b1a4SituationalProgress b1a4SrsData b1a4VoiceSpeed b1a4WrongBookData b1a4_categories_v1 b1a4_collapsed_categories b1a4_collapsed_dlg_cat b1a4_collapsed_gram_cat b1a4_collapsed_groups b1a4_collapsed_sen_tags b1a4_collapsed_subfolders b1a4_green_study_empty_v3 b1a4_green_study_stats_v3 b1a4_groups_v1 b1a4_last_oo_state b1a4_last_page b1a4_lib_sort_mode b1a4_lib_view_mode b1a4_pinned_shortcut b1a4_subfolders_v1 banaSyncOwner banaSyncRecovery banaFoxProgressOwnerV1 banaTopikTodayOwnerV1 banaTopikPracticeOwnerV1 banaDailyMustLegacyOwnerV1 banaTopikPracticeChecksV1 banaTopikPracticeKeepLocalWordsV1 banaTopikPracticeLocalResetV1 banaForestHeroSlides_v2 bana_alphabet_daily_v1 bana_bookshelf_view_v1 bana_course_p1_plan_v1 bana_daily_word_pocket_v1 bana_fox_word_notebook_v1 bana_fox_workbook_v2 bana_last_browse_path_v1 bana_last_forest_level bana_last_streak_celeb_date bana_oneOnOne_v1 bana_topik_50day_v1 bana_topik_april_17week_v1 bana_topik_biweekly_mistakes_v1 bana_topik_daily_grammar_v1 bana_topik_i_cat_v1 bana_topik_i_group_v1 bana_topik_i_mock_v1 bana_topik_official_annotations_v1 bana_topik_official_mistakes_v1 bana_topik_official_packs_v1 bana_topik_pack_installed_v2 bana_topik_plan_2027_v1 bana_topik_reset_day_undo_v1 bana_topik_weekly_grammar_v1 bana_topik_weekly_past_v1 bana_topik_writing_drafts_v1 bana_weekly_daily150_v1 bana_weekly_dictation_v1 bana_topik_weekly_past_v1:owner').split(' '));
const owners=['banaSyncOwner','banaTopikTodayOwnerV1','banaTopikPracticeOwnerV1','banaDailyMustLegacyOwnerV1','banaFoxProgressOwnerV1','bana_topik_weekly_past_v1:owner'];
const owned=['bana_daily_word_pocket_v1','bana_course_p1_plan_v1','bana_weekly_dictation_v1','bana_weekly_daily150_v1','bana_topik_official_packs_v1','bana_topik_official_annotations_v1','bana_topik_official_mistakes_v1'];
const fail=(code)=>Object.assign(new Error(code),{banaCode:code});
const check=(condition,message,code)=>{if(!condition)throw code?fail(code):Error(message);};
const object=o=>!!o&&Object.getPrototypeOf(o)===Object.prototype;
const uidOK=uid=>typeof uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(uid);
function selectedKey(key,uid){
 return typeof key==='string'&&key.length<1024&&!/(?:openai|credential|token|password|secret|api[-_]?key|firebase)/i.test(key)
  &&(selected.has(key)||owned.some(k=>key===k+':'+uid||key===k+':'+encodeURIComponent(uid))
   ||key==='banaSyncJournal:'+uid||key==='banaFoxPassedWordsV1:'+uid
   ||key==='bana_topik_weekly_past_v1:account:'+encodeURIComponent(uid)
   ||key==='bana_daily_word_pocket_v1:'+encodeURIComponent(uid)+':migrated'
   ||['bana-content-draft-v1:','bana-forest-tips-draft-v1:'].some(prefix=>key.startsWith(prefix)&&key.length>prefix.length)
   ||['banaTopikTodayBackupV1:','banaTopikPriorCloudV1:'].some(p=>key.startsWith(p+uid+':')&&/^\d{4}-\d\d-\d\d$/.test(key.slice((p+uid+':').length)))
   ||/^(?:bana_topik_i_(?:words|grammar)_|bana_scope_|bana-content-draft-v1:|bana-forest-tips-draft-v1:)[a-zA-Z0-9_:-]+$/.test(key));
}
const plans=Object.freeze([
 ['BanaForestSyncVault','snapshots',uid=>key=>key==='before-cloud:'+uid],
 ['bana-topik-private-listening-v1','files',uid=>key=>typeof key==='string'&&key.startsWith('TOPIK-I:'+uid+':')&&/^\d+$/.test(key.slice(('TOPIK-I:'+uid+':').length))],
 ['bana-split-demo-journal-v1','pending',uid=>key=>typeof key==='string'&&key.startsWith(uid+':')]
]);
function b64(bytes){let s='';for(let at=0;at<bytes.length;at+=8192)s+=String.fromCharCode(...bytes.subarray(at,at+8192));return btoa(s);}
function unb64(s){
 check(typeof s==='string'&&s.length<=Math.ceil((CEILING+16)/3)*4
  &&s.length%4===0&&!/[^A-Za-z0-9+/=]/.test(s)&&!s.slice(0,-2).includes('=')
  &&(!s.endsWith('==')||s.length>=4)&&!s.endsWith('==='),'無法辨識編碼。');
 return Uint8Array.from(atob(s),c=>c.charCodeAt(0));
}
function stable(o){
 if(typeof o==='number'&&Object.is(o,-0))return '-0';
 if(o===null||typeof o!=='object')return JSON.stringify(o);
 if(Array.isArray(o))return '['+o.map(stable).join(',')+']';
 return '{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+stable(o[k])).join(',')+'}';
}
async function encodeLocal(value,depth=0){
 check(depth<=80,'備份資料的巢狀層級超過支援範圍。');
 if(value===null)return ['null'];
 if(typeof value==='undefined')return ['undefined'];
 if(typeof value==='boolean'||typeof value==='string')return [typeof value,value];
 if(typeof value==='number')return ['number',Object.is(value,-0)?'-0':String(value)];
 if(typeof value==='bigint')return ['bigint',String(value)];
 if(value instanceof Date)return ['date',value.toISOString()];
 if(value instanceof Blob)return [value instanceof File?'file':'blob',value.type,b64(new Uint8Array(await value.arrayBuffer())),...(value instanceof File?[value.name,value.lastModified]:[])];
 if(value instanceof ArrayBuffer)return ['buffer',b64(new Uint8Array(value))];
 if(ArrayBuffer.isView(value))return ['view',value.constructor.name,b64(new Uint8Array(value.buffer,value.byteOffset,value.byteLength))];
 if(Array.isArray(value))return ['array',await Promise.all(value.map(v=>encodeLocal(v,depth+1)))];
 if(object(value)||Object.getPrototypeOf(value)===null)
  return ['object',await Promise.all(Object.keys(value).sort().map(async key=>[key,await encodeLocal(value[key],depth+1)]))];
 throw Error('本機資料有尚不支援的型別，未製作不完整備份。');
}
function decodeLocal(node,depth=0){
 check(Array.isArray(node)&&depth<=80,'本機還原格式不明。');
 const [type,v,bytes,n,last]=node;
 switch(type){
 case 'null':return null;
 case 'undefined':return undefined;
 case 'boolean':check(typeof v==='boolean','格式有誤。');return v;
 case 'string':check(typeof v==='string','格式有誤。');return v;
 case 'number':check(typeof v==='string'&&/^(?:NaN|[-+]?Infinity|-?(?:\d*\.)?\d+(?:e[+-]?\d+)?)$/i.test(v),'數值格式有誤。');return Number(v);
 case 'bigint':return BigInt(v);
 case 'date':return new Date(v);
 case 'blob':return new Blob([unb64(bytes)],{type:v});
 case 'file':return new File([unb64(bytes)],n,{type:v,lastModified:last});
 case 'buffer':return unb64(v).buffer;
 case 'view':{
  check(/^(?:DataView|(?:Uint|Int)(?:8|16|32)Array|Uint8ClampedArray|(?:Float)(?:32|64)Array|Big(?:Int|Uint)64Array)$/.test(v)&&typeof root[v]==='function','未知的二進位格式。');
  return new root[v](unb64(bytes).buffer);
 }
 case 'array':check(Array.isArray(v),'格式有誤。');return v.map(q=>decodeLocal(q,depth+1));
 case 'object':check(Array.isArray(v),'格式有誤。');return Object.fromEntries(v.map(([k,x])=>{check(typeof k==='string','格式有誤。');return [k,decodeLocal(x,depth+1)];}));
 default:throw Error('未知的備份格式。');
 }
}
function openExisting(idb,name){
 return new Promise((resolve,reject)=>{
  let absent=false;
  let settled=false;
  const request=idb.open(name);
  const timer=setTimeout(()=>finish(fail('LOCAL_DB_TIMEOUT')),10000);
  function finish(error,db){if(settled){db?.close();return;}settled=true;clearTimeout(timer);error?reject(error):resolve(db);}
  request.onupgradeneeded=()=>{absent=true;request.transaction.abort();};
  request.onerror=()=>absent?finish(null,null):finish(fail('LOCAL_DB'));
  request.onblocked=()=>finish(fail('LOCAL_DB_BLOCKED'));
  request.onsuccess=()=>finish(null,request.result);
 });
}
async function readStore(idb,name,store,accept){
 const db=await openExisting(idb,name);
 if(!db)return {database:name,store,status:'not-present',records:[]};
 try{
  check(db.objectStoreNames.contains(store),'', 'LOCAL_DB_SCHEMA');
  const raw=await new Promise((resolve,reject)=>{
   const tx=db.transaction(store,'readonly'),req=tx.objectStore(store).openCursor(),out=[];
   req.onsuccess=()=>{
    const r=req.result;if(!r)return;
    if(accept(r.key))out.push([r.key,r.value]);r.continue();
   };
   tx.oncomplete=()=>resolve(out);tx.onerror=tx.onabort=()=>reject(tx.error);
  });
  const records=[];
  for(const [key,value] of raw){
   if(name==='BanaForestSyncVault'){
    check(value?.uid===key.slice('before-cloud:'.length)&&object(value.raw)&&Object.keys(value.raw).every(k=>selectedKey(k,value.uid)),'', 'LOCAL_VAULT_SCOPE');
   }
   records.push([key,await encodeLocal(value)]);
  }
  return {database:name,store,status:'captured',records};
 }finally{db.close();}
}
const idbOnlyDemo=origin=>/^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(origin);
const listedPlans=origin=>plans.filter(p=>p[0]!=='bana-split-demo-journal-v1'||idbOnlyDemo(origin));
const bucketLabels=Object.freeze({
 bana_topik_official_packs_v1:'TOPIK 官方試題訂正',
 bana_topik_official_annotations_v1:'TOPIK 官方試題註記',
 bana_weekly_daily150_v1:'每週 150 字抽考',
 bana_weekly_dictation_v1:'每週默寫紀錄'
});
const accountBucketKeys=new Set(Object.keys(bucketLabels));
const reasons=Object.freeze({
 malformed:'格式損壞：原文不是有效的 JSON，無法可靠辨識內部紀錄 ID。',
 legacy:'舊版格式：缺少新版的帳號分區；未猜測歸屬或自行轉換。',
 missing:'欄位缺失：本帳號的分區是空值，沒有應有的資料物件。',
 type:'欄位型別不符：本帳號的分區應為物件，但實際不是。',
 unknown:'未識別格式：有帳號分區，但另有不符合新版格式的欄位。'
});
function classifyBucket(key,raw,uid){
 if(!accountBucketKeys.has(key))return {value:raw};
 const requested='account:'+uid;let data;
 try{data=JSON.parse(raw);}catch{return {issue:'malformed',raw,scope:'whole'};}
 if(data===null)return {issue:'missing',raw,scope:'whole'};
 if(!object(data))return {issue:Array.isArray(data)?'legacy':'unknown',raw,scope:'whole'};
 const fields=Object.keys(data), isBucket=k=>k==='guest'||/^account:[A-Za-z0-9_-]{1,128}$/.test(k);
 if(!fields.every(isBucket)){
  if(!fields.some(isBucket))return {issue:'legacy',raw,scope:'whole'};
  // Known foreign/guest buckets are not copied. Keep the complete browser original intact.
  return {issue:'unknown',raw:Object.hasOwn(data,requested)?JSON.stringify(data[requested]):null,scope:'owner-section'};
 }
 if(Object.hasOwn(data,requested)&&!object(data[requested])){
  const issue=data[requested]===null?'missing':'type';
  return fields.length===1?{issue,raw,scope:'whole'}:
   {issue,raw:JSON.stringify(data[requested]),scope:'owner-section'};
 }
 if(!fields.length||fields.length===1&&fields[0]===requested)return {value:raw};
 if(!Object.hasOwn(data,requested))return {value:null};
 return {value:JSON.stringify({[requested]:data[requested]})};
}
function localSnapshot(storage,uid){
 for(const k of owners){
  const seen=storage.getItem(k);
  if(seen!==null&&seen!==''&&seen!==uid)throw fail('LOCAL_OTHER_ACCOUNT');
 }
 const keys=Array.from({length:storage.length},(_,n)=>storage.key(n)).filter(k=>selectedKey(k,uid)).sort();
 const entries=[],isolated=[],rawEntries=[];
 for(const key of keys){
  const raw=storage.getItem(key);
  if(typeof raw!=='string')continue;
  rawEntries.push([key,raw]);
  const part=classifyBucket(key,raw,uid);
  if(part.issue)isolated.push({key,code:part.issue,scope:part.scope,raw:part.raw});
  else if(typeof part.value==='string')entries.push([key,part.value]);
 }
 return {entries,isolated,rawEntries};
}
function inspect(archive){return describe(archive.local?.isolated||[],true);}
function diagnose(uid,storage=root.localStorage){
 check(uidOK(uid),'','ACCOUNT');return describe(localSnapshot(storage,uid).isolated,false);
}
function describe(rows,secured){
 return rows.map(row=>({
  key:row.key,category:bucketLabels[row.key],reason:reasons[row.code],
  action:!secured?'原始內容仍在此瀏覽器。未修寫、未刪除；尚未製作加密備份。':row.scope==='whole'?'原始內容已隔離保存在加密備份，不作為可同步紀錄。':
    row.raw!==null?'已隔離保存可辨識的本帳號分區；完整原值留在原瀏覽器。':
    '無法辨識本帳號分區；完整原值留在原瀏覽器，未匯出其他帳號資料。'
 }));
}
function checkTypedFields(fields,depth=0){
 check(object(fields)&&depth<=20,'無法確認 Firestore 欄位結構。');
 for(const value of Object.values(fields))checkTypedValue(value,depth);
}
function checkTypedValue(value,depth,inArray=false){
 check(object(value)&&Object.keys(value).length===1,'無法確認 Firestore 欄位類型。');
 const [[type,v]]=Object.entries(value);let okay=false;
 switch(type){
 case 'nullValue': okay=v===null||v==='NULL_VALUE';break;
 case 'booleanValue': okay=typeof v==='boolean';break;
 case 'stringValue': okay=typeof v==='string';break;
 case 'integerValue': okay=typeof v==='string'&&/^-?\d{1,19}$/.test(v)&&BigInt(v)>=-(1n<<63n)&&BigInt(v)<(1n<<63n);break;
 case 'doubleValue': okay=typeof v==='number'&&Number.isFinite(v)||['NaN','Infinity','-Infinity'].includes(v);break;
 case 'timestampValue': okay=typeof v==='string'&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}T/.test(v)&&Number.isFinite(Date.parse(v));break;
 case 'bytesValue': okay=typeof v==='string'&&v.length%4===0&&!/[^A-Za-z0-9+/=]/.test(v)&&!v.slice(0,-2).includes('=');break;
 case 'referenceValue': okay=typeof v==='string'&&/^projects\/[^/]+\/databases\/[^/]+\/documents\/.+/.test(v);break;
 case 'geoPointValue': okay=object(v)&&Object.keys(v).every(k=>k==='latitude'||k==='longitude')
  &&Object.values(v).every(x=>typeof x==='number'&&Number.isFinite(x));break;
 case 'mapValue': okay=object(v)&&Object.keys(v).every(k=>k==='fields')&&depth<20;if(okay)checkTypedFields(v.fields??{},depth+1);break;
 case 'arrayValue': okay=!inArray&&object(v)&&Object.keys(v).every(k=>k==='values')&&(v.values===undefined||Array.isArray(v.values))&&depth<20;
  if(okay)for(const item of v.values??[])checkTypedValue(item,depth+1,true);break;
 }
 check(okay,'無法確認 Firestore 欄位類型：'+type);
}
function checkDoc(raw,uid){
 check(typeof raw==='string'&&enc.encode(raw).byteLength<=24*1024*1024,'','CLOUD_RAW_CAP');
 let document;try{document=JSON.parse(raw);}catch{throw fail('CLOUD_JSON');}
 const name=document?.name;
 check(object(document)&&typeof name==='string'&&/^projects\/[a-zA-Z0-9-]+\/databases\/\(default\)\/documents\/b1a4StudyData\//.test(name)&&name.split('/').at(-1)===uid&&name.split('/').length===7&&(document.fields===undefined||object(document.fields)),'', 'CLOUD_DOCUMENT');
 try{checkTypedFields(document.fields??{});}catch{throw fail('CLOUD_FIELDS');}
 return document;
}
async function capture({rawDocumentText,uid,appBuild,device,origin=root.location?.origin,storage=root.localStorage,idb=root.indexedDB,active=()=>true}){
 check(uidOK(uid)&&typeof appBuild==='string'&&appBuild.length<=20&&['web','android-webview','windows-webview'].includes(device)&&typeof origin==='string'&&active(),'', 'ACCOUNT');
 const document=checkDoc(rawDocumentText,uid),snapshot=localSnapshot(storage,uid),stores=[];
 for(const [name,store,scope] of listedPlans(origin)){
  check(active(),'','ACCOUNT');stores.push(await readStore(idb,name,store,scope(uid)));
 }
 check(active(),'','ACCOUNT');
 check(stable(snapshot.rawEntries)===stable(localSnapshot(storage,uid).rawEntries),'','LOCAL_CHANGED');
 return {format:FORMAT,source:{uid,origin,appBuild,device,capturedAt:new Date().toISOString()},
  cloud:{path:'b1a4StudyData/'+uid,document:{name:document.name,...(document.createTime?{createTime:document.createTime}:{}),...(document.updateTime?{updateTime:document.updateTime}:{})},rawDocumentText},
  local:{entries:snapshot.entries,stores,isolated:snapshot.isolated}};
}
function validate(archive){
 const uid=archive?.source?.uid;
 check(archive?.format===FORMAT&&uidOK(uid)&&archive.cloud?.path==='b1a4StudyData/'+uid&&typeof archive.source.origin==='string'&&['web','android-webview','windows-webview'].includes(archive.source.device),'不是可辨識的 BANA 備份。');
 const d=checkDoc(archive.cloud.rawDocumentText,uid);
 for(const k of ['name','createTime','updateTime'])check(d[k]===archive.cloud.document?.[k],'雲端文件資訊不一致。');
 const {entries,stores,isolated=[]}=archive.local||{};
 check(Array.isArray(entries)&&Array.isArray(stores)&&Array.isArray(isolated)&&isolated.length<=accountBucketKeys.size,'缺少本機備份。');
 const local=new Set();
 for(const row of entries){
  check(Array.isArray(row)&&row.length===2&&selectedKey(row[0],uid)&&typeof row[1]==='string'&&classifyBucket(row[0],row[1],uid).value===row[1]&&!local.has(row[0]),'出現未知、重疊或未授權的本機資料。');local.add(row[0]);
 }
 for(const row of isolated){
  check(object(row)&&accountBucketKeys.has(row.key)&&Object.hasOwn(reasons,row.code)&&!local.has(row.key)
    &&(row.scope==='whole'&&typeof row.raw==='string'&&classifyBucket(row.key,row.raw,uid).issue===row.code&&classifyBucket(row.key,row.raw,uid).scope==='whole'
      ||row.scope==='owner-section'&&['unknown','missing','type'].includes(row.code)&&(row.raw===null||typeof row.raw==='string')),'隔離紀錄格式不符。');
  local.add(row.key);
 }
 const expected=listedPlans(archive.source.origin);
 check(stores.length===expected.length,'備份遺漏本機資料庫。');
 for(const [i,[db,store,scope]] of expected.entries()){
  const row=stores[i];
  check(row?.database===db&&row.store===store&&['captured','not-present'].includes(row.status)&&Array.isArray(row.records)&&(row.status!=='not-present'||row.records.length===0),'本機資料庫備份編排不符。');
  const keys=new Set();
  for(const [key,tag] of row.records){check(scope(uid)(key)&&!keys.has(key),'本機資料庫紀錄帳號不符。');keys.add(key);decodeLocal(tag);}
 }
 return d;
}
async function cipher(password,salt){
 check(typeof password==='string'&&[...password].length>=12&&password.length<=1024,'','PASSWORD');
 const base=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:ROUNDS,salt},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function seal(archive,password){
 validate(archive);
 const plain=enc.encode(JSON.stringify(archive));check(plain.length<=CEILING,'','ARCHIVE_CAP');
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await cipher(password,salt);
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(SEALED)},key,plain);
 return {format:SEALED,kdf:'PBKDF2-SHA-256',rounds:ROUNDS,cipher:'AES-256-GCM',salt:b64(salt),iv:b64(iv),ciphertext:b64(new Uint8Array(bytes))};
}
async function unseal(envelope,password){
 check(envelope?.format===SEALED&&envelope.kdf==='PBKDF2-SHA-256'&&envelope.rounds===ROUNDS&&envelope.cipher==='AES-256-GCM','不是可辨識的加密 BANA 備份。');
 const salt=unb64(envelope.salt),iv=unb64(envelope.iv),bytes=unb64(envelope.ciphertext);
 check(salt.length===16&&iv.length===12&&bytes.length>=16&&bytes.length<=CEILING+16,'備份檔長度有誤。');
 const key=await cipher(password,salt);
 const p=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode(SEALED)},key,bytes)
  .catch(()=>{throw fail('DECRYPT');});
 const archive=JSON.parse(dec.decode(p));validate(archive);return archive;
}
async function verifyTemporaryRestore(archive,idb=root.indexedDB){
 const document=validate(archive),name='bana-migration-verify-'+crypto.randomUUID();
 let db;
 try{
  db=await new Promise((resolve,reject)=>{
   const req=idb.open(name,1);
   req.onupgradeneeded=()=>req.result.createObjectStore('scratch');
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  const originals=[['cloud',archive.cloud.rawDocumentText],...archive.local.entries.map(([k,v])=>['key:'+k,v])];
  const isolated=archive.local.isolated||[];
  for(const row of isolated)originals.push(['isolated:'+row.key,row]);
  for(const row of archive.local.stores)for(const [key,tag] of row.records)originals.push(['idb:'+row.database+'/'+row.store+'/'+key,decodeLocal(tag)]);
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('scratch','readwrite'),store=tx.objectStore('scratch');
   for(const [k,v] of originals)store.add(v,k);
   tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error);
  });
  const copied=await new Promise((resolve,reject)=>{
   const tx=db.transaction('scratch','readonly'),store=tx.objectStore('scratch'),res=originals.map(([k])=>store.get(k));
   tx.oncomplete=()=>resolve(res.map(r=>r.result));tx.onerror=tx.onabort=()=>reject(tx.error);
  });
  for(const [i,[,v]] of originals.entries())check(stable(await encodeLocal(v))===stable(await encodeLocal(copied[i])),'暫存還原核對不符。');
  return {verified:true,cloudFields:Object.keys(document.fields||{}).length,localEntries:archive.local.entries.length,idbRecords:originals.length-archive.local.entries.length-isolated.length-1,isolated:inspect(archive)};
 }finally{
  if(db){db.close();await new Promise((resolve,reject)=>{const req=idb.deleteDatabase(name);req.onsuccess=resolve;req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('暫存核對區尚未清除。'));});}
 }
}
root.BanaArchive=Object.freeze({capture,validate,seal,unseal,verifyTemporaryRestore,inspect,diagnose});
})(globalThis);
