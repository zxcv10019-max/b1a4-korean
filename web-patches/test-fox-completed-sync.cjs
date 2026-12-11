const fs=require('node:fs');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {FoxSync,merge,fromSession}=require('./fox-completed-sync-core.js');

function fixture(complete,uid='fixture-uid'){
  const signed={uid,field:[],writes:0};
  const keys=n=>Array.from({length:n},(_,i)=>i.toString(16).padStart(32,'0'));
  function make(local,owner=''){
    const cache=new Map();let savedOwner=owner;
    const s=new FoxSync({
      readOwner:()=>savedOwner,storeOwner:v=>{savedOwner=v;},
      read:k=>cache.get(k),store:(k,v)=>cache.set(k,v),
      collect:()=>local,status:()=>{},changed:()=>{},
      write:async(user,words,active)=>{assert.equal(user,signed.uid);if(!active())return null;
        signed.writes++;signed.field=merge(signed.field,words);return signed.field;},
    });
    return {s,owner:()=>savedOwner,cache};
  }
  return {signed,keys,make,a:make(keys(complete)),b:make(keys(10))};
}
async function coreTest(){
  const {signed,keys,a,b,make}=fixture(40);
  assert.deepEqual(fromSession({phase:'quiz',keys:['kept-local'],passed:{0:{spell:true,translate:true}}}),[]);
  assert.deepEqual(fromSession({phase:'story',keys:['valid','not-pass'],passed:{0:{spell:true,translate:true},1:{spell:true}}}),['valid']);
  for(const phone of [a,b]){
    phone.s.begin(null,null);phone.s.changed();
    phone.s.observe('untrusted',keys(40));
    assert.equal(phone.owner(),'');assert.equal(phone.cache.size,0);
  }
  assert.equal(signed.writes,0);
  a.s.begin(signed.uid,signed.uid);b.s.begin(signed.uid,signed.uid);
  a.s.observe(signed.uid,[]);b.s.observe(signed.uid,[]);
  await Promise.all([a.s.flush(),b.s.flush()]);
  assert.equal(signed.field.length,40);
  b.s.observe(signed.uid,signed.field);
  assert.equal(b.s.have.size,40);
  a.s.observe(signed.uid,keys(10));b.s.observe(signed.uid,keys(10));
  assert.equal(a.s.have.size,40);assert.equal(b.s.have.size,40);
  const different=make(Array.from({length:10},(_,i)=>(i+40).toString(16).padStart(32,'0')));
  different.s.begin(signed.uid,signed.uid);different.s.observe(signed.uid,signed.field);
  await different.s.flush();
  assert.equal(signed.field.length,50);
  const foreign=make(keys(80),'owner');
  const count=signed.writes;
  foreign.s.begin(signed.uid,'owner');foreign.s.observe(signed.uid,signed.field);
  assert.equal(foreign.s.claim(),false);
  await foreign.s.flush();
  assert.equal(signed.writes,count);
  assert.equal(foreign.s.have.size,50);
  const newAccount=make(keys(30));
  newAccount.s.begin(signed.uid,'');newAccount.s.observe(signed.uid,null);
  await newAccount.s.flush();
  assert.equal(newAccount.owner(),'');assert.equal(signed.writes,count);
  for(const phone of [a,b,different,foreign,newAccount])phone.s.begin(null,null);
}
async function browserTest(){
  const url='http://127.0.0.1:49823/index.html';
  const html=fs.readFileSync(process.argv[2]||'index.html');
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await p.addInitScript(()=>{
      const uid='fixture-uid',bankId='fixture-fox-bank',history={sessions:{},last:bankId+':0',mistakes:{held:{prompt:'kept local'}}};
      const words=Array.from({length:88},(_,i)=>['한국어'+(i+1),'中文'+(i+1)]);
      history.sessions[bankId+':0']={id:bankId+':0',bankId,group:0,keys:words.slice(0,10).map(JSON.stringify),
        phase:'complete',passed:Object.fromEntries(Array.from({length:10},(_,i)=>[i,{spell:true,translate:true}])),
        story:{title:'Private fixture story'},storyAnswers:{0:1}};
      history.sessions[bankId+':8']={id:bankId+':8',bankId,group:8,keys:words.slice(80).map(JSON.stringify),
        phase:'study',passed:{},queued:[],round:[],pos:0,story:null,storyAnswers:{}};
      localStorage.setItem('bana_app_welcome_v1','1');
      localStorage.setItem('b1a4_green_study_empty_v3',JSON.stringify([{name:'88 字測試題庫',languageFolderId:bankId,content:words.map(row=>row.join('\t')).join('\n')}]));
      localStorage.setItem('bana_fox_workbook_v2',JSON.stringify(history));
      localStorage.setItem('banaSyncOwner',uid);
      let authListener, listener, remote=null;
      const snap=()=>({exists:!!remote,data:()=>structuredClone(remote),metadata:{fromCache:false,hasPendingWrites:false}});
      const auth={currentUser:null,onAuthStateChanged(fn){authListener=fn;}};
      const refs={onSnapshot(_,fn){listener=fn;queueMicrotask(()=>fn(snap()));return ()=>{};},get:async()=>snap()};
      const firestore={
        collection:()=>({doc:id=>{if(id!==uid)throw Error('unexpected account');return refs;}}),
        runTransaction:async fn=>{
          let update;
          const result=await fn({get:async()=>snap(),set:(_ref,payload,opts)=>{
            if(!opts?.merge)throw Error('non-merge write');
            update=structuredClone(payload);}});
          if(update){fixtureWrites.push(update);remote={...remote,...update};queueMicrotask(()=>listener?.(snap()));}
          return result;
        }
      };
      window.firebase={apps:[{}],auth:()=>auth,firestore:()=>firestore};
      window.fixtureWrites=[];
      window.fixturePulse=doc=>{remote=doc;listener?.(snap());};
      window.fixtureLogin=doc=>{remote=doc;auth.currentUser={uid,email:'fixture@example.invalid'};authListener(auth.currentUser);};
      window.fixtureLogout=()=>{auth.currentUser=null;authListener(null);};
      window.fixtureWords=words;window.fixtureUid=uid;window.fixtureBank=bankId;
    });
    await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.evaluate(()=>window.banaSyncInstall());
    const initial=await p.evaluate(()=>({count:getGraduationStats(0).viewedCount,
      history:localStorage.getItem('bana_fox_workbook_v2'),writes:fixtureWrites.length}));
    assert.equal(initial.count,10);
    assert.equal(initial.writes,0);
    await p.evaluate(()=>{
      window.fixtureRemoteHashes=fixtureWords.slice(0,40).map(pair=>BanaSyncCore.fingerprint(JSON.stringify([fixtureUid,['bank',fixtureBank],JSON.stringify(pair)])).slice(7,39));
      window.fixtureDoc={...getCloudPayload(),_banaFoxPassedWordsV1:fixtureRemoteHashes};
      fixtureLogin(fixtureDoc);
    });
    await p.waitForFunction(()=>getGraduationStats(0).viewedCount===40);
    assert.equal(await p.evaluate(()=>localStorage.getItem('bana_fox_workbook_v2')),initial.history);
    await p.evaluate(()=>fixturePulse({...fixtureDoc,_banaFoxPassedWordsV1:fixtureRemoteHashes.slice(0,10)}));
    await p.waitForFunction(()=>fixtureWrites.some(x=>x._banaFoxPassedWordsV1?.length===40));
    assert.equal(await p.evaluate(()=>getGraduationStats(0).viewedCount),40);
    const outgoing=await p.evaluate(()=>fixtureWrites.find(x=>x._banaFoxPassedWordsV1));
    assert.deepEqual(Object.keys(outgoing),['_banaFoxPassedWordsV1']);
    assert.ok(outgoing._banaFoxPassedWordsV1.every(x=>/^[0-9a-f]{32}$/.test(x)));
    assert.equal(await p.evaluate(()=>localStorage.getItem('bana_fox_workbook_v2')),initial.history);
    await p.evaluate(()=>quickStartFlash(0));
    const groups=p.locator('#foxGroup');
    assert.equal(await groups.inputValue(),'4');
    assert.match(await groups.locator('option[value="1"]').textContent(),/單字已背，可複習/);
    await groups.selectOption('1');
    assert.match(await p.locator('#foxRows li').first().textContent(),/한국어11/);
    const manual=await p.evaluate(()=>JSON.parse(localStorage.getItem('bana_fox_workbook_v2')).sessions[fixtureBank+':1']);
    assert.equal(manual.phase,'study');assert.equal(manual.story,null);
    assert.deepEqual(manual.passed,{});
    await p.evaluate(()=>fixtureLogout());
    assert.equal(await p.evaluate(()=>getGraduationStats(0).viewedCount),10);
    console.log('PASS: 40/88 + 10/88 additive union, stale/different account safety, exact group skip, no stories or answers left device');
  }finally{await browser.close();}
}
coreTest().then(browserTest).catch(e=>{console.error(e);process.exitCode=1;});
