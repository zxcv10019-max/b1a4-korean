/* Executed inside the Fox workbook closure. No write to the workbook session file. */
const foxSyncHash=value=>BanaSyncCore.fingerprint(JSON.stringify(value));
const foxSyncLabel=s=>String(s||'').trim().normalize('NFC');
let foxSyncPrevious=[];
let foxSyncIndex=[];
function makeFoxSyncIndex(){
  const signature=folders.map(f=>[
    f,f.content,f.name,f.languageFolderId,f.foxNotebookId,f.topikPackId,
    f.groupId,f.subfolderId,f.foxSourceBanks,
    groups.find(x=>x.id===f.groupId)?.name,
    subfolders.find(x=>x.id===f.subfolderId)?.name,
    categories.find(x=>x.id===groups.find(g=>g.id===f.groupId)?.categoryId)?.name
  ]);
  if(signature.length===foxSyncPrevious.length&&signature.every((row,i)=>row.every((value,j)=>value===foxSyncPrevious[i][j])))return foxSyncIndex;
  foxSyncPrevious=signature;
  const identities=new Map(), duplicates=new Set();
  for(const f of folders){
    if(!f||f.foxSourceBanks)continue; // several source banks is a view, not a bank identity
    const keys=new Set(parseCards(f.content||'').map(wordKey));
    if(!keys.size)continue;
    const group=groups.find(g=>g.id===f.groupId);
    const sub=subfolders.find(g=>g.id===f.subfolderId&&g.groupId===f.groupId);
    const cat=categories.find(g=>g.id===group?.categoryId);
    const id=f.topikPackId?['pack',String(f.topikPackId)]:
      f.languageFolderId?['bank',String(f.languageFolderId)]:
      ['legacy',foxSyncLabel(cat?.name),foxSyncLabel(group?.name),foxSyncLabel(sub?.name),foxSyncLabel(f.name),foxSyncHash([...keys].sort())];
    const key=JSON.stringify(id);
    if(duplicates.has(key))continue;
    if(identities.has(key)){identities.delete(key);duplicates.add(key);continue;}
    identities.set(key,{bank:f,id,keys,alias:bankKey(f),tags:[bankKey(f),[f.groupId,f.name]].filter(Boolean)});
  }
  foxSyncIndex=[...identities.values()];return foxSyncIndex;
}
function foxSyncWord(uid,bankIdentity,key){
  return foxSyncHash([uid,bankIdentity,key]).slice(7,39);
}
function collectFoxSyncWords(uid){
  const index=makeFoxSyncIndex(),ids=new Set();
  for(const saved of Object.values(data.sessions)){
    const passed=BanaFoxCompletedSync.fromSession(saved);
    if(!passed.length)continue;
    const legacy=String(saved.bankId||'');
    let candidates=[];
    if(legacy.startsWith('scope:')){
      try{
        const tags=new Set(JSON.parse(legacy.slice(6)).map(item=>JSON.stringify(item)));
        candidates=index.filter(row=>row.tags.some(tag=>tags.has(JSON.stringify(tag))));
      }catch{}
    }else if(legacy)candidates=index.filter(row=>row.alias===legacy);
    if(!candidates.length)continue;
    for(const key of passed){
      const owners=candidates.filter(row=>row.keys.has(key));
      // A grouped view cannot prove which bank supplied a duplicate term.
      if(owners.length===1)ids.add(foxSyncWord(uid,owners[0].id,key));
    }
  }
  return [...ids].sort();
}
function foxSyncUsedKeys(folder){
  const sync=window.banaFoxCloudProgress;
  if(!sync?.uid||!sync.have?.size)return [];
  const record=makeFoxSyncIndex().find(row=>row.bank===folder);
  return record?[...record.keys].filter(key=>sync.has(foxSyncWord(sync.uid,record.id,key))):[];
}
window.banaFoxSyncCollect=collectFoxSyncWords;

function foxSyncedGroup(folder,index){
  const sync=window.banaFoxCloudProgress;
  if(!folder||!sync?.uid||!sync.have?.size)return false;
  const group=rowsFrom(folder).slice(index*size,(index+1)*size);
  const identity=new Map(makeFoxSyncIndex().map(row=>[row.bank,row.id]));
  return group.length>0&&group.every(word=>{
    const id=identity.get(word.source||folder);
    return id&&sync.has(foxSyncWord(sync.uid,id,wordKey(word)));
  });
}
function foxRefreshGroupOptions(){
  if(!bank||!cards.length)return;
  const selector=el('foxGroup');
  selector.replaceChildren(...Array.from({length:Math.ceil(cards.length/size)},(_,i)=>{
    const local=data.sessions[bankKey(bank)+':'+i], synced=foxSyncedGroup(bank,i);
    const suffix=local?.phase==='complete'?' · 整組完成':synced?' · 單字已背，可複習':'';
    return new Option('第 '+(i+1)+' 組 · '+(i*size+1)+'–'+Math.min((i+1)*size,cards.length)+suffix,i);
  }));
  selector.value=group;
}
window.addEventListener('bana-fox-sync-render',()=>{
  foxRefreshGroupOptions();updateHome();
});
