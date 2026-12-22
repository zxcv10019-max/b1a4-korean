const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(process.env.BANA_STORY_CANDIDATE || 'story-candidate.html','utf8');
const chunks=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const get=k=>chunks.find(x=>x.includes(k));
function sandbox({on=false}={}){
 const store=new Map();let reads=0,writes=0;let cfg=on;
 const V=vm.createContext({TextEncoder,URL,AbortSignal,Date:class extends Date{static now(){return Date.parse('2026-12-22T02:00:00Z');}},location:{protocol:'https:'},fetch:async()=>({ok:true,json:async()=>({schema:1,storyProgressWrite:cfg})}),
  localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
  banaDailyMustCloud:{uid:()=> 'alice'},
  banaStoryAccountProgress:{uid:()=> 'alice',active:()=>true,read:async()=>{reads++;return V.BANAStoryModel.empty()},submit:async(id,s)=>{writes++;return V.BanaStorySync.project(s)}}});
 V.window=V;
 for(const k of ['root.BANAStoryModel=','root.BanaStoryGenerator=','root.BanaStoryDemo=','root.BanaStorySync='])vm.runInContext(get(k),V);
 const raw=get('function ensureStory(id,job)');
 let ui=raw.slice(0,raw.lastIndexOf('})(window)'));
 ui=ui.replace('function frame(title,desc){','function originalFrame(title,desc){');
 const injection='function frame(title,desc){globalThis.lastTitle=title;return {append(){}};}';
 ui=ui.replace('function button(txt,fn,cls=',injection+'function button(txt,fn,cls=');
 ui=ui.replace(' await start(view);',' globalThis.localStarted=Boolean(view.job);');
 ui=ui.replace("v.stage='done';show(v);","v.stage='done';globalThis.finished=true;").replace("if(view===v&&v.stage==='done')show(v);","");
 vm.runInContext(ui+"root.test={open,ensureStory,load,write,remember,syncProgress,pending,markPending,finish,setView:v=>view=v};})(window);",V);
 return {V,store,stats:()=>[reads,writes],set:x=>cfg=x};
}
test('Cloud off allows a real local batch and final answer is stored pending; reopening gate flushes only story state',async()=>{
 const {V,stats,set}=sandbox();
 vm.runInContext("banaDailyWords={storyRows:()=>Array.from({length:30},(_,i)=>({ko:'연습'+String.fromCharCode(0xac00+i),zh:'練習'+i}))};",V);
 await V.test.open('daily',null);
 a.equal(V.localStarted,true);a.deepEqual(stats(),[0,0]);
 const local=V.test.load('alice'),batch=Object.values(local.batches)[0].daily[0];
 const v={id:'alice',job:{batch,phase:'D1'},story:{questions:[{answer:0}]},responses:{0:0},modeActions:{}};
 V.test.setView(v);a.equal(V.test.remember(v,'responses',v.responses),true);a.equal(V.test.remember(v,'submitted',true),true);
 a.equal(Object.values(V.test.load('alice').batches)[0].daily[0].answered.D1.responses[0],0);
 await V.test.finish(v);
 a.equal(V.finished,true);a.equal(V.test.pending('alice'),true);a.deepEqual(stats(),[0,0]);
 a.ok(Object.values(V.test.load('alice').batches)[0].daily[0].complete.D1);
 set(true);
 await V.test.syncProgress('alice',{push:true});
 a.deepEqual(stats(),[0,1]);a.equal(V.test.pending('alice'),false);
});
test('All four fixed-sample stages validate; every option has a unique index and distinct spelling',()=>{
 const {V}=sandbox();let prev;
 for(const phase of ['D1','D2','D3','D7']){
  const s=V.BanaStoryDemo.story(phase,phase==='D2'?prev:undefined,()=>0.37);
  if(phase==='D1')prev=s;
  a.equal(s.paragraphs.length,4);
  for(const q of s.questions){a.equal(new Set(q.choices).size,q.choices.length);a.ok(q.choices[q.answer]);}
 }
});
test('The existing cloud transaction cannot write anything with its safety gate off and writes only the story field when open',async()=>{
 const {V,set}=sandbox();
 let calls=0,fields=[];
 const other={legacy:'untouched',p1:'untouched'},ref={};
 const tx={get:async()=>({exists:true,data:()=>other}),set:(r,d,o)=>{calls++;fields=o.mergeFields;a.equal(Object.keys(d).join(),'_banaStoryProgressV1');}};
 const t=V.BanaStorySync.transport({uidNow:()=> 'alice',storage:{getItem:()=> 'alice'},refFor:()=>ref,transaction:fn=>fn(tx),writeAllowed:()=>V.BanaIntegratedStories.canWriteStories()});
 await a.rejects(t.submit('alice',V.BANAStoryModel.empty()),/story-progress-writes-off/);
 a.equal(calls,0);
 set(true);await t.submit('alice',V.BANAStoryModel.empty());a.equal(calls,1);a.equal(fields.join(),'_banaStoryProgressV1');a.deepEqual(other,{legacy:'untouched',p1:'untouched'});
});

