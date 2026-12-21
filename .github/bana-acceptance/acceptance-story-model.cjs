const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=path.resolve(process.env.STORY_COMPONENTS||'patched');
for(const n of ['model','generator','demo'])require(path.join(src,n+'.js'));
const {BANAStoryModel:M,BanaStoryGenerator:G,BanaStoryDemo:D}=global;
const output=path.resolve(process.env.STORY_EVIDENCE||'evidence');fs.mkdirSync(output,{recursive:true});
const rows=[];function record(test,input,expected,actual,pass=true){rows.push({test,input,expected,actual,pass,evidence:'story-model-results.json'});fs.writeFileSync(path.join(output,'story-model-results.json'),JSON.stringify(rows,null,2));console.log(pass?'PASS':'FAIL',test,actual);}
(async()=>{
const day=20808;
const core={id:'비',ko:'비',zh:'雨',first:day,track:'core'};
const rec={id:'버스',ko:'버스',zh:'公車',first:day,track:'recognition'};
const s=M.empty(),coreDay=d=>['zh','ko'].forEach(k=>a.equal(M.record(s,core,k,d,true),true));
for(let i=0;i<4;i++)coreDay(day);
a.deepEqual(M.status(s,core).dates,[day]);a.equal(M.status(s,core).mastered,false);
coreDay(day+1);a.equal(M.status(s,core).mastered,false);
coreDay(day+2);a.equal(M.status(s,core).mastered,true);
record('核心字掌握跨三日','비，第1天雙向重答4次，第2、3天各正確一次','第1、2天未掌握；第3天才掌握','1 日 → 2 日 → 3 日，第 3 日才通過');
for(const k of ['zh','listen','context'])a.equal(M.record(s,rec,k,day,true),false);
a.equal(M.record(s,rec,'ko',day+1,true),false);
M.record(s,rec,'zh',day+1,true);a.equal(M.status(s,rec).mastered,false);
a.equal(M.record(s,rec,'context',day+5,true),false);
M.record(s,rec,'listen',day+1,true);a.equal(M.status(s,rec).mastered,false);
M.record(s,rec,'context',day+6,true);a.equal(M.status(s,rec).mastered,true);
const partial=M.empty();M.record(partial,rec,'zh',day+1,true);M.record(partial,rec,'context',day+6,true);a.equal(M.status(partial,rec).mastered,false);
record('認讀：看字、聽音＋第7天短文','버스，嘗試第1天全過、第6天提前短文、及缺聽音對照','只在第2天看字與聽音都過＋第7天短文過才掌握；不接受韓文默寫取代','當天、提前或缺聽音都不計；三項完整才掌握');
const target=D.rows.map(([term,definition])=>({term,definition}));
const first=D.story('D1',null,()=>0);
const batch={id:day+':daily:0',first:day,source:'daily',targets:target.map(x=>({id:x.term})),stories:{},answered:{},complete:{}};
const schedule=M.empty();schedule.batches[day]={daily:[batch]};
const phases=[[0,'D1'],[1,'D2'],[2,'D3'],[6,'D7']];
for(const [i,[n,k]] of phases.entries()){
 if(i>0)a.deepEqual(M.due(schedule,day+n-1,'daily'),[]);
 a.equal(M.due(schedule,day+n,'daily')[0].phase,k);
 batch.complete[k]=day+n;
}
a.deepEqual(M.due(schedule,day+6,'daily'),[]);
record('同一組六字的跨日排程',target.map(x=>x.term).join('、'),'D1、D2、D3、D7 順序，不提前','各指定日恰好解鎖；提前均沒有到期題');
const fixtures=[()=>0,()=>.38,()=>.99999];
const variants=fixtures.map(seed=>D.story('D1',null,seed)),before=JSON.stringify(first);
let outputs=[];
for(const rng of fixtures){
 const shuffled=G.shuffleChoices(first,rng);
 a.equal(JSON.stringify(first),before);
 a.deepEqual(shuffled.questions.map(q=>q.choices[q.answer]),first.questions.map(q=>q.choices[q.answer]));
 const made=await G.generate({targets:target,phase:'D1',request:async()=>JSON.stringify(first),rng});
 a.deepEqual(made.questions.map(q=>q.choices[q.answer]),first.questions.map(q=>q.choices[q.answer]));
 outputs.push(made.questions.map(q=>q.answer+1).join('/'));
}
a.equal(new Set(variants.map(x=>x.questions.map(q=>q.answer).join())).size,3);
a.equal(new Set(outputs).size,3);
record('隨機位置和正解一致','固定相同題目＋三組受控亂數','示範與生成器都改變位置，但不更改正解與原題目','生成器的正解位置序列 '+outputs.join('、'));
const unmarked={...first,paragraphs:first.paragraphs.map((p,i)=>i===0?{...p,kr:p.kr.replace('{{0|비}}','비')}:p)};
a.equal(G.validate(unmarked,{targets:target,phase:'D1'}).paragraphs[0].marks.some(x=>x.id===0),true);
const wrong={...first,paragraphs:first.paragraphs.map((p,i)=>i===0?{...p,kr:p.kr.replace('{{0|비}}','{{0|버스}}')}:p)};
a.throws(()=>G.validate(wrong,{targets:target,phase:'D1'}),/詞形/);
const missing={...first,paragraphs:first.paragraphs.map((p,i)=>i===0?{...p,kr:p.kr.replace('{{0|비}}가 와서','날이 흐려서')}:p)};
a.throws(()=>G.validate(missing,{targets:target,phase:'D1'}),/指定單字：비/);
let attempts=0;const fixed=await G.generate({targets:target,phase:'D1',request:async()=>JSON.stringify(++attempts===1?missing:unmarked),rng:()=>0});
a.equal(fixed.order.length,6);a.equal(attempts,2);
await a.rejects(G.generate({targets:target,phase:'D1',request:async()=>JSON.stringify(missing)}),/指定單字：비/);
record('韓文標記與漏字防護','비 只漏標／錯標成 버스／正文真漏字／第一次生成不完整','只修補唯一完全匹配，錯標與真漏字不放行；有限重試可救回','漏標修復，錯標及漏字被拒，第二次有效才回傳');
})().catch(e=>{record('故事模型驗收中止',src,'各斷言通過',String(e),false);console.error(e);process.exit(1);});
