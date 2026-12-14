const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {chromium}=require('playwright');
const html=readFileSync(process.argv[2]||'index.html');
const url='http://127.0.0.1:49961/';
const key='bana_daily_word_pocket_v1',today='2026-12-14',old='2026-11-01';
const uid='owner-x';
const fixtureWords=['설레다','소식','답장','바쁘다','기다리다','퇴근하다','출근하다','피곤하다','쉬다','늦다',
  '기대하다','응원하다','보고 싶다','반갑다','아쉽다','산책','동네','골목','도착하다','챙기다',
  '깜빡하다','가끔','갑자기','아까','벌써','간식','따뜻하다','매콤하다','고소하다','포장하다'];
const first=fixtureWords.slice(0,10);
function record(ids,passed=[],more={}){
  return {ids:[...ids],passed:[...passed],missed:[],redo:[],custom:{},queues:[[],[],[]],
    started:[Boolean(passed.length),false,false],group:0,...more};
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 const store=new Map(),locks=new Map(),pending=new Map(),reads=new Map(),pages=new Set(),errors=[];
 let txCounter=0;
 async function tab({name,legacy,known=uid,user=uid,mobile=false,offline=false}){
  const p=await b.newPage({viewport:{width:mobile?393:995,height:802},isMobile:mobile,hasTouch:mobile});
  pages.add(p);p.on('pageerror',e=>errors.push([name,e.message]));
  await p.clock.setFixedTime(new Date('2026-12-14T18:08:00+08:00'));
  await p.exposeFunction('bwpFixtureBegin',async who=>{
    reads.set(who,(reads.get(who)||0)+1);
    let release;
    const before=locks.get(who)||Promise.resolve();
    const gate=new Promise(r=>{release=r;});
    locks.set(who,before.then(()=>gate));
    const id=++txCounter;pending.set(id,{who,release});
    await before;
    return {id,before:store.get(who)||{}};
  });
  await p.exposeFunction('bwpFixtureEnd',async (id,packet)=>{
    const tx=pending.get(id);
    if(!tx)throw Error('unknown transaction');
    if(packet)store.set(tx.who,packet);
    pending.delete(id);tx.release();
    if(packet)for(const remote of pages)if(remote!==p&&!remote.isClosed())remote.evaluate(()=>window.dailyTestSignal?.()).catch(()=>{});
    return packet;
  });
  await p.addInitScript(({key,legacy,known,user,offline})=>{
    if(legacy)localStorage.setItem(key,JSON.stringify(legacy));
    if(known)localStorage.setItem('banaSyncOwner',known);
    window.testDailyUid=user;window.testDailyOffline=offline;
    window.banaDailyMustCloud={
      uid:()=>window.testDailyUid,
      watch(_uid,changed){window.dailyTestSignal=changed;return ()=>{window.dailyTestSignal=null;};},
      async run(who,active,merge){
        if(window.testDailyOffline||!active())throw Error('offline');
        const {id,before}=await window.bwpFixtureBegin(who);
        try{
          if(!active())throw Error('auth');
          const next=merge(before);
          if(!active())throw Error('auth');
          const changed=JSON.stringify(before)!==JSON.stringify(next);
          return await window.bwpFixtureEnd(id,changed?next:null)||next;
        }catch(e){await window.bwpFixtureEnd(id,null);throw e;}
      }
    };
  },{key,legacy,known,user,offline});
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
  await p.goto(url,{waitUntil:'domcontentloaded'});
  return p;
 }
 // Start tests sequentially at the transaction boundary to exercise actual
 // account migration on the two screens without using a real cloud account.
 const lesson=p=>p.locator('#banaDailyWordsPage.active');
 const open=p=>p.locator('#home .bwp-entry').click();
 const read=(p,owner=uid)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key+':'+owner);
 async function waitCloud(p,length){
   for(let i=0;i<100;i++){
    if(store.get(uid)?.days?.[today]?.[0]?.passed?.length===length)return;
    await p.waitForTimeout(80);
   }
   assert.equal(store.get(uid)?.days?.[today]?.[0]?.passed?.length,length,'expected progress reached cloud');
 }
 try{
  const rotated=[...fixtureWords.slice(10),...first];
  const mobile=await tab({name:'phone',legacy:{days:{[today]:record(rotated)},seen:rotated},mobile:true,offline:true});
  await open(mobile);
  assert.match(await lesson(mobile).locator('.bwp-tab').first().textContent(),/0\/10/);
  assert.notEqual(await lesson(mobile).locator('.bwp-word-line strong').first().textContent(),first[0]);

  const raw={days:{[today]:record(fixtureWords,first),[old]:record(fixtureWords,[first[0]])},seen:fixtureWords};
  const pc=await tab({name:'old Windows',legacy:raw});
  await open(pc);
  assert.match(await lesson(pc).locator('.bwp-tab').first().textContent(),/10\/10/);
  await waitCloud(pc,10);
  assert.deepEqual((await read(pc)).days[old],raw.days[old],'old local history outside sync window untouched');
  assert.deepEqual(await pc.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),raw,'legacy source is preserved');
  await mobile.evaluate(()=>{window.testDailyOffline=false;window.dispatchEvent(new Event('online'));});
  await lesson(mobile).locator('.bwp-tab').first().getByText('10/10',{exact:true}).waitFor({timeout:10000});
  assert.equal((await read(mobile)).days[today].ids[0],first[0]);
  assert.equal((await read(mobile)).days[today].group,0);
  assert.ok((await read(mobile)).dailyMustAlternates[today].some(r=>r.ids[0]===rotated[0]));

  await lesson(mobile).locator('[data-group="1"]').click();
  await lesson(mobile).locator('[data-bwp=start]').click();
  const answer=(await read(mobile)).days[today].queues[1][0];
  await lesson(mobile).locator('#bwpResponse').fill(answer);
  await lesson(mobile).locator('#bwpResponse').press('Enter');
  await lesson(mobile).locator('[data-bwp=next]').click();
  await waitCloud(mobile,11);
  await lesson(pc).locator('.bwp-tab').nth(1).getByText('1/10',{exact:true}).waitFor({timeout:10000});
  assert.equal((await read(pc)).days[today].passed.length,11);
  assert.equal((await read(pc)).days[today].group,0,'group focus is local');

  await mobile.evaluate(()=>{window.testDailyUid='different-owner';window.dispatchEvent(new Event('bana-topik-cloud-auth'));});
  await lesson(mobile).locator('.bwp-tab').first().getByText('0/10',{exact:true}).waitFor({timeout:6000});
  assert.ok(!(await read(mobile,'different-owner'))?.days[today]?.passed?.length);
  await mobile.waitForTimeout(550);
  assert.equal(reads.get('different-owner')||0,0,'unconfirmed account cannot read Daily Must data');
  await mobile.evaluate(who=>{window.testDailyUid=who;window.dispatchEvent(new Event('bana-topik-cloud-auth'));},uid);
  await lesson(mobile).locator('.bwp-tab').first().getByText('10/10',{exact:true}).waitFor({timeout:6000});

  const unbound=await tab({name:'unverified legacy owner',user:'new-owner',known:null,legacy:raw});
  await open(unbound);
  assert.match(await lesson(unbound).locator('.bwp-tab').first().textContent(),/0\/10/);
  assert.deepEqual(await unbound.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),raw);
  const upstream=readFileSync(__dirname+'/daily-must-sync-transport.js','utf8');
  const transportProof=await pc.evaluate(async code=>{
    const auth={currentUser:{uid:'transport-owner'}};
    const unrelated={existingDecision:'keep'};
    let writes=0,doc={...unrelated,_banaWeeklyDictationV1:'untouched'};
    const fb={runTransaction:async f=>f({
      get:async()=>({exists:true,data:()=>doc}),
      set:(_ref,data,options)=>{
        if(options?.merge!==true)throw Error('must not replace the backup document');
        writes++;doc={...doc,...data};
      }
    })};
    const pack=async data=>{
      const bytes=new Uint8Array(await new Response(new Blob([JSON.stringify(data)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
      return btoa(String.fromCharCode(...bytes));
    };
    const unpack=async value=>{
      if(!value)return {};
      return await new Response(new Blob([Uint8Array.from(atob(value),x=>x.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
    };
    new Function('firebaseAuth','firebaseDb','refs','topikReviewUnpack','topikReviewPack',code)(auth,fb,()=>({}),unpack,pack);
    const transport=window.banaDailyMustCloud,payload={days:{'2026-12-14':[{score:10}]}};
    await transport.run('transport-owner',()=>true,()=>payload);
    await transport.run('transport-owner',()=>true,r=>r);
    let denied=false;
    try{await transport.run('other-owner',()=>true,()=>({}));}catch{denied=true;}
    return {doc,writes,denied,preserved:JSON.stringify(await unpack(doc._banaDailyMustProgressV1))===JSON.stringify(payload)};
  },upstream);
  assert.equal(transportProof.writes,1);
  assert.equal(transportProof.denied,true);
  assert.equal(transportProof.preserved,true);
  assert.equal(transportProof.doc.existingDecision,'keep');
  assert.equal(transportProof.doc._banaWeeklyDictationV1,'untouched');
  assert.deepEqual(errors,[]);
  console.log('Daily Must: legacy Windows 10/10 migrated safely; live Android pull over untouched mismatched deck; a new answer returns to Windows; account switching and unverified seed protection.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
