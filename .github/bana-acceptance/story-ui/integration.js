/* BANA story vocabulary – no writes to legacy decks, grades, or sync. */
(function(root){'use strict';
const M=root.BANAStoryModel,G=root.BanaStoryGenerator,S=root.BanaStorySync, MS=86400000;
const today=()=>Math.floor((Date.now()+8*3600000)/MS);
const iso=d=>new Date(d*MS).toISOString().slice(0,10);
const week=d=>d-(new Date(d*MS).getUTCDay()+6)%7;
const owner=()=>root.banaDailyMustCloud?.uid?.()||localStorage.getItem('banaSyncOwner')||'device';
const storage=id=>'bana_story_progress_account_preview_v2:'+encodeURIComponent(id);
let view=null; const inflight=new Map(), attempted=new Set();
const tag=(t,txt='',className)=>{const n=document.createElement(t);if(txt)n.textContent=txt;if(className)n.className=className;return n;};
function button(txt,fn,cls=''){const n=tag('button',txt,cls);n.type='button';n.onclick=fn;return n;}
function load(id){try{const s=JSON.parse(localStorage.getItem(storage(id))||'null');if(s?.v===1&&s.weeks&&s.batches&&s.answers&&s.reading)return s;}catch{}return M.empty();}
function write(id,s){if(owner()!==id)return false;try{localStorage.setItem(storage(id),JSON.stringify(s));return true;}catch{return false;}}
// Separate top-level switch: unavailable, stale or off means no new story writes.
let mainFlow=false,dailyGateEnabled=false;
const openedDay=new Set();
async function canWriteStories(){
 if(!/^https?:$/.test(location.protocol)&&!root.BanaAndroid)return false;
 try{
   const target=new URL('https://zxcv10019-max.github.io/b1a4-korean/bana-story-write.json');
   target.searchParams.set('check',String(Date.now()));
   const res=await fetch(target,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(3000)});
   if(!res.ok){mainFlow=false;dailyGateEnabled=false;return false;}
   const cfg=await res.json();
   mainFlow=cfg?.schema===1&&cfg.storyProgressWrite===true&&cfg.storyMainFlow===true;
   dailyGateEnabled=mainFlow&&cfg.storyDailyGate===true;
   return cfg?.schema===1&&cfg.storyProgressWrite===true;
 }catch{mainFlow=false;dailyGateEnabled=false;return false;}
}
const account=()=>root.banaStoryAccountProgress;
async function syncProgress(id,{push=false}={}){
 const t=account(),uid=t?.uid?.();
 if(!uid){if(id!=='device')throw Error('請等原本的帳號同步連線，這一組不會覆寫舊進度。');return false;}
 if(uid!==id||!t.active(id))throw Error('帳號尚未確認，請再試一次。');
 if(push&&!await canWriteStories())throw Error('story-progress-writes-off');
 const remote=await (push?t.submit(id,load(id)):t.read(id));
 const state=S.withLocal(load(id),remote);
 if(!write(id,state))throw Error('無法記下故事進度，其他學習紀錄沒變。');
 return true;
}
const pawSVG='<svg aria-hidden="true" viewBox="0 0 24 24"><g fill="currentColor"><ellipse cx="5" cy="9" rx="2.35" ry="3" transform="rotate(-23 5 9)"/><ellipse cx="10" cy="5" rx="2.5" ry="3"/><ellipse cx="15.7" cy="5.7" rx="2.45" ry="2.95"/><ellipse cx="20" cy="10" rx="2.35" ry="3" transform="rotate(22 20 10)"/><path d="M6 17c0-3 4-6 6-6s6 3 6 6c0 2-1.8 3.1-4 2.1a5 5 0 0 0-4 0C7.8 20.1 6 19 6 17z"/></g></svg>';
function trail(v){
 const wrap=tag('div','','bsf-trail-wrap'),list=tag('ol','','bsf-trail'),b=v?.job?.batch;
 const phase=v?.job?.phase,current=phase?M.offsets[phase]+1:null;
 list.setAttribute('aria-label','第 1 到 7 天的故事進度');
 for(let d=1;d<=7;d++){
  const x=tag('li'),icon=tag('b');icon.innerHTML=pawSVG;
  const stage=Object.keys(M.offsets).find(k=>M.offsets[k]+1===d);
  if(stage&&b?.complete?.[stage])x.dataset.done='1';
  if(current===d)x.setAttribute('aria-current','step');
  x.append(icon,tag('span',String(d)));list.append(x);
 }
 wrap.append(list);
 const fox=tag('div','','bsf-fox');fox.setAttribute('aria-hidden','true');
 const art=tag('span','','bsf-forest-word-fox');
 fox.append(art);wrap.append(fox);
 return wrap;
}
const errorNames={zh:'意思',listen:'聽音',ko:'拼寫',mix:'混淆'};
const name=k=>({D1:'第 1 天・故事與理解',D2:'第 2 天・換情境',D3:'第 3 天・短句填空',D7:'第 7 天・短文認讀'}[k]);
const activeLesson=d=>new Date(d*MS).getUTCDay()!==0;
function getRows(source,d){
 const hook=source==='daily'?root.banaDailyWords:root.banaCourseP1Topik;
 return (hook?.storyRows?.(source==='daily'?iso(d):d)||[]).filter(x=>x.ko&&x.zh);
}
function scan(id,s,d){
 let changed=false;
 for(const item of root.banaCourseP1Topik?.storyReadingErrors?.(d)||[]){
  if(!item.ko||!item.zh||item.day>d)continue;
  changed=M.enqueue(s,item)||changed;
 }
 if(changed)write(id,s);
}
function priorEvidence(d){
 return [...(root.banaDailyWords?.previousMastered?.(iso(d))||[]),
  ...(root.banaDailyWords?.storyPriorAttempts?.(iso(d))||[]),
  ...(root.banaCourseP1Topik?.storyPriorAttempts?.(d)||[]),
  ...(root.banaTopikVerifiedOldWords?.(d)||[])];
}
function prepare(source,d=today()){
 const id=owner(),s=load(id);scan(id,s,d);
 if(activeLesson(d)){
  const rows=getRows(source,d);
  const other=source==='topik'?getRows('daily',d):[];
  if(rows.length){
   const verifiedSet=root.banaUnifiedVocab?.(iso(d)),shared=root.BanaCrossVocabulary?.make(other);
   const freshRows=rows.filter(w=>!verifiedSet?.has(w.ko,w.zh)&&!shared?.has(w.ko,w.zh));
   M.register(s,{day:d,week:week(d),source,rows:freshRows,dailyBudget:25,frequency:root.banaCourseP1Topik?.storyFrequency?.()});
   write(id,s);
  }
 }
 if(source==='topik'){M.reviewBatch(s,d,source);write(id,s);}
 return {id,state:s,jobs:M.due(s,d,source)};
}
function storyTargets(batch){return batch.targets.map(w=>({term:w.ko,definition:w.zh}));}
function find(s,id){return Object.values(s.batches).flatMap(x=>Object.values(x).flat()).find(b=>b.id===id);}
function provider(prompt,options){return callAI(prompt,options);}
function ensureStory(id,job){
 const cacheKey=id+'|'+job.batch.id+'|'+job.phase;
 if(job.batch.stories[job.phase])return Promise.resolve(job.batch.stories[job.phase]);
 if(inflight.has(cacheKey))return inflight.get(cacheKey);
 attempted.add(cacheKey);
 const batch=job.batch,phase=job.phase;
 const task=(async()=>{
   let story;
   if(batch.demo)story=root.BanaStoryDemo.story(phase,phase==='D2'?batch.stories.D1:null);
   else story=await G.generate({targets:storyTargets(batch),phase,previous:phase==='D2'?(batch.stories.D1||batch.variants?.D1):phase==='D7'?(batch.stories.D2||batch.variants?.D2):null,request:typeof getOpenAiKey==='function'&&getOpenAiKey()?provider:undefined});
   if(!batch.demo){
    const now=load(id),row=find(now,batch.id);if(!row)throw Error('找不到這一批故事，原進度仍保留。');
    row.stories[phase]=story;if(!write(id,now))throw Error('故事未能儲存，原進度仍保留。');
   }else batch.stories[phase]=story;
   return story;
 })().finally(()=>inflight.delete(cacheKey));
 inflight.set(cacheKey,task);return task;
}
function getDialog(){
 let dlg=document.getElementById('banaStoryFlowDialog');
 if(!dlg){dlg=tag('dialog','');dlg.id='banaStoryFlowDialog';dlg.setAttribute('aria-labelledby','banaStoryHead');document.body.append(dlg);
  dlg.addEventListener('close',()=>{const old=view;view=null;root.banaTopikPlayer?.stopWithin?.(dlg);old?.trigger?.focus({preventScroll:true});});
 }
 return dlg;
}
function sourceLabel(src){return src==='daily'?'每日單字':'TOPIK 單字';}
function frame(title,desc){
 const dlg=getDialog();dlg.replaceChildren();
 const header=tag('header','','bws-head');
 const copy=tag('div');copy.append(tag('small','🌱 '+sourceLabel(view.source)+'・單字故事'),tag('h2',title));copy.lastChild.id='banaStoryHead';
 header.append(copy,button('回單字練習',()=>dlg.close()));dlg.append(header);
 const body=tag('div','','bws-body');if(view?.job)body.append(trail(view));if(desc)body.append(tag('p',desc,'bws-muted'));dlg.append(body);
 if(!dlg.open)dlg.showModal();
 return body;
}
function remember(v,key,value){const s=v.demo?v.state:load(v.id),b=find(s,v.job.batch.id);if(!b)return false;b.answered[v.job.phase]??={};
 b.answered[v.job.phase][key]=value;
 return v.demo||write(v.id,s);
}
let entered=new Set();
async function warm(source,d){
 const id=owner(),k=id+'|'+d+'|'+source;
 if(entered.has(k))return;
 try{
  if(!await canWriteStories())return;
  if(id!=='device')await syncProgress(id);
  if(owner()!==id||d!==today())return;
  const p=prepare(source,d),j=p.jobs[0];
  if(j&&!j.batch.stories[j.phase]&&typeof getOpenAiKey==='function'&&getOpenAiKey()){
   entered.add(k);
   await ensureStory(id,j);
  }
 }catch{}
}
async function open(source,trigger){
 const id=owner();const pending={source,trigger,id,stage:'loading',modeActions:{},busy:true};view=pending;
 frame('單字故事','正在確認這個帳號的故事進度。');
 try{
   if(!await canWriteStories())throw Error('story-progress-writes-off');
   await syncProgress(id);
   if(view!==pending)return;
   const p=prepare(source);
   if(p.jobs.length)await syncProgress(id,{push:true}); // freeze the shared assignment before drawing
   if(view!==pending)return;
   const job=M.due(load(id),today(),source)[0];
   Object.assign(pending,{job,stage:'study',busy:false});
   if(!job){
    const state=load(id),waiting=Object.values(state.batches).flatMap(slot=>slot[source]||[])
      .filter(x=>x.complete.D1&&!x.complete.D2).sort((a,b)=>a.complete.D1-b.complete.D1)[0];
    frame('單字故事',waiting?'這組第 1 天已完成。第 2 天 '+iso(Math.max(waiting.first+1,waiting.complete.D1+1)).slice(5).replace('-','/')+' 才開放；不必再重做。':'目前沒有到期故事。原本的單字練習照常使用。')
     .append(button('回單字練習',()=>getDialog().close()));return;
   }
 }catch(e){
   if(view!==pending)return;
   frame('無法確認故事進度','沒有覆寫原本的學習紀錄。'+(e.message==='story-assignment-conflict'?'兩台裝置的故事題組不同，先保留各自進度。':e.message==='story-progress-writes-off'?'新故事同步目前已暫停；原本的單字練習照常。':'請確認帳號同步後再試。'))
    .append(button('重試',()=>void open(source,trigger)));
   return;
 }
 await start(view);
}
async function start(v){
 v.failure=null;
 frame(name(v.job.phase),'正在準備這一批原單字的故事，不會改動原字表。');
 try{
  const story=await ensureStory(v.id,v.job);
  if(view!==v)return;v.story=story;
  const b=v.demo?v.job.batch:find(load(v.id),v.job.batch.id), old=b?.answered?.[v.job.phase];
  v.stage=old?.submitted?'practice':v.job.phase==='D1'?'study':'quiz';v.responses={...(old?.responses||{})};v.modeActions={...(old?.practice||{})};v.recallStarted=Object.keys(v.modeActions).length>0;v.errors={...(old?.errors||{})};show(v);
 }catch(e){
  if(view!==v)return;
  v.failure=e;
  const b=frame('故事暫時無法產生',e.code==='NO_PROVIDER'?'目前沒有設定原本單字故事的 AI 金鑰。不會要求你逐篇貼回故事，原練習仍可使用。':e.message+' 原練習仍可使用。');
  if(e.code!=='NO_PROVIDER')b.append(button('重試',()=>void start(v)));
  b.append(button('返回原單字練習',()=>getDialog().close()));
 }
}
function drawWords(b,v){
 const chips=tag('div','','bsf-chips');
 const before=v.demo?new Set():new Set(priorEvidence(v.job.batch.first).map(M.key));
 for(const w of v.job.batch.targets){
  const key=v.job.batch.source==='reading'?(w.learned?'已學・閱讀錯題':'未學・閱讀錯題'):(before.has(w.id)?'已練過・回訪':w.track==='core'?'核心字':'認讀字');
  chips.append(tag('span',w.ko+'・'+key));
 }
 b.append(chips);
}
function passages(body,v,{marked=false,zh=false}={}){
 const sheet=tag('section','','bws-story bsf-paper');
 
 for(const p of v.story.paragraphs){
  const kr=tag('p','','bws-kr');kr.lang='ko';
  if(!marked)kr.textContent=p.plain;
  else{
   let at=0;
   for(const m of p.marks){kr.append(document.createTextNode(p.plain.slice(at,m.start)));const el=tag('mark',m.form);kr.append(el);at=m.end;}
   kr.append(document.createTextNode(p.plain.slice(at)));
  }
  sheet.append(kr);if(zh)sheet.append(tag('p',p.zh,'bws-zh'));
 }
 body.append(sheet);
}
function correctQuestions(v){return v.story.questions.map((q,i)=>v.responses[i]===q.answer);}
function show(v){
 const batch=v.job.batch,phase=v.job.phase;
 const b=frame(name(phase),v.demo?'六字流程示範，不記入進度。':'最多 6 個目標字・原字表與既有練習不變');
 b.dataset.stage=v.stage;
 if(v.stage==='study' || v.stage==='quiz'&&phase!=='D3')b.append(tag('h3',v.story.title));
 if(v.stage==='study'){
  drawWords(b,v);passages(b,v,{marked:true});
  b.append(button('取消高亮，開始作答',()=>{v.stage='quiz';show(v);},'bws-btn primary'));return;
 }
 if(v.stage==='quiz'){
  if(phase!=='D3')passages(b,v); // A cloze must not display the answers alongside it.
  const qwrap=tag('section','','bsf-questions');
  v.story.questions.forEach((q,i)=>{
   const f=tag('fieldset');f.append(tag('legend',(i+1)+'. '+q.prompt));
   q.choices.forEach((x,j)=>{const label=tag('label','','bsf-choice');const ctl=tag('input');ctl.type='radio';ctl.name='bsf-q-'+i;ctl.checked=v.responses?.[i]===j;ctl.oninput=()=>{v.responses[i]=j;};label.append(ctl,tag('span',x));f.append(label);});
   qwrap.append(f);
  });
  const status=tag('p');status.setAttribute('role','status');b.append(qwrap,status,button('交卷後看中文',()=>{
    if(v.story.questions.some((_,i)=>!Number.isInteger(v.responses?.[i]))){status.textContent='先答完全部題目，再看中文。';return;}
    const errors={...(v.errors||{})};
    v.story.questions.forEach((q,i)=>{if(q.answer!==v.responses[i])errors['q:'+i]='mix';});
    v.errors=errors;
    if(!remember(v,'responses',v.responses)||!remember(v,'errors',errors)||!remember(v,'submitted',true)){status.textContent='目前無法儲存，請重試。';return;}
    v.stage='practice';show(v);
  },'bws-btn primary'));return;
 }
 if(v.stage==='practice'){
  passages(b,v,{zh:true});
  const correct=correctQuestions(v), grade=tag('details');
  grade.append(tag('summary','訂正・'+correct.filter(Boolean).length+'/'+correct.length+' 題正確'));
  v.story.questions.forEach((q,i)=>grade.append(tag('p',(i+1)+'. '+(correct[i]?'✓ ':'混淆：')+q.choices[q.answer]+'。'+q.explanation)));b.append(grade);
  if(correct.some(x=>!x)){
    b.append(button('只把這輪再試一次',()=>{
      const keep={};correct.forEach((ok,i)=>{if(ok)keep[i]=v.responses[i];});v.responses=keep;remember(v,'submitted',false);remember(v,'responses',keep);v.stage='quiz';show(v);
    }));return;
  }
  const todo=[];
  for(const w of batch.targets){
    const modes=w.track==='core'&&phase!=='D7'?['zh','ko']:w.track==='recognition'&&phase==='D2'?['zh','listen']:[];
    for(const mode of modes)if(!v.modeActions[w.id+'|'+mode])todo.push({w,mode});
  }
  if(todo.length){
   if(!v.recallStarted){b.append(button('開始單字練習',()=>{v.recallStarted=true;show(v);},'bws-btn primary'));return;}
   drawRecall(b,v,todo[0],todo.length);return;
  }
  b.append(button('完成這個階段',()=>finish(v),'bws-btn primary'));return;
 }
 b.append(tag('p',v.demo?'示範進度不計入你的單字紀錄。':(v.synced?'這個階段已同步。':'這個階段已記在本機。')+' 同日重答不會算成跨日掌握。'));
 if(!v.demo){const s=load(v.id),mastered=batch.targets.filter(w=>M.status(s,w).mastered).length;
   b.append(tag('p','這組跨日已掌握 '+mastered+'/'+batch.targets.length+' 字。'));}
 const observed=[...new Set(Object.values(v.errors||{}).map(k=>errorNames[k]).filter(Boolean))];
 if(observed.length)b.append(tag('p','本階段訂正：'+observed.join('、'),'bsf-feedback'));
 if(v.demo){
  const next=Object.keys(M.offsets)[Object.keys(M.offsets).indexOf(phase)+1];
  if(next)b.append(button('示範 '+name(next),()=>{v.job.phase=next;v.stage='study';v.modeActions={};v.responses={};void start(v);}));
 }else{
  const next=M.due(load(v.id),today(),v.source)[0];
  if(next)b.append(button('下一組故事',()=>void open(v.source,v.trigger)));
 }
 b.append(button('回單字練習',()=>getDialog().close()));
}
function drawRecall(b,v,{w,mode},n,receive){
 const section=tag('section','','bsf-paper');
 const prompt=mode==='zh'?'看韓文，寫中文意思':mode==='ko'?'看中文，默寫韓文':'聽發音，寫中文意思';
 section.append(tag('h3',prompt+'・剩 '+n+' 項'));
 const audio=tag('p');audio.setAttribute('role','status');let played=mode!=='listen';
 if(mode==='listen'){
   const play=button('播放韓文',()=>{
      played=false;submit.disabled=true;
      if(!root.banaTopikPlayer?.play?.(w.ko,play,{status:audio}))audio.textContent='無法播放韓文，這題先不計分。';
   });
   const observe=new MutationObserver(()=>{if(!audio.isConnected){observe.disconnect();return;}
     if(audio.textContent.startsWith('播放完畢')){played=true;submit.disabled=false;field.focus({preventScroll:true});}
   });
   observe.observe(audio,{childList:true,subtree:true,characterData:true});section.append(play,audio);
 }else section.append(tag('p',mode==='ko'?w.zh:w.ko,'bsf-prompt'));
 const form=tag('form'),field=tag('input'),status=tag('p');field.type='text';field.required=true;field.maxLength=120;field.lang=mode==='ko'?'ko':'zh-Hant';field.autocomplete='off';field.setAttribute('aria-label',prompt);status.setAttribute('role','status');
 const submit=tag('button','確認');submit.type='submit';submit.disabled=!played;
 form.append(field,submit);
 form.onsubmit=e=>{e.preventDefault();if(!played)return;const x=field.value,ans=mode==='ko'?w.ko:w.zh;
  const ok=mode==='ko'?M.key(x)===M.key(ans):root.banaChineseMeaning?.compare?.(x,ans)??[ans,...ans.split(/[；、;\/]/)].map(M.key).includes(M.key(x));
  if(receive){receive(ok);return;}
  if(!ok){v.errors??={};v.errors[w.id+'|'+mode]=mode;remember(v,'errors',v.errors);status.textContent=errorNames[mode]+'：再試一次。參考答案：'+ans;status.className='bsf-feedback';field.select();return;}
  v.modeActions[w.id+'|'+mode]=true;
  if(!remember(v,'practice',v.modeActions)){delete v.modeActions[w.id+'|'+mode];status.textContent='目前無法儲存。';return;}
  show(v);
 };
 section.append(form,status);
 // Do not show the glossary above an audio item or a free recall prompt.
 for(const node of [...b.querySelectorAll('details,.bws-story')])node.hidden=true;
 b.append(section);field.focus({preventScroll:true});
}
async function finish(v){
 if(v.busy)return;
 const s=v.demo?v.state:load(v.id),b=find(s,v.job.batch.id),phase=v.job.phase;
 if(!b)return;
 const correct=correctQuestions(v);
 if(correct.some(x=>!x))return;
 const d=v.demo?b.first+M.offsets[phase]:today();
 for(const w of b.targets){
  for(const mode of ['zh','ko','listen'])if(v.modeActions[w.id+'|'+mode]) M.record(s,w,mode,d,true);
 }
 if(phase==='D7'){
   for(const [i,q] of v.story.questions.entries()){
    if(q.kind==='context'&&correct[i])M.record(s,b.targets[q.id],'context',d,true);
   }
   if(b.source==='reading')for(const w of b.targets)if(s.reading[w.id])s.reading[w.id].done=true;
 }
 b.complete[phase]=d;
 if(!v.demo&&!write(v.id,s)){frame('尚未儲存','原練習未受影響，請重新開啟後再試。');return;}
 if(!v.demo){
   v.busy=true;
   frame('正在確認故事進度','只同步這組故事的作答和掌握，不更新其他學習紀錄。');
   try{v.synced=await syncProgress(v.id,{push:true});}
   catch{if(view===v)frame('故事進度尚未同步','本機作答已保留。原學習紀錄沒變；另一台暫時不能接續這組。').append(button('重試同步',()=>void finish(v)));return;}
   finally{v.busy=false;}
   if(view!==v)return;
 }
 v.stage='done';show(v);
}
async function openAssessment(kind,source,trigger){
 const id=owner(),v={id,source,trigger,stage:'assessment'};
 view=v;frame('單字故事抽考','正在確認已完成的故事字表。');
 try{
  if(!await canWriteStories())throw Error('writes-off');
  await syncProgress(id);
  if(view!==v)return;
  const state=load(id);v.quiz=M.assessment(state,today(),kind);
  if(!v.quiz){frame('還沒到抽考','今天可照常做故事；新字量與原本測驗紀錄不會被改動。');return;}
  drawAssessment(v);
 }catch{if(view===v)frame('暫時無法開始抽考','這個功能尚未開放，原本紀錄沒變。');}
}
function drawAssessment(v){
 const q=v.quiz,s=load(v.id),row=(s.assessments??={})[q.id]??={grades:[]};
 const i=row.grades.length,total=q.words.length,title=q.kind==='cycle60'?'三天 60 字':'一週 150 字';
 const b=frame(title,i===total?'已答完，不會把同日抽考計入跨日掌握。':'第 '+(i+1)+'／'+total+' 題。交卷後才會列錯題類型。');
 if(i===total){
  b.append(tag('p','答對 '+row.grades.filter(x=>x.correct).length+'／'+total+' 字。'));
  const wrong=row.grades.flatMap((g,j)=>g.correct?[]:[{g,w:q.words[j]?.word}]);
  if(wrong.length){const f=tag('details');f.append(tag('summary','查看錯題與類型'));wrong.forEach(({g,w})=>f.append(tag('p',errorNames[g.mode]+'：'+(w?.ko||g.word)+' / '+(w?.zh||''))));b.append(f);}
  if(!v.saved)b.append(button('確認同步故事抽考',async()=>{
   if(v.saving)return;v.saving=true;try{v.saved=await syncProgress(v.id,{push:true});if(view===v)drawAssessment(v);}
   catch{if(view===v)b.append(tag('p','抽考保留在這台，尚未同步。','bsf-feedback'));}
   finally{v.saving=false;}
  }));
  else b.append(tag('p','這次故事抽考已同步。'));
  return;
 }
 const item=q.words[i];drawRecall(b,v,{w:item.word,mode:item.mode},total-i,correct=>{
  row.grades.push({word:item.word.id,mode:item.mode,correct});if(write(v.id,s))drawAssessment(v);
 });
}
function launchDemo(trigger){
 const id=owner(),day=today(),s=M.empty(),targets=root.BanaStoryDemo.rows.map(([ko,zh],i)=>({ko,zh,id:M.key(ko),source:'daily',track:i<2?'core':'recognition',first:day}));
 const b={id:'demo',demo:true,first:day,targets,source:'daily',stories:{},answered:{},complete:{}};
 s.batches[day]={daily:[b]};view={source:'daily',trigger,id,job:{batch:b,phase:'D1'},demo:true,state:s,stage:'study',modeActions:{},responses:{}};void start(view);
}
function mount(host,source,d=today()){
 if(!host||d!==today()||host.querySelector(':scope > [data-bana-story-entry]'))return;
 const id=owner(), state=load(id), jobs=M.due(state,d,source);const section=tag('aside','','bsf-entry');
 section.dataset.banaStoryEntry=source;
 section.append(tag('b','🌱 單字故事'),tag('p', jobs.length?'今天可做 '+jobs.length+' 組・同日答對不列入跨日掌握。':'使用這一頁原有單字安排故事與到期複習。'));
 section.append(button('接著讀單字故事',e=>void open(source,e.currentTarget)));
 if(!jobs.length)section.append(button('看六字流程示範',e=>launchDemo(e.currentTarget)));
 for(const [k,title] of [['cycle60','三天 60 字故事抽考'],['week150','一週 150 字故事抽考']]){
  if(M.assessment(state,d,k))section.append(button(title,e=>void openAssessment(k,source,e.currentTarget)));
 }
 if(source==='topik'){
  const found=Object.values(state.reading).filter(x=>!x.done);
  if(found.length){
   const summary=tag('details');summary.append(tag('summary','閱讀生字與到期複習 · '+found.length+' 字'));
   for(const r of found.slice(0,24))summary.append(tag('p',r.ko+'＝'+r.zh+' · '+(r.learned?'已學':'未學')+' · '+iso(r.due).slice(5)));
   section.append(summary);
  }
 }
 host.prepend(section);
 void warm(source,d).then(()=>{
  const k=owner()+'|'+d+'|'+source;
  if(!mainFlow||openedDay.has(k)||!host.isConnected||!host.getClientRects().length||getDialog().open)return;
  const start=section.querySelector('button');if(start){openedDay.add(k);void open(source,start);}
 });

}
function todayGate(d){
 if(!dailyGateEnabled||d!==today()||!activeLesson(d))return null;
 const id=owner(),a=account();if(!a?.active?.(id))return false;
 const state=load(id),groups=state.batches[d];
 if(!groups?.daily?.length||!groups?.topik?.length)return false;
 const mandatory=[...groups.daily,...groups.topik];
 return mandatory.reduce((n,b)=>n+b.targets.length,0)===25&&mandatory.every(b=>b.complete?.D1===d);
}
async function receipt(){
 const a=account(),id=a?.uid?.();if(!id||!a.active(id))return {serverVerified:false};
 const state=await a.read(id),d=today();
 const candidates=Object.values(state.batches).flatMap(slot=>[...(slot.daily||[]),...(slot.topik||[])])
  .filter(b=>b.targets.length===6&&b.complete.D1&&b.answered.D1?.submitted)
  .sort((a,b)=>b.complete.D1-a.complete.D1||a.id.localeCompare(b.id));
 if(!candidates.length)return {serverVerified:true,wordCount:0};
 const b=candidates[0],next=Math.max(b.first+1,b.complete.D1+1);
 return {serverVerified:true,wordCount:6,originalEntry:b.source,dayOne:iso(b.complete.D1),dayTwoAvailable:!b.complete.D2&&d>=next,dayTwoOpens:iso(next),dayTwoComplete:Boolean(b.complete.D2),existingProgressChangedByCheck:false};
}
root.BanaIntegratedStories=Object.freeze({mount,open,launchDemo,prepare,receipt,todayGate,canWriteStories,captureReading:()=>{const id=owner();scan(id,load(id),today());}});
})(window);