test('Cloud failures leave local answers pending and retain prior choices',async()=>{
 const {V,set}=sandbox();
 vm.runInContext("banaDailyWords={storyRows:()=>Array.from({length:30},(_,i)=>({ko:'연습'+String.fromCharCode(0xac00+i),zh:'練習'+i}))};",V);
 await V.test.open('daily',null);
 const b=Object.values(V.test.load('alice').batches)[0].daily[0];
 const v={id:'alice',job:{batch:b,phase:'D1'},story:{questions:[{answer:0}]},responses:{0:0},modeActions:{}};
 V.test.setView(v);V.test.remember(v,'responses',v.responses);V.test.remember(v,'submitted',true);
 set(true);V.banaStoryAccountProgress.submit=async()=>{throw Error('story-assignment-conflict');};
 await V.test.finish(v);
 a.equal(v.syncConflict,true);a.equal(V.test.pending('alice'),true);
 a.equal(Object.values(V.test.load('alice').batches)[0].daily[0].answered.D1.responses[0],0);
});
test('Context validator distinguishes bad sentence, wrong meaning, and two valid choices',async()=>{
 const {V}=sandbox(),sample=V.BanaStoryDemo.story('D1',undefined,()=>0.37);
 const targets=Array.from(V.BanaStoryDemo.rows,([term,definition])=>({term,definition}));
 targets[5].definition='聯絡；聯繫';
 const raw=JSON.parse(JSON.stringify(sample));
 const at=raw.questions.findIndex(q=>q.kind==='context'),row=raw.questions[at];
 const cases=[
  ['STORY_CONTEXT_SENTENCE',q=>{q.prompt='另一個句子';}],
  ['STORY_CONTEXT_MEANING',q=>{q.choices[q.answer]='寄送包裹';}],
  ['STORY_CONTEXT_AMBIGUOUS',q=>{q.choices[(q.answer+1)%q.choices.length]='聯繫';}]
 ];
 for(const [code,touch] of cases){
  const variant=JSON.parse(JSON.stringify(raw));touch(variant.questions[at]);
  a.throws(()=>V.BanaStoryGenerator.validate(variant,{targets,phase:'D1'}),e=>e.code===code&&e.diagnostic.targetIndex===row.id&&e.diagnostic.matchingSentenceIndices.length===1);
 }
});
test('Both verified 30-word lanes become five groups of six, and retain different glosses as separate identities',()=>{
 const {V}=sandbox();const d=20809;
 const result=vm.runInContext(`(()=>{
  const M=BANAStoryModel,s=M.empty(),d=20809,a=Array.from({length:30},(_,i)=>({ko:'연습'+String.fromCharCode(0xac00+i),zh:'每日'+i}));
  a[1].ko=a[0].ko;
  const t=a.map((w,i)=>({ko:i===0?w.ko:'시험'+String.fromCharCode(0xac00+i),zh:'檢定'+i}));
  const A=M.registerLocked(s,{day:d,source:'daily',rows:a}),B=M.registerLocked(s,{day:d,source:'topik',rows:t});
  return JSON.stringify({A:A.map(x=>x.targets.length),B:B.map(x=>x.targets.length),unique:new Set([...A,...B].flatMap(x=>x.targets.map(w=>w.id))).size,project:Object.values(BanaStorySync.project(s).batches[d]).flat().length});
 })()`,V);
 a.deepEqual(JSON.parse(result),{A:[6,6,6,6,6],B:[6,6,6,6,6],unique:60,project:10});
});
test('Both locked routes can locally generate all four real-word stages, with cloud writes off, then save a real answer',async()=>{
 const {V,stats}=sandbox();
 const rows=Array.from({length:30},(_,i)=>({ko:'연습'+String.fromCharCode(0xac00+i),zh:'本機字義'+i}));
 V.banaDailyWords={storyRows:()=>rows};
 V.banaCourseP1Topik={storyRows:()=>rows.map(w=>({...w,ko:'시험'+w.ko}))};
 V.banaTopikCrossReady=()=>true;
 for(const track of ['daily','topik']){
  await V.test.open(track,null);
  const batch=Object.values(V.test.load('alice').batches)[0][track][0];
  const targets=Array.from(batch.targets,w=>({term:w.ko,definition:w.zh}));
  let prev;
  for(const phase of ['D1','D2','D3','D7']){
   const story=await V.test.ensureStory('alice',{batch:{...batch,stories:{...(phase==='D2'?{D1:prev}:phase==='D7'?{D2:prev}:{})}},phase});
   a.match(Object.values(V.test.load('alice').batches)[0][track][0].stories[phase].title,/本機短篇/);
   a.match(story.title,/本機短篇/);a.equal(story.order.length,6);
   a.equal(story.paragraphs.length,4);a.ok(story.questions.every(q=>q.choices[q.answer]));
   if(phase==='D1'){
    const v={id:'alice',job:{batch,phase},story,responses:{0:story.questions[0].answer},modeActions:{}};
    V.test.setView(v);a.equal(V.test.remember(v,'responses',v.responses),true);
    a.equal(Object.values(V.test.load('alice').batches)[0][track][0].answered.D1.responses[0],v.responses[0]);
   }
   prev=story;
  }
 }
 a.deepEqual(stats(),[0,0]);
});
