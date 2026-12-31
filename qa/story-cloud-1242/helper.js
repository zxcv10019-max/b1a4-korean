
// BANA_HISTORICAL_CLOUD_1242: same-account source stories and deterministic missing-only supplemental readings.
// Reviewed coherent scene for prior public six-target bulk QA source. No user date, account or score in source.
if(typeof naturalPack1228!=='undefined')naturalPack1228.push({words:[
 {ko:'물',zh:['水'],sense:''},{ko:'먹다',zh:['吃'],sense:''},{ko:'마시다',zh:['喝'],sense:''},
 {ko:'도서관',zh:['圖書館'],sense:''},{ko:'시장',zh:['市場'],sense:''},{ko:'공부하다',zh:['學習','讀書；學習'],sense:''}
],title:'去演出前先完成韓文練習',scene:'공연 전 한국어 공부',paragraphs:[
 {kr:'아침에 @4@에서 빵을 사서 @1:먹었어요@.',zh:'早上在市場買了麵包吃。'},
 {kr:'공연 시간까지 여유가 있어서 친구와 @3@에 갔어요.',zh:'離演出開始還有時間，所以和朋友去了圖書館。'},
 {kr:'좋아하는 가수에게 편지를 쓰려고 한국어를 @5:공부했어요@.',zh:'為了寫信給喜歡的歌手，學習了韓文。'},
 {kr:'쉬는 시간에는 밖에서 @0@을 @2:마셨어요@.',zh:'休息時間在外面喝了水。'}
],prompt:'친구와 왜 한국어를 공부했어요?',choices:['가수에게 편지를 쓰려고','시장에서 일하려고','병원에 가려고','기차를 타려고']});

