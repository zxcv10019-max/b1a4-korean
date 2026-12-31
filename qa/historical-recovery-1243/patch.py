from pathlib import Path
import sys
helper=r'''
// BANA_HISTORICAL_RECOVERY_1243 — supplemental readings only, preserving old batches and receipts.
function historicalAuthoritative1243(item,records){
 const source=item.scope==='topik'?'topik':'daily';
 const resolved=historicalResolve1241(records,source,item.day);
 if(resolved.conflicts.includes(item.scope))return false;
 const r=resolved.accepted.find(r=>r.scope===item.scope);
 if(!r||!item.rows?.length)return false;
 const exact=new Set(r.rows.map(w=>historicalKey1241(w,item.scope)));
 return item.rows.every(w=>validAssigned(w)&&exact.has(historicalKey1241(w,item.scope)));
}
function historicalRecoveryGroups1243(id,item,rows,covered){
 const includes=w=>covered.has(historicalKey1241(w,item.scope));
 const missing=rows.filter(w=>!includes(w));
 if(!missing.length)return [];
 const supported=rs=>!!historicalSource1242(id,{...item,rows:rs},rs);
 // Do not fragment a validated original merely because a previous reading
 // happened to include one target. Preserve its full context if that is needed.
 if(supported(missing))return [missing];
 if(missing.length!==rows.length&&supported(rows))return [rows];
 const partition=rs=>{
  const best=Array(rs.length+1).fill(null);best[rs.length]=[];
  for(let i=rs.length-1;i>=0;i--)for(let j=Math.min(rs.length,i+6);j>i;j--){
   const part=rs.slice(i,j);
   if(!best[j]||new Set(part.map(w=>M.key(historicalTargets1242(item,[w])[0].term))).size!==part.length||!supported(part))continue;
   const candidate=[part,...best[j]];if(!best[i]||candidate.length<best[i].length)best[i]=candidate;
  }
  return best[0];
 };
 return partition(missing)||(missing.length!==rows.length?partition(rows)?.filter(g=>g.some(w=>!includes(w))):null)||null;
}
'''
for file in sys.argv[1:]:
 p=Path(file);s=p.read_text()
 assert 'BANA_HISTORICAL_CLOUD_1242:' in s and 'BANA_HISTORICAL_RECOVERY_1243' not in s
 def swap(a,b):
  global s
  assert s.count(a)==1,(file,s.count(a),a[:100])
  s=s.replace(a,b,1)
 swap('async function historicalReadLibrary1242(id){',helper+'\nasync function historicalReadLibrary1242(id){')
 # Defensive routing: date-specific historical practice must never register old words as today's make-up batch.
 swap('async function open(source,trigger,preferred=null,calendarDate=null){\n const id=owner();','async function open(source,trigger,preferred=null,calendarDate=null){\n if(historicalDate1241(calendarDate))return historicalMakeup1241(source,trigger,calendarDate);\n const id=owner();')
 swap('async function openMakeup(source,trigger,d,rows,scope,calendarReturn=false){\n const id=makeupId(scope,d),','async function openMakeup(source,trigger,d,rows,scope,calendarReturn=false){\n if(historicalDate1241(d))return historicalMakeup1241(source,trigger,d);\n const id=makeupId(scope,d),')
 # Do not count a short-only history entry as a completed reading on old dates.
 swap(' for(const r of history) mark(r.scope,r.day,r.rows);',' for(const r of history)if(!historicalDate1241(r.day)||!String(r.story?.title||\'\').startsWith(\'短考・\'))mark(r.scope,r.day,r.rows);')
 # Precompute exact-authoritative historical scopes with unsupported unattempted local grouping.
 anchor="  for(const [slotDay,slot] of Object.entries(state.batches||{}))for(const [src,rows] of Object.entries(slot||{})){\n   if(!['daily','topik'].includes(src)||!Array.isArray(rows))continue;"
 replacement="""  const historicalDeferred=new Set();
  const hasOldStory=(scope,day,batch)=>batch.stories?.D1||histKeys.has(JSON.stringify([scope,day,'D1',makeupSignature(batch.targets)]))||history.some(x=>x.day===day&&x.scope===scope&&x.story&&!String(x.story.title||'').startsWith('短考・')&&historicalExact1242(x.rows,batch.targets,scope));
  const recoverable=(batch,scope,day)=>historicalDate1241(day)&&typeof batch?.id==='string'&&ids.get(batch.id)===1&&batch.stories&&batch.complete&&batch.answered&&Number.isInteger(batch.first)&&Array.isArray(batch.targets)&&batch.targets.length>=1&&batch.targets.length<=6&&!batchHasAnswer(batch,'D1')&&!hasOldStory(scope,day,batch)&&historicalAuthoritative1243({scope,day,rows:batch.targets},records);
  for(const slot of Object.values(state.batches||{}))for(const [src,batches] of Object.entries(slot||{})){
   if(!['daily','topik'].includes(src)||!Array.isArray(batches)||scopeInfo&&src!==(scopeInfo.scope==='topik'?'topik':'daily'))continue;
   for(const b of batches){
    const day=scopeInfo?.day??b?.first,scope=scopeInfo?.scope??src;
    if(!historicalDeferred.has(recordKey(scope,day))&&recoverable(b,scope,day)&&!historicalSource1242(id,{scope,source:scope==='topik'?'topik':'daily',day,rows:historicalClean1241(b.targets),episode:1}))historicalDeferred.add(recordKey(scope,day));
   }
  }
  for(const [slotDay,slot] of Object.entries(state.batches||{}))for(const [src,rows] of Object.entries(slot||{})){
   if(!['daily','topik'].includes(src)||!Array.isArray(rows))continue;"""
 swap(anchor,replacement)
 swap("""    if(!Number.isInteger(day)||day>d||!Array.isArray(batch.targets)||!batch.targets.length)continue;
    mark(scope,day,batch.targets);""","""    if(!Number.isInteger(day)||day>d||!Array.isArray(batch.targets)||!batch.targets.length)continue;
    // A failed six-word layout in older local makeup storage must not mask
    // the whole verified date archive. Reconstruct a separate supplement
    // from the saved date order; keep the original batch byte-for-byte.
    if(historicalDeferred.has(recordKey(scope,day))&&recoverable(batch,scope,day))continue;
    mark(scope,day,batch.targets);""")
 # Keep conflicts from the verified history resolver from scheduling
 # any legacy local generation in the one-click route.
 swap('function bulkCollect(id,records,d){','function bulkCollect(id,records,d,sourceErrors=[]){')
 swap(" const recordKey=(scope,day)=>scope+'|'+day;\n const mark=", " const recordKey=(scope,day)=>scope+'|'+day;\n const historicalBlocked=new Set(sourceErrors.filter(x=>x.code==='STORY_HISTORICAL_DECK_CONFLICT'&&historicalDate1241(x.day)).map(x=>recordKey(x.scope,x.day)));\n const mark=")
 swap("    if(!Number.isInteger(day)||day>d||!Array.isArray(batch.targets)||!batch.targets.length)continue;\n    // A failed", "    if(!Number.isInteger(day)||day>d||!Array.isArray(batch.targets)||!batch.targets.length||historicalBlocked.has(recordKey(scope,day)))continue;\n    // A failed")
 swap("  const scope=r.scope,day=r.day;\n  if(r.error)", "  const scope=r.scope,day=r.day;\n  if(historicalBlocked.has(recordKey(scope,day)))continue;\n  if(r.error)")
 swap('const plan=bulkCollect(id,sources.records,d);report.skipped','const plan=bulkCollect(id,sources.records,d,sources.errors);report.skipped')
 # Historic flat records: revalidate each residual before creating a supplemental job.
 swap("""   const left=chunk.filter(w=>!covered.has(pairKey(w)));
   const item={scope,day,kind:'supplement',index:index+1,rows:left,source:scope==='topik'?'topik':'daily',key:reviewKey(scope,day,left)};
   if(!left.length)return;
   const existing=reviewLoad(id).some(x=>x.key===item.key&&x.story);
   if(existing){skipped.push(item);mark(scope,day,left);return;}
   jobs.push(item);mark(scope,day,left);""","""   const left=chunk.filter(w=>!covered.has(pairKey(w)));
   const old=historicalDate1241(day);
   // pairKey is the historic raw pair index; source aliases are used only for
   // context matching, not for mutating or merging saved words.
   if(!left.length)return;
   const record={scope,day,source:scope==='topik'?'topik':'daily'};
   const existingCovered=new Set(chunk.filter(w=>covered.has(pairKey(w))).map(w=>historicalKey1241(w,scope)));
   const pieces=old?(historicalRecoveryGroups1243(id,record,chunk,existingCovered)||[left]):[left];
   for(const [n,part] of pieces.entries()){
    const item={...record,kind:'supplement',index:index+1,rows:part,key:reviewKey(scope,day,part)};
    if(pieces.length>1)item.subgroup=n+1;
    if(reviewLoad(id).some(x=>x.key===item.key&&x.story)){skipped.push(item);mark(scope,day,part);continue;}
    jobs.push(item);mark(scope,day,part);
   }""")
 # Exact day picker must use same source validation when a saved story partially overlaps.
 swap("""  for(const [i,g] of historicalArchiveGroups1242(id,r).entries()){
   const rows=g.filter(w=>!covered.get(r.scope).has(historicalKey1241(w,r.scope)));
   if(!rows.length)continue;
   jobs.push({kind:'supplement',scope:r.scope,day:d,source,index:i+1,episode:i+1,rows,key:reviewKey(r.scope,d,rows),previous:null});mark(r.scope,rows);
  }""","""  for(const [i,g] of historicalArchiveGroups1242(id,r).entries()){
   const left=g.filter(w=>!covered.get(r.scope).has(historicalKey1241(w,r.scope)));
   if(!left.length)continue;
   const pieces=historicalRecoveryGroups1243(id,r,g,covered.get(r.scope))||[left];
   for(const [n,rows] of pieces.entries()){
    jobs.push({kind:'supplement',scope:r.scope,day:d,source,index:i+1,episode:i+1,rows,key:reviewKey(r.scope,d,rows),previous:null,...(pieces.length>1?{subgroup:n+1}:{})});mark(r.scope,rows);
   }
  }""")
 swap("'・補做第 '+(item.index||i+1)+' 組（'", "'・補做第 '+(item.index||i+1)+' 組'+(item.subgroup?'・'+item.subgroup:'')+'（'")
 swap("b.append(tag('p',item.rows.map(w=>w.ko).join('、')),button('返回這天的補做故事'", "b.append(tag('p',item.rows.map(w=>w.ko+'＝'+w.zh).join('、')),button('返回這天的補做故事'")
 # Preserve honest diagnostic: identify an unsupported single target when
 # it is actually isolated; otherwise report a group-context failure.
 swap(" if(!story)throw Object.assign(Error('這組尚無可核對的雲端來源或自然情境'),{code:'STORY_HISTORICAL_CONTEXT_UNAVAILABLE'});", " if(!story){const targetIndex=item.rows.findIndex(w=>!historicalSource1242(id,{...item,rows:[w]},[w]));throw Object.assign(Error('這組尚無可核對的雲端來源或自然情境'),{code:'STORY_HISTORICAL_CONTEXT_UNAVAILABLE',diagnostic:{targetIndex:targetIndex<0?null:targetIndex,reason:targetIndex<0?'GROUP_CONTEXT':'TARGET_CONTEXT'}});}")
 p.write_text(s)
 print('historical supplement recovery candidate',p)
