const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {chromium}=require('playwright');
const vm=require('node:vm');
const html=readFileSync(process.argv[2]||resolve(__dirname,'index.html'),'utf8');
const url='http://127.0.0.1:49396/';
const day='2026-12-16',days=['2026-12-14','2026-12-15',day], now=Date.parse(day+'T21:35:30+08:00');
const key='bana_daily_word_pocket_v1', rows=Array.from({length:90},(_,i)=>['테'+String.fromCharCode(0xac00+i),'測試中文 '+(i+1)]);
const target=rows[59], oldProof=(w,i)=>[w[0],i>=6,now-50000-i];
const seed={days:Object.fromEntries(days.map((d,i)=>{
 const group=rows.slice(i*30,i*30+30),ids=group.map(r=>r[0]);
 return [d,{ids,passed:ids,missed:[],redo:[],custom:Object.fromEntries(group.map(([ko,zh])=>[ko,[ko,zh,'','']])),
  queues:[[],[],[]],started:[true,true,true],group:0,...(d===day?{
   check60:{days,rows:rows.slice(0,60),run:{round:7,ids:rows.slice(0,60).map(r=>r[0]),answers:rows.slice(0,59).map(oldProof)}},
   check15:{round:2,ids:group.slice(0,15).map(r=>r[0]),answers:group.slice(0,14).map(([ko])=>[ko,false,now-15000])},
   check15Mistakes:group.map(([ko])=>ko)
  }:{})}];
}))};
const getWrong=p=>p.evaluate(()=>banaDailyWords.check60WrongEntries());
const getStore=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const locator=p=>p.locator('#banaDailyWordsPage.active');
const result=p=>locator(p).locator('.bwp-check-score');
async function lesson(p){
 const home=p.locator('#home .bwp-entry');
 if(!await home.isVisible())await p.evaluate(()=>goPage('home'));
 await home.click();
 return locator(p);
}
async function wrongList(p){
 const book=p.locator('#foxMistakeBook');
 await book.getByRole('heading',{name:'錯題本',exact:true}).waitFor();
 return book;
}
async function simulateRound(p,missStart,kind='check60'){
 await p.evaluate(({rows,target,missStart,kind})=>{
   const entries=Object.fromEntries(rows.map(([ko,zh])=>[zh,ko]));
   const misses=new Set(rows.slice(missStart,missStart+6).map(r=>r[0]));
   if(kind==='check60')misses.add(target[0]);
   for(let step=0;step<65;step++){
     const field=document.getElementById('bwpCheckAnswer');
     if(!field)return;
     const form=field.form,ko=entries[form.querySelector('.bwp-prompt').textContent];
     if(!ko)throw Error('Unexpected fixture question');
     if(misses.has(ko))form.querySelector('.bwp-skip').click();
     else {field.value=ko;form.requestSubmit();}
   }
   throw Error('Question did not advance');
 },{rows,target,missStart,kind});
}
async function cloudWireTest(){
 const transport=html.split('// BANA_DAILY_MUST_CLOUD_START')[1].split('// BANA_DAILY_MUST_CLOUD_END')[0];
 const field='_banaDailyMustCheck60WrongV1', evidence=[[target[0],target[1],[[day,7,now]],0]];
 let doc={_banaDailyMustProgressV1:JSON.stringify({days:{[day]:[{ids:['keep'],foo:1}]},seen:[],seenDay:day}),
  _untouchedLegacy:'keep', [field]:JSON.stringify({rows:evidence})};
 let write;
 const context={JSON,window:{},firebaseAuth:{currentUser:{uid:'fixture'}},refs:()=>({onSnapshot:()=>()=>{}}),
  topikReviewPack:async v=>JSON.stringify(v),topikReviewUnpack:async v=>v==null?{}:JSON.parse(v),
  firebaseDb:{runTransaction:async run=>run({get:async ()=>({exists:true,data:()=>doc}),
   set(ref,record,options){write=JSON.parse(JSON.stringify(record));assert.equal(options.merge,true); doc={...doc,...write};}})}};
 vm.runInNewContext(transport,context);
 const bridge=context.window.banaDailyMustCloud;
 await bridge.run('fixture',()=>true,prev=>{
  assert.deepEqual(JSON.parse(JSON.stringify(prev.check60Wrong)),evidence);
  return {...prev,check60Wrong:[...evidence,['사과','蘋果',[[day,7,now]],0]]};
 });
 assert.equal(JSON.parse(doc[field]).rows.length,2);
 assert.equal('check60Wrong' in JSON.parse(doc._banaDailyMustProgressV1),false);
 assert.equal(doc._untouchedLegacy,'keep');
 doc[field]='corrupt format';
 const packet=await bridge.run('fixture',()=>true,prev=>{
  prev.days[day][0].foo=2;
  return {...prev,check60Wrong:evidence};
 });
 assert.equal(packet.bwp60WrongPending,true);
 assert.equal(doc[field],'corrupt format');
 assert.equal(JSON.parse(doc._banaDailyMustProgressV1).days[day][0].foo,2);
}
(async()=>{
 await cloudWireTest();
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const errors=[];
  async function page(initial=seed){
   const p=await b.newPage({viewport:{width:393,height:753},isMobile:true,hasTouch:true});
   p.on('pageerror',e=>errors.push(e.message));
   await p.clock.setFixedTime(new Date(now));
   await p.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{key,seed:initial});
   await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   return p;
  }
  const p=await page(), main=await lesson(p);
  await main.getByRole('button',{name:'三天 60 字抽考',exact:true}).tap();
  await main.getByText('第 60 / 60 題・看中文寫韓文',{exact:true}).waitFor();
  await main.locator('#bwpCheckAnswer').fill('틀렸다');
  await main.getByRole('button',{name:'交卷',exact:true}).tap();
  await result(p).getByText('答對 53 / 60 字').waitFor();
  assert.deepEqual(await getWrong(p),[],'legacy round 7 must not fake six lost rounds');
  assert.deepEqual((await getStore(p)).check60Wrong.find(e=>e[0]===target[0])[2].map(e=>e[1]),[7]);
  for(const [round,missStart] of [[8,6],[9,12]]){
   await p.clock.setFixedTime(new Date(now+round*1000));
   await main.getByRole('button',{name:'隨機重抽 60 字',exact:true}).tap();
   await simulateRound(p,missStart);
   await result(p).getByText('答對 53 / 60 字').waitFor();
   const all=await getWrong(p);
   assert.equal(all.length,round===8?0:1);
   const store=await getStore(p);
   assert.equal(store.days[day].check60.run.round,round);
   assert.equal(store.days[day].check60.run.answers.length,60);
  }
  let entry=(await getWrong(p))[0];
  assert.equal(entry.answer,target[0]);assert.equal(entry.prompt,target[1]);assert.equal(entry.times,3);
  assert.equal(entry.reviewed,false);
  const before=await getStore(p);
  await p.evaluate(()=>{for(let i=0;i<10;i++)banaDailyWords.check60WrongEntries();});
  assert.deepEqual(await getStore(p),before,'display never counts again or writes');
  await main.getByRole('button',{name:'錯題本・待複習 1',exact:true}).tap();
  const fox=await wrongList(p);
  await fox.getByText(target[1],{exact:true}).waitFor();
  assert.equal(await fox.getByText('看中文寫韓文 · 每日必背・三天 60 字抽考 · 答錯 3 次以上',{exact:true}).count(),1);
  await fox.getByRole('button',{name:'重做',exact:true}).tap();
  const answer=fox.getByRole('textbox',{name:'輸入這個詞的韓文'});
  await answer.fill('틀렸다');await fox.getByRole('button',{name:'送出',exact:true}).tap();
  await fox.getByText('正確寫法：'+target[0],{exact:true}).waitFor();
  assert.equal((await getWrong(p))[0].times,3,'notebook review errors are not 60-word attempts');
  await fox.getByRole('button',{name:'再試一次',exact:true}).tap();
  await answer.fill(target[0]);await fox.getByRole('button',{name:'送出',exact:true}).tap();
  await fox.getByText('正確，已移到已複習。',{exact:true}).waitFor();
  await fox.getByRole('button',{name:'回錯題列表',exact:true}).tap();
  await fox.getByRole('button',{name:'已複習 1',exact:true}).tap();
  await fox.getByText(target[1],{exact:true}).waitFor();
  assert.equal((await getWrong(p))[0].reviewed,true);

  // A fourth actual round can reopen the same word, not create another row.
  await p.reload({waitUntil:'domcontentloaded'});
  assert.equal((await getWrong(p))[0].reviewed,true);
  const retakes=await lesson(p);
  await retakes.getByRole('button',{name:'三天 60 字抽考',exact:true}).tap();
  await p.clock.setFixedTime(new Date(now+15000));
  await retakes.getByRole('button',{name:'隨機重抽 60 字',exact:true}).tap();
  await simulateRound(p,18);
  const storeAfter=await getStore(p);
  entry=(await getWrong(p))[0];
  assert.equal(entry.reviewed,false);
  assert.equal((await getWrong(p)).length,1);
  assert.deepEqual(storeAfter.check60Wrong.find(e=>e[0]===target[0])[2].map(e=>e[1]),[8,9,10]);

  const isolated=await page(),main2=await lesson(isolated);
  await main2.getByRole('button',{name:'繼續今日 15 字抽考',exact:true}).tap();
  await main2.getByRole('button',{name:'想不起來',exact:true}).tap();
  assert.equal((await getStore(isolated)).days[day].check15.answers.length,15);
  assert.equal((await getWrong(isolated)).length,0);
  const docRows=storeAfter.check60Wrong;
  const dup=docRows.find(e=>e[0]===target[0]).slice();
  dup[2]=[dup[2][0],dup[2][0],...dup[2]];
  await isolated.evaluate(({key,seed,day,dup,docRows})=>{
   const uid='mock-owner-60';localStorage.setItem(key+':'+uid,JSON.stringify(seed));
   window.mockCloud={
    count:0,packet:{days:{[day]:[seed.days[day]]},check60Wrong:[...docRows,dup]},
    uid:()=>uid,
    watch(a,changed){window.triggerMockSync=changed;return()=>{};},
    async run(a,active,merge){if(a!==uid||!active())throw Error('fixture auth');this.packet=merge(this.packet);this.count++;return this.packet;}
   };
   window.banaDailyMustCloud=window.mockCloud;
   window.dispatchEvent(new Event('bana-topik-cloud-auth'));
  },{key,seed,day,dup,docRows});
  // The mock device's wall clock must include the source device's received answer timestamps.
  await isolated.clock.setFixedTime(new Date(now+20000));
  await isolated.waitForFunction(()=>window.mockCloud.count>0);
  await isolated.evaluate(()=>triggerMockSync());
  await isolated.waitForFunction(()=>window.mockCloud.count>1);
  assert.equal((await getWrong(isolated)).length,1);
  const joined=await isolated.evaluate(()=>mockCloud.packet.check60Wrong.find(r=>r[0]===banaDailyWords.check60WrongEntries()[0].answer));
  assert.equal(joined[2].length,3);
  assert.equal(new Set(joined[2].map(x=>x[0]+'#'+x[1])).size,3);
  await isolated.evaluate(()=>{
   window.banaDailyMustCloud={uid:()=> 'other-mock-account',watch:()=>()=>{},run:async(a,b,merge)=>merge({days:{}})};
   window.dispatchEvent(new Event('bana-topik-cloud-auth'));
  });
  assert.equal((await getWrong(isolated)).length,0,'no other-account notebook mixing');
  assert.deepEqual(errors,[]);
  console.log('PASS: prior unknown rounds not fabricated, third unique 60 retake adds one Fox entry, >5 redraw unchanged; 15 excluded; notebook review and future 60 reopen; reload/live sync/idempotence/owner separation; cloud additive packet preserves malformed unrelated core writes.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
