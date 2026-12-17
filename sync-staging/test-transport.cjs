const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('/opt/codex/cua_node/lib/node_modules/playwright');
const workspace='/workspace/scratch/8ba178a890c5',sdk=workspace+'/BANA-P1-demo-emulator/sdk';
const auth='http://127.0.0.1:49499',db='http://127.0.0.1:48480',project='demo-bana-gate-local';
const docs=db+'/v1/projects/'+project+'/databases/(default)/documents';
const libs=['app','auth','firestore'].map(x=>'<script src="/sdk/firebase-'+x+'-compat.js"></script>').join('');
const binding='<script>firebase.initializeApp({projectId:"'+project+'",apiKey:"fake",authDomain:"fixture.test",appId:"1:5:web:fictional"});firebase.auth().useEmulator("'+auth+'",{disableWarnings:true});firebase.firestore().useEmulator("127.0.0.1",48480);</script>';
const modules=['shard-plan.js','transport.js','driver-emulator.js','renderer-adapter.js'];
const html='<!doctype html><meta charset=utf-8><main>Staging fixture</main>'+libs+binding+modules.map(n=>'<script src="/'+n+'"></script>').join('');
const srv=http.createServer((q,r)=>{
 const n=q.url.slice(1);
 if(n==='app'){r.setHeader('Content-Type','text/html');return r.end(html)}
 if(modules.includes(n)||/^sdk\/firebase-(app|auth|firestore)-compat\.js$/.test(n)){
  r.setHeader('Content-Type','text/javascript');return r.end(fs.readFileSync(n.startsWith('sdk/')?path.join(sdk,path.basename(n)):n));
 }
 r.statusCode=404;r.end();
});
const pw='only-demo-auth123';
async function user(page,email,create=false){
 if(!create)return page.evaluate(([email,pw])=>firebase.auth().signInWithEmailAndPassword(email,pw).then(x=>x.user.uid),[email,pw]);
 const uid=await page.evaluate(([email,pw])=>firebase.auth().createUserWithEmailAndPassword(email,pw).then(x=>x.user.uid),[email,pw]);
 await page.evaluate(()=>firebase.auth().currentUser.sendEmailVerification());
 const codes=await fetch(auth+'/emulator/v1/projects/'+project+'/oobCodes').then(r=>r.json());
 const code=codes.oobCodes.find(x=>x.email===email).oobCode;
 await page.evaluate(async c=>{await firebase.auth().applyActionCode(c);await firebase.auth().currentUser.reload();await firebase.auth().currentUser.getIdToken(true)},code);
 return uid;
}
const run=(page,method,...args)=>page.evaluate(([method,args])=>window.ds[method](...args),[method,args]);
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const port=srv.address().port;
 const browser=await chromium.launch({executablePath:workspace+'/BANA-Forest-20261211-weekly-grammar/browser/chromium',args:['--no-sandbox']});
 try{
  const newPage=async(width)=>{
   const p=await browser.newPage({viewport:{width,height:850}});
   await p.route('**/*',r=>{const u=new URL(r.request().url());return u.hostname==='127.0.0.1'&&[port,49499,48480].includes(Number(u.port))?r.continue():r.abort()});
   await p.goto('http://127.0.0.1:'+port+'/app');return p;
  };
  const web=await newPage(1200),desk=await newPage(1050),phone=await newPage(390),other=await newPage(430);
  const uid=await user(web,'one@bana.test',true);
  for(const p of [desk,phone])assert.equal(await user(p,'one@bana.test'),uid);
  await user(other,'two@bana.test',true);
  for(const p of [web,desk,phone])await p.evaluate(()=>{window.ds=new BanaV2Draft.Store({uid:firebase.auth().currentUser.uid,driver:banaEmulatorDriver(firebase)});});
  const draftFields={
   folders:{stringValue:'假資料 한語'.repeat(52000)},grammarPoints:{stringValue:'只供測試'.repeat(31000)},oneOnOne:{stringValue:'手帳'.repeat(23100)},
   _banaTopikOfficialReviewV1:{stringValue:'fixture record, never copied from user'},_banaDailyMustProgressV1:{stringValue:'practice'},
   unknown:{mapValue:{fields:{exactInt:{integerValue:'9223372036854775807'}}}}
  };
  const base='a'.repeat(64), updateTime='2026-12-17T03:23:30Z';
  const seed=await fetch(docs+'/b1a4StudyData/'+uid,{method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({fields:{revision:{stringValue:base},updateTime:{stringValue:updateTime},original:{stringValue:'keep intact'}}})});
  assert(seed.ok,await seed.clone().text());
  await phone.evaluate(()=>{window.snapshots=[];window.stop=ds.watch(x=>snapshots.push(x?.fields?._banaTopikOfficialReviewV1?.stringValue??'(not active)'),()=>{});});
  await phone.waitForFunction(()=>snapshots.includes('(not active)'));
  assert.equal(await run(desk,'active'),null);
  const q=await run(web,'stage',draftFields);
  assert(q.docs>=10&&q.bytes<=270336&&q.readback);
  assert.deepEqual(await run(desk,'readVersion',q.revision),draftFields);
  assert.equal(await run(phone,'active'),null);
  const e={owner:uid,revision:q.revision,legacyUpdateTime:updateTime,legacyDigest:base,backupDigest:'b'.repeat(64),reopened:true,recordIdsChecked:true,quarantineResolved:true,legacyFrozenAndCompared:true,noUnresolvedConflicts:true,pendingDevices:Object.fromEntries(['web','windows','android'].map(x=>[x,{digest:'c'.repeat(64),verified:true,runningProtocol:2}]))};
  await assert.rejects(run(web,'activateForEmulator',q.revision,{...e,quarantineResolved:false}),/backup-or-records-unverified/);
  await assert.rejects(run(web,'activateForEmulator',q.revision,{...e,legacyDigest:'d'.repeat(64)}),/legacy-changed/);
  assert.equal(await run(phone,'active'),null);
  await run(web,'activateForEmulator',q.revision,e);
  await phone.waitForFunction(()=>snapshots.includes('fixture record, never copied from user'));
  const next={...draftFields,_banaTopikOfficialReviewV1:{stringValue:'new Android result without reopening TOPIK'}};
  const viewed=await run(desk,'save',q.revision,next);assert.equal(viewed.kind,'saved');
  await phone.waitForFunction(()=>snapshots.includes('new Android result without reopening TOPIK'));
  const stale={...draftFields,_banaTopikOfficialReviewV1:{stringValue:'stale conflict must remain separate'}};
  const conflict=await run(web,'save',q.revision,stale);
  assert.equal(conflict.kind,'conflict-retained');
  assert.deepEqual(await run(phone,'readVersion',conflict.revision),stale);
  assert.deepEqual((await run(phone,'active')).fields,next);
  const root='banaSyncV2/'+uid;
  const tryRead=(p,relative)=>p.evaluate(async r=>{try{await firebase.firestore().doc(r).get({source:'server'});return 'allowed';}catch(e){return e.code;}},relative);
  assert.equal(await tryRead(other,root+'/pointers/active'),'permission-denied');
  assert.equal(await tryRead(other,root+'/versions/'+q.revision),'permission-denied');
  assert.equal(await tryRead(other,'b1a4StudyData/'+uid),'permission-denied');
  assert.equal(await tryRead(web,'unknown/'+uid),'permission-denied');
  const denied=await web.evaluate(u=>firebase.firestore().doc('b1a4StudyData/'+u).set({erase:true}).then(()=>false,e=>e.code==='permission-denied'),uid);
  assert(denied);
  const adapted=await desk.evaluate(async()=>{
   const v=BanaV2RendererDraft.create(firebase,ds),uid=firebase.auth().currentUser.uid;
   const ref=v.doc(uid);
   await v.runTransaction(async tx=>{
    const d=(await tx.get(ref)).data();
    if(d._banaTopikOfficialReviewV1!=='new Android result without reopening TOPIK')throw Error('typed snapshot wrong');
    tx.set(ref,{_banaDailyMustProgressV1:'Android adapter received this'}, {mergeFields:['_banaDailyMustProgressV1']});
   });
   return (await ref.get()).data()._banaDailyMustProgressV1;
  });
  assert.equal(adapted,'Android adapter received this');
  assert.deepEqual((await run(phone,'active')).fields.unknown,draftFields.unknown);
  const forbidden=await web.evaluate(async()=>{
   const v=BanaV2RendererDraft.create(firebase,ds),ref=v.doc(firebase.auth().currentUser.uid);
   try{await v.runTransaction(async tx=>{await tx.get(ref);tx.set(ref,{unknown:firebase.firestore.FieldValue.delete()},{merge:true});});return 'unexpected';}
   catch(e){return e.code;}
  });
  assert.equal(forbidden,'legacy-delete-blocked');
  const orig=await web.evaluate(u=>firebase.firestore().doc('b1a4StudyData/'+u).get({source:'server'}).then(x=>x.data().original),uid);
  assert.equal(orig,'keep intact');
  console.log(JSON.stringify({passed:true,stagedDocs:q.docs,largest:q.bytes,activeUnaffectedUntilGate:true,simulatedAndroidReceivedRealtime:true,conflictCopyRetained:true,foreignPathsDenied:true,oldUnchanged:true,rendererAdapterTypedMerge:true,preciseUnknownFieldPreserved:true}));
 }finally{await browser.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1}); 
