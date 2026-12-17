(function(){
/* Synthetic/local staging inventory only. No I/O, decrypting, Firebase, merge writer, or activation evidence. */
'use strict';
function sha256Bytes(bytes){const size=Math.ceil((bytes.length+9)/64)*64,padded=new Uint8Array(size);padded.set(bytes);padded[bytes.length]=128;const view=new DataView(padded.buffer);view.setUint32(size-8,Math.floor(bytes.length/0x20000000));view.setUint32(size-4,(bytes.length*8)>>>0);const k=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2],h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19],w=new Uint32Array(64),rotr=(x,n)=>(x>>>n)|(x<<(32-n));for(let offset=0;offset<size;offset+=64){for(let i=0;i<16;i++)w[i]=view.getUint32(offset+i*4);for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2],a=rotr(x,7)^rotr(x,18)^(x>>>3),b=rotr(y,17)^rotr(y,19)^(y>>>10);w[i]=(w[i-16]+a+w[i-7]+b)>>>0}let[a,b,c,d,e,f,g,j]=h;for(let i=0;i<64;i++){const s1=rotr(e,6)^rotr(e,11)^rotr(e,25),ch=(e&f)^(~e&g),t1=(j+s1+ch+k[i]+w[i])>>>0,s0=rotr(a,2)^rotr(a,13)^rotr(a,22),maj=(a&b)^(a&c)^(b&c),t2=(s0+maj)>>>0;j=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0}const end=[a,b,c,d,e,f,g,j];for(let i=0;i<8;i++)h[i]=(h[i]+end[i])>>>0}return h.map(x=>x.toString(16).padStart(8,'0')).join('')}
const enc=new TextEncoder();
const bytes=s=>enc.encode(s).byteLength;
function concat(a,b){const out=new Uint8Array(a.length+b.length);out.set(a);out.set(b,a.length);return out;}
function fromHex(hex){return Uint8Array.from(hex.match(/../g),x=>parseInt(x,16));}
function hmacSha256(key,text){
 const material=key.length>64?fromHex(sha256Bytes(key)):key;
 const a=new Uint8Array(64).fill(0x36), b=new Uint8Array(64).fill(0x5c);
 for(let n=0;n<material.length;n++){a[n]^=material[n];b[n]^=material[n];}
 return sha256Bytes(concat(b,fromHex(sha256Bytes(concat(a,enc.encode(text))))));
}
const ID=/^[A-Za-z0-9_-]{1,128}$/,HEX=/^[a-f0-9]{64}$/;
const plain=o=>!!o&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const fail=(ok,why)=>{if(!ok)throw Object.assign(new Error(why),{code:why});};
const digest=body=>sha256Bytes(enc.encode(body));
function canonical(v){
 if(v===null||typeof v==='string'||typeof v==='boolean')return JSON.stringify(v);
 if(typeof v==='number'&&Number.isFinite(v))return Object.is(v,-0)?'-0':JSON.stringify(v);
 if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
 fail(plain(v),'unexpected-value-shape');
 return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
}
const lanes={
 folders:['folders','groups','categories','subfolders','collapsedGroups','collapsedCategories','collapsedSubfolders'],
 grammar:['grammarPoints','grammarCategories'],
 'one-on-one':['oneOnOne'],
 materials:['sentenceEntries','dialogues','dialogueCategories','lyricsSongs','novels','novelChapters','voiceSpeed'],
 'study-records':['stats','masteryData','wrongBookData','graduationData','folderPracticeStats','flashSeenData','activityLog','favorites'],
 'topik-current':['_banaTopikTodayWordsV1','_banaTopikPracticeV1','_banaTopikCompactV2'],
 'topik-review':['_banaTopikOfficialReviewV1','_banaTopikOfficialAnnotationsV1'],
 'topik-history':['_banaTopikWordHistoryV1'],
 'topik-course':['_banaCourseP1V1'],
 weekly:['_banaTopikWeeklyOfficialV1','_banaWeeklyDictationV1','_banaWeeklyDaily150V1'],
 'daily-must':['_banaDailyMustProgressV1','_banaDailyMustCheck15V1','_banaDailyMustCheckMissesV1','_banaDailyMustCheck60V1','_banaDailyMustCheck60WrongV1','_banaDailyMustBubbleV1'],
 workbook:['_banaFoxPassedWordsV1']
};
const route=new Map(Object.entries(lanes).flatMap(([l,fields])=>fields.map(f=>[f,l])));
const storage={
 folders:'b1a4_green_study_empty_v3',groups:'b1a4_groups_v1',categories:'b1a4_categories_v1',stats:'b1a4_green_study_stats_v3',
 collapsedGroups:'b1a4_collapsed_groups',collapsedCategories:'b1a4_collapsed_categories',subfolders:'b1a4_subfolders_v1',
 collapsedSubfolders:'b1a4_collapsed_subfolders',masteryData:'b1a4MasteryData',wrongBookData:'b1a4WrongBookData',
 graduationData:'b1a4GraduationData',folderPracticeStats:'b1a4FolderPracticeStats',flashSeenData:'b1a4FlashSeenData',voiceSpeed:'b1a4VoiceSpeed',
 activityLog:'b1a4ActivityLog',lyricsSongs:'b1a4LyricsSongs',favorites:'b1a4Favorites',grammarPoints:'b1a4GrammarPoints',
 grammarCategories:'b1a4GrammarCategories',sentenceEntries:'b1a4SentenceEntries',novels:'b1a4Novels',novelChapters:'b1a4NovelChapters',
 dialogues:'b1a4Dialogues',dialogueCategories:'b1a4DialogueCategories',oneOnOne:'bana_oneOnOne_v1'
};
const identity=Object.freeze({folders:['languageFolderId','foxNotebookId','id','topikPackId'],groups:['id'],categories:['id'],subfolders:['id'],
 grammarPoints:['id'],grammarCategories:['id'],sentenceEntries:['id'],dialogues:['id'],dialogueCategories:['id'],lyricsSongs:['id'],novels:['id'],novelChapters:['id']});
