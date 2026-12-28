from pathlib import Path
import sys

LIB=Path(__file__).with_name('library.js').read_text()
def replace(s,old,new):
    n=s.count(old)
    assert n==1, (n,old[:160])
    return s.replace(old,new,1)
def patch(s):
    assert 'BANA_STORY_LIBRARY_CLOUD_V1' not in s
    s=replace(s,"async function save(expected,fields){\n  check(); requireOk", """async function save(expected,fields,beforeCommit=null){
  check(); if(beforeCommit)await beforeCommit();check(); requireOk""")
    s=replace(s,"const next=await stage(fields,index.laneRevisions);\n  return driver.transaction(async tx=>{\n   check();const head=await tx.read(pointer);check();", """const next=await stage(fields,index.laneRevisions);
  if(beforeCommit)await beforeCommit();check();
  return driver.transaction(async tx=>{
   if(beforeCommit)await beforeCommit();check();const head=await tx.read(pointer);check();""")
    s=replace(s,"function transaction(work){\n  const run=async()=>{", "function transaction(work,beforeCommit=null){\n  const run=async()=>{")
    s=replace(s,"const saved=await store.save(p.revision,next);check();","const saved=await store.save(p.revision,next,beforeCommit);check();")
    s=replace(s,"const v2Transaction=work=>{if(!v2Uid())return Promise.reject(Error('v2-primary-not-ready'));return v2.transaction(work);};","const v2Transaction=(work,beforeCommit=null)=>{if(!v2Uid())return Promise.reject(Error('v2-primary-not-ready'));return v2.transaction(work,beforeCommit);};")
    s=replace(s,"// Independent versioned field in the same authenticated account document.", """// Separate user-requested story library, using the same verified UID transport.
Object.defineProperty(window,'banaStoryLibraryAccount',{configurable:true,get(){
 return window.BanaStoryLibrary?.transport({uidNow:v2Uid,refFor:refs,transaction:v2Transaction,storage:localStorage,writeAllowed:()=>window.BanaIntegratedStories?.canWriteStoryLibrary?.()});
}});
// Independent versioned field in the same authenticated account document.""")
    s=replace(s,"<script id=\"bana-story-offline-audio-1200\">","<script id=\"bana-story-library-cloud-v1\">\n/* BANA_STORY_LIBRARY_CLOUD_V1 */\n"+LIB+"\n</script>\n<script id=\"bana-story-offline-audio-1200\">")
    s=replace(s,"function write(id,s){if(!isStoryOwner(id))return false;try{localStorage.setItem(storage(id),JSON.stringify(s));return true;}catch{return false;}}",
              "function write(id,s){if(!isStoryOwner(id))return false;try{localStorage.setItem(storage(id),JSON.stringify(s));queueLibrarySync(owner());return true;}catch{return false;}}")
    # Gate explicitly independent of existing main-story progress, default off.
    s=replace(s,"const account=()=>root.banaStoryAccountProgress;", """async function canWriteStoryLibrary(){
 if(!/^https?:$/.test(location.protocol)&&!root.BanaAndroid)return false;
 try{
  const target=new URL('https://zxcv10019-max.github.io/b1a4-korean/bana-story-write.json');
  target.searchParams.set('check',String(Date.now()));
  const res=await fetch(target,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(3000)});
  if(!res.ok)return false;const cfg=await res.json();
  return cfg?.schema===1&&cfg.storyLibraryWrite===true;
 }catch{return false;}
}
const account=()=>root.banaStoryAccountProgress;""")
    s=replace(s,"try{localStorage.setItem(reviewStorage(id),JSON.stringify(rows));return true;}catch{return false;}","try{localStorage.setItem(reviewStorage(id),JSON.stringify(rows));queueLibrarySync(id);return true;}catch{return false;}")
    s=replace(s,"try{localStorage.setItem(historyArchiveKey(uid),JSON.stringify([...all,row]));return true;}catch{return false;}","try{localStorage.setItem(historyArchiveKey(uid),JSON.stringify([...all,row]));queueLibrarySync(uid);return true;}catch{return false;}")
    s=replace(s,"function historyEntries(id,source){","function historyEntries(id,source,{localOnly=false}={}){")
    s=replace(s,"for(const batch of groups){\n    const day=scopeInfo?.day??(Number.isInteger(batch.first)?batch.first:Number(slotDay));",
              "for(const batch of groups){\n    if(batch?.demo)continue;\n    const day=scopeInfo?.day??(Number.isInteger(batch.first)?batch.first:Number(slotDay));")
    s=replace(s,"if(!accepts(r.scope))continue;\n  const group=r.key,number=","if(r.demo||!accepts(r.scope))continue;\n  const group=r.key,number=")

    s=replace(s,"add({scope,day,kind:scopeInfo?'補做原篇':'原始故事',batchId:batch.id,phase,rows:batch.targets||[],story,completed:!!batch.complete?.[phase]||!!answer?.submitted});",
              """const answerReceipts=[];
     if(answer?.submitted===true&&Array.isArray(story.questions)){
      const responses=story.questions.map((q,i)=>answer.responses?.[i]);
      if(responses.every(Number.isInteger))answerReceipts.push({responses,...(Number.isInteger(batch.complete?.[phase])?{completedDay:batch.complete[phase]}:{}),...(answer.practice?{practice:answer.practice}:{}),...(answer.errors?{errors:answer.errors}:{})});
     }
     add({scope,day,kind:scopeInfo?'補做原篇':'原始故事',batchId:batch.id,phase,rows:batch.targets||[],story,completed:!!batch.complete?.[phase]||!!answer?.submitted,answerReceipts});""")
    s=replace(s,"score:Array.isArray(r.answers)&&Array.isArray(r.story?.questions)?r.story.questions.filter((q,i)=>q.answer===r.answers[i]).length:null});",
              "score:Array.isArray(r.answers)&&Array.isArray(r.story?.questions)?r.story.questions.filter((q,i)=>q.answer===r.answers[i]).length:null,answerReceipts:Array.isArray(r.answers)?[{responses:r.answers}]:[]});")
    s=replace(s,"return result.sort((a,b)=>b.day-a.day||a.scope.localeCompare(b.scope)","const all=!localOnly&&libraryOwner(id)&&libraryCache?.id===id?root.BanaStoryLibrary.historyRows(libraryCache.archive,result,source):result;\n return all.sort((a,b)=>b.day-a.day||a.scope.localeCompare(b.scope)")
    # Runtime sync state kept separate from legacy model, never changes original
    # local storages on readback. No local account data from another user.
    s=replace(s,"// BANA_STORY_BULK_MISSING: generate only missing, already assigned groups,","""// Independent cloud library receipts. Never import into the word/progress model.
let libraryCache=null,libraryJob=null,libraryTimer=null,libraryStatus=null;
function libraryOwner(id){
 try{return id&&id!=='device'&&owner()===id&&root.banaStoryLibraryAccount?.active(id);}catch{return false;}
}
function libraryInfo(id){
 if(libraryStatus?.id===id)return libraryStatus.text;
 return '已保留本機故事；等待帳號確認。';
}
function showLibraryStatus(id,text){
 if(owner()!==id)return;
 libraryStatus={id,text};
 if(view?.id===id&&view.stage==='history'){
   const n=getDialog().querySelector('[data-bana-story-library-status]');if(n)n.textContent=text;
 }
}
function queueLibrarySync(id){
 if(!libraryOwner(id))return;
 clearTimeout(libraryTimer);
 libraryTimer=setTimeout(()=>{if(libraryOwner(id)){
  if(bulkRunning||libraryJob?.id===id){queueLibrarySync(id);return;}
  void syncLibrary(id);
 }},1800);
}
async function syncLibrary(id){
 if(!libraryOwner(id)){showLibraryStatus(id,'尚未確認同一帳號；本機故事保留。');return false;}
 if(libraryJob?.id===id)return libraryJob.promise;
 const token={id};libraryJob=token;
 token.promise=(async()=>{
   // Only the active UID's local integrated, makeup, archive and review rows.
   // A broken local source remains local; do not overwrite it with remote data.
   bulkAssertLocal(id);
   const t=root.banaStoryLibraryAccount;
   const rows=[...historyEntries(id,'daily',{localOnly:true}),...historyEntries(id,'topik',{localOnly:true})];
   const result=await t.sync(id,rows);
   if(!libraryOwner(id)||libraryJob!==token)return false;
   libraryCache={id,archive:result.archive};
   const total=Object.keys(result.archive.stories).length,receipts=Object.keys(result.archive.receipts).length;
   const text=result.enabled&&!result.pending
    ?'雲端已核對：'+total+' 篇故事、'+receipts+' 筆作答。'+(result.skipped?'另有 '+result.skipped+' 筆格式未核對，保留本機。':'')
    :'故事雲端停寫・本機保留。已讀回 '+total+' 篇雲端故事。';
   showLibraryStatus(id,text);
   return true;
 })().catch(()=>{
   if(libraryJob===token)showLibraryStatus(id,'故事尚未同步（原本機故事與作答保留）。');
   return false;
 }).finally(()=>{if(libraryJob===token)libraryJob=null;});
 return token.promise;
}
function libraryAccountChanged(){
 const id=owner();
 if(libraryCache?.id!==id||!libraryOwner(id)){
  if(libraryCache&&view?.stage==='history')getDialog().close();libraryCache=null;
 }
 if(libraryStatus?.id!==id)libraryStatus=null;
 if(libraryJob?.id!==id)libraryJob=null;
 queueLibrarySync(id);
}
root.addEventListener('bana-topik-cloud-auth',libraryAccountChanged);
root.addEventListener('online',libraryAccountChanged);
root.addEventListener('focus',libraryAccountChanged);
root.addEventListener('bana-topik-cloud-snapshot',ev=>{
 const id=owner();if(ev?.detail?.uid===id&&ev.detail.ready&&!libraryCache&&!libraryJob)queueLibrarySync(id);
});
// BANA_STORY_BULK_MISSING: generate only missing, already assigned groups,""")
    s=replace(s,"function openStoryHistory(source,trigger,selectedDay=null){\n const id=owner(),v={id,source,trigger,stage:'history'};view=v;\n const b=frame('歷史故事','重讀這台裝置已保存的原篇和每次回訪，不計入新字、不修改作答或掌握度。');",
              """function openStoryHistory(source,trigger,selectedDay=null,afterSync=false){
 const id=owner(),v={id,source,trigger,stage:'history'};view=v;
 const b=frame('歷史故事','重讀原篇和每次回訪，不計入新字、不修改作答或掌握度。');
 const status=tag('p',libraryInfo(id),'bws-muted');status.dataset.banaStoryLibraryStatus='1';status.setAttribute('role','status');
 const sync=async()=>{syncButton.disabled=true;status.textContent='核對同一帳號的故事與作答…';const ok=await syncLibrary(id);if(view===v&&owner()===id){syncButton.disabled=false;openStoryHistory(source,trigger,Number(b.querySelector('select')?.value)||selectedDay,true);}};
 const syncButton=button('同步故事與作答',sync,'bws-btn');b.append(status,syncButton);
 if(!afterSync&&libraryOwner(id))void sync();""")
    s=replace(s,"這台裝置目前沒有保存的故事原文。其他裝置的故事不會自動同步，也不會用新故事冒充原篇。","目前沒有可讀的保存故事。同步後將顯示同一帳號的原篇，不會用新故事冒充。")
    # Both history labels; avoid assigning invented review numbers to remote records.
    s=replace(s,"const origin=row.kind==='回訪故事'?'回訪第 '+row.number+' 篇':row.kind+'・'+historyPhaseName(row.phase)+(row.archived?'・較早版本':'');\n   box.append",
              "const origin=row.kind==='回訪故事'?(row.number?'回訪第 '+row.number+' 篇':'回訪故事'):row.kind+'・'+historyPhaseName(row.phase)+(row.archived?'・較早版本':'');\n   box.append")
    s=replace(s,"historyScopeName(row.scope)+'・'+origin+(row.completed?'・已作答':'')","historyScopeName(row.scope)+'・'+origin+(row.completed?'・已作答':'')+(row.cloudVerified?'・雲端核對':'')")
    s=replace(s,"const origin=row.kind==='回訪故事'?'回訪第 '+row.number+' 篇':row.kind+'・'+historyPhaseName(row.phase)+(row.archived?'・較早版本':'');\n const b=frame",
              "const origin=row.kind==='回訪故事'?(row.number?'回訪第 '+row.number+' 篇':'回訪故事'):row.kind+'・'+historyPhaseName(row.phase)+(row.archived?'・較早版本':'');\n const b=frame")
    s=replace(s,"if(row.score!==null&&Number.isInteger(row.score))b.append(tag('p','原回訪答對 '+row.score+'/'+row.story.questions.length+' 題（保留原分數）'));",
              """if(row.score!==null&&Number.isInteger(row.score))b.append(tag('p','原回訪答對 '+row.score+'/'+row.story.questions.length+' 題（保留原分數）'));
 if(row.answerReceipts?.length){
   const details=tag('details');details.append(tag('summary','已保存的故事作答 '+row.answerReceipts.length+' 筆'));
   for(const receipt of row.answerReceipts){
    const score=row.story.questions.filter((q,i)=>q.answer===receipt.responses[i]).length,part=tag('section','','bsf-paper');
    part.append(tag('b',score+'/'+row.story.questions.length+' 題'+(receipt.completedDay?'・'+iso(receipt.completedDay):'')));
    row.story.questions.forEach((q,i)=>part.append(tag('p',(i+1)+'. '+(q.prompt||'題目')+'・我的答案：'+(q.choices[receipt.responses[i]]||'—')+'・正解：'+q.choices[q.answer])));
    details.append(part);
   }b.append(details);
 }""")
    s=replace(s,"todayGate,canWriteStories,captureReading:","todayGate,canWriteStories,canWriteStoryLibrary,syncLibrary,captureReading:")
    return s

if __name__=='__main__':
    for p in sys.argv[1:]:
        f=Path(p);old=f.read_text();f.write_text(patch(old))
