const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const engine=require('./p1-original-engine.js');
const ctx=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync('bana-original-listening/manifest.js','utf8'),ctx);
const data=JSON.parse(JSON.stringify(ctx.window.BanaOriginalListeningManifest));
const bank=engine.prepare(data), used=new Set(), monday=data.activeFromDay+((1-((data.activeFromDay+4)%7)+7)%7);
for(let w=0;w<17;w++){
 for(let d=0;d<6;d++){
  const slot=bank.plan(monday,monday+w*7+d);
  const ids=bank.assign(slot,used,[],[]);
  assert.equal(ids.length,5);assert(bank.compatible(ids,slot));
  ids.forEach(x=>{assert(!used.has(x));used.add(x)});
 }
}
assert.equal(used.size,510);
assert.equal(new Set(data.questions.map(q=>q.type)).size,6);
console.log('17 weeks of distinct five-question assignments verified');
