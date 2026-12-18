const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const file of ['stage/index.html','stage/desktop.html','stage/android.html']){
 const html=fs.readFileSync(file,'utf8'), js=html.split('<script id="bana-topik-word-ready-model">')[1].split('</script>')[0];
 const codec={same:(a,b)=>Boolean(a&&b&&JSON.stringify(a.rows)===JSON.stringify(b.rows)),encode:JSON.stringify,current:JSON.parse,merge:(d,a,b)=>a||b};
 const box={tpAuto:{decode:()=>null,join:()=>null,encode:()=>''}};box.window=box;
 vm.runInNewContext(js,box);
 const a=html.indexOf('const tpAutoHasAnswers='),b=html.indexOf('\n}',html.indexOf('function tpAutoCompute(',a))+2;
 assert.ok(a>=0&&b>a);
 vm.runInContext(html.slice(a,b),box);box.BanaTopikTodaySync=codec;
 const m=box.BanaTopikWordReady,pool=['경찰','학교','답장',...Array.from({length:50},(_,i)=>'단어'+i)];
 const make=keys=>({day:123,rows:keys.map(k=>[k,'意思']),recognition:[],dictation:[],seen:[],missed:[]});
 const previous=make(pool.slice(0,30)), opt={old:null,own:null,remote:previous,pool,learned:[],reserved:['경 찰','답장'],held:false,api:codec};
 const r=m.select(opt);
 assert.equal(r.kind,'fresh');assert.equal(r.keys.length,30);assert.ok(!r.keys.includes('경찰')&&!r.keys.includes('답장'));assert.ok(r.keys.includes('학교'));
 assert.equal(r.base,JSON.stringify(previous));
 const local={day:123,emptyBasis:r.base,words:make(r.keys),payload:null};
 const send=remote=>box.tpAutoCompute({practice:null,words:JSON.stringify(remote)},local);
 assert.equal(send(previous).words,JSON.stringify(local.words));
 const answered={...previous,dictation:['경찰']};assert.equal(send(answered).words,JSON.stringify(answered),'late answers must prevent overwriting');
 const other=make(pool.slice(1,31));assert.equal(send(other).words,JSON.stringify(other),'newer remote assignment is not overwritten');
 assert.equal(m.select({...opt,old:{passed:['경찰']}}).kind,'keep');
 assert.equal(m.select({...opt,remote:answered}).kind,'receive');
 assert.equal(m.select({...opt,held:true}).kind,'keep');
 assert.equal(m.select({...opt,reserved:[]}).kind,'receive');
 console.log(file, '30 distinct words; pending cloud replacement verified, answered/newer rows untouched');
}
