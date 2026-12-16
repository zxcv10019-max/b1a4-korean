const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const content=require('node:fs').readFileSync(process.argv[2]||'index.html');
const core=require('./topik-today-sync-core.js');
const day=Math.floor(Date.parse('2026-12-12T00:00:00Z')/86400000);
const time=Date.parse('2026-12-12T07:49:00Z'), url='http://127.0.0.1:49324/index.html';
const key='bana_topik_april_17week_v1', bankKey='b1a4_green_study_empty_v3';
const auth='study-user', field='_banaTopikTodayWordsV1';
const aWords='오늘 내일 어제 지금 아침 점심 저녁 주말 시간 도착 출근 퇴근 도로 버스 기차 역 출발 도서관 달력 전화 예약 날짜 요일 올해 매일 계절 가을 한국어 공부 연습'.split(' ');
const bWords='가족 부모님 아버지 어머니 형 오빠 누나 언니 동생 친구 동네 회사 학교 공책 연필 가방 옷 신발 전화 사진 노래 표 공연 강아지 우유 해변 토끼 구름 잎 책상'.split(' ');
const sourceMap=new Map(aWords.map((w,i)=>[w,{zh: '時間詞 '+i}]));
const sourceSession={keys:aWords,passed:aWords.slice(0,2),missed:[],passesByMode:{recognition:aWords.slice(0,2),dictation:[]},mode:'recognition',quiz:true,pos:2};
const sourcePlan=core.fromLocal(day,sourceSession,sourceMap);
const merged=core.merge(day,sourcePlan,core.fromLocal(day,
  {keys:[aWords[0],aWords[2],bWords[0]],passed:[aWords[0],aWords[2],bWords[0]],
   passesByMode:{recognition:[],dictation:[aWords[0],aWords[2],bWords[0]]},missed:[],quiz:true},
  new Map([[aWords[0],sourceMap.get(aWords[0])],[aWords[2],{zh:'不同詞義'}],[bWords[0],{zh:'家人'}]])));
