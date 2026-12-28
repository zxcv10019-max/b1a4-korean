const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright');
const {webcrypto}=require('node:crypto');
const files=process.argv.slice(2);
const scriptFor=(html,needle)=>{const p=html.indexOf(needle);assert(p>=0,needle);const i=html.lastIndexOf('<script',p),j=html.indexOf('</script>',p);return html.slice(html.indexOf('>',i)+1,j);};
const uid='qa-owner',d=20800;
const baseRow=(id='batch1',scope='daily',kind='原始故事')=>({
 scope,day:d,kind,phase:'D1',batchId:id,rows:[{ko:'가방',zh:'包包'}],
 story:{title:'原始故事 '+id,scene:'학교',phase:'D1',paragraphs:[{kr:'{{0|가방}}이 있어요.',plain:'가방이 있어요.',zh:'有包包。',marks:[{id:0,form:'가방',start:0,end:2}]},{kr:'학교에 가요.',plain:'학교에 가요.',zh:'去學校。',marks:[]},{kr:'잘 공부해요.',plain:'잘 공부해요.',zh:'好好學習。',marks:[]}],questions:[{kind:'context',id:0,prompt:'가방이 있어요. 가방?',choices:['包包','鉛筆','書','學校'],answer:0,explanation:'包包'}],order:[0]},
 answerReceipts:[{responses:[0],completedDay:d,practice:{'가방|zh':true},errors:{'q:0':'mix'}}]
});
async function testTransport(html,file){
 (0,eval)(scriptFor(html,'<script id="bana-sync-v2-shards-client">'));
 (0,eval)(scriptFor(html,'BANA_STORY_LIBRARY_CLOUD_V1'));
 const L=global.BanaStoryLibrary,P=global.BanaShardPlan,W=global.BanaLanePlan,V=global.BanaV2Logical,S=global.BanaContentStore;
 const C=P.canonical;
 let owner=uid,flag=true,stagingHook=null,tail=Promise.resolve(),commits=0;
 const initial={folders:V.encode({bank:'original'}),stats:V.encode({score:99}),_banaStoryProgressV1:V.encode('legacy-story-progress'),_banaTopikWordHistoryV1:V.encode('original-topik'),opaqueLegacy:{timestampValue:'2026-12-28T00:00:00Z'}};
 const docs=new Map(),pointer='banaSyncV2/'+uid+'/pointers/active';
 const first=await W.plan(uid,initial);
 for(const x of first.docs)docs.set(x.path,structuredClone(x.data));docs.set(first.rootPath,structuredClone(first.doc));
 docs.set(pointer,{schema:2,revision:first.revision,base:first.revision});
 const driver={uid:()=>owner,read:async p=>structuredClone(docs.get(p)||null),watch:()=>()=>{},async createMissing(rows,equal){
  for(const x of rows){assert(x.path.startsWith('banaSyncV2/'+uid+'/'));assert(x.path!==pointer);if(!x.data.laneRevisions)assert(P.size(x.path,x.data)<=P.CAP);else assert(Buffer.byteLength(JSON.stringify(x.data))<8192);
   if(docs.has(x.path))assert(equal(x.data,docs.get(x.path)));else docs.set(x.path,structuredClone(x.data));}
  if(stagingHook){const hook=stagingHook;stagingHook=null;hook();}
 },transaction(work){
  const task=tail.then(async()=>{let result,put=null;result=await work({read:async p=>structuredClone(docs.get(p)||null),put:(p,v)=>{assert.equal(p,pointer);put=v;}});if(put){docs.set(pointer,structuredClone(put));commits++;}return result;});
  tail=task.catch(()=>{});return task;
 }};
 const make=async()=>{
  const store=S.buildStore({uid,driver,lanePlan:W,canonical:C}),logical=V.logical({uid,currentUid:()=>owner,store,canonical:C});await logical.initialize(async()=>{});
  const t=L.transport({uidNow:()=>owner,refFor:logical.refs,transaction:logical.transaction,storage:{getItem:k=>k==='banaSyncOwner'?owner:null},writeAllowed:async()=>flag});
  return {t,logical};
 };
 const a=await make(),b=await make();
 flag=false;let result=await a.t.sync(uid,[baseRow()]);
 assert.equal(result.enabled,false);assert(result.pending);assert.equal(commits,0);
 flag=true;result=await a.t.sync(uid,[baseRow()]);assert(result.enabled&&!result.pending);assert.equal(Object.keys(result.archive.stories).length,1);assert.equal(Object.keys(result.archive.receipts).length,1);assert.equal(commits,1);
 let read=await b.t.read(uid);assert(L.contains(read,result.archive));
 const oldRev=docs.get(pointer).revision;
 const again=await b.t.sync(uid,[baseRow()]);assert.equal(commits,1);assert.equal(docs.get(pointer).revision,oldRev);assert(!again.pending);
 const conflict=baseRow();conflict.answerReceipts=[{responses:[1],completedDay:d}];
 const review=baseRow('review1','topik','回訪故事');review.reviewId='review-id';review.createdAt=d;delete review.batchId;
 await Promise.all([a.t.sync(uid,[conflict]),b.t.sync(uid,[review])]);
 read=await a.t.read(uid);assert.equal(Object.keys(read.stories).length,2);assert.equal(Object.keys(read.receipts).length,3);
 const rows=L.historyRows(read,[],'daily');assert.equal(rows.length,1);assert.equal(rows[0].answerReceipts.length,2);assert(rows[0].completed&&rows[0].cloudVerified);
 const head=docs.get(pointer).revision,fields=await W.verify(async p=>structuredClone(docs.get(p)||null),uid,head);
 for(const [k,v] of Object.entries(initial))assert.equal(C(fields[k]),C(v),k);
 assert.deepEqual(Object.keys(fields).sort(),[...Object.keys(initial),L.FIELD].sort());
 // Abort the pointer update if a gate was revoked after immutable staging.
 stagingHook=()=>flag=false;await assert.rejects(a.t.sync(uid,[baseRow('late')]),/story-library-writes-off/);
 assert.equal(docs.get(pointer).revision,head);flag=true;
 owner='other-account';await assert.rejects(a.t.read(uid),/story-library-owner/);await assert.rejects(a.t.sync(uid,[baseRow('wrong')]),/story-library-owner/);assert.equal(docs.get(pointer).revision,head);owner=uid;
 const corrupted=structuredClone(read),id=Object.keys(corrupted.stories)[0];corrupted.stories[id].story.title='tampered';
 await assert.rejects(L.validate(corrupted),/story-library-format/);
 const malformed=baseRow('malformed');malformed.story.paragraphs=[];
 const demo=baseRow('demo');demo.demo=true;
 const collected=await L.collect([malformed,demo]);assert.equal(collected.skipped,1);assert.equal(Object.keys(collected.archive.stories).length,0);
 console.log(file,'PASS actual V2 shard path, gate off, readback, unchanged legacy typed fields, duplicate retry, concurrent merge, contradictory answers, gate revoked during staging, UID switch, digest mutation and demo exclusion');
}
async function testUI(html,file){
 const model=scriptFor(html,'root.BANAStoryModel=Object.freeze'),library=scriptFor(html,'BANA_STORY_LIBRARY_CLOUD_V1'),integrated=scriptFor(html,'root.BanaIntegratedStories=Object.freeze');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{})});
 const FIELD='_banaStoryLibraryV1';let cloudDoc={legacyAnswers:'untouched'},flag=false,sets=0;
 async function pageFor(local){
  const context=await browser.newContext(),page=await context.newPage();
  await page.route('**/*',r=>{
   const u=r.request().url();if(u==='http://127.0.0.1:45556/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><main id="daily"></main><main id="topik"></main>'});
   if(u.includes('/bana-story-write.json?check='))return r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({schema:1,storyLibraryWrite:flag,storyProgressWrite:false})});
   return r.abort();
  });
  await page.exposeFunction('readServer',()=>structuredClone(cloudDoc));await page.exposeFunction('writeServer',patch=>{assert.deepEqual(Object.keys(patch),[FIELD]);cloudDoc={...cloudDoc,...structuredClone(patch)};sets++;});
  await page.goto('http://127.0.0.1:45556/');await page.addScriptTag({content:model});await page.addScriptTag({content:library});
  await page.evaluate(({uid,d,local,row})=>{
   window.UID=uid;localStorage.setItem('banaSyncOwner',uid);localStorage.setItem('legacyAnswers','original');window.banaDailyMustCloud={uid:()=>UID};
   const snapshot=data=>({exists:true,metadata:{fromCache:false,hasPendingWrites:false},isCurrent:()=>true,data:()=>data});
   const refFor=id=>({uid:id,get:async()=>snapshot(await readServer())});
   window.banaStoryLibraryAccount=BanaStoryLibrary.transport({uidNow:()=>UID,storage:localStorage,refFor,
    transaction:async(work,guard)=>{let patch=null;const result=await work({get:async()=>snapshot(await readServer()),set:(r,v,opts)=>{if(opts.mergeFields.join()!=='_banaStoryLibraryV1')throw Error('wrong-field');patch=v;}});if(patch){await guard();await writeServer(patch);}return result;},
    writeAllowed:()=>BanaIntegratedStories.canWriteStoryLibrary()});
   if(local){
    const p='bana_story_progress_account_preview_v2:',s=BANAStoryModel.empty(),mk=(x,id)=>({...x,id,first:d,source:'daily',track:'recognition'});
    const batch={id:'main',source:'daily',first:d,targets:row.rows.map(w=>mk(w,w.ko)),stories:{D1:row.story},answered:{D1:{submitted:true,responses:{0:0}}},complete:{D1:d}};
    const demo={...batch,id:'demo',demo:true};s.batches[d]={daily:[batch,demo]};
    localStorage.setItem(p+uid,JSON.stringify(s));
    const makeup=BANAStoryModel.empty();makeup.batches[d]={daily:[{...batch,id:'makeup'}]};localStorage.setItem(p+encodeURIComponent(uid+'|makeup|daily|'+d),JSON.stringify(makeup));
    const review={id:'review',key:'key',scope:'topik',day:d,createdAt:d,rows:row.rows,story:row.story,answers:[1]};
    localStorage.setItem('bana_old_word_story_review_v1:'+encodeURIComponent(uid),JSON.stringify([review]));
    localStorage.setItem('bana_story_original_archive_v1:'+encodeURIComponent(uid),JSON.stringify([{scope:'daily',day:d,kind:'原始故事',batchId:'old-archive',phase:'D1',rows:row.rows,story:row.story,archived:true}]));
    localStorage.setItem(p+'different-account',JSON.stringify(s)); // must never import
   }
   window.original=Object.fromEntries(Object.entries(localStorage));
  },{uid,d,local,row:baseRow()});
  await page.addScriptTag({content:integrated});
  await page.evaluate(()=>{BanaIntegratedStories.mountReview(document.getElementById('daily'),'daily');BanaIntegratedStories.mountReview(document.getElementById('topik'),'topik');});
  return page;
 }
 try{
  const phone=await pageFor(true);await phone.getByRole('button',{name:'歷史故事',exact:true}).first().click();
  await phone.getByText('故事雲端停寫・本機保留。已讀回 0 篇雲端故事。').waitFor({timeout:15000});assert.equal(sets,0);
  flag=true;await phone.getByRole('button',{name:'同步故事與作答'}).click();
  await phone.getByText(/雲端已核對：4 篇故事、3 筆作答/).waitFor({timeout:15000});
  assert.equal(sets,1);assert.equal(cloudDoc.legacyAnswers,'untouched');assert.equal(Object.keys(cloudDoc[FIELD].stories).length,4);
  assert.equal(await phone.evaluate(()=>JSON.stringify(Object.fromEntries(Object.entries(localStorage)))===JSON.stringify(original)),true);
  const web=await pageFor(false);await web.getByRole('button',{name:'歷史故事',exact:true}).last().click();
  await web.getByText(/雲端已核對：4 篇故事、3 筆作答/).waitFor({timeout:15000});
  await web.getByText('TOPIK 單字・回訪故事・已作答・雲端核對').waitFor();
  await web.getByRole('button',{name:'重讀這篇'}).click();
  await web.getByText('가방이 있어요.',{exact:true}).waitFor();
  await web.getByRole('button',{name:'顯示中文'}).click();await web.getByText('有包包。',{exact:true}).waitFor();
  await web.getByText('已保存的故事作答 1 筆').click();await web.getByText(/我的答案：鉛筆/).waitFor();
  assert.equal(sets,1);assert.equal(await web.evaluate(()=>JSON.stringify(Object.fromEntries(Object.entries(localStorage)))===JSON.stringify(original)),true);
  // Signed-out transport cannot read or display previously cached account cloud rows.
  await web.evaluate(()=>{UID=null;window.dispatchEvent(new Event('bana-topik-cloud-auth'));});
  await web.locator('#banaStoryFlowDialog[open]').waitFor({state:'detached'});
  await web.getByRole('button',{name:'歷史故事',exact:true}).last().click();
  await web.getByText(/目前沒有可讀的保存故事/).waitFor();
  console.log(file,'PASS actual history button, original+makeup+archive+review exact upload/readback, cloud status, Chinese and answer receipt, unchanged device learning fields, stop switch and signed-out cache guard');
 }finally{await browser.close();}
}
(async()=>{for(const f of files){const html=fs.readFileSync(f,'utf8');await testTransport(html,f);await testUI(html,f);}})().catch(e=>{console.error(e);process.exit(1)});
