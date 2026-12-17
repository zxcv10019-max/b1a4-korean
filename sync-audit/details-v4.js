(function(g){
'use strict';
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const present=(x,k)=>Object.hasOwn(x,k);
const expected={folders:239,words:5638};
const sides={cloud:'雲端',web:'網站本機',windows:'Windows',android:'Android'};
const props={kr:'原文',zh:'翻譯',analysis:'解析筆記',teacherNote:'老師筆記',note:'筆記',situationNotes:'情境筆記',supplementaryBlocks:'補充筆記',supplementaryExamples:'補充例句',items:'單字與單字筆記',grammar:'文法筆記',dailyLines:'對照句',title:'標題',tags:'標籤',favorite:'收藏',libraryFolder:'存放位置',linkedFolderIdx:'題庫連結',novelId:'閱讀連結',chapterId:'章節連結',dailyVocabulary:'日常用語單字',situationGroups:'情境組別',contentBlocksVersion:'內容格式',isDailyExpression:'日常用語標記',isSituationExpression:'情境用語標記',situationDisplayMode:'情境顯示方式',situationTableLabels:'情境表欄位'};
const nonempty=x=>typeof x==='string'&&x.trim()!==''&&x.length<512;
const get=(o,k)=>obj(o)&&present(o,k)?o[k]:undefined;
const ids=['languageFolderId','foxNotebookId','id','topikPackId','ooSessionDeckId','ooSyncType'];
const arrayFields=['groups','categories','subfolders','grammarPoints','grammarCategories','sentenceEntries','novels','novelChapters','dialogues','dialogueCategories','lyricsSongs','activityLog'];
const mapFields=['masteryData','wrongBookData','graduationData','folderPracticeStats','flashSeenData','favorites','oneOnOne','stats'];
const optionFields=['collapsedGroups','collapsedCategories','collapsedSubfolders','voiceSpeed'];
function parseCards(t){
 return String(t||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).map(line=>{
  const p=line.includes('\t')?line.split('\t'):line.includes(' - ')?line.split(' - '):line.includes(',')?line.split(','):line.split(/\s{2,}/);
  return {term:(p[0]||'').trim(),definition:p.slice(1).join(' ').trim()};
 }).filter(x=>x.term&&x.definition);
}
function wordDiff(a,b){
 const map=rows=>{const out=new Map();for(const r of rows){if(!out.has(r.term))out.set(r.term,new Map());const m=out.get(r.term);m.set(r.definition,(m.get(r.definition)||0)+1);}return out;};
 const left=map(a),right=map(b),changes=[];
 const pairs=m=>[...m].map(([t,n])=>n===1?t:t+'（×'+n+'）').join('；');
 for(const term of new Set([...left.keys(),...right.keys()])){
  const l=left.get(term),r=right.get(term);
  if(!l||!r){changes.push({label:(l?'只在雲端':'只在 Android')+'｜'+term,cloud:l?pairs(l):'未見',device:r?pairs(r):'未見',change:l?'cloud-only':'android-only'});continue;}
  if(l.size===r.size&&[...l].every(([k,n])=>r.get(k)===n))continue;
  const sameKeys=l.size===r.size&&[...l.keys()].every(k=>r.has(k));
  changes.push({label:(sameKeys?'出現次數不同':'釋義不同')+'｜'+term,cloud:pairs(l),device:pairs(r),change:sameKeys?'counts':'meaning'});
 }
 return changes;
}
const captureMinute=a=>{const t=Date.parse(a?.source?.capturedAt);return Number.isFinite(t)?new Date(t+28800000).toISOString().slice(0,16):'';};
async function check(ctx){
 const {uid,captures,idsFor}=ctx, api=g.BanaReconciliation.readOnly;
 const sources={}, rawFields=api.getDoc(captures.web.cloud.rawDocumentText,uid).fields, unavailable=[];
 for(const [k,v] of Object.entries(rawFields)){
  try{(sources.cloud??=Object.create(null))[k]=api.decodeTyped(v);}catch{unavailable.push(k);}
 }
 sources.cloud??=Object.create(null);
 const entries=Object.fromEntries(Object.entries(captures).map(([role,a])=>[role,new Map(a.local.entries)]));
 const decodeFailures={};
 for(const [role,source] of Object.entries(entries)){
  sources[role]=Object.create(null);decodeFailures[role]=new Set();
  for(const [field,key] of Object.entries(api.storage)){
   if(!source.has(key))continue;
   try{sources[role][field]=JSON.parse(source.get(key));}catch{decodeFailures[role].add(field);}
  }
 }
 const cmp=(a,b)=>a===undefined||b===undefined?a===b:api.canonical(a)===api.canonical(b);
 const tally=(out,k,n=1)=>{out[k]=(out[k]||0)+n;};
 const lines=[], local=[], retention=[];
 const archiveAnchor=captureMinute(captures.web)==='2026-12-17T11:41'&&captureMinute(captures.android)==='2026-12-17T11:21';
 const stable=(prefix,scope,key)=>idsFor.id(prefix,scope,api.canonical(key));
 const retained=(id,field,key,cloud,android)=>{retention.push({id,field,key,cloud:cloud===undefined?{observed:false}:{observed:true,value:cloud},android:android===undefined?{observed:false}:{observed:true,value:android}});};
 const rowFor=(f,where,k)=>Array.isArray(where[f])?(k==='root'?where[f]:where[f].find(x=>x?.id===k)):k==='root'?where[f]:get(where[f],k);

 function readMap(v,key){
  if(!Array.isArray(v))return {map:new Map(),ambiguous:new Set(),unknown:0,covered:false};
  const map=new Map(),ambiguous=new Set();let unknown=0;
  for(const row of v){
   const id=obj(row)?key(row):null;if(!id){unknown++;continue;}
   if(map.has(id))ambiguous.add(id);else map.set(id,row);
  }
  for(const id of ambiguous)map.delete(id);
  return {map,ambiguous,unknown,covered:true};
 }
 const sentence=Object.fromEntries(Object.entries(sources).map(([k,v])=>[k,readMap(v.sentenceEntries,r=>nonempty(r.id)?r.id:null)]));
 const sentenceDifferences=new Map();
 for(const [role,d] of Object.entries(sentence)){
  if(role==='cloud'||!d.covered)continue;
  for(const [id,row] of d.map)if(!cmp(row,sentence.cloud.map.get(id))){
   if(!sentenceDifferences.has(id))sentenceDifferences.set(id,true);
  }
 }
 let sent=0;
 const localText=v=>v===undefined?'（無此欄）':typeof v==='string'?v:JSON.stringify(v,null,2);
 const sentenceRefs=new Map();
 for(const id of sentenceDifferences.keys()){
  const displayLegacy=archiveAnchor&&sentenceDifferences.size===2?'（舊 S'+(sent+1)+'）':'';++sent;
  const ref=await stable('S','sentence',id)+displayLegacy;sentenceRefs.set(id,ref);
  const c=sentence.cloud.map.get(id);
  for(const [role,d] of Object.entries(sentence)){
   if(role==='cloud'||!d.covered||!d.map.has(id))continue;
   const r=d.map.get(id);
   if(!c){lines.push(ref+'｜'+sides[role]+' 有，雲端未對上 ID，原件保留。');continue;}
   const changed=[...new Set([...Object.keys(c),...Object.keys(r)])].filter(k=>!cmp(get(c,k),get(r,k)));
   if(!changed.length)continue;
   const cells=changed.map(k=>({label:props[k]||'其他原始欄位', localField:k,cloud:localText(get(c,k)),device:localText(get(r,k))}));
   const counts={};for(const cell of cells)tally(counts,cell.label);
   lines.push(ref+'｜雲端／'+sides[role]+' 不同：'+Object.entries(counts).map(([k,n])=>k+(n>1?' ×'+n:'')).join('、'));
   local.push({title:ref+'｜雲端／'+sides[role],cells,choice:true,roles:['雲端',sides[role]]});
  }
 }
 const sentenceMissing={};for(const [role,d] of Object.entries(sentence)){
  if(role==='cloud'||!d.covered)continue;
  sentenceMissing[role]=[...sentence.cloud.map.keys()].filter(id=>!d.map.has(id)).length;
 }
 const sentHold=Object.values(sentence).reduce((n,v)=>n+v.unknown+v.ambiguous.size,0);
 const missingEssential=['cloud','windows','android'].some(role=>!sentence[role].covered);
 lines.push('句子狀態：'+(sent||sentHold||missingEssential||sentenceMissing.windows||sentenceMissing.android?'待核對／保留各來源':'雲端與兩端備份可比對的句子一致')+'；無法辨識或重複身分 '+sentHold+'。');
 lines.push('句子核對：'+sent+' 筆有內容差異或僅裝置可見；雲端有、裝置本次未對上：'+Object.entries(sentenceMissing).map(([k,n])=>sides[k]+' '+n).join('、')+'（不視為刪除）。');
 function pathFor(src,row){
  const lookup=(rows,id)=>Array.isArray(rows)?rows.filter(v=>v?.id===id):[];
  const groupId=row.groupId||'',subId=row.subfolderId||'',cats=row.categoryId||'';
  const group=groupId?lookup(src.groups,groupId):[],sub=subId?lookup(src.subfolders,subId):[];
  const inferredGroup=group.length===1?group[0].categoryId||'':'';
  const catId=cats||inferredGroup;
  const cat=catId?lookup(src.categories,catId):[];
  return {key:JSON.stringify([catId,groupId,subId,row.name]),display:[cat[0]?.name,group[0]?.name,sub[0]?.name,row.name].filter(nonempty).join(' › '),
   valid:(!catId||cat.length===1)&&(!groupId||group.length===1)&&(!subId||sub.length===1&&(!sub[0].groupId||sub[0].groupId===groupId))&&nonempty(row.name)};
 }
 const basisForFolder=r=>[r.path.key,...r.aliases.values()];
 function model(src){
  const a=src.folders;
  if(!Array.isArray(a))return {available:false,rows:[],p:new Map(),i:new Map()};
  const p=new Map(),i=new Map(),rows=[];
  const add=(m,k,r)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(r);};
  for(const row of a){
   const valid=obj(row),folder=valid?row:{},path=pathFor(src,folder), aliases=new Map();
   for(const k of ids)if(nonempty(folder[k]))aliases.set(k,k+':'+folder[k]);
   const r={folder,path,aliases,valid:valid&&typeof folder.content==='string',cards:parseCards(folder.content)};
   rows.push(r);
   if(path.valid)add(p,path.key,r);
   for(const k of aliases.values())add(i,k,r);
  }
  return {available:true,rows,p,i,words:rows.reduce((sum,r)=>sum+r.cards.length,0)};
 }
 function find(r,from,to){
  if(!r.valid||!r.path.valid)return {reason:'路徑或內容不明'};
  const strong=new Set();
  for(const key of r.aliases.values()){
   const a=from.i.get(key),b=to.i.get(key);
   if(a?.length===1&&b?.length===1)strong.add(b[0]);
  }
  if(strong.size>1)return {reason:'多個身分互相衝突'};
  const candidates=to.p.get(r.path.key)||[];
  if(strong.size===1){
   const [pick]=strong;
   if(candidates.length===1&&candidates[0]!==pick)return {reason:'身分與路徑指向不同題庫'};
   if(!pick.path.valid||!pick.valid)return {reason:'對端路徑或內容不明'};
   return {pick,kind:'ID'};
  }
  if(candidates.length!==1||from.p.get(r.path.key)?.length!==1)return {reason:candidates.length>1?'同一路徑重名':'無唯一同路徑'};
  const [pick]=candidates;
  if([...r.aliases].some(([k,v])=>pick.aliases.has(k)&&pick.aliases.get(k)!==v))return {reason:'同路徑但 ID 不同'};
  return pick.valid?{pick,kind:'唯一同路徑'}:{reason:'對端路徑或內容不明'};
 }
 const models=Object.fromEntries(Object.entries(sources).map(([k,v])=>[k,model(v)]));
 const central=models.cloud, folderMatches={};let folderSerial=0;
const folderRefs=new Map(), androidPairs=new Map();
 await Promise.all(central.rows.map(async(r,i)=>{
  const unambiguous=[...r.aliases.values()].filter(k=>central.i.get(k)?.length===1).sort();
  const basis=unambiguous.length?['uid',unambiguous[0]]:r.path.valid&&central.p.get(r.path.key)?.length===1?['path',r.path.key]:['ambiguous',r.path.key,api.digest(api.canonical(r.folder)),i];
  const tag=await stable('F','folder',basis);
  folderRefs.set(r,tag+(archiveAnchor&&[0,2].includes(i)?'（舊 F'+(i+1)+'）':''));
 }));
 for(const [role,m] of Object.entries(models)){
  if(!m.available){lines.push('題庫｜'+sides[role]+' 未涵蓋，不能算 0。');continue;}
  lines.push('題庫｜'+sides[role]+'：'+m.rows.length+' 庫／'+m.words+' 字；'+(m.rows.length===expected.folders&&m.words===expected.words?'總數符合 239／5,638':'與 239／5,638 基準不同')+'。');
  if(role==='cloud'||!central.available)continue;
  const statuses={}, related=[], details=[];
  const match=central.rows.map(r=>[r,find(r,central,m)]),inbound=new Map();
  for(const [,x] of match)if(x.pick)inbound.set(x.pick,(inbound.get(x.pick)||0)+1);
  const used=new Set();
  for(const [r,x] of match){
   const q=x.pick;let reason;
   if(!q)reason=x.reason;
   else if(inbound.get(q)!==1)reason='同一裝置題庫對到多筆';
   if(role==='android')androidPairs.set(r,{q,reason});
   if(!reason){
    used.add(q);
    const pathSame=r.path.key===q.path.key&&r.path.display===q.path.display;
    const cardsSame=cmp(r.cards,q.cards),sortCards=cards=>cards.map(api.canonical).sort();
    const reordered=!cardsSame&&cmp(sortCards(r.cards),sortCards(q.cards));
    const remaining=(r,q)=>Object.fromEntries(Object.entries(r).filter(([k])=>!['name','groupId','subfolderId','categoryId','content',...ids].includes(k)));
    const metadataSame=cmp(remaining(r.folder),remaining(q.folder));
    reason=!pathSame?'路徑不同':!cardsSame?(reordered?'單字順序不同':'單字內容不同'):!metadataSame?'單字一致／題庫其他欄位不同':'路徑與單字一致';
    if(!pathSame||!cardsSame||!metadataSame){
      related.push({ref:folderRefs.get(r),reason,localCount:q.cards.length,cloudCount:r.cards.length});
      if(role==='android'){
       const words=wordDiff(r.cards,q.cards);
       const resp=r.folder,resq=q.folder;
       const metaKeys=[...new Set([...Object.keys(resp),...Object.keys(resq)])].filter(k=>k!=='content'&&!cmp(get(resp,k),get(resq,k)));
       const totals={};for(const w of words)tally(totals,w.change);
       if(words.length)lines.push(folderRefs.get(r)+'｜單字逐筆：只在雲端 '+(totals['cloud-only']||0)+'、只在 Android '+(totals['android-only']||0)+'、釋義不同 '+(totals.meaning||0)+'、次數不同 '+(totals.counts||0)+'。');
       local.push({title:folderRefs.get(r)+'｜'+reason,choice:words.some(w=>w.change==='meaning'),roles:['雲端','Android'],cells:[
        {label:'題庫路徑',cloud:r.path.display,device:q.path.display},
        ...words,
        ...metaKeys.map(k=>({label:'題庫設定',localField:k,cloud:localText(get(resp,k)),device:localText(get(resq,k))}))
       ]});
       retained(folderRefs.get(r),'folders',basisForFolder(r),r.folder,q.folder);
      }
    }
   }else related.push({ref:folderRefs.get(r),reason,cloudCount:r.cards.length});
   tally(statuses,reason);
   details.push({ref:folderRefs.get(r),reason,cloud:r.path.display,device:q?.path.display??'未對上',n:r.cards.length,m:q?.cards.length});
  }
  for(const q of m.rows)if(!used.has(q))related.push({ref:'裝置題庫 D'+(++folderSerial),reason:'裝置題庫未能唯一對到雲端',localCount:q.cards.length});
  folderMatches[role]={statuses,related};
  lines.push('逐庫｜雲端／'+sides[role]+'：'+Object.entries(statuses).map(([k,n])=>k+' '+n).join('、')+'；裝置未唯一對上 '+(m.rows.length-used.size)+'。');
  for(const v of related)lines.push(v.ref+'｜'+sides[role]+'：'+v.reason+'（雲端 '+(v.cloudCount??'未對上')+'／裝置 '+(v.localCount??'未對上')+' 字）');
  local.push({title:'逐庫核對｜'+sides[role],cells:details.map(d=>({label:d.ref+'｜'+d.reason,cloud:d.cloud+'（'+d.n+' 字）',device:d.device+(d.m===undefined?'':'（'+d.m+' 字）')}))});
 }
 const folderHold=!central.available||central.rows.length!==239||central.words!==5638||['windows','android'].some(k=>!models[k].available||models[k].rows.length!==239||models[k].words!==5638||folderMatches[k].related.length);
 lines.push('題庫狀態：'+(folderHold?'待核對／保留各來源':'雲端與兩端備份逐庫路徑、單字與其他欄位一致')+'；網站本機沒有該欄位不視為刪除。');
 let j;
 try{j=JSON.parse(entries.android.get('banaSyncJournal:'+uid)||'null');}catch{}
 const generalNames={groups:'分組',categories:'分類',subfolders:'資料夾',grammarPoints:'文法',grammarCategories:'文法分類',sentenceEntries:'句子',novels:'閱讀',novelChapters:'閱讀章節',dialogues:'對話',dialogueCategories:'對話分類',lyricsSongs:'歌詞',activityLog:'學習紀錄',masteryData:'熟悉度',wrongBookData:'錯題',graduationData:'通過進度',folderPracticeStats:'題庫練習',flashSeenData:'單字已讀',favorites:'收藏',oneOnOne:'一對一',stats:'練習統計',folders:'題庫',voiceSpeed:'語速',collapsedGroups:'分組收合',collapsedCategories:'分類收合',collapsedSubfolders:'資料夾收合'};
 let baseMatch=false;
 try{baseMatch=typeof j?.base==='string'&&unavailable.filter(k=>present(g.BanaAuditSignature.defaults,k)).length===0&&g.BanaAuditSignature.signature(sources.cloud)===j.base;}catch{}
 const pending=['Android 一般同步標記：'+(j?.pending===true?'有':j?.pending===false?'未標記':'未涵蓋或無法解析')+'；'+(baseMatch?'備份的雲端內容符合 Android 記下的基準。':'未證明兩份備份有共同編輯基準，以下是候選差異，不宣稱每筆都是待上傳。')];
 const a=sources.android,c=sources.cloud;let serial=0;const pendingRefs=new Map(),journalCandidate=[];
 const pendingEntries=[];
 const addPending=(f,k,note)=>{pendingEntries.push({f,k,note});};
 for(const f of [...arrayFields,...mapFields,...optionFields]){
  if(!present(a,f)){
   if(present(c,f)||decodeFailures.android.has(f))pending.push((generalNames[f]||f)+'：Android 備份沒有可核對的欄位。');
   continue;
  }
  if(unavailable.includes(f)){pending.push((generalNames[f]||f)+'：雲端型別待解讀。');continue;}
  if(cmp(a[f],c[f]))continue;
  if(arrayFields.includes(f)&&Array.isArray(a[f])&&(Array.isArray(c[f])||!present(c,f))){
   const l=readMap(a[f],r=>nonempty(r.id)?r.id:null),r=readMap(c[f]??[],x=>nonempty(x.id)?x.id:null);
   for(const [id,row] of l.map)if(!r.ambiguous.has(id)&&!cmp(row,r.map.get(id)))addPending(f,id,r.map.has(id)?'同 ID 內容不同':'Android 有、雲端備份未見');
   for(const id of r.map.keys())if(!l.map.has(id)&&!l.ambiguous.has(id))addPending(f,id,'Android 未見，不視為刪除');
   if(l.unknown||r.unknown||l.ambiguous.size||r.ambiguous.size)pending.push(generalNames[f]+'：另有無 ID／重複 ID，整份保留。');
   if(!l.unknown&&!r.unknown&&!l.ambiguous.size&&!r.ambiguous.size&&l.map.size===r.map.size&&[...l.map].every(([k,v])=>cmp(v,r.map.get(k))))pending.push(generalNames[f]+'：只有順序不同，整份保留。');
  }else if(mapFields.includes(f)&&obj(a[f])&&(obj(c[f])||!present(c,f))){
   for(const k of new Set([...Object.keys(a[f]),...Object.keys(c[f]||{})]))if(!cmp(get(a[f],k),get(c[f],k)))addPending(f,k,!present(a[f],k)?'Android 未見，不視為刪除':present(c[f]||{},k)?'同鍵內容不同':'Android 有、雲端備份未見');
  }else addPending(f,'root','整個欄位不同，保留兩份');
 }
 for(const {f,k,note} of pendingEntries){
  const ref=(f==='sentenceEntries'&&sentenceRefs.get(k))||await stable('A','android-general',[f,k]);
  journalCandidate.push(ref+'｜'+generalNames[f]+'：'+note);
  retained(ref,f,k,rowFor(f,c,k),rowFor(f,a,k));
 }
 const related=folderMatches.android?.related||[];
 pending.push('題庫候選差異 '+related.length+' 筆，已在上方逐庫列出。');
 pending.push('其餘可定位差異 '+journalCandidate.length+' 筆：',...journalCandidate);
 const quarantined=Array.isArray(captures.android.local.isolated)?captures.android.local.isolated.length:0;
 pending.push('Android 隔離原件 '+quarantined+' 筆（不合併或覆蓋）。');
 pending.push('本次是備份快照，不代替 Android 目前即時狀態。程式不會清除待同步標記。');
 return {lines,pending,local,retention,expectedAndroid:related.length+pendingEntries.length,cloud:sources.cloud,entries,decodeFailures,baseMatch,unavailable,rawFields};
}
g.BanaAuditDetails=Object.freeze({check,parseCards,wordDiff});
})(globalThis);