assert.deepEqual(merged.dictation,[aWords[0]]);
assert.deepEqual(merged.recognition,aWords.slice(0,2));
assert.deepEqual(merged.rows,sourcePlan.rows);
assert.throws(()=>core.current(core.encode(sourcePlan),day-1),/time/);
assert.throws(()=>core.current('not valid JSON',day),/invalid/);
assert.throws(()=>core.merge(day,null,null),/missing/);
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 let data={untouched:'dont change',_banaSyncRevision:17}, writes=0;
 async function page(side,owner=auth,wordState=null){
   const p=await b.newPage({viewport:side==='b'?{width:820,height:1180}:{width:393,height:823},isMobile:true,hasTouch:true});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.exposeFunction('mockFirestore', (which,uid,delta=null)=>{
     assert.equal(uid,auth);
     if(which==='write'){assert.deepEqual(Object.keys(delta),[field]);writes++;data={...data,...delta};}
     return data;
   });
   await p.clock.setFixedTime(new Date(time));
   await p.addInitScript(({side,day,aWords,bWords,auth,owner,sourceSession,key,bankKey,wordState})=>{
     const words=side==='a'?aWords:bWords;
     const now=wordState||(side==='a'?sourceSession:{keys:words,passed:[],missed:[],mode:'dictation',quiz:false,pos:0});
     if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({banks:[side==='a'?'id:bankA':'id:bankB'],days:{
       [day]:{grammar:side==='a',read:true},[day-1]:{listen:true}
     },wordDays:{[day]:now,[day-1]:{keys:['내일'],passed:['내일'],missed:[]}}}));
     if(!localStorage.getItem(bankKey))localStorage.setItem(bankKey,JSON.stringify([{languageFolderId:side==='a'?'bankA':'bankB',
       name:side==='a'?'本機時間單字':'本機家人單字',content:words.map((word,i)=>word+'\t'+(side==='a'?'時間詞 ':'家人詞 ')+i).join('\n')}]));
     localStorage.setItem('banaSyncOwner',owner);
     const identity={uid:auth,email:'fixture@example.test'};
     const state={currentUser:identity,onAuthStateChanged(cb){cb(identity);return ()=>{};}};
     const read=async ref=>({exists:true,data:()=>ref.last,metadata:{fromCache:false,hasPendingWrites:false}});
     const db={
       collection(name){if(name!=='b1a4StudyData')throw Error(name);return {doc(uid){
         return {uid,async get(){this.last=await window.mockFirestore('read',uid);return read(this);},onSnapshot(){return ()=>{};}};
       }};},
       async runTransaction(fn){
         const pending=[];
         const result=await fn({get:ref=>ref.get(),set:(ref,delta,opts)=>{if(opts.merge!==true)throw Error('not merge');pending.push([ref,delta]);}});
         for(const [ref,delta] of pending)await window.mockFirestore('write',ref.uid,delta);
         return result;
       }
     };
     const firebaseAuth=()=>state;firebaseAuth.GoogleAuthProvider=function(){};
     // This fixture exercises the manual fallback with no automatic transport.
     Object.defineProperty(window,'banaTopikPracticeCloud',{get:()=>undefined,set:()=>{},configurable:true});
     window.firebase={apps:[{}],initializeApp(){},auth:firebaseAuth,firestore:()=>db};
   },{side,day,aWords,bWords,auth,owner,sourceSession,key,bankKey,wordState});
   await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:content,contentType:'text/html; charset=utf-8'}):r.fulfill({status:200,body:''}));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await p.locator('.bottom-nav button[data-tab=topik]').click();
   await p.locator('#tpStudyMore > summary').click();
   return {p,errors};
 }
 const sync=p=>p.locator('#tpTodaySyncNow').click();
 const status=p=>p.locator('#tpTodaySyncStatus');
 const local=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
 try{
   const A=await page('a'),B=await page('b'),F=await page('b','different-user');
   const a=A.p,bp=B.p,f=F.p;
   const initialB=await local(bp,key), bankBefore=await local(bp,bankKey);
   await sync(a);
   await status(a).getByText(/另一台用同帳號開啟後會自動接上/).waitFor();
   assert.deepEqual(core.current(data[field],day).recognition,aWords.slice(0,2));
   assert.equal(writes,1);
   bp.once('dialog',d=>d.dismiss());
   await sync(bp);
   await status(bp).getByText(/已取消/).waitFor();
   assert.deepEqual((await local(bp,key)).wordDays[day],initialB.wordDays[day]);
   assert.equal(writes,1);
   bp.once('dialog',d=>d.accept());
   await sync(bp);
   await status(bp).getByText(/認讀 2、默寫 0。這台已用同一份/).waitFor();
   const synced=await local(bp,key);
   assert.deepEqual(synced.wordDays[day].keys,aWords);
   assert.deepEqual(synced.wordDays[day].passesByMode.recognition,aWords.slice(0,2));
   assert.deepEqual(synced.wordDays[day-1],initialB.wordDays[day-1]);
   assert.deepEqual(synced.days,initialB.days);
   assert.deepEqual(await local(bp,bankKey),bankBefore);
   assert.equal(writes,1);
   // Opening the notebook on a phone that never had the source bank must
   // show the full canonical deck, not replace it with that phone's own bank.
   await bp.locator('#tp17Daily [data-tp=muse17-vocab]').click();
   if(await bp.locator('#tpFoxRows').count()===0)await bp.locator('[data-tp=muse17-vocab-list]').click();
   assert.equal(await bp.locator('#tpFoxRows li').count(),10);
   assert.equal(await bp.locator('#tpFoxRows li').first().locator('b').textContent(),'오늘');
   assert.match(await bp.locator('.tp-fox-count').textContent(),/30/);
   await bp.locator('#tpBody [data-tp=home]').click();
   bp.once('dialog',d=>d.accept());
   await bp.locator('#tpTodaySyncRestore').click();
   await status(bp).getByText(/已恢復同步前/).waitFor();
   assert.deepEqual((await local(bp,key)).wordDays[day],initialB.wordDays[day]);
   bp.once('dialog',d=>d.accept());
   await sync(bp);
   await status(bp).getByText(/認讀 2、默寫 0/).waitFor();
   await bp.locator('#tp17Daily [data-tp=muse17-vocab]').click();
   const modern=content.includes('BANA_CHINESE_MEANING_DICTATION_V1');
   const prompt=bp.locator(modern?'#tpBody .bana-meaning-word':'#tpBody .tp17-box h3');
   const pending=await prompt.textContent();
   assert.ok(sourceMap.has(pending));
   if(modern){const f=bp.locator('#tpBody [data-chinese-meaning-form]');await f.locator('input').fill(sourceMap.get(pending).zh);await f.locator('[type=submit]').click();}
   else await bp.locator('[data-tp="muse17-vocab-answer"]').getByText(sourceMap.get(pending).zh,{exact:true}).click();
   await bp.locator('#tpBody [data-tp=home]').click();
   await sync(bp);
   await status(bp).getByText(/認讀 3、默寫 0/).waitFor();
   await sync(a);
   await status(a).getByText(/認讀 3、默寫 0/).waitFor();
   assert.equal((await local(a,key)).wordDays[day].passesByMode.recognition.length,3);
   assert.equal(writes,2);
   await bp.locator('#tpTodaySyncRestore').click();
   await status(bp).getByText(/已有新的作答/).waitFor();
   await sync(f);
   await status(f).getByText(/屬於另一個帳號/).waitFor();
   assert.equal(writes,2);
   assert.equal(data.untouched,'dont change');
   assert.equal(data._banaSyncRevision,17);
   assert.deepEqual([...A.errors,...B.errors,...F.errors],[]);
   console.log('Two independent mobile sessions: one publishes 30 words and 2 recognition passes; the other keeps backup, displays same cards, can restore, and does not modify other data. Account and date guards passed.');

   // The tablet synced a different deck earlier, while the phone already
   // finished the first 30-word dictation round and has 15 words to reread.
   const tablet=await page('b');
   const weak=aWords.slice(0,15), known=aWords.slice(15);
   const phone=await page('a',auth,{keys:aWords,passed:known,missed:weak,mode:'dictation',quiz:true,pos:15,
     passesByMode:{recognition:[],dictation:known},
     dictationRetestV1:{seen:aWords,wrong:weak,retrySeen:[],retryStarted:false}});
   const phoneInitial=(await local(phone.p,key)).wordDays[day];
   delete data[field];
   await sync(tablet.p);
   await status(tablet.p).getByText(/另一台用同帳號開啟後會自動接上/).waitFor();
   const cloudBefore=data[field];
   assert.deepEqual(core.current(cloudBefore,day).rows.map(x=>x[0]),bWords);
   const useThis=phone.p.locator('#tpTodaySyncPreferLocal');
   assert.equal(await useThis.isVisible(),false);
   phone.p.once('dialog',d=>d.dismiss());
   await sync(phone.p);
   await status(phone.p).getByText(/以這台的清單為主/).waitFor();
   assert.deepEqual((await local(phone.p,key)).wordDays[day],phoneInitial);
   assert.equal(data[field],cloudBefore);
   await useThis.waitFor();
   phone.p.once('dialog',d=>d.dismiss());
   await useThis.click();
   await status(phone.p).getByText(/已取消/).waitFor();
   assert.equal(data[field],cloudBefore);
   assert.deepEqual((await local(phone.p,key)).wordDays[day],phoneInitial);
   phone.p.once('dialog',async d=>{
     assert.match(d.message(),/默寫 15\/30/);
     assert.match(d.message(),/가족、부모님、아버지/);
     await d.accept();
   });
   await useThis.click();
   await status(phone.p).getByText(/默寫 15。已以這台為主/).waitFor();
   const archive=(await local(phone.p,'banaTopikPriorCloudV1:'+auth+':'+day));
   assert.deepEqual(archive,[cloudBefore]);
   assert.deepEqual(core.current(data[field],day).dictation,known);
   assert.deepEqual(core.current(data[field],day).wrong,weak);
   assert.deepEqual((await local(phone.p,key)).wordDays[day].passesByMode.dictation,known);
   tablet.p.once('dialog',d=>d.accept());
   await sync(tablet.p);
   await status(tablet.p).getByText(/默寫 15。這台已用同一份/).waitFor();
   assert.deepEqual((await local(tablet.p,key)).wordDays[day].keys,aWords);
   assert.deepEqual((await local(tablet.p,key)).wordDays[day].passesByMode.dictation,known);
   assert.deepEqual((await local(tablet.p,key)).wordDays[day].dictationRetestV1.wrong,weak);
   assert.deepEqual((await local(tablet.p,'banaTopikTodayBackupV1:'+auth+':'+day)).prior.keys,bWords);
   for(const device of [phone.p,tablet.p]){
     await device.locator('#tp17Daily [data-tp=muse17-vocab]').click();
     assert.equal(await device.getByText('先重讀這 15 個字').count(),1);
     assert.equal(await device.locator('[data-tp=muse17-vocab-retest]').textContent(),'讀完了，重考錯字');
   }
   assert.deepEqual([...phone.errors,...tablet.errors],[]);
   console.log('Phone 15/30 becomes the shared list after explicit consent. Tablet receives the full reread state. Original tablet and cloud decks are backed up.');
 } finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
