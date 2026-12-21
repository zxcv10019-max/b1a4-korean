const a=require('node:assert/strict');require('./model');require('./generator');require('./demo');
const M=BANAStoryModel,s=M.empty(),day=20801-(new Date(20801*86400000).getUTCDay()+6)%7;
const items=Array.from({length:350},(_,i)=>({ko:'가'+String.fromCharCode(0xac00+i),zh:'試義'+i}));
for(let i=0;i<6;i++){
 const daily=items.slice(i*45,i*45+22),topik=[daily[0],...items.slice(i*45+22,i*45+45)];
 M.register(s,{day:day+i,week:day,source:'daily',rows:daily,dailyBudget:25});
 M.register(s,{day:day+i,week:day,source:'topik',rows:topik,reserved:daily,dailyBudget:25});
}
const words=Object.values(s.weeks[day]);a.equal(words.length,150);a.equal(words.filter(w=>w.track==='core').length,50);a.equal(words.filter(w=>w.track==='recognition').length,100);
const b=s.batches[day].daily[0],core=words.find(w=>w.track==='core'&&w.first===day),rec=words.find(w=>w.track==='recognition'&&w.first===day);
for(let i=0;i<3;i++){M.record(s,core,'zh',day,true);M.record(s,core,'ko',day,true);}
a.equal(M.status(s,core).dates.length,1);a.equal(M.status(s,core).mastered,false);
for(let i=1;i<=2;i++){M.record(s,core,'zh',day+i,true);M.record(s,core,'ko',day+i,true);}
a.equal(M.status(s,core).mastered,true);
a.equal(M.record(s,rec,'listen',day,true),false);a.equal(M.record(s,rec,'ko',day+1,true),false);
M.record(s,rec,'zh',day+1,true);M.record(s,rec,'listen',day+1,true);
a.equal(M.status(s,rec).mastered,false);a.equal(M.record(s,rec,'context',day+5,true),false);
M.record(s,rec,'context',day+6,true);a.equal(M.status(s,rec).mastered,true);
b.complete.D1=day+2;a.equal(M.due(s,day+2,'daily').some(x=>x.batch.id===b.id),false);
a.equal(M.due(s,day+3,'daily').find(x=>x.batch.id===b.id).phase,'D2');
M.enqueue(s,{ko:'화분',zh:'盆栽',learned:false,day,sentence:'화분을 돌봅니다.',ref:'x'});
M.reviewBatch(s,day+1,'topik');a.equal(s.batches[day+1].reading[0].targets[0].newWord,false);
a.equal(Object.keys(s.weeks[day]).length,150);
const d1=BanaStoryDemo.story('D1'),d2=BanaStoryDemo.story('D2',d1),d7=BanaStoryDemo.story('D7',d2);
a.notDeepEqual(d1.order,d2.order);a.equal(d7.questions.filter(q=>q.kind==='context').length,6);
a.throws(()=>BanaStoryGenerator.validate({...d1,paragraphs:d1.paragraphs.map((p,i)=>i===0?{...p,kr:p.kr.replace('{{0|비}}','{{0|버스}}')}:p)},{targets:BanaStoryDemo.rows.map(([term,definition])=>({term,definition})),phase:'D1'}),/詞形/);
console.log('PASS 150, cross-day core and recognition, no model mutations to original bank, reading queue, story marker guard');
for(const [d,slot] of Object.entries(s.batches))for(const k of ['daily','topik'])for(const b of slot[k]||[])b.complete.D1=Number(d);
for(const [k,n] of [['cycle60',60],['week150',150]]){
 const x=M.assessment(s,day+5,k);a.equal(x.words.length,n);
 a.equal(new Set(x.words.map(q=>q.word.id)).size,n);
 a.equal(x.words.some(q=>q.word.track==='recognition'&&q.mode==='ko'),false);
}
console.log('PASS assessment plan: 60 / 150, recognition never asks for Korean dictation');