const overlaps=new Set(['masteryData','wrongBookData','graduationData','folderPracticeStats','flashSeenData','oneOnOne','favorites','activityLog',
 'collapsedGroups','collapsedCategories','collapsedSubfolders','stats','voiceSpeed']);
const deviceTypes=new Set(['web','windows-webview','android-webview']);
const cloudFilename=/^projects\/([^/]+)\/databases\/\(default\)\/documents\/b1a4StudyData\/([^/]+)$/;
function getDoc(raw,uid,name){
 fail(typeof raw==='string'&&bytes(raw)<=4*1024*1024,'cloud-raw-invalid');
 const doc=JSON.parse(raw),match=String(doc?.name||'').match(cloudFilename);
 fail(match&&match[2]===uid&&(!name||name===doc.name)&&typeof doc.updateTime==='string'&&plain(doc.fields),'cloud-account-or-shape');
 return doc;
}
function decodeTyped(value,depth=0){
 fail(depth<=20&&plain(value)&&Object.keys(value).length===1,'typed-opaque');
 const [[k,v]]=Object.entries(value);
 switch(k){
 case 'nullValue':fail(v===null,'typed-opaque');return null;
 case 'booleanValue':fail(typeof v==='boolean','typed-opaque');return v;
 case 'stringValue':fail(typeof v==='string','typed-opaque');return v;
 case 'integerValue':{
  fail(typeof v==='string'&&/^-?\d{1,19}$/.test(v),'typed-opaque');
  const n=Number(v);fail(Number.isSafeInteger(n)&&BigInt(n)===BigInt(v),'typed-opaque');return n;
 }
 case 'doubleValue':fail(typeof v==='number'&&Number.isFinite(v),'typed-opaque');return v;
 case 'arrayValue':fail(plain(v)&&(v.values===undefined||Array.isArray(v.values)),'typed-opaque');return (v.values||[]).map(x=>decodeTyped(x,depth+1));
 case 'mapValue':fail(plain(v)&&(v.fields===undefined||plain(v.fields)),'typed-opaque');
  return Object.fromEntries(Object.entries(v.fields||{}).map(([field,x])=>[field,decodeTyped(x,depth+1)]));
 default:throw Object.assign(new Error('typed-opaque'),{code:'typed-opaque'});
 }
}
const stableId=(row,field)=>{
 if(!plain(row))return null;
 for(const key of identity[field]||[]){
  const val=row[key];
  if(typeof val==='string'&&val.trim()&&val===val.trim()&&val.length<=240)return String(val);
 }
 return null;
};
const digestOf=v=>digest(canonical(v));
const same=(a,b)=>a===b;
function inspect(field,value){
 if(!Array.isArray(value))return {view:'opaque',reason:'structure-unverified',records:new Map(),count:null};
 const map=new Map(),dupes=new Set();let unknown=0;
 for(const row of value){
  const id=stableId(row,field);
  if(!id){unknown++;continue;}
  if(map.has(id)){dupes.add(id);continue;}
  map.set(id,digestOf(row));
 }
 for(const id of dupes)map.delete(id);
 return {view:dupes.size||unknown?'identity-hold':'mapped',records:map,count:value.length,unknown,duplicateIds:dupes.size,duplicateRows:value.length-unknown-map.size,hash:digestOf(value)};
}
const noView=()=>({view:'not-observed',records:new Map(),count:null});
const absentCloud=()=>({view:'mapped',records:new Map(),count:0,unknown:0,duplicateIds:0,duplicateRows:0,hash:digestOf([])});
function getCloudView(field,doc){
 if(!Object.hasOwn(doc.fields,field))return absentCloud();
 try{return inspect(field,decodeTyped(doc.fields[field]));}
 catch{return {view:'opaque',reason:'typed-value-not-losslessly-projectable',records:new Map(),count:null,hash:digestOf(doc.fields[field])};}
}
const isoDate=v=>typeof v==='string'&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}T/.test(v);
function inspectDevice(d,original,uid,evidence){
 fail(/^(?:web|windows|android)(?:-[1-9][0-9]*)?$/.test(d?.label||''),'device-label-invalid');
 const a=d.archive;
 const hasCloud=a?.format==='bana-migration-backup-v1';
 fail((hasCloud||a?.format==='bana-device-local-backup-v1')&&a.source?.uid===uid&&deviceTypes.has(a.source.device)&&isoDate(a.source.capturedAt)
  &&/^[A-Za-z0-9._-]{1,24}$/.test(a.source.appBuild||'')&&Array.isArray(a.local?.entries)&&Array.isArray(a.local.stores),'device-archive-mismatch');
 const cloudSeen=hasCloud?getDoc(a.cloud.rawDocumentText,uid,original.name):null;
 if(hasCloud)fail(a.cloud.path==='b1a4StudyData/'+uid&&a.cloud.document?.name===cloudSeen.name&&a.cloud.document.updateTime===cloudSeen.updateTime,'archived-cloud-mismatch');
 else fail(!Object.hasOwn(a,'cloud'),'unexpected-device-cloud-payload');
 const entries=new Map();
 for(const item of a.local.entries){
  fail(Array.isArray(item)&&item.length===2&&typeof item[0]==='string'&&typeof item[1]==='string'&&!entries.has(item[0]),'local-entry-conflict');
  fail(!/(?:openai|credential|password|token|secret|api[-_]?key|firebase)/i.test(item[0]),'unexpected-sensitive-local-key');
  entries.set(...item);
 }
 for(const key of ['banaSyncOwner','banaTopikTodayOwnerV1','banaTopikPracticeOwnerV1','banaDailyMustLegacyOwnerV1','banaFoxProgressOwnerV1','bana_topik_weekly_past_v1:owner']){
  fail(!entries.get(key)||entries.get(key)===uid,'foreign-device-owner');
 }
 let journal=null;try{journal=JSON.parse(entries.get('banaSyncJournal:'+uid)||'null');}catch{}
 const attested=d.baseProof?.kind==='independently-attested-common-base'&&d.baseProof.baseDigest===evidence?.digest;
 return {label:d.label,reopened:d.reopened===true,platform:a.source.device,appBuild:a.source.appBuild,captured:a.source.capturedAt,
  entries,stores:a.local.stores,isolated:a.local.isolated||[],cloudSeen,commonBaseBound:!!attested,
  journal:!entries.has('banaSyncJournal:'+uid)?'not-present':!plain(journal)||typeof journal.pending!=='boolean'?'unreadable':journal.pending?'pending':'no-pending-flag'};
}
function deviceView(field,d){
 if(!d.entries.has(storage[field]))return noView();
 try{return inspect(field,JSON.parse(d.entries.get(storage[field])));}
 catch{return {view:'opaque',reason:'local-value-not-json',records:new Map(),count:null,hash:digest(d.entries.get(storage[field]))};}
}
const controls=k=>k.startsWith('banaSyncJournal:')||/Owner(?:V1)?$|:owner$|:migrated$/.test(k);
function localLane(k){
 if(controls(k))return 'local-control';
 if(/quiz|check|dictation|reset|wrong|seen|pending|scope/i.test(k)){
  if(/^bana_weekly/.test(k))return 'weekly';
  if(/^banaTopik|^bana_topik/.test(k))return 'topik-current';
 }
 if(/^bana_daily_word/.test(k))return 'daily-must';
 if(/^bana_course/.test(k))return 'topik-course';
 if(/^bana_fox/.test(k))return 'workbook';
 if(/^bana_topik_official/.test(k))return 'topik-review';
 if(/^bana_topik_weekly_past/.test(k))return 'weekly';
 if(/^bana_topik|^banaTopik/.test(k))return 'topik-current';
 if(/draft/.test(k))return 'local-drafts';
 return 'legacy-extra';
}
function tally(target,key,n=1){target[key]=(target[key]||0)+n;}
const addView=(view,fp)=>({coverage:view.view,count:view.count??null,identified:view.records.size,missingIdentity:view.unknown??null,
 duplicateIds:view.duplicateIds??null,duplicateRows:view.duplicateRows??null,fingerprint:view.hash?fp('field:'+view.hash):null,
 ...(view.reason?{reason:view.reason}:{})});
