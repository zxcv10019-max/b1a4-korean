// BANA_STORY_BULK_MISSING: generate only missing, already assigned groups,
// locally and serially. This path cannot submit grades or enable cloud writes.
let bulkRunning=null;
const batchHasAnswer=(batch,phase)=>!!batch.complete?.[phase]||Object.keys(batch.answered?.[phase]||{}).length>0;
const pairKey=w=>JSON.stringify([String(w?.ko||'').normalize('NFC').trim(),String(w?.zh||'').normalize('NFC').trim()]);
const validAssigned=w=>!!w?.ko&&!!w?.zh&&w.zh!=='中文資料尚未同步'&&/^[가-힣][가-힣\s·-]{0,46}$/u.test(w.ko);
function bulkGroups(rows){
 const groups=[],seen=new Set();
 for(const w of rows){
  if(!validAssigned(w)||seen.has(pairKey(w)))continue;seen.add(pairKey(w));
  let g=groups.find(x=>x.length<6&&!x.some(y=>M.key(y.ko)===M.key(w.ko)));
  if(!g){g=[];groups.push(g);}g.push(w);
 }
 return groups;
}
function bulkAssertLocal(id){
 if(owner()!==id)throw Object.assign(Error('帳號已切換'),{code:'STORY_BULK_ACCOUNT'});
 const ours=[storage(id),reviewStorage(id),historyArchiveKey(id)],prefix=storage(id+'|makeup|');
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith(prefix)&&/^(daily|topik|bubble)\|[0-9]+$/.test(decodeURIComponent(k.slice(prefix.length))))ours.push(k);}
 for(const k of ours){
  const raw=localStorage.getItem(k);if(raw==null)continue;
  try{
   const parsed=JSON.parse(raw);
   if(k===reviewStorage(id)||k===historyArchiveKey(id)){if(!Array.isArray(parsed))throw Error('bad');}
   else if(parsed?.v!==1||!['weeks','batches','answers','reading'].every(k=>parsed[k]&&typeof parsed[k]==='object'&&!Array.isArray(parsed[k])))throw Error('bad');
  }catch{throw Object.assign(Error('本機故事資料未能讀取，已保留原檔'),{code:'STORY_BULK_LOCAL_INVALID'});}
 }
}
function bulkCollect(id,records,d){
 const skipped=[],jobs=[],errors=[],coverage=new Map(),groups=new Set(),counted=new Set();
 const recordKey=(scope,day)=>scope+'|'+day;
 const mark=(scope,day,rows)=>{const k=recordKey(scope,day),set=coverage.get(k)||new Set();for(const w of rows||[])set.add(pairKey(w));coverage.set(k,set);};
 const history=[...historyEntries(id,'daily'),...historyEntries(id,'topik')];
 const histKeys=new Set(history.filter(x=>x.kind==='原始故事'||x.kind==='補做原篇').map(x=>JSON.stringify([x.scope,x.day,x.phase,makeupSignature(x.rows||[])])));
 for(const r of history) mark(r.scope,r.day,r.rows);
 const loadScope=(sid,scopeInfo)=>{
  const state=load(sid),ids=new Map();
  for(const slot of Object.values(state.batches||{}))for(const src of ['daily','topik']){
   if(!Array.isArray(slot?.[src]))continue;
   for(const b of slot[src])if(typeof b?.id==='string')ids.set(b.id,(ids.get(b.id)||0)+1);
  }
  for(const [slotDay,slot] of Object.entries(state.batches||{}))for(const [src,rows] of Object.entries(slot||{})){
   if(!['daily','topik'].includes(src)||!Array.isArray(rows))continue;
   if(scopeInfo&&src!==(scopeInfo.scope==='topik'?'topik':'daily'))continue;
   for(const batch of rows){
    if(!batch||typeof batch!=='object')continue;
    const day=scopeInfo?.day??batch.first,scope=scopeInfo?.scope??src;
    if(!Number.isInteger(day)||day>d||!Array.isArray(batch.targets)||!batch.targets.length)continue;
    mark(scope,day,batch.targets);
    const group=JSON.stringify([sid,batch.id]);
    if(groups.has(group))continue;groups.add(group);
    const info={scope,day,id:sid,batchId:batch.id,rows:batch.targets};
    if(typeof batch.id!=='string'||ids.get(batch.id)!==1||!batch.stories||!batch.complete||!batch.answered||!Number.isInteger(batch.first)){
      errors.push({...info,kind:'original',phase:'D1',key:group+'|conflict',code:'STORY_BULK_GROUP_CONFLICT'});continue;
    }
    const stages=Object.keys(M.offsets),i=stages.findIndex(p=>!batch.complete[p]),phase=stages[i];
    const scheduled=i<0?Infinity:Math.max(batch.first+M.offsets[phase],i?(batch.complete[stages[i-1]]||0)+1:0);
    const phases=new Set(['D1',...(scheduled<=d?[phase]:[])]);
    for(const phase of phases){
     const item={...info,kind:'original',phase,key:group+'|'+phase};
     const oldStory=batch.stories?.[phase]||histKeys.has(JSON.stringify([scope,day,phase,makeupSignature(batch.targets)]));
     if(oldStory){skipped.push(item);counted.add(JSON.stringify([scope,day,phase,makeupSignature(batch.targets)]));continue;}
     if(batchHasAnswer(batch,phase)){errors.push({...item,code:'STORY_ANSWER_WITHOUT_ORIGINAL'});continue;}
     jobs.push(item);
    }
   }
  }
 };
 loadScope(id,null);
 const prefix=storage(id+'|makeup|');
 try{for(let i=0;i<localStorage.length;i++){
  const key=localStorage.key(i);if(!key?.startsWith(prefix))continue;
  const m=/^(daily|topik|bubble)\|([0-9]+)$/.exec(decodeURIComponent(key.slice(prefix.length)));
  if(m)loadScope(makeupId(m[1],Number(m[2])),{scope:m[1],day:Number(m[2])});
 }}catch{}
 for(const r of history){
  const key=JSON.stringify([r.scope,r.day,r.phase||'review',makeupSignature(r.rows||[])]);
  if(counted.has(key))continue;counted.add(key);skipped.push({scope:r.scope,day:r.day,rows:r.rows||[],kind:'saved',key});
 }
 const seen=new Set();
 for(const r of records){
  if(!Number.isInteger(r.day)||r.day>d||!['daily','bubble','topik'].includes(r.scope)||!Array.isArray(r.rows))continue;
  const scope=r.scope,day=r.day;
  if(r.error){errors.push({scope,day,kind:'record',key:recordKey(scope,day)+'|error',code:r.error,rows:[]});continue;}
  const raw=r.rows.map(w=>({ko:String(w?.ko||'').normalize('NFC').trim(),zh:String(w?.zh||'').normalize('NFC').trim()}));
  if(raw.some(w=>!validAssigned(w)))errors.push({scope,day,kind:'record',key:recordKey(scope,day)+'|invalid',code:'STORY_ASSIGNED_WORD_UNAVAILABLE',rows:raw.filter(w=>!validAssigned(w))});
  // Group the full saved row order first so failed groups stay stable after
  // successful groups are excluded on retry.
  const chunks=bulkGroups(raw),signature=recordKey(scope,day)+'|'+makeupSignature(raw);
  if(seen.has(signature))continue;seen.add(signature);
  chunks.forEach((chunk,index)=>{
   const covered=coverage.get(recordKey(scope,day))||new Set();
   const left=chunk.filter(w=>!covered.has(pairKey(w)));
   const item={scope,day,kind:'supplement',index:index+1,rows:left,source:scope==='topik'?'topik':'daily',key:reviewKey(scope,day,left)};
   if(!left.length)return;
   const existing=reviewLoad(id).some(x=>x.key===item.key&&x.story);
   if(existing){skipped.push(item);mark(scope,day,left);return;}
   jobs.push(item);mark(scope,day,left);
  });
 }
 return {jobs,skipped,errors};
}
async function bulkSources(id,d){
 const records=[],errors=[];
 for(const source of ['daily','topik']){
  if(owner()!==id)throw Object.assign(Error('帳號已切換'),{code:'STORY_BULK_ACCOUNT'});
  try{
   const api=source==='daily'?root.banaDailyWords:root.banaCourseP1Topik;
   if(!api?.storyAssignedDays)throw Error('missing-source');
   let timeout;try{
    const rows=await Promise.race([Promise.resolve(api.storyAssignedDays()),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Object.assign(Error('原清單讀取逾時'),{code:'STORY_ASSIGNED_DAYS_TIMEOUT'})),10000);})]);
    records.push(...rows);
   }finally{clearTimeout(timeout);}
  }catch(e){errors.push({scope:source,day:d,kind:'record',key:source+'|source',code:storyCode(e,'STORY_ASSIGNED_DAYS_UNAVAILABLE'),rows:[]});}
 }
 if(root.Bana2027Season?.current?.(d)&&root.Bana2027UI?.ready?.())for(const source of ['daily','topik']){
  const rows=root.Bana2027UI.reviewRows?.(source,d)||[];
  if(rows.length)records.push({day:d,scope:source,source,reviewOnly:true,rows:rows.map(([ko,zh])=>({ko,zh}))});
 }
 return {records,errors};
}
async function bulkGenerateItem(id,item){
 bulkAssertLocal(id);
 if(item.kind==='original'){
  const batch=find(load(item.id),item.batchId);if(!batch)throw Object.assign(Error('原故事組已不存在'),{code:'STORY_BULK_GROUP_MISSING'});
  if(batch.stories?.[item.phase])return {skipped:true};
  if(batchHasAnswer(batch,item.phase))throw Object.assign(Error('已作答但未保存原篇'),{code:'STORY_ANSWER_WITHOUT_ORIGINAL'});
  const story=await ensureStory(item.id,{batch,phase:item.phase},{onlyMissing:true,localOnly:true});
  if(!find(load(item.id),item.batchId)?.stories?.[item.phase])throw Object.assign(Error('故事未儲存'),{code:'STORY_BULK_STORAGE'});
  return {story};
 }
 const existing=reviewLoad(id).find(x=>x.key===item.key&&x.story);
 if(existing)return {skipped:true};
 const attempt=await createReview(id,item,item.rows,{onlyMissing:true,localOnly:true,initial:true});
 if(!reviewLoad(id).some(x=>x.key===item.key&&x.story))throw Object.assign(Error('故事未儲存'),{code:'STORY_BULK_STORAGE'});
 return {story:attempt.story,attempt};
}
function bulkLabel(x){return iso(x.day)+'・'+historyScopeName(x.scope)+(x.kind==='original'?'・'+historyPhaseName(x.phase):x.index?'・第 '+x.index+' 組':'・原清單')+(x.rows?.length?'・'+x.rows.map(w=>w.ko).filter(Boolean).join('、'):'');}
function openBulk(trigger){
 const id=owner(),v={id,source:'daily',trigger,stage:'bulk'};view=v;
 const b=frame('一鍵產生全部故事','只處理目前帳號已保存的每日、TOPIK 與泡泡字表（含補做）。已有故事照常保留；不新增單字、不代作答、不開啟故事同步。');
 const previous=bulkRunning;
 const status=tag('p','正在讀取已保存的原練習日期。','bws-muted');status.setAttribute('role','status');b.append(status);
 const controls=tag('div','','bsf-chips'),result=tag('section','','bsf-questions');b.append(controls,result);
 const showResults=(report)=>{
  if(view!==v)return;
  if(owner()!==id){status.textContent='帳號已切換，已停止；原故事保留。';result.replaceChildren();controls.replaceChildren(button('返回',()=>getDialog().close()));return;}
  status.textContent=(report.stopped?'已停止・':'')+'已產生 '+report.success.length+' 組・已有故事 '+report.skipped.length+' 組・失敗 '+report.errors.length+' 組・尚未處理 '+report.remaining+' 組';
  result.replaceChildren();
  for(const x of report.errors){const row=tag('section','','bsf-paper');row.append(tag('b',bulkLabel(x)),tag('p','錯誤代碼：'+x.code));if(x.message)row.append(tag('small',x.message));result.append(row);}
  for(const x of report.success){const row=tag('section','','bsf-paper');row.append(tag('small',bulkLabel(x),'bws-muted'),tag('b',x.story?.title||'單字故事'));row.append(button('閱讀這組',()=>openStoryHistory(x.scope==='topik'?'topik':'daily',trigger,x.day)));result.append(row);}
 };
 const run=async()=>{
  if(bulkRunning||view!==v||owner()!==id)return;
  let settle;const token={cancel:false,done:new Promise(r=>settle=r)};bulkRunning=token;
  controls.replaceChildren(button('停止（已完成會保留）',()=>{token.cancel=true;}));
  const report={success:[],skipped:[],errors:[],remaining:0};
  try{
   bulkAssertLocal(id);const d=today(),sources=await bulkSources(id,d);if(owner()!==id||token.cancel||view!==v)return;
   bulkAssertLocal(id);
   for(const source of ['daily','topik']){
    const saved=sources.records.some(x=>x.scope===source&&x.day===d&&x.rows?.length&&!x.error&&!x.reviewOnly);
    if(saved&&!token.cancel&&owner()===id)try{prepare(source,d);}catch(e){report.errors.push({scope:source,day:d,kind:'record',rows:[],code:storyCode(e,'STORY_TODAY_GROUP_UNAVAILABLE')});}
   }
   const plan=bulkCollect(id,sources.records,d);report.skipped.push(...plan.skipped);report.errors.push(...sources.errors,...plan.errors);
   report.remaining=plan.jobs.length;showResults(report);
   for(const item of plan.jobs){
    if(token.cancel||view!==v||owner()!==id)break;
    try{const x=await bulkGenerateItem(id,item);if(x.skipped)report.skipped.push(item);else report.success.push({...item,story:x.story});}
    catch(e){report.errors.push({...item,code:storyCode(e,'STORY_BULK_GENERATE'),message:String(e?.message||'').slice(0,180)});}
    report.remaining--;showResults(report);
    await new Promise(r=>setTimeout(r,0));
   }
  }catch(e){report.errors.push({scope:'daily',day:today(),kind:'record',rows:[],code:storyCode(e,'STORY_BULK_LOCAL')});}
  finally{
   if(bulkRunning===token)bulkRunning=null;settle();
   report.stopped=token.cancel||owner()!==id;
   if(view===v){showResults(report);if(owner()!==id)return;controls.replaceChildren(button('再檢查並只補剩餘故事',run,'bws-btn primary'),button('每日歷史故事',()=>openStoryHistory('daily',trigger)),button('TOPIK 歷史故事',()=>openStoryHistory('topik',trigger)));if(!report.stopped&&!report.success.length&&!report.skipped.length&&!report.errors.length)result.append(tag('p','目前沒有已保存的原字表可以產生。沒有重新派字。'));}
  }
 };
 if(previous){previous.cancel=true;status.textContent='正在等上一輪安全結束，已產生的故事會保留。';void previous.done.then(()=>{if(view===v&&owner()===id)void run();});}else void run();
}