function historicalTargets1242(item,rows=item.rows){
 return rows.map(x=>item.scope==='daily'||item.scope==='bubble'?reviewCanonical(x):({term:displayKo(x),definition:x.zh}));
}
function historicalPair1242(a,b){
 return a.term===b.term&&allSenseMatch1222(a.term,a.definition,[b.definition])&&allSenseMatch1222(b.term,b.definition,[a.definition]);
}
function historicalExact1242(a,b,scope){
 const av=historicalTargets1242({scope,rows:a}),bv=historicalTargets1242({scope,rows:b});
 return av.length===bv.length&&a.map(x=>historicalKey1241(x,scope)).sort().join('|')===b.map(x=>historicalKey1241(x,scope)).sort().join('|');
}
function historicalCloudRows1242(id,source){
 if(!libraryOwner(id)||libraryCache?.id!==id)return [];
 return Object.entries(libraryCache.archive?.stories||{}).map(([key,r])=>({...r,cloudKey:key}))
  .filter(r=>(source==='topik'?r.scope==='topik':['daily','bubble'].includes(r.scope))&&r.phase==='D1'||(source==='topik'?r.scope==='topik':['daily','bubble'].includes(r.scope))&&r.phase==='D7')
  .filter(r=>r.story?.paragraphs?.length>=3&&r.story.paragraphs.length<=5&&!storyTemplate1227(r.story)&&!String(r.story.title||'').startsWith('短考・'))
  .sort((a,b)=>a.day-b.day||a.cloudKey.localeCompare(b.cloudKey));
}
function historicalCloudContext1242(id,item,rows){
 const targets=historicalTargets1242(item,rows),entries=historicalCloudRows1242(id,item.source).filter(r=>r.scope===item.scope);
 for(const row of entries){
  const old=historicalTargets1242(row),map=old.map(o=>targets.findIndex(w=>historicalPair1242(o,w)));
  if(!targets.every((_,i)=>map.includes(i)))continue;
  try{
   const forms=new Map();
   const paragraphs=row.story.paragraphs.map(p=>{
    const plain=p.plain;
    if(typeof plain!=='string'||!p.zh)throw Error('unverified paragraph');
    let at=0,kr='';
    for(const m of [...(p.marks||[])].sort((a,b)=>a.start-b.start)){
     if(m.start<at||plain.slice(m.start,m.end)!==m.form)throw Error('unverified marker');
     const ix=map[m.id];kr+=plain.slice(at,m.start);
     if(ix>=0){kr+='{{'+ix+'|'+m.form+'}}';if(!forms.has(ix))forms.set(ix,new Set());forms.get(ix).add(m.form);}
     else kr+=m.form;
     at=m.end;
    }
    return {kr:kr+plain.slice(at),zh:p.zh};
   });
   const c=row.story.questions.find(q=>q.kind==='comprehension'&&q.choices.length===4);
   if(!c)continue;
   const questions=[{...c}];
   for(const [i,w] of targets.entries()){
    const q=row.story.questions.find(q=>q.kind==='context'&&map[q.id]===i&&q.choices.length===4);
    const line=paragraphs.find(p=>p.kr.includes('{{'+i+'|'));
    if(!q||!line||!historicalPair1242(old[q.id],w)||!allSenseMatch1222(w.term,q.choices[q.answer],[w.definition]))throw Error('unverified context');
    const choices=q.choices.map((x,j)=>j===q.answer?w.definition:x);
    const good=reviewMeaningParts(w.definition);
    if(choices.some((x,j)=>j!==q.answer&&(allSenseMatch1222(w.term,x,[w.definition])||reviewMeaningParts(x).some(a=>good.some(b=>a===b||a.includes(b)||b.includes(a))))))throw Error('ambiguous choice');
    questions.push({kind:'context',id:i,prompt:line.kr.replace(/\{\{\d+\|([^}]+)\}\}/gu,'$1')+'「'+w.term+'」的中文意思是什麼？',choices,answer:q.answer,explanation:w.term+'＝'+w.definition});
   }
   return G.validate({title:row.story.title.replace(/^(?:生活故事・|偶像短劇・|單字故事・)+/u,''),scene:row.story.scene||'생활 이야기',paragraphs,questions},{targets,phase:'D7',reviewFormCheck:(form,term)=>G.formOK(form,term)||targets.some((w,i)=>w.term===term&&forms.get(i)?.has(form))});
  }catch{/* Other cloud source or curated exact source. Never guess a word meaning. */}
 }
 return null;
}
function historicalStable1242(story,key){
 let seed=Array.from(key).reduce((a,c)=>(Math.imul(a,31)+c.codePointAt(0))>>>0,0)||1;
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const normalized={...story,questions:story.questions.map(q=>{
  const right=q.choices[q.answer],choices=q.choices.slice().sort((a,b)=>a<b?-1:a>b?1:0);
  return {...q,choices,answer:choices.indexOf(right)};
 })};
 return G.shuffleChoices(normalized,rng);
}
function historicalSource1242(id,item,rows=item.rows){
 const targets=historicalTargets1242(item,rows),key=reviewKey(item.scope,item.day,rows);let story=null;
 // Prefer a same-account, cloud-verified story context. Saved originals and receipts remain untouched.
 try{story=historicalCloudContext1242(id,item,rows);}catch{}
 if(!story)try{story=authoredStory1228(item,rows,targets,'D7',null,true,1);}catch{}
 if(!story)try{story=dailyReviewFallback(item,rows,targets,'D7',null,true,1);}catch{}
 if(!story||storyTemplate1227(story)||/^小狐狸本機短篇・(?:出門辦事的一天|週末和家人出遊|忙碌的上午|充實的一天|去看醫生|陪家人看診|健康檢查|回想就醫經過)$/u.test(story.title))return null;
 if(!idolIs1231(story))try{story=idolBridge1231(story,targets,{episode:item.episode||1,seed:key,review:true});}catch{/* Keep complete natural source when a concert bridge would break its coherence. */}
 story=grammarQuestion1230(story);
 return historicalStable1242(story,key);
}
function historicalArchiveGroups1242(id,record){
 // Only a flat saved-date archive has no original batch boundaries. Keep source order, use the fewest
 // complete verified natural readings of at most six unique target words. Never modify a real batch.
 const all=[],seen=new Set();
 for(const row of record.rows){const key=pairKey(row);if(validAssigned(row)&&!seen.has(key)){seen.add(key);all.push(row);}}
 const standard=bulkGroups(record.rows);
 if(standard.every(rows=>historicalSource1242(id,{...record,rows,episode:1},rows)))return standard;
 const n=all.length,best=Array(n+1).fill(null);best[n]=[];
 for(let i=n-1;i>=0;i--){
  for(let j=Math.min(n,i+6);j>i;j--){
   const rows=all.slice(i,j),targets=historicalTargets1242(record,rows);
   if(new Set(targets.map(w=>M.key(w.term))).size!==rows.length||!best[j])continue;
   const item={...record,rows,episode:1};
   if(!historicalSource1242(id,item,rows))continue;
   const candidate=[rows,...best[j]];
   if(!best[i]||candidate.length<best[i].length)best[i]=candidate;
  }
 }
 // Unverified source remains in the dated picker with the honest generation error. Do not use a
 // fragment collage, silently replace a learned term, or create another new-word assignment.
 return best[0]||bulkGroups(record.rows);
}
async function historicalReadLibrary1242(id){
 if(!libraryOwner(id))return;
 let timer;
 try{
  const packet=await Promise.race([root.banaStoryLibraryAccount.read(id),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('STORY_HISTORICAL_LIBRARY_TIMEOUT')),10000);})]);
  if(!historicalOwner1241(id))throw Error('STORY_HISTORICAL_OWNER');
  libraryCache={id,archive:packet};
 }finally{clearTimeout(timer);}
}
async function historicalSaved1242(id,item){
 const old=reviewLoad(id).find(x=>x.key===item.key&&x.story);
 if(old)return {attempt:old};
 const rows=historyEntries(id,item.source).filter(x=>x.scope===item.scope&&x.day===item.day&&x.story&&!String(x.story.title||'').startsWith('短考・')&&historicalExact1242(x.rows,item.rows,item.scope));
 if(rows.length)return {row:rows.find(r=>r.cloudVerified)||rows[0]};
 return null;
}
async function historicalGenerate1242(id,item,{bulk=false}={}){
 if(!bulk||!libraryCache||libraryCache.id!==id)await historicalReadLibrary1242(id);
 let saved=await historicalSaved1242(id,item);if(saved)return saved;
 let story=historicalSource1242(id,item);
 if(!bulk&&!story&&typeof getOpenAiKey==='function'&&getOpenAiKey()){
  const targets=historicalTargets1242(item);
  story=await G.generate({targets,phase:'D7',request:provider,timeoutMs:12000,choiceCount:4});
  if(storyTemplate1227(story))throw Object.assign(Error('缺少自然情境'),{code:'STORY_HISTORICAL_NATURAL_CONTEXT'});
  try{story=idolBridge1231(story,targets,{episode:item.episode||1,seed:item.key,review:true});}catch{}
  story=historicalStable1242(grammarQuestion1230(story),item.key);
 }
 if(!story)throw Object.assign(Error('這組尚無可核對的雲端來源或自然情境'),{code:'STORY_HISTORICAL_CONTEXT_UNAVAILABLE'});
 await historicalReadLibrary1242(id);
 saved=await historicalSaved1242(id,item);if(saved)return saved;
 if(!historicalOwner1241(id))throw Error('STORY_HISTORICAL_OWNER');
 const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
 const identity=canonical([item.scope,item.day,item.rows,story]);
 // Local stable attempt identifier is not a trust digest; the existing cloud library independently
 // hashes and verifies the entire immutable story+receipt using SHA-256 on server readback.
 const hash=[2166136261,2246822519,3266489917,668265263].map(seed=>{
   for(const c of identity)seed=Math.imul(seed^c.codePointAt(0),16777619)>>>0;
   return seed.toString(16).padStart(8,'0');
 }).join('');
 if(!historicalOwner1241(id))throw Error('STORY_HISTORICAL_OWNER');
 const attempt={key:item.key,scope:item.scope,day:item.day,rows:structuredClone(item.rows),id:'historical-1242:'+hash,story,answers:null,bulk:true};
 const prior=reviewLoad(id);
 if(!reviewSave(id,[...prior,attempt]))throw Object.assign(Error('新故事未存入，原作答保留'),{code:'STORY_REVIEW_STORAGE'});
 return {attempt};
}