function classify(records,base,ctx){
 if(!ctx.allMapped)return 'identity-or-coverage-hold';
 if(!ctx.allReopened)return 'unverified-device-hold';
 if(records.every(r=>same(r,records[0]))){
  if(ctx.commonBaseProven&&!same(records[0],base))return records[0]===null?'manual-delete-hold':'matching-edits-review';
  return 'matched';
 }
 // A device's captured server read and deployed client journal are not causal evidence of its editable baseline.
 if(!ctx.commonBaseProven)return 'baseline-unproven-hold';
 const changed=records.filter(x=>!same(x,base));
 if(base!==null&&changed.includes(null))return 'manual-delete-hold';
 if(new Set(changed).size>1)return 'manual-conflict-hold';
 if(changed.length===1)return 'one-source-change-review';
 return 'matching-edits-review';
}
function shadowDiff(field,d,original){
 if(!d.cloudSeen)return false;
 const prior=d.cloudSeen.fields;
 const saw=Object.hasOwn(prior,field), now=Object.hasOwn(original.fields,field);
 return saw!==now||saw&&digestOf(prior[field])!==digestOf(original.fields[field]);
}
function reconcile({uid,originalRaw,devices,commonBase=null,auditSalt=crypto.getRandomValues(new Uint8Array(32))}){
 fail(typeof uid==='string'&&ID.test(uid)&&Array.isArray(devices)&&devices.length>=2&&auditSalt instanceof Uint8Array&&auditSalt.length>=16,'invalid-inventory-request');
 const original=getDoc(originalRaw,uid), originalHash=digest(originalRaw);
 const fp=s=>hmacSha256(auditSalt,s);
 let evidence=null,baseDoc=null;
 if(commonBase){
  fail(commonBase.kind==='independently-attested-common-base'&&HEX.test(commonBase.digest||'')&&digest(commonBase.rawDocumentText||'')===commonBase.digest,'common-base-integrity-failed');
  baseDoc=getDoc(commonBase.rawDocumentText,uid,original.name);
  fail(Date.parse(baseDoc.updateTime)<=Date.parse(original.updateTime),'common-base-after-cloud');
  evidence=commonBase;
 }
 const ds=devices.map(d=>inspectDevice(d,original,uid,evidence));
 fail(new Set(ds.map(d=>d.label)).size===ds.length,'duplicate-device-label');
 const allReopened=ds.every(d=>d.reopened), allProven=!!baseDoc&&ds.every(d=>d.commonBaseBound);
 const protectedFields=[],auditLanes={};
 const lane=name=>auditLanes[name]??(auditLanes[name]={fields:[],statusCounts:{},localEvidence:[]});
 function holdField(field,kind){
  const fieldLane=lane(route.get(field)||'legacy-extra'), present=Object.hasOwn(original.fields,field), wire=present?canonical(original.fields[field]):null;
  const output={name:route.has(field)?field:'unmapped-cloud-field',fingerprint:fp('field-name:'+field),kind,
   originalCloud:present?{bytes:bytes(wire),fingerprint:fp('wire:'+digest(wire))}:null,
   changedSinceDeviceCapture:ds.filter(d=>shadowDiff(field,d,original)).map(d=>d.label)};
  fieldLane.fields.push(output);tally(fieldLane.statusCounts,kind);
  if(present)protectedFields.push({field,exact:wire});
 }
 for(const field of new Set([...Object.keys(original.fields),...ds.flatMap(d=>Object.keys(d.cloudSeen?.fields||{})),
   ...Object.keys(identity).filter(f=>ds.some(d=>d.entries.has(storage[f])))])){
  if(!Object.hasOwn(identity,field)){
   holdField(field,overlaps.has(field)?'position-or-schema-hold':'opaque-exact-preserve');
   continue;
  }
  const cv=getCloudView(field,original), dv=ds.map(d=>deviceView(field,d)), bv=baseDoc?getCloudView(field,baseDoc):null;
  const baseVerified=allProven&&bv?.view==='mapped';
  const allMapped=cv.view==='mapped'&&dv.every(d=>d.view==='mapped');
  const ids=new Set([...cv.records.keys(),...dv.flatMap(d=>[...d.records.keys()]),...(baseVerified?[...bv.records.keys()]:[])]);
  const counts={},entries=[];
  for(const id of ids){
   const hashes=[cv.records.get(id)??null,...dv.map(d=>d.records.get(id)??null)];
   const status=classify(hashes,bv?.records.get(id)??null,{allMapped,allReopened,commonBaseProven:baseVerified});
   tally(counts,status);
   // No raw record ID, raw content hash, cloud document path or payload leaves this inventory.
   entries.push({id:fp('id:'+field+':'+id),status,versions:hashes.map(x=>x===null?null:fp('record:'+field+':'+x))});
  }
  // Detect an order-only edit too. Row equality does not imply equal folder/notes order.
  const orderReview=allMapped&&dv.some(v=>v.records.size===cv.records.size&&[...v.records].every(([id,h])=>cv.records.get(id)===h)&&v.hash!==cv.hash);
  const observed={sameIdSame:0,sameIdDifferent:0,notInCloudSnapshot:0,cloudOnlyObserved:0,insufficientComparison:0,unkeyedRows:0};
  const pair=[cv,...dv.slice(1)];
  for(const id of ids){
   const hits=pair.map(v=>v.records.get(id)??null), checked=hits.filter(x=>x!==null);
   if(new Set(checked).size>1)observed.sameIdDifferent++;
   else if(checked.length>=2)observed.sameIdSame++;
   if(hits[0]===null&&cv.view==='mapped'&&checked.length)observed.notInCloudSnapshot++;
   else if(hits[0]!==null&&hits[1]===null&&hits[2]===null&&pair.slice(1).every(v=>v.view==='mapped'))observed.cloudOnlyObserved++;
   if(checked.length<2||pair.some(v=>v.view!=='mapped'))observed.insufficientComparison++;
  }
  observed.unkeyedRows=pair.reduce((n,v)=>n+(v.unknown||0)+(v.duplicateRows||0),0);
  const isolated=[cv,...dv].some(v=>v.view!=='mapped'||v.unknown||v.duplicateIds);
  const l=lane(route.get(field));
  const item={name:field,cloudPresent:Object.hasOwn(original.fields,field),cloud:addView(cv,fp),devices:Object.fromEntries(ds.map((d,i)=>[d.label,addView(dv[i],fp)])),unionCount:ids.size,
   counts,entries,observed,fieldHold:isolated?'identity-or-coverage-hold':orderReview?'order-only-review':null,
   changedSinceDeviceCapture:ds.filter(d=>shadowDiff(field,d,original)).map(d=>d.label)};
  l.fields.push(item);
  for(const [k,n] of Object.entries(counts))tally(l.statusCounts,k,n);
  if(item.fieldHold)tally(l.statusCounts,item.fieldHold);
 }
 const knownRemoteKeys=new Set(Object.values(storage));
 for(const d of ds){
  for(const [key,val] of d.entries){
   if(knownRemoteKeys.has(key))continue;
   const target=lane(localLane(key));
   target.localEvidence.push({device:d.label,source:controls(key)?'sync-control':'local-only-entry',key:fp('local-key:'+key),
    bytes:bytes(val),fingerprint:fp('local-value:'+digest(val)),status:'isolated-local-hold'});
   tally(target.statusCounts,'isolated-local-hold');
  }
  fail(Array.isArray(d.isolated),'invalid-isolated-local');
  for(const row of d.isolated){
   fail(typeof row.key==='string'&&typeof row.code==='string'&&['whole','owner-section'].includes(row.scope)&&(typeof row.raw==='string'||row.raw===null),'invalid-isolated-local');
   const target=lane(localLane(row.key));
   target.localEvidence.push({device:d.label,source:'quarantined-local-entry',coverage:row.raw===null?'retained-on-source-not-in-file':row.scope,
    fingerprint:row.raw===null?null:fp('quarantine:'+digest(row.raw)),status:'isolated-local-hold'});
   tally(target.statusCounts,'isolated-local-hold');
  }
  for(const store of d.stores){
   fail(typeof store?.database==='string'&&typeof store.store==='string'&&['captured','not-present'].includes(store.status)
    &&Array.isArray(store.records)&&(store.status!=='not-present'||!store.records.length),'invalid-local-store');
   const target=lane(store.database==='bana-topik-private-listening-v1'?'private-local-listening':'local-recovery');
   target.localEvidence.push({device:d.label,source:'local-store',coverage:store.status,count:store.records.length,
    fingerprint:fp('local-store:'+digestOf(store.records)),status:store.records.length?'isolated-local-hold':'observed-empty'});
   if(store.records.length)tally(target.statusCounts,'isolated-local-hold',store.records.length);
  }
 }
 for(const {field,exact} of protectedFields)fail(canonical(original.fields[field])===exact,'opaque-content-drift');
 fail(digest(originalRaw)===originalHash,'source-bytes-changed');
 return {
  schema:'bana-staging-reconciliation-audit-v1',stagingOnly:true,eligibleForActivation:false,recordIdsChecked:false,
  ownerMatched:true,unknownNativeState:true,commonBase:allProven?'independently-attested-for-all-observed-devices':'not-established',
  sources:{cloud:{fieldCount:Object.keys(original.fields).length,fingerprint:fp('cloud:'+originalHash)},
   devices:ds.map(d=>({label:d.label,platform:d.platform,appBuild:d.appBuild,captured:d.captured,reopened:d.reopened,journal:d.journal,
    originalSeen:!d.cloudSeen?'not-included-in-device-only-file':d.cloudSeen.updateTime===original.updateTime&&digestOf(d.cloudSeen.fields)===digestOf(original.fields)?'matches-audit-read':'cloud-drift-observed'}))},
  exactCloudFieldsPreserved:protectedFields.length,lanes:auditLanes
 };
}

