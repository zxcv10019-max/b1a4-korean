// BANA_STORY_NATURAL_PACK_1228: authored scenes keyed only by exact vocabulary senses.
// No account IDs, dates, prior score, or personal progress in this content.
const naturalPack1228=__SCENES__;
const norm1228=x=>String(x||'').normalize('NFC').trim();
function authoredStory1228(record,rows,targets,phase,previous,wide,variant){
 if(phase==='D3'||!targets?.length||targets.length>6)return null;
 const match=(a,b)=>{
   if(a.ko!==b.term||!allSenseMatch1222(b.term,b.definition,a.zh))return false;
   if(a.sense)return String(b.definition).split(/[；;、，,／/]/u).some(x=>senseEquivalent1222(b.term,x.trim(),a.sense));
   return a.zh.some(x=>allSenseMatch1222(b.term,x,[b.definition]));
 };
 const choicesFor=(w,i,base,entry)=>{
   const meaning=entry.sense&&reviewMeaningParts(w.definition).includes(reviewMeaningParts(entry.sense)[0])?entry.sense:w.definition;
   const context=base?.questions?.find(q=>q.kind==='context'&&q.id===i);
   const lex=[...reviewedContext1223,...reviewedContext1221,...reviewedDailyLexicon,...reviewedTopikLexicon].find(z=>z[0]===w.term&&allSenseMatch1222(w.term,w.definition,z[2].split('|')));
   const stock=stockContext1221(w,i)||stockAliasContext1222(w,i),cat=lex?.[1]||stock?.cat||reviewCategory(w.term,w.definition);
   const custom={
    '동네':['街道','市中心','村莊','郊區'],'골목':['大馬路','十字路口','人行道','廣場'],
    '조카':['姊姊','妹妹','叔叔','姑姑'],'큰아버지':['舅舅','爸爸','外公','叔叔'],'작은아버지':['伯伯','舅舅','外公','姑姑'],'사촌':['姪子','舅舅','伯伯','奶奶'],'외할아버지':['爺爺','伯伯','叔叔','爸爸'],'외할머니':['奶奶','媽媽','阿姨','姑姑'],'외삼촌':['大伯','姑姑','爸爸','外公'],'이모':['叔叔','姑姑','舅舅','伯伯'],'외사촌':['弟弟','姪女','外公','舅舅'],
    '그냥':['特地','一定','故意','勉強'],'오랜만':['第一次','每次','一直','剛才'],'다시':['首先','最後','偶爾','曾經'],'농담':['建議','警告','命令','承諾'],'진심':['敷衍','謊言','藉口','客套'],'근황':['行程','計畫','回憶','意見'],'양산':['帽子','雨衣','手套','扇子'],'볼펜':['鉛筆','螢光筆','鋼筆','麥克筆'],'이분':['那位','哪位','那邊','這裡'],'혹시':['必然','肯定','果然','一定'],'푹':['淺淺地','稍微地','匆忙地','短暫地'],'공개하다':['隱藏','刪除','限制','取消'],'올리다':['下載','刪除','收藏','編輯'],'알림':['警告','報告','留言','回覆']
   };
   const alternatives=[...(context?.choices||[]),...(custom[w.term]||[]),...(contextOptions1221[cat]||[]),...(reviewNounOptions[cat]||[]),...(stock?.options||[])];
   const result=[meaning],good=reviewMeaningParts(w.definition);
   const synonyms=[...contextAliases1221,['父親','爸爸'],['母親','媽媽'],['哥哥（男性稱呼）','男生叫的哥哥'],['哥哥（女性稱呼）','女生叫的哥哥'],['姊姊（男性稱呼）','男生叫的姐姐'],['姊姊（女性稱呼）','女生叫的姐姐']];
   const equiv=(a,b)=>a===b||a.includes(b)||b.includes(a)||synonyms.some(z=>z.some(v=>a.includes(reviewMeaningParts(v)[0]))&&z.some(v=>b.includes(reviewMeaningParts(v)[0])));
   for(const x of alternatives){if(typeof x!=='string'||x.length>90)continue;const alt=reviewMeaningParts(x);if(!alt.length||alt.some(a=>good.some(b=>equiv(a,b))||result.some(r=>reviewMeaningParts(r).some(b=>equiv(a,b)))))continue;result.push(x);if(result.length===(wide?4:3))break;}
   if(result.length!==(wide?4:3))throw Object.assign(Error('新情境有對應詞義，但缺少可靠認讀選項：'+w.term),{code:'STORY_NATURAL_OPTIONS',diagnostic:{targetIndex:i}});
   return result;
 };
 const candidates=naturalPack1228.filter(p=>targets.every(w=>p.words.some(z=>match(z,w)))).sort((a,b)=>Math.abs(a.words.length-targets.length)-Math.abs(b.words.length-targets.length));
 if(!candidates.length)return null;
 let base=null;try{base=dailyReviewFallback(record,rows,targets,'D1',null,wide,1);}catch{}
 let latestError=null;
 for(const p of candidates){
  const mapped=p.words.map(z=>targets.findIndex(w=>match(z,w))),forms=new Map();
  const paragraphs=p.paragraphs.map(line=>({kr:line.kr.replace(/@(\d+)(?::([^@]+))?@/gu,(_,k,form)=>{k=Number(k);const text=form||p.words[k].ko;const i=mapped[k];if(i<0)return text;const set=forms.get(i)||new Set();set.add(text);forms.set(i,set);return '{{'+i+'|'+text+'}}';}),zh:line.zh}));
  try{
   const questions=[{kind:'comprehension',prompt:p.prompt,choices:p.choices.slice(0,wide?4:3),answer:0,explanation:p.paragraphs.map(x=>x.zh).join(' ')}];
   for(const [i,w] of targets.entries()){
    const line=paragraphs.find(x=>x.kr.includes('{{'+i+'|'));if(!line)throw Error('target missing');
    const plain=line.kr.replace(/\{\{\d+\|([^}]+)\}\}/gu,'$1');
    const options=choicesFor(w,i,base,p.words[mapped.indexOf(i)]);
    questions.push({kind:'context',id:i,prompt:plain+'「'+w.term+'」的中文意思是什麼？',choices:options,answer:0,explanation:w.term+'＝'+options[0]});
   }
   // A replacement is a separate historical recognition review, not the original scheduled D2.
   // It may keep the source order if the episode is entirely different, without changing mastery.
   const actualPhase=phase==='D1'?'D1':'D7';
   const valid=G.validate({title:'生活故事・'+p.title,scene:p.scene,paragraphs,questions},{targets,phase:actualPhase,previous,reviewFormCheck:(form,term)=>G.formOK(form,term)||targets.some((w,i)=>w.term===term&&forms.get(i)?.has(form))});
   return G.shuffleChoices(valid);
  }catch(e){latestError=e;}
 }
 if(latestError)throw latestError;
 return null;
}
function storyBatchExactKey1228(row){
 return JSON.stringify([row.scope,row.day,(row.rows||[]).map(w=>[norm1228(w.ko||w.term),norm1228(w.zh||w.definition)]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))]);
}
function storyRegenPlan1228(id,records,d){
 const rawHistory=[...historyEntries(id,'daily'),...historyEntries(id,'topik')],history=visibleStoryRows1227(rawHistory),groups=new Map(),modern=[];
 const add=(x)=>{if(!Number.isInteger(x.day)||x.day>d||!['daily','topik','bubble'].includes(x.scope)||!x.rows?.length||x.rows.length>6)return;
  const rows=x.rows.map(w=>({ko:norm1228(w.ko||w.term),zh:norm1228(w.zh||w.definition)}));if(rows.some(w=>!validAssigned(w))||new Set(rows.map(w=>M.key(w.ko))).size!==rows.length)return;
  const k=storyBatchExactKey1228({...x,rows});const existing=groups.get(k);if(!existing||x.story)groups.set(k,{...x,rows,source:x.scope==='topik'?'topik':'daily',previous:x.story||null,key:k});
 };
 for(const r of history)add(r);
 // Include skipped existing entries from the existing bulk planner; never manufacture a fresh daily group.
 const oldPlan=bulkCollect(id,records,d);for(const r of oldPlan.skipped)add(r);
 const jobs=[];for(const x of groups.values()){if(x.previous?.title?.startsWith('生活故事・')&&!storyTemplate1227(x.previous))modern.push(x);else jobs.push(x);}
 return {jobs,modern,total:groups.size,rawHistory:Math.max(rawHistory.length,oldPlan.skipped.length),errors:oldPlan.errors};
}