async function historicalBulkRecords1242(id,records,errors){
 const incoming=records.slice(),archive=root.banaWordArchiveAccount1238;
 if(id!=='device'&&archive?.active(id)&&typeof archive.readHistorical==='function'){
  try{const rows=await archive.readHistorical(id,Math.min(today(),Date.UTC(2027,0,1)/86400000));if(Array.isArray(rows))incoming.push(...rows);}
  catch{errors.push({kind:'record',scope:'daily',day:today(),rows:[],code:'STORY_HISTORICAL_ARCHIVE_READ'});}
 }
 const old=incoming.filter(r=>historicalDate1241(r.day)&&['daily','topik','bubble'].includes(r.scope));
 const current=incoming.filter(r=>!historicalDate1241(r.day)||!['daily','topik','bubble'].includes(r.scope));
 if(!old.length)return current;
 if(!historicalOwner1241(id)){errors.push({kind:'record',scope:'daily',day:today(),rows:[],code:'STORY_HISTORICAL_OWNER'});return current;}
 if(old.length&&libraryOwner(id))try{await historicalReadLibrary1242(id);}catch{/* Individual dated jobs will report verified read errors. */}
 for(const day of [...new Set(old.map(r=>r.day))].sort((a,b)=>a-b))for(const source of ['daily','topik']){
  const result=historicalResolve1241(old,source,day);
  current.push(...result.accepted);
  for(const scope of result.conflicts)errors.push({kind:'record',scope,day,rows:[],code:'STORY_HISTORICAL_DECK_CONFLICT'});
 }
 return current;
}
async function historicalBulkGenerate1242(id,item){
 if(item.kind==='original'){
  const batch=find(load(item.id),item.batchId);
  if(!batch)throw Object.assign(Error('原故事組已不存在'),{code:'STORY_BULK_GROUP_MISSING'});
  if(batch.stories?.[item.phase])return {skipped:true};
  if(batchHasAnswer(batch,item.phase))throw Object.assign(Error('已作答但未保存原篇'),{code:'STORY_ANSWER_WITHOUT_ORIGINAL'});
 }
 const next={...item,source:item.scope==='topik'?'topik':'daily',kind:'supplement',episode:item.index||1,key:reviewKey(item.scope,item.day,item.rows)};
 const result=await historicalGenerate1242(id,next,{bulk:true});
 return result.row?{skipped:true}:{story:result.attempt.story,attempt:result.attempt};
}
