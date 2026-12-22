const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(process.env.BANA_STORY_CANDIDATE || 'story-candidate.html','utf8');
const chunks=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const get=k=>chunks.find(x=>x.includes(k));
function sandbox({on=false}={}){
 const store=new Map();let reads=0,writes=0;let cfg=on;
 const V=vm.createContext({TextEncoder,URL,AbortSignal,location:{protocol:'https:'},fetch:async()=>({ok:true,json:async()=>({schema:1,storyProgressWrite:cfg})}),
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
 vm.runInContext(ui+"root.test={open,load,write,syncProgress,pending,markPending,finish,setView:v=>view=v};})(window);",V);
 return {V,store,stats:()=>[reads,writes],set:x=>cfg=x};
}
test('Cloud off allows a real local batch and final answer is stored pending; reopening gate flushes only story state',async()=>{
 const {V,stats,set}=sandbox();
 vm.runInContext("banaDailyWords={storyRows:()=>BanaStoryDemo.rows.map(([ko,zh])=>({ko,zh}))};",V);
 await V.test.open('daily',null);
 a.equal(V.localStarted,true);a.deepEqual(stats(),[0,0]);
 const local=V.test.load('alice'),batch=Object.values(local.batches)[0].daily[0];
 const v={id:'alice',job:{batch,phase:'D1'},story:{questions:[{answer:0}]},responses:{0:0},modeActions:{}};
 V.test.setView(v);await V.test.finish(v);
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
