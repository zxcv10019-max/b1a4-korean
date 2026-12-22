"""Build story batches from the already-locked lanes, not the former shared 25-word budget."""
def patch(html):
 def one(x,y):
  nonlocal html
  assert html.count(x)==1,x
  html=html.replace(x,y,1)
 one("function enqueue(s,{ko,zh,learned=false,day,sentence='',ref=''}){",'''const lockedKey=(ko,zh)=>key(ko)+'｜'+String(zh??'').normalize('NFC').trim();
function registerLocked(s,{day,source,rows,frequency={}}){
 if(!tf(day)||!['daily','topik'].includes(source)||!Array.isArray(rows)||rows.length!==30)return [];
 const slot=s.batches[day]??={};
 const prior=slot[source]||[],prefix=day+':'+source+':locked:';
 const existing=prior.filter(b=>b.id.startsWith(prefix));
 if(existing.length)return existing; // Never reassign a locked story or overwrite an old one.
 const words=[];
 for(const x of rows){
   const v=canonical(x,source),id=v&&lockedKey(v.ko,v.zh);
   if(!v||id.length>248||words.some(w=>w.id===id))
     throw Object.assign(Error('已鎖定單字清單的詞條無法對應'),{code:'STORY_LOCKED_WORD'});
   words.push({...v,id,first:day});
 }
 const sorted=ordered(words,day+':'+source+':locked');
 const core=new Set([...sorted].sort((a,b)=>(+frequency[key(b.ko)]||0)-(+frequency[key(a.ko)]||0)).slice(0,10).map(w=>w.id));
 const groups=Array.from({length:5},()=>[]);
 for(const w of sorted){
   const eligible=groups.filter(g=>g.length<6&&!g.some(x=>key(x.ko)===key(w.ko)));
   if(!eligible.length)throw Object.assign(Error('同拼法不同義字無法分到不同故事'),{code:'STORY_LOCKED_DUPLICATE_FORM'});
   eligible.sort((a,b)=>a.length-b.length)[0].push({...w,track:core.has(w.id)?'core':'recognition'});
 }
 if(groups.some(g=>g.length!==6))throw Object.assign(Error('故事分組不足六字'),{code:'STORY_LOCKED_GROUP'});
 const added=groups.map((targets,i)=>({id:prefix+i,targets,first:day,source,stories:{},complete:{},answered:{}}));
 slot[source]=[...prior,...added];return added;
}
function enqueue(s,{ko,zh,learned=false,day,sentence='',ref=''}){''')
 one("reviewBatch,due,assessment,offsets,limits});","reviewBatch,due,assessment,offsets,limits,registerLocked,lockedKey});")
 one("||root.BANAStoryModel.key(w.ko)!==w.id)return null;","||![root.BANAStoryModel.key(w.ko),root.BANAStoryModel.lockedKey(w.ko,w.zh)].includes(w.id))return null;")
 one(""" if(activeLesson(d)){
  const rows=getRows(source,d);""",""" if(activeLesson(d)&&iso(d)==='2026-12-22'){
  const rows=getRows(source,d);
  if(rows.length===30&&(source==='daily'||root.banaTopikCrossReady?.(iso(d)))) {
    M.registerLocked(s,{day:d,source,rows,frequency:root.banaCourseP1Topik?.storyFrequency?.()});
    if(!write(id,s))throw Object.assign(Error('無法保存在本機'),{code:'STORY_LOCAL_STORAGE'});
  } else if(!M.due(s,d,source).length) {
    throw Object.assign(Error('這一軌的正式 30 字尚未讀回'),{code:'STORY_LOCKED_DECK_PENDING'});
  }
 }else if(activeLesson(d)){
  const rows=getRows(source,d);""")
 one("""frame('無法開啟這組故事','既有單字練習不受影響。錯誤代碼：'+storyCode(e,'STORY_LOCAL_OPEN'));""","""frame('無法開啟這組故事',(e?.code==='STORY_LOCKED_DECK_PENDING'?'這一軌的正式 30 字尚未讀回，未換成示範字表。':'既有單字練習不受影響。')+' 錯誤代碼：'+storyCode(e,'STORY_LOCAL_OPEN'));""")
 return html
