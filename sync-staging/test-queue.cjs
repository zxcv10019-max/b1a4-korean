const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('/opt/codex/cua_node/lib/node_modules/playwright');
const files=['pending-queue.js','shard-plan.js'];
const site=http.createServer((req,res)=>{
 if(req.url==='/'){res.setHeader('content-type','text/html');res.end('<meta charset=utf-8>'+files.map(s=>'<script src="/'+s+'"></script>').join(''));return;}
 const f=req.url.slice(1);if(files.includes(f)){res.setHeader('content-type','application/javascript');res.end(fs.readFileSync(f));return;}res.statusCode=404;res.end();
});
(async()=>{
 await new Promise(r=>site.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:'/workspace/scratch/8ba178a890c5/BANA-Forest-20261211-weekly-grammar/browser/chromium',args:['--no-sandbox']});
 try{
  const p=await browser.newPage(),url='http://127.0.0.1:'+site.address().port;
  async function open(online,conflict=false){
   await p.goto(url);
   await p.evaluate(([online,conflict])=>{
    const uid='fakePatient';window.calls=0;
    const store={uid,driver:{stagingOnly:true},check:()=>true,plan:fields=>BanaShardPlan.build(uid,fields),
     save:async(expected,fields)=>{
      ++window.calls;if(!online)throw Object.assign(Error('offline'),{code:'unavailable'});
      const draft=await BanaShardPlan.build(uid,fields);
      return {kind:conflict?'conflict-retained':'saved',revision:draft.revision,active:'c'.repeat(64)};
     }};
    window.localJournal=BanaV2QueueDraft.browserJournal(indexedDB);
    window.queue=new BanaV2QueueDraft.Queue(store,localJournal);
   },[online,conflict]);
  }
  const event=[('a').repeat(64),{_banaDailyMustProgressV1:{stringValue:'fixture entered offline'}}];
  await open(false);
  await p.evaluate(async a=>{await queue.capture(...a);await queue.capture(...a);},event);
  let rows=()=>p.evaluate(()=>localJournal.list('fakePatient'));
  let replay=()=>p.evaluate(()=>queue.drain());
  assert.equal((await rows()).length,1);
  assert.equal((await replay())[0].state,'still-local');
  await open(true);assert.equal((await rows()).length,1);
  assert.equal((await replay())[0].state,'saved');assert.deepEqual(await replay(),[]);
  assert.equal(await p.evaluate(()=>window.calls),1);
  await open(true,true);await p.evaluate(async a=>{await queue.capture(...a);},event);
  assert.equal((await replay())[0].state,'conflict-held');
  await open(true);assert.equal((await rows())[0].state,'conflict-held');assert.deepEqual(await replay(),[]);
  console.log('New V2 queue draft: browser IndexedDB reload retains proposed change; reconnect sends once; conflict retained, not silently retried.');
 }finally{await browser.close();site.close();}
})().catch(e=>{console.error(e);site.close();process.exitCode=1});
