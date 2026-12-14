
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {gunzipSync}=require('node:zlib');
const {resolve}=require('node:path');
const word=require('./topik-today-sync-core');
const history=require('./topik-word-history-core');
const html=readFileSync(process.argv[2]||resolve(__dirname,'../index.html')),url='http://127.0.0.1:49537/index.html';
const examKey='bana_topik_i_mock_v1',planKey='bana_topik_april_17week_v1',gKey='bana_topik_daily_grammar_v1',scores='bana_topik_weekly_past_v1';
const at=Date.parse('2026-12-14T00:39:00Z'),day=Math.floor((at+8*3600000)/86400000);
const auth='same-owner',practice='_banaTopikPracticeV1',words='_banaTopikTodayWordsV1',wordArchive='_banaTopikWordHistoryV1',t=at-360000;
const doc={marker:'saved deck and notes unchanged',_banaSyncRevision:8};
const A=[['가족','家人'],['부모님','父母'],['아버지','父親']];
const B=[['오늘','今天'],['내일','明天'],['어제','昨天']];
const C=[['가방','書包'],['학교','學校'],['노래','歌曲']];
const D=[['할머니','奶奶'],['할아버지','爺爺'],['가족사진','全家福']];
const archivedWrong=[['지우다','擦掉'],['분필','粉筆'],['검정','黑色']];
const vocab=(rows,n,dict)=>{const keys=rows.map(r=>r[0]);return {keys,passed:keys.slice(0,n),missed:[],passesByMode:{recognition:keys.slice(0,n),dictation:keys.slice(0,dict)},mode:'recognition',quiz:!!n,pos:0,topikSyncRowsV1:rows};};
const legacy=word.fromLocal(day-2,vocab(C,1,0),new Map(C.map(([ko,zh])=>[ko,{zh}])));
const hint=(d,rows,n,dict)=>word.fromLocal(d,vocab(rows,n,dict),new Map(rows.map(([ko,zh])=>[ko,{zh}])));
const keep=hint(day-1,A,1,0),add=hint(day-1,A,2,1);
assert.equal(history.join(day,[keep],[add],word)[0].dictation.length,1);
assert.equal(history.join(day,[add],[keep],word)[0].recognition.length,2);
assert.equal(history.join(day,[hint(day,A,3,1),hint(day-15,A,3,1)],[keep],word).length,1);
const bankKey='b1a4_green_study_empty_v3';
function payload(side){
 return {
  [planKey]:{days:{},wordDays:{[day]:{...vocab(B,1,0),quiz:false},...(side==='phone'?{[day-1]:vocab(A,3,2)}:{})},banks:[]},
  [bankKey]:[],
  ...(side==='phone'?{
    ['banaTopikTodayBackupV1:'+auth+':'+(day-3)]:{prior:vocab(D,2,1),after:'replacement'},
    ['banaTopikPriorCloudV1:'+auth+':'+(day-4)]:[word.encode(hint(day-4,D,3,2))],
    ['banaTopikTodayBackupV1:other-account:'+(day-5)]:{prior:vocab(archivedWrong,3,3),after:'replacement'}
  }:{})
 };
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 let raw={...doc,[words]:word.encode(legacy)},pending=Promise.resolve(),writes=0,readCalls=0,atomic=false,historyWrites=0,stopping=false;
 const pages=new Set(),errors=[];
 async function page(side,{owner=auth,uid=auth,seed=payload(side),watch=true,mini=false}={}){
   const p=await b.newPage({viewport:side==='phone'?{width:393,height:823}:{width:820,height:1180},isMobile:true,hasTouch:true});
   p.on('pageerror',e=>{console.error(side,e.message);errors.push(e.message)});p.on('dialog',d=>{errors.push('unexpected prompt '+d.message());d.dismiss()});
   await p.exposeFunction('fireTestRead', u=>{
     assert.equal(u,uid);
     readCalls++;
     return raw;
   });
   await p.exposeFunction('fireTestWrite', async (u,prior,delta)=>{
     assert.equal(u,uid);
     if(JSON.stringify(raw)!==prior)return false;
     assert.ok(Object.keys(delta).every(k=>[practice,words,wordArchive].includes(k)),'no change to the main backup');
     // Force the independent archive writer to lose the race; the today writer must preserve yesterday itself.
     const old=raw[words]&&JSON.parse(raw[words]),next=delta[words]&&JSON.parse(delta[words]);
     if(delta[wordArchive]&&!next&&old?.day<day)return false;
     if(next?.day===day&&old?.day===day-2){
       assert.ok(delta[wordArchive],'prior singleton must be archived in the same transaction');
       const packet=decodeArchive(delta[wordArchive]);
       assert.ok(packet.rows.some(row=>row.day===day-2&&row.recognition.length===1));
       atomic=true;
     }
     if(delta[wordArchive])historyWrites++;
     writes++;raw={...raw,...delta};
     const changed=structuredClone(raw);
     if(!stopping)pending=pending.then(()=>Promise.all([...pages].filter(q=>!q.isClosed()).map(q=>q.evaluate(doc=>window.testEmit?.(doc),changed))));
     return true;
   });
   await p.clock.setFixedTime(new Date(at));
   await p.addInitScript(({seed,owner,uid,watch})=>{
     for(const [k,v] of Object.entries(seed))if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));
     localStorage.setItem('banaSyncOwner',owner);
     const synthetic={uid,email:'fixture@example.test'}, auth={currentUser:synthetic,onAuthStateChanged(fn){fn(synthetic);return ()=>{};}};
     window.switchFixtureAccount=newUid=>{auth.currentUser={uid:newUid};window.dispatchEvent(new Event('bana-topik-cloud-auth'));};
     const watcher=new Set(),snap=(r)=>({exists:true,data:()=>r,metadata:{fromCache:false,hasPendingWrites:false}});
     window.testEmit=doc=>{if(watch)watcher.forEach(fn=>fn(snap(doc)));};
     const db={
       collection(name){if(name!=='b1a4StudyData')throw Error(name);return {doc(uid){
         return {uid,async get(){return snap(await window.fireTestRead(uid));},
           onSnapshot(opts,ok){watcher.add(ok);return ()=>watcher.delete(ok);}};
       }};},
       async runTransaction(fn){
         for(let i=0;i<4;i++){
           const pending=[];let prior;
           const r=await fn({get:async ref=>{const result=await ref.get();prior=JSON.stringify(result.data());return result;},
             set:(ref,delta,opts)=>{if(opts.merge!==true)throw Error('not merge');pending.push([ref.uid,delta]);}});
           if(!pending.length||await window.fireTestWrite(pending[0][0],prior,pending[0][1]))return r;
         }
         throw Object.assign(Error('concurrent'),{code:'aborted'});
       }
     };
     const provider=()=>auth;provider.GoogleAuthProvider=function(){};
     window.firebase={apps:[{}],initializeApp(){},auth:provider,firestore:()=>db};
     window.mockUtterances=[];
     Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text}}});
     Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
       getVoices:()=>[{lang:'ko-KR'}],addEventListener(){},removeEventListener(){},speak(u){window.mockUtterances.push(u.text);},cancel(){}
     }});
   },{seed,owner,uid,watch});
   await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:200,body:''}));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   if(watch)pages.add(p);
   if(mini)await p.evaluate(()=>window.banaTopik.setMiniStudy(true));
   await p.evaluate(doc=>window.testEmit(doc),raw);
   if(!mini)await p.locator('.bottom-nav button[data-tab=topik]').click({timeout:10000});
   return p;
 }
 const eventually=async check=>{
   for(let i=0;i<120;i++){if(await check())return;await new Promise(r=>setTimeout(r,100));}
   assert.fail('expected synchronized record not observed');
 };

 const decodeArchive=v=>v&&(v.startsWith('{')?JSON.parse(v):JSON.parse(gunzipSync(Buffer.from(v,'base64')).toString()));
 const archive=()=>decodeArchive(raw[wordArchive]);
 const local=(p,k=planKey)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
 const openPlanHistory=async p=>{
   await p.locator('#tpStudyRecords > summary').click();
   await p.getByRole('button',{name:'單字練習紀錄',exact:true}).click();
 };

 try{
   const phone=await page('phone'),desktop=await page('desktop');console.log('Loaded both dated fixtures.');
   await eventually(()=>archive()?.rows?.some(r=>r.day===day-1&&r.recognition.length===3&&r.dictation.length===2));
   await eventually(()=>archive()?.rows?.some(r=>r.day===day-2&&r.rows[0][0]===C[0][0]));
   await desktop.waitForFunction(({k,day})=>JSON.parse(localStorage.getItem(k)).wordDays[day-1]?.passesByMode?.dictation?.length===2,{k:planKey,day});
   console.log('Received prior days and verified today keys.');
   assert.deepEqual((await local(desktop)).wordDays[day-1].keys,A.map(r=>r[0]));
   assert.deepEqual((await local(desktop)).wordDays[day].keys,B.map(r=>r[0]));
   assert.equal((await local(desktop)).wordDays[day].passesByMode.recognition.length,1);
   await openPlanHistory(desktop);
   await desktop.getByRole('dialog',{name:/單字練習紀錄/}).waitFor();
   assert.equal(await desktop.locator('#tpWhDate').inputValue(),String(day));
   assert.match(await desktop.locator('#banaWordHistory').innerText(),/認讀 1\/3/);
   assert.match(await desktop.locator('#banaWordHistory').innerText(),/默寫 0\/3/);
   await desktop.locator('#tpWhDate').selectOption(String(day-1));
   assert.match(await desktop.locator('#banaWordHistory').innerText(),/認讀 3\/3/);
   assert.match(await desktop.locator('#banaWordHistory').innerText(),/默寫 2\/3/);
   assert.match(await desktop.locator('#banaWordHistory').innerText(),/家人/);
   await desktop.locator('#tpWhDate').selectOption(String(day-2));
   assert.match(await desktop.locator('#banaWordHistory').innerText(),/書包/);
   await desktop.locator('#tpWhClose').click();
   await desktop.locator('[data-tp=muse17-vocab]').first().click();
   console.log('Workbook view', (await desktop.locator('#tpBody').innerText()).slice(0,350));
   const backToWords=desktop.locator('[data-tp=muse17-vocab-list]').first();
   if(await backToWords.isVisible() && !await desktop.locator('.tp-fox-nav').isVisible())await backToWords.click();
   await desktop.locator('.tp-fox-nav .tp-word-history-button').click({timeout:6000});
   await desktop.getByRole('dialog',{name:/單字練習紀錄/}).waitFor();
   await desktop.locator('#tpWhClose').click();
   assert.match(await desktop.locator('.tp-fox-nav').innerText(),/今日/);
   await desktop.evaluate(()=>window.banaTopik.setMiniStudy(true));
   await desktop.locator('.bana-mini-head').getByRole('button',{name:'練習紀錄',exact:true}).click();
   await desktop.getByRole('dialog',{name:/單字練習紀錄/}).waitFor();
   assert.equal(await desktop.locator('#tpWhDate').inputValue(),String(day));
   assert.match(await desktop.locator('#banaWordHistory').innerText(),/認讀 1\/3/);
   assert.match(await desktop.locator('#banaWordHistory').innerText(),/時間|今天/);
   const unchanged=(await local(desktop)).wordDays[day];
   await desktop.locator('#tpWhDate').selectOption(String(day-1));
   assert.match(await desktop.locator('#banaWordHistory').innerText(),/家人/);
   assert.deepEqual((await local(desktop)).wordDays[day],unchanged,'history viewer never edits today');
   await desktop.locator('#tpWhClose').click();
   await desktop.evaluate(()=>window.banaTopik.setMiniStudy(false));
   console.log('Viewed yesterday and an older date both from TOPIK home and workbook.');
   const conflictSeed=payload('desktop');
   conflictSeed[planKey].wordDays[day-1]=vocab(C,2,1);
   const conflict=await page('desktop',{seed:conflictSeed});
   await eventually(()=>archive().rows.filter(r=>r.day===day-1).length===2);
   await openPlanHistory(conflict);
   await conflict.locator('#tpWhDate').selectOption(String(day-1));
   await conflict.locator('#tpWhVariant').waitFor();
   assert.deepEqual((await local(conflict)).wordDays[day-1].keys,C.map(r=>r[0]));
   assert.deepEqual((await local(phone)).wordDays[day-1].keys,A.map(r=>r[0]));
   const resetSeed=payload('desktop');
   resetSeed['banaTopikPracticeLocalResetV1']={[day-1]:at};
   const reset=await page('desktop',{seed:resetSeed});
   await openPlanHistory(reset);
   await reset.locator('#tpWhDate').waitFor();
   assert.notEqual(await reset.locator('#tpWhDate').inputValue(),String(day-1));
   assert.equal((await local(reset)).wordDays[day-1],undefined);
   await eventually(()=>archive()?.rows?.some(r=>r.day===day-3&&r.rows[0][0]===D[0][0]&&r.dictation.length===1));
   await eventually(()=>archive()?.rows?.some(r=>r.day===day-4&&r.rows[0][0]===D[0][0]&&r.dictation.length===2));
   assert.ok(!archive().rows.some(r=>r.day===day-5),'other account backup is never sent');
   await desktop.waitForFunction(({k,d})=>JSON.parse(localStorage.getItem(k)).wordDays[d]?.passesByMode.dictation.length===1,{k:planKey,d:day-3});
   assert.equal((await local(desktop)).wordDays[day].passesByMode.recognition.length,1);
   assert.ok(await desktop.evaluate(day=>window.banaTopikVerifiedOldWords(day).has('할머니'),day), 'verified prior word is skipped when choosing a brand new list');
   assert.ok(!await desktop.evaluate(day=>window.banaTopikVerifiedOldWords(day).has('지우다'),day), 'other account is not learned');
   const before=writes;await new Promise(r=>setTimeout(r,1400));assert.equal(writes,before,'observer settles');
   assert.equal(raw.marker,doc.marker);assert.equal(raw._banaSyncRevision,8);
   assert.equal(word.current(raw[words],day).day,day);
   assert.ok(atomic,'one transaction protected previous singleton during rotation');
   // A mini reader which generated another, unanswered list must load the
   // canonical answered list without opening full mode or touching the scores.
   if(process.env.BANA_TEST_MINI_LIVE==='1'){
     const seed=payload('desktop');
     seed[planKey].wordDays[day]={...vocab(A,0,0),quiz:false};
     const mini=await page('desktop',{seed,mini:true});
     await mini.waitForFunction(()=>document.querySelector('#banaMiniFoxRows li [lang=ko]')?.textContent==='오늘');
     assert.deepEqual((await local(mini)).wordDays[day].keys,B.map(r=>r[0]));
     await mini.getByRole('button',{name:'練習紀錄',exact:true}).click();
     assert.equal(await mini.locator('#tpWhDate').inputValue(),String(day));
     assert.match(await mini.locator('#banaWordHistory').innerText(),/認讀 1\/3/);
     await mini.locator('#tpWhClose').click();
     await mini.close();pages.delete(mini);
   }
   const oldWrites=historyWrites;
   await desktop.evaluate(({k,day})=>{
     const value=JSON.parse(localStorage.getItem(k));
     value.wordDays[day].passesByMode.recognition.push(value.wordDays[day].keys[1]);
     localStorage.setItem(k,JSON.stringify(value));
   },{k:planKey,day});
   await eventually(()=>word.current(raw[words],day).recognition.length===2);
   assert.equal(historyWrites,oldWrites,'today-only answer does not upload history');
   assert.deepEqual(errors,[]);
   console.log('PASS: Phone 12/13 imported into Windows on 12/14; legacy 12/12 and both swap backup types recovered, today unaffected, historical conflict + reset preserved, date history rendered, base backups untouched.');
 }finally{stopping=true;try{await pending;}finally{await b.close();}}
})().catch(e=>{console.error(e);process.exitCode=1;});