function openStoryRegen1228(trigger){
 const id=owner(),v={id,source:'daily',trigger,stage:'bulk-regenerate'};view=v;
 const b=frame('一鍵重產舊故事','每日、TOPIK、泡泡與補做全部查核。只換舊閱讀篇；新篇驗證成功才取代歷史顯示，原作答與學習紀錄不改。');
 const status=tag('p','正在核對已保存的故事組…','bws-muted');status.setAttribute('role','status');b.append(status);
 const controls=tag('div','','bsf-chips'),result=tag('section','','bsf-questions');b.append(controls,result);
 const copyRows=(items,label)=>{
  if(owner()!==id||view!==v)return;
  const map=new Map();for(const x of items)if(x.rows?.length){const words=x.rows.map(w=>({ko:norm1228(w.ko||w.term),zh:norm1228(w.zh||w.definition)}));const key=JSON.stringify(words.slice().sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));if(!map.has(key))map.set(key,{words,...(x.code?{code:x.code}:{})});}
  const box=tag('textarea');box.readOnly=true;box.rows=7;box.value=JSON.stringify({schema:1,groups:[...map.values()]});result.prepend(box);box.focus();box.select();try{navigator.clipboard?.writeText(box.value).catch(()=>{});}catch{}
 };
 const run=async(copyOnly=false)=>{
  if(view!==v||owner()!==id||bulkRunning)return;
  let settle;const token={cancel:false,done:new Promise(r=>settle=r)};bulkRunning=token;
  controls.replaceChildren(button('停止（原紀錄保留）',()=>{token.cancel=true;}));
  const report={done:[],errors:[],remaining:0,modern:[],all:[],count:0,rawHistory:0};
  const paint=()=>{
   if(view!==v||owner()!==id)return;
   status.textContent='原歷史篇數 '+report.rawHistory+'・獨立詞組 '+report.count+'・已重產 '+report.done.length+'・已有新版 '+report.modern.length+'・待補情境 '+report.errors.length+'・尚未處理 '+report.remaining;
  };
  try{
   bulkAssertLocal(id);
   // Read current same-account story cloud before planning; this step does not write or delete.
   if(libraryOwner(id))try{const archive=await root.banaStoryLibraryAccount.read(id);if(owner()!==id||view!==v||token.cancel)return;libraryCache={id,archive};}catch{report.errors.push({code:'STORY_REGEN_CLOUD_READ',rows:[]});}
   const data=await bulkSources(id,today());if(owner()!==id||view!==v||token.cancel)return;
   const plan=storyRegenPlan1228(id,data.records,today());report.modern=plan.modern;report.all=[...plan.jobs,...plan.modern];report.count=plan.total;report.rawHistory=plan.rawHistory;report.errors.push(...data.errors,...plan.errors);report.remaining=plan.jobs.length;paint();
   if(!copyOnly)for(const item of plan.jobs){
    if(token.cancel||owner()!==id||view!==v)break;
    try{
      const a=await createReview(id,item,item.rows,{localOnly:true,previousOverride:item.previous});
      if(owner()!==id)break;
      if(!a.story?.title?.startsWith('生活故事・')||storyTemplate1227(a.story))throw Object.assign(Error('不合格的新故事未替換原篇'),{code:'STORY_NATURAL_CONTEXT'});
      report.done.push({...item,story:a.story});
    }catch(e){report.errors.push({...item,code:storyCode(e,'STORY_REVIEW_NATURAL_CONTEXT')});}
    report.remaining--;paint();await new Promise(r=>setTimeout(r,0));
   }
  }catch(e){report.errors.push({code:storyCode(e,'STORY_BULK_LOCAL'),rows:[]});}
  finally{
   if(bulkRunning===token)bulkRunning=null;settle();
   if(view===v&&owner()===id){
    paint();controls.replaceChildren(button('一鍵重產舊故事',()=>void run(false),'bws-btn primary'),button('複製完整詞組（僅韓中單字）',()=>{if(report.all.length)copyRows(report.all,'all');else void run(true);}),button('每日歷史故事',()=>openStoryHistory('daily',trigger)),button('TOPIK 歷史故事',()=>openStoryHistory('topik',trigger)));
    result.replaceChildren();
    if(copyOnly){copyRows(report.all,'all');return;}
    if(report.errors.length){result.append(button('複製全部待補詞組（僅韓中單字）',()=>copyRows(report.errors,'pending'),'bws-btn primary'));for(const x of report.errors){const line=tag('section','','bsf-paper');line.append(tag('p',(x.rows||[]).map(w=>w.ko||w.term).join('、')),tag('small',x.code));result.append(line);}}
    for(const x of report.done){const line=tag('section','','bsf-paper');line.append(tag('b',x.story.title),tag('small',x.rows.map(w=>w.ko).join('、')),button('閱讀這組',()=>openStoryHistory(x.scope==='topik'?'topik':'daily',trigger,x.day)));result.append(line);}
   }
  }
 };
 const previous=bulkRunning;if(previous){previous.cancel=true;void previous.done.then(()=>{if(view===v&&owner()===id)void run(false);});}else void run(false);
}