// Public wrapper emits aggregates only. No UID, raw/keyed record ID, version digest, or raw field content.
function auditCounts({uid,cloudArchive,windowsArchive,androidArchive,checked}){
 fail(checked?.web===true&&checked?.windows===true&&checked?.android===true,'backup-readback-unverified');
 fail(cloudArchive?.source?.device==='web'&&windowsArchive?.source?.device==='windows-webview'&&androidArchive?.source?.device==='android-webview','archive-device-mismatch');
 const audit=reconcile({uid,originalRaw:cloudArchive.cloud.rawDocumentText,devices:[
  {label:'web',archive:cloudArchive,reopened:true},
  {label:'windows',archive:windowsArchive,reopened:true},
  {label:'android',archive:androidArchive,reopened:true}
 ]});
 const s=audit.sources;
 return {stagingOnly:true,eligibleForActivation:false,commonBase:'未證實',cloudFieldCount:s.cloud.fieldCount,
  devices:s.devices.map(d=>({role:d.label,platform:d.platform,build:d.appBuild,reopened:d.reopened,journal:d.journal})),
  lanes:Object.fromEntries(Object.entries(audit.lanes).map(([name,p])=>[name,{
   cloudFieldCount:p.fields.filter(r=>r.cloudPresent===true||r.originalCloud).length,
   recordCounts:{cloud:p.fields.reduce((sum,f)=>sum+(f.cloud?.count||0),0),
    ...Object.fromEntries(['web','windows','android'].map(role=>[role,p.fields.reduce((sum,f)=>sum+(f.devices?.[role]?.count||0),0)]))},
   unmeasuredFields:p.fields.filter(f=>!f.devices||Object.values(f.devices).some(v=>v.coverage!=='mapped')).length,
   distinctFields:p.fields.filter(f=>f.observed).map(f=>({knownField:f.name, ...f.observed})),
   holdsAndComparisons:p.statusCounts
  }]))};
}
function daily60Local(a,uid){
 const key='bana_daily_word_pocket_v1:'+uid;
 const raw=a.local.entries.find(entry=>entry[0]===key)?.[1];
 if(!raw)return {state:'未涵蓋帳號進度'};
 try{
  const state=JSON.parse(raw);
  if(!plain(state.days))throw Error();
  const rows=[];
  for(const [day,r] of Object.entries(state.days).sort(([a],[b])=>a.localeCompare(b))){
   if(!/^20\d{2}-\d{2}-\d{2}$/.test(day))continue;
   const out=[];
   for(const [where,variant] of [r,...(Array.isArray(state.dailyMustAlternates?.[day])?state.dailyMustAlternates[day]:[])].entries()){
    const cycle=variant?.check60;if(!cycle)continue;
    const run=cycle.run, ids=run?.ids;
    if(!Array.isArray(cycle.days)||new Set(cycle.days).size!==3||cycle.days.at(-1)!==day||!cycle.days.every(d=>/^20\d{2}-\d{2}-\d{2}$/.test(d)&&d>='2026-12-13')||
       !Array.isArray(ids)||ids.length!==60||new Set(ids).size!==60||!ids.every(w=>typeof w==='string')||!Array.isArray(run.answers)||!Number.isSafeInteger(run.round)||run.round<1){
      out.push({where:where?'備選':'主要',state:'格式待核對'});continue;
    }
    const definitions=new Map();
    for(const row of Array.isArray(cycle.rows)?cycle.rows.slice(0,90):[]){
     if(Array.isArray(row)&&typeof row[0]==='string'&&typeof row[1]==='string'&&row[1].trim()&&!definitions.has(row[0])&&![...definitions.values()].includes(row[1]))definitions.set(row[0],row[1]);
    }
    if(ids.some(x=>!definitions.has(x))){out.push({where:where?'備選':'主要',state:'題目資料不完整'});continue;}
    const answers=new Map();
    for(const row of run.answers){
     if(!Array.isArray(row)||!ids.includes(row[0])||typeof row[1]!=='boolean'||!Number.isSafeInteger(row[2])||row[2]<1||row[2]>Date.now()+300000)continue;
     const pre=answers.get(row[0]);if(!pre||row[2]<pre[2]||row[2]===pre[2]&&!row[1])answers.set(row[0],row);
    }
    const wrong=[...answers.values()].filter(row=>!row[1]).length;
    out.push({where:where?'備選':'主要',state:answers.size<60?'未答完':wrong>5?'超過五錯':'通過',answered:answers.size,wrong,days:cycle.days.join('／')});
   }
   if(out.length)rows.push({day,out});
  }
  return {state:'已讀帳號進度',rows:rows.slice(-7)};
 }catch{return {state:'格式待核對'};}
}
async function localShardReadback(archive,uid,plan=globalThis.BanaShardPlan){
 const source=getDoc(archive.cloud.rawDocumentText,uid).fields;
 const expected=await plan.build(uid,source), mem=new Map();
 for(const d of expected.docs){fail(!mem.has(d.path)&&d.bytes<=270336,'shard-id-or-size');
  mem.set(d.path,structuredClone(d.data));}
 const actual=await plan.verify(expected,async path=>mem.get(path));
 fail(mem.size===expected.docs.length&&plan.canonical(actual)===plan.canonical(source),'shard-readback-differs');
 return {count:mem.size,max:Math.max(...expected.docs.map(d=>d.bytes)),same:true};
}
globalThis.BanaReconciliation=Object.freeze({auditCounts,daily60Local,localShardReadback,readOnly:Object.freeze({canonical,decodeTyped,getDoc,storage,digest})});


})();


