
// BANA_HISTORICAL_MAKEUP_1241: selected 2026 date only; no assignments or word progress writes.
const historicalDate1241=d=>Number.isInteger(d)&&d<today()&&d<Date.UTC(2027,0,1)/86400000;
function historicalOwner1241(id){
 try{
  const uid=root.banaDailyMustCloud?.uid?.();
  if(owner()!==id)return false;
  if(id==='device')return !uid&&!localStorage.getItem('banaSyncOwner');
  return uid===id&&localStorage.getItem('banaSyncOwner')===id&&['banaDailyMustLegacyOwnerV1','banaTopikTodayOwnerV1','banaTopikPracticeOwnerV1'].every(k=>!localStorage.getItem(k)||localStorage.getItem(k)===id);
 }catch{return false;}
}
const historicalClean1241=rows=>Array.isArray(rows)?rows.map(w=>({ko:String(w?.ko||'').normalize('NFC').trim(),zh:String(w?.zh||'').normalize('NFC').trim()})):[];
const historicalKey1241=(w,scope)=>{
 const c=scope==='daily'||scope==='bubble'?reviewCanonical(w):{term:displayKo(w),definition:w.zh};
 return JSON.stringify([c.term,c.definition]);
};
function historicalResolve1241(records,source,d){
 const allowed=source==='daily'?['daily','bubble']:['topik'],accepted=[],conflicts=[],exact=records.filter(r=>r?.source===source&&r.day===d&&allowed.includes(r.scope));
 for(const scope of allowed){
  const variants=new Map(),incomplete=[],unavailable=[],found=exact.filter(r=>r.scope===scope);
  let bad=false;
  for(const r of found){
   if(r.error){if(/(?:RECEIPT_MISSING|RECEIPT_UNAVAILABLE|ACCOUNT_PENDING)$/.test(r.error))unavailable.push(r.error);else bad=true;continue;}
   const words=historicalClean1241(r.rows);
   if(!words.length)continue;
   if(words.some(w=>!validAssigned(w))){incomplete.push(words);continue;}
   // Only explicit source spelling corrections may equate old/new variants.
   // Preserve exact stored historical rows and order, never merge a second deck.
   const key=JSON.stringify(words.map(w=>historicalKey1241(w,scope)));
   if(!variants.has(key))variants.set(key,{scope,source,day:d,rows:words});
  }
  const one=variants.size===1?variants.values().next().value:null;
  // Missing local meanings are not an alternative deck if the verified archive
  // already gives the identical ordered Korean list; never fill from today's pool.
  if(incomplete.length&&(!one||incomplete.some(rows=>rows.length!==one.rows.length||rows.some((w,i)=>w.ko!==one.rows[i].ko||w.zh&&w.zh!=='中文資料尚未同步'&&historicalKey1241(w,scope)!==historicalKey1241(one.rows[i],scope)))))bad=true;
  if(bad||variants.size>1){conflicts.push(scope);continue;}
  if(one)accepted.push(one);else if(unavailable.length)conflicts.push(scope);
 }
 return {accepted,conflicts};
}
async function historicalRead1241(id,source,d){
 if(!historicalOwner1241(id)||!historicalDate1241(d)||!['daily','topik'].includes(source))throw Object.assign(Error('歷史帳號或日期不符'),{code:'STORY_HISTORICAL_OWNER'});
 const records=[],warnings=[];const withTimeout=async(fn,code)=>{let timer;try{return await Promise.race([Promise.resolve().then(fn),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(code)),10000);})]);}finally{clearTimeout(timer);}};
 const archive=root.banaWordArchiveAccount1238;
 if(id!=='device'&&archive?.active(id))try{
  const rows=await withTimeout(()=>archive.readDay(id,d,source),'WORD_ARCHIVE_TIMEOUT');
  if(Array.isArray(rows))records.push(...rows);
 }catch{warnings.push('STORY_HISTORICAL_ARCHIVE_READ');}
 if(!historicalOwner1241(id))throw Error('STORY_HISTORICAL_OWNER');
 try{
  const api=source==='daily'?root.banaDailyWords:root.banaCourseP1Topik;
  if(!api?.storyAssignedDays)throw Error('missing-source');
  const rows=await withTimeout(()=>api.storyAssignedDays(source==='daily'?iso(d):undefined),'STORY_ASSIGNED_DAYS_TIMEOUT');
  if(Array.isArray(rows))records.push(...rows);
 }catch{warnings.push('STORY_HISTORICAL_DATE_READ');}
 if(!historicalOwner1241(id))throw Error('STORY_HISTORICAL_OWNER');
 return {...historicalResolve1241(records,source,d),warnings};
}
function historicalPlan1241(id,source,d,data){
 const scopes=source==='daily'?['daily','bubble']:['topik'],valid=x=>x.day===d&&scopes.includes(x.scope)&&!data.conflicts.includes(x.scope);
 const plan=bulkCollect(id,data.accepted,d),history=historyEntries(id,source).filter(x=>x.day===d&&scopes.includes(x.scope)&&x.story&&!String(x.story.title||'').startsWith('短考・'));
 const covered=new Map(scopes.map(s=>[s,new Set()]));
 const mark=(s,rows)=>{const set=covered.get(s);if(set)for(const w of rows||[]){const a=historicalClean1241([w])[0];if(validAssigned(a))set.add(historicalKey1241(a,s));}};
 for(const h of history)mark(h.scope,h.rows);
 const errors=plan.errors.filter(valid),jobs=[];
 for(const err of errors)mark(err.scope,err.rows);
 // Existing original group: generate missing reading only, never replace an answer.
 for(const j of plan.jobs.filter(x=>valid(x)&&x.kind==='original')){
  const rows=historicalClean1241(j.rows);
  if(rows.length<1||rows.length>6||rows.some(w=>!validAssigned(w))){errors.push({...j,code:'STORY_HISTORICAL_GROUP_INVALID'});continue;}
  if(rows.every(w=>covered.get(j.scope).has(historicalKey1241(w,j.scope))))continue;
  jobs.push({...j,kind:'supplement',originalBatchId:j.batchId,rows,source,key:reviewKey(j.scope,d,rows),episode:jobs.length+1,previous:null});mark(j.scope,rows);
 }
 // Build from exact saved date order; only the uncovered part of each original group.
 for(const r of data.accepted){
  for(const [i,g] of bulkGroups(r.rows).entries()){
   const rows=g.filter(w=>!covered.get(r.scope).has(historicalKey1241(w,r.scope)));
   if(!rows.length)continue;
   jobs.push({kind:'supplement',scope:r.scope,day:d,source,index:i+1,episode:i+1,rows,key:reviewKey(r.scope,d,rows),previous:null});mark(r.scope,rows);
  }
 }
 return {jobs,errors,history,conflicts:data.conflicts,warnings:data.warnings};
}
async function historicalLaunch1241(v,item){
 if(view!==v||v.generating||!historicalOwner1241(v.id)||item.day!==v.calendarDay)return;
 v.generating=true;v.historicalMakeup1241=true;v.record=item;v.rows=item.rows;
 frame('正在補產這組故事','只使用 '+iso(item.day)+' 保存的 '+item.rows.length+' 字；原分數與今日清單不變。');
 try{
  bulkAssertLocal(v.id);
  const existing=reviewLoad(v.id).find(x=>x.key===item.key&&x.story);
  let attempt=existing;
  if(!attempt){
   try{attempt=await createIdolReview1231(v.id,item,item.episode||1,{historicalMakeup:true});}
   catch(first){
    if(!historicalOwner1241(v.id))throw first;
    // If no verified idol scene, accept a checked natural scene rather than force a template.
    attempt=await createReview(v.id,item,item.rows,{initial:true,onlyMissing:true,historicalMakeup:true});
   }
  }
  if(view!==v||!historicalOwner1241(v.id))return;
  v.attempt=attempt;v.reviewStage='study';v.responses={};delete v.contextPractice1240;drawReview(v);
 }catch(e){
  if(view===v&&historicalOwner1241(v.id)){
   const b=frame(iso(item.day)+'・這組故事尚未產生',e.message+'・錯誤代碼：'+storyCode(e,'STORY_HISTORICAL_GENERATE'));
   b.append(tag('p',item.rows.map(w=>w.ko).join('、')),button('返回這天的補做故事',()=>void historicalMakeup1241(v.source,v.trigger,item.day),'bws-btn primary'));
  }
 }finally{v.generating=false;}
}
async function historicalMakeup1241(source,trigger,d){
 if(!historicalDate1241(d)||!['daily','topik'].includes(source))return;
 const id=owner(),v={id,source,trigger,stage:'calendar-makeup',calendarOwner:id,calendarDay:d};view=v;
 const box=frame(iso(d)+'・補做單字故事','核對這天保存的字表及已存在故事，不會重新派字。');
 if(!historicalOwner1241(id)){box.append(tag('p','原帳號尚未確認・STORY_HISTORICAL_OWNER'));return;}
 try{
  bulkAssertLocal(id);
  const data=await historicalRead1241(id,source,d);
  if(view!==v||!historicalOwner1241(id))return;
  // Read the independent existing story archive before choosing missing groups.
  // In a cloud-bound account do not regenerate while its prior stories cannot be checked.
  if(libraryOwner(id)){
   let timer;
   try{
    const packet=await Promise.race([root.banaStoryLibraryAccount.read(id),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('STORY_HISTORICAL_LIBRARY_TIMEOUT')),10000);})]);
    if(view!==v||!historicalOwner1241(id))return;
    libraryCache={id,archive:packet};
   }catch{
    if(view===v&&historicalOwner1241(id)){const b=frame(iso(d)+'・補做單字故事','雲端舊故事尚未核對・STORY_HISTORICAL_LIBRARY_READ。未重產任何已保存故事。');b.append(button('重讀本機已保存的故事',()=>openStoryHistory(source,trigger,d,true,true),'bws-btn'));}
    return;
   }finally{clearTimeout(timer);}
  }
  const plan=historicalPlan1241(id,source,d,data);
  const b=frame(iso(d)+'・補做單字故事','只補這天未產生的組別，已保存原篇與作答不變。');
  b.dataset.banaHistoricalMakeupDate=String(d);b.dataset.banaHistoricalMakeupSource=source;
  if(plan.history.length)b.append(button('重讀這天已保存的故事',()=>openStoryHistory(source,trigger,d,true,true),'bws-btn'));
  for(const scope of plan.conflicts)b.append(tag('p',historyScopeName(scope)+'・原字表不一致，未合併或重新派字。STORY_HISTORICAL_DECK_CONFLICT','bws-muted'));
  for(const e of plan.errors)b.append(tag('p',historyScopeName(e.scope)+'・'+e.code+'・'+(e.rows||[]).map(w=>w.ko).join('、'),'bws-muted'));
  if(!plan.jobs.length)b.append(tag('p',plan.history.length?'可核對的歷史組別已有故事。':'找不到同一天可核對的原題組・STORY_HISTORICAL_SOURCE_UNAVAILABLE。原紀錄保留。'));
  for(const [i,item] of plan.jobs.entries()){
   const card=tag('section','','bsf-paper');card.dataset.banaHistoricalGroup=String(i+1);
   card.append(tag('h3',historyScopeName(item.scope)+'・補做第 '+(item.index||i+1)+' 組（'+item.rows.length+' 字）'),tag('p',item.rows.map(w=>w.ko).join('、'),'bws-kr'),
    button('產生這組故事',()=>void historicalLaunch1241(v,item),'bws-btn primary'));
   b.append(card);
  }
  if(plan.warnings.length)b.append(tag('p','部分來源尚未讀回：'+plan.warnings.join('、')+'；只使用已核對原組。','bws-muted'));
 }catch(e){if(view===v)frame(iso(d)+'・補做故事','原題組尚未確認・'+storyCode(e,'STORY_HISTORICAL_READ')+'，沒有改動紀錄。');}
}
