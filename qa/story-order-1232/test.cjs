const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
for(const f of process.argv.slice(2)){
 const s=fs.readFileSync(f,'utf8');
 const slice=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i);return s.slice(i,j)};
 const order=vm.runInNewContext(slice('function orderedHistory1232','function openStoryHistory')+';orderedHistory1232');
 const mk=(n,day=20814,scope='topik')=>({day,scope,story:{title:'生活故事・偶像短劇・第 '+n+' 集｜測試'},receipt:{a:n}});
 const rows=[mk(3),mk(1),mk(4),mk(5),mk(2),mk(1,20815),mk(2,20815),{day:20814,scope:'topik',story:{title:'原始舊篇'},receipt:{a:9}}];
 const before=JSON.stringify(rows),ordered=order(rows);
 assert.equal(JSON.stringify(ordered.map(x=>x.receipt.a)),JSON.stringify([1,2,1,2,3,4,5,9]));
 assert.equal(JSON.stringify(rows),before);assert(ordered.every(x=>rows.includes(x)));
 const ctx={tag:()=>({children:[],append(...x){this.children.push(...x)}}),document:{createTextNode:x=>({text:x})},readableParagraph:p=>({plain:p.plain,marks:p.marks||[]}),storyGrammarIndex1230:()=>[],grammarMarks1230:(p)=>[{start:p.indexOf('했어요'),end:p.indexOf('했어요')+3,form:'했어요',g:{lesson:9,title:'았어요/었어요/했어요'}},{start:p.indexOf('있지만'),end:p.indexOf('있지만')+3,form:'있지만',g:{lesson:9,title:'지만'}}].filter(x=>x.start>=0),glossaryButton:(v,t,form)=>({word:form}),grammarButton1230:(v,m,caption)=>({grammar:caption,title:m.g.title})};
 const render=vm.runInNewContext(slice('function renderReadableParagraph','function readableChips')+';renderReadableParagraph',ctx);
 const paras=[{plain:'옷을 준비했어요.',marks:[{id:0,start:0,end:1,form:'옷'}]},{plain:'가방을 준비했어요.'},{plain:'시간이 있지만 기다렸어요.'},{plain:'표를 확인했어요.'}];
 const v={},seen=new Set(),nodes=paras.map(p=>render(p,v,[{ko:'옷'}],true,seen));
 const all=nodes.flatMap(x=>x.children);
 assert.equal(all.filter(x=>x.grammar).length,2);assert.equal(all.filter(x=>x.word).length,1);
 assert.equal(all.map(x=>x.text??x.word??x.grammar).join(''),paras.map(p=>p.plain).join(''));
 assert.equal(render(paras[0],v,[],true,new Set()).children.filter(x=>x.grammar).length,1);
 assert.equal(render(paras[0],v,[],false,new Set()).textContent,paras[0].plain);
 assert(s.includes('orderedHistory1232(rows.filter(r=>r.day===Number(select.value)))'));
 assert.equal((s.match(/renderReadableParagraph\(p,v,(?:v\.job\.batch\.targets,marked|targets,true|targets,reading),grammarSeen\)/g)||[]).length,3);
 console.log(f,'PASS screenshot order 3,1,4,5,2 => 1..5; date isolated; same row references and scores; one lesson-pattern label per entire story; yellow words and unmarked text unchanged; new render resets dedup; three reading entry points');
}
