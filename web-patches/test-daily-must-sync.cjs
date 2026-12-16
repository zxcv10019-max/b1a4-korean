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
 async function tab({name,legacy,known=uid,user=uid,mobile=false,offline=false,when=today}){
  const p=await b.newPage({viewport:{width:mobile?393:995,height:802},isMobile:mobile,hasTouch:mobile});
  pages.add(p);p.on('pageerror',e=>errors.push([name,e.message]));
  await p.clock.setFixedTime(new Date(when+'T18:08:00+08:00'));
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
 const tile=p=>p.locator('#banaTopikToday > ul > li [data-bwp-entry="home"]');
 const open=p=>tile(p).click();
 async function verifyPlan(p,words,columns){
   assert.equal(await p.locator('#home .bt-practice .bwp-entry').count(),0,'no duplicate home entry');
   assert.equal(await p.locator('#banaTopikToday > ul > li > button').count(),4);
   assert.match(await tile(p).innerText(),new RegExp('每日必背.*已背會 '+words+'/40','s'));
   const grid=await tile(p).evaluate(el=>{
     const list=el.closest('ul');
     return {columns:getComputedStyle(list).gridTemplateColumns.split(' ').length,
       fits:[...list.children].every(x=>x.getBoundingClientRect().right<=list.getBoundingClientRect().right+1)};
   });
   assert.deepEqual(grid,{columns,fits:true});
 }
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
  await verifyPlan(mobile,0,2);
  await open(mobile);
  assert.match(await lesson(mobile).locator('.bwp-tab').first().textContent(),/0\/10/);
  assert.notEqual(await lesson(mobile).locator('.bwp-word-line strong').first().textContent(),first[0]);

  const raw={days:{[today]:record(fixtureWords,first),[old]:record(fixtureWords,[first[0]])},seen:fixtureWords};
  const pc=await tab({name:'old Windows',legacy:raw});
  await verifyPlan(pc,10,4);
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
  await lesson(pc).locator('.bwp-back').click();
  await verifyPlan(pc,11,4);
  await open(pc);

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
  // Complete a real last group answer, then use the new check on phone,
  // reload on Windows, and finish the same questions in the mini window.
  const checkOwner='check-owner';
  const checkData={days:{[today]:record(fixtureWords,fixtureWords.slice(0,29),
    {group:2,started:[true,true,true],queues:[[],[],[fixtureWords[29]]]})},seen:fixtureWords};
  const source=await tab({name:'check source',legacy:checkData,user:checkOwner,known:checkOwner});
  await open(source);
  const launch=p=>lesson(p).locator('[data-bwp-check-start]');
  assert.equal(await launch(source).count(),0,'cannot start at 29/30');
  await lesson(source).locator('#bwpResponse').fill(fixtureWords[29]);
  await lesson(source).locator('#bwpResponse').press('Enter');
  assert.equal(await launch(source).count(),0,'show the last group feedback first');
  await lesson(source).locator('[data-bwp=next]').click();
  await launch(source).click();
  await source.getByRole('button',{name:'開始抽考 15 字',exact:true}).click();
  const prompt=p=>p.locator('label[for=bwpCheckAnswer]');
  const answerBox=p=>p.locator('#bwpCheckAnswer');
  const seenPrompts=[await prompt(source).textContent()];
  const seen=new Set();
  const bank=JSON.parse(html.toString().match(/const words = (\[\["설레다".*?\]\]);/u)[1]);
  const korean=new Map(bank.map(([ko,zh])=>[zh,ko]));
  const row=async p=>(await read(p,checkOwner)).days[today];
  assert.equal(await source.locator('.bwp-check-score').count(),0,'no answer key during quiz');
  await source.getByRole('button',{name:'想不起來',exact:true}).click();
  seen.add(korean.get(seenPrompts[0]));
  const resumed=await prompt(source).textContent();
  assert.notEqual(resumed,seenPrompts[0]);
  async function waitCheckCloud(page,count){
    for(let tries=0;tries<180;tries++){
      if(store.get(checkOwner)?.days?.[today]?.[0]?.check15?.answers.length===count)return;
      await page.waitForTimeout(70);
    }
    assert.equal(store.get(checkOwner)?.days?.[today]?.[0]?.check15?.answers.length,count,'specific attempt reached the simulated cloud');
  }
  await waitCheckCloud(source,1);
  await source.reload({waitUntil:'domcontentloaded'});
  if(!await lesson(source).count())await open(source);
  await launch(source).filter({hasText:'繼續今日 15 字抽考'}).waitFor();
  await launch(source).click();
  assert.equal(await prompt(source).textContent(),resumed,'reload keeps exact question');


  const checkPhone=await tab({name:'check mobile',user:checkOwner,known:checkOwner,mobile:true});
  await open(checkPhone);
  try{
  await launch(checkPhone).filter({hasText:'繼續今日 15 字抽考'}).waitFor({timeout:18000});
  }catch(err){
    console.error({phone:(await read(checkPhone,checkOwner))?.days?.[today],cloud:store.get(checkOwner)?.days?.[today],
      status:await lesson(checkPhone).locator('[data-bwp-sync]').textContent(),errors});
    throw err;
  }
  await launch(checkPhone).click();
  assert.equal(await prompt(checkPhone).textContent(),resumed,'same draw on second device');
  await answerBox(checkPhone).fill(korean.get(resumed));
  await checkPhone.locator('.bwp-check-quiz button[type=submit]').click();
  seen.add(korean.get(resumed));
  await waitCheckCloud(checkPhone,2);

  await source.evaluate(()=>window.banaTopik.setMiniStudy(true));
  const mini=source.locator('#tpBody[data-bwp-mini]');
  await mini.locator('[data-bwp-check-start]').click();
  await mini.getByText('第 3 / 15 題・看中文寫韓文',{exact:true}).waitFor({timeout:10000});
  for(let i=3;i<=15;i++){
    const word=korean.get(await prompt(source).textContent());
    assert.ok(fixtureWords.includes(word),'draw only from today');
    assert.equal(seen.has(word),false,'no word repeats');
    seen.add(word);
    await answerBox(source).fill(word);
    await answerBox(source).press('Enter');
  }
  assert.equal(seen.size,15);
  assert.match(await mini.locator('.bwp-check-score').textContent(),/14 \/ 15/);
  assert.equal(await mini.locator('.bwp-check-card [lang=ko]').count(),1);
  assert.match(await mini.locator('.bwp-check-card [lang=ko]').textContent(),new RegExp(korean.get(seenPrompts[0])));
  const saved=await row(source);
  assert.equal(saved.passed.length,30,'quiz never reduces completed group work');
  assert.equal(saved.check15.answers.length,15);
  assert.ok(saved.missed.includes(korean.get(seenPrompts[0])));
  await checkPhone.locator('.bwp-check-score').filter({hasText:'答對 14 / 15 字'}).waitFor({timeout:10000});
  await source.evaluate(()=>window.banaTopik.setMiniStudy(false));
  await launch(source).filter({hasText:'看今日 15 字抽考結果'}).waitFor();
  await lesson(source).getByRole('button',{name:'每日必背週日默寫 · 150 字'}).waitFor();
  assert.match(await lesson(source).locator('.bwp-head').textContent(),/已背會 30\/40/);
  assert.doesNotMatch(await lesson(source).locator('.bwp-head').textContent(),/今日完成/);
  // Both quiz modes need exactly 6 errors to trigger a fresh complete draw.
  const dates=['2026-12-13','2026-12-14','2026-12-15'];
  const eligible=bank.slice(0,90);
  const threeDays={days:Object.fromEntries(dates.map((d,i)=>{
    const words=eligible.slice(i*30,(i+1)*30).map(x=>x[0]);
    return [d,record(words,words,{missed:[words[0]],started:[true,true,true]})];
  })),seen:eligible.map(x=>x[0])};
  const cycleOwner='cycle-owner';
  const cycle=await tab({name:'three days',legacy:threeDays,user:cycleOwner,known:cycleOwner,when:dates[2],mobile:true});
  await open(cycle);
  const slot=async()=> (await read(cycle,cycleOwner)).days[dates[2]];
  async function take(size,wrong){
    const used=[];
    for(let i=0;i<size;i++){
      const win=await prompt(cycle).textContent();
      const word=korean.get(win);
      assert.ok(eligible.some(x=>x[0]===word),win);
      assert.equal(used.includes(word),false,'duplicate quiz word');
      used.push(word);
      if(i<wrong)await cycle.getByRole('button',{name:'想不起來',exact:true}).click();
      else{
        await answerBox(cycle).fill(word);
        await cycle.locator('.bwp-check-quiz button[type=submit]').click();
      }
    }
    return used;
  }
  const required45=lesson(cycle).locator('[data-bwp-required="cycle"]');
  assert.equal(await required45.getAttribute('data-state'),'due','Dec 13–15 are the first three completed study days');
  assert.equal((await cycle.evaluate(()=>window.banaDailyMustRequiredFocus()))&1,1,'the Android evening gate also sees this due cycle');
  const redo=n=>cycle.getByRole('button',{name:'隨機重抽 '+n+' 字',exact:true});
  await lesson(cycle).locator('[data-bwp-check-cycle]').click();
  const full45=cycle.getByRole('button',{name:'開始抽考 60 字',exact:true});
  await full45.click();
  const first45=await take(60,6);
  assert.equal(first45.length,60);
  for(const d of dates)assert.ok(first45.includes(threeDays.days[d].missed[0]),'initial cycle prioritizes past misses');
  await cycle.getByRole('button',{name:'返回今日單字',exact:true}).click();
  assert.match(await required45.textContent(),/必做・待重抽/);
  await lesson(cycle).locator('[data-bwp-check-cycle]').click();
  await redo(60).click();
  const start45=(await slot()).check60.run;
  assert.equal(start45.round,2);assert.equal(start45.answers.length,0);
  assert.ok(start45.ids.some(x=>!first45.includes(x)),'60 draw changes, not simply reorders');
  await take(60,5);
  assert.equal(await redo(60).count(),0,'exactly 5 mistakes passes 60');
  assert.equal(await cycle.locator('.bwp-check-score').textContent(),'答對 55 / 60 字');
  await cycle.getByRole('button',{name:'返回今日單字',exact:true}).click();
  assert.equal(await required45.getAttribute('data-state'),'complete','five mistakes or fewer satisfies 60');
  assert.equal((await cycle.evaluate(()=>window.banaDailyMustRequiredFocus()))&1,0,'the Android evening gate no longer sees a due 60 after passing');
  await launch(cycle).click();
  await cycle.getByRole('button',{name:'開始抽考 15 字',exact:true}).click();
  const first15=await take(15,6);
  assert.ok(first15.every(ko=>threeDays.days[dates[2]].ids.includes(ko)),'15 only today');
  await redo(15).click();
  const start15=(await slot()).check15;
  assert.equal(start15.round,2);assert.equal(start15.answers.length,0);
  assert.ok(start15.ids.some(x=>!first15.includes(x)),'15 draw changes, not simply reorders');
  await take(15,5);
  assert.equal(await redo(15).count(),0,'exactly 5 mistakes passes 15');
  assert.equal((await slot()).passed.length,30);
  assert.equal((await slot()).check60.run.round,2,'separate cycles');
  await cycle.getByRole('button',{name:'返回今日單字',exact:true}).click();
  await lesson(cycle).getByRole('button',{name:'每日必背週日默寫 · 150 字'}).waitFor();

  const early=await tab({name:'only two study days',legacy:{days:Object.fromEntries(dates.slice(0,2).map(d=>[d,threeDays.days[d]]))},user:'early-owner',known:'early-owner',when:dates[2],mobile:true});
  await open(early);
  assert.equal(await lesson(early).locator('[data-bwp-required="cycle"]').getAttribute('data-state'),'waiting');
  await lesson(early).locator('[data-bwp-check-cycle]').click();
  await early.getByText('已累積 2/3 個完成日，滿 3 天開考。',{exact:true}).waitFor();
  assert.equal(await early.getByRole('button',{name:'開始抽考 60 字',exact:true}).count(),0);

  const upstream=html.toString().split('// BANA_DAILY_MUST_CLOUD_START\n')[1].split('// BANA_DAILY_MUST_CLOUD_END')[0];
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
    const ids=['설레다','소식'];
    const record={ids,passed:ids,check15:{round:1,ids,answers:[['설레다',false,Date.now()]]}};
    const bubbleDays={'2026-12-14':{ids:['소식'],passed:['소식'],started:true,queue:[]}};
    const checkPayload={days:{'2026-12-14':[record]},bubbleDays};
    await transport.run('transport-owner',()=>true,()=>checkPayload);
    const rawProgress=await unpack(doc._banaDailyMustProgressV1);
    const split=(await unpack(doc._banaDailyMustCheck15V1))['2026-12-14'][0].check15.round===1&&!rawProgress.days['2026-12-14'][0].check15;
    // An older app writes only its original field. Its signature-matched
    // progress must still rejoin the independently stored check.
    doc._banaDailyMustProgressV1=await pack({days:{'2026-12-14':[{ids,passed:ids,marker:2}]}});
    const restored=await transport.run('transport-owner',()=>true,r=>r);
    const preserve=restored.days['2026-12-14'][0].check15.answers[0][0]==='설레다'&&restored.days['2026-12-14'][0].marker===2;
    let denied=false;
    try{await transport.run('other-owner',()=>true,()=>({}));}catch{denied=true;}
    const bubble=(await unpack(doc._banaDailyMustBubbleV1))['2026-12-14'].passed[0]==='소식'&&restored.bubbleDays['2026-12-14'].passed[0]==='소식'&&!rawProgress.bubbleDays;
    return {doc,writes,denied,split,preserve,bubble};
  },upstream);
  assert.equal(transportProof.writes,2);
  assert.equal(transportProof.denied,true);
  assert.equal(transportProof.split,true);
  assert.equal(transportProof.preserve,true);
  assert.equal(transportProof.bubble,true);
  assert.equal(transportProof.doc.existingDecision,'keep');
  assert.equal(transportProof.doc._banaWeeklyDictationV1,'untouched');
  assert.deepEqual(errors,[]);
  console.log('Daily Must: legacy Windows 10/10 migrated safely; live Android pull over untouched mismatched deck; a new answer returns to Windows; owner isolation, 15 unique current-day questions, exact resume across devices, 60 distinct words from three completed days, 5 passes and 6 redraws both sizes, and old-client-proof sync.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
