const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {gunzipSync}=require('node:zlib');
const core=require('./topik-auto-sync-core');
const word=require('./topik-today-sync-core');
const html=readFileSync(process.argv[2]||'index.html'),url='http://127.0.0.1:49537/index.html';
const examKey='bana_topik_i_mock_v1',planKey='bana_topik_april_17week_v1',gKey='bana_topik_daily_grammar_v1',scores='bana_topik_weekly_past_v1';
const at=Date.parse('2026-12-13T14:25:00Z'),day=Math.floor((at+8*3600000)/86400000);
const auth='same-owner',practice='_banaTopikPracticeV1',words='_banaTopikTodayWordsV1',t=at-360000;
const packed='_banaTopikCompactV2',full=process.env.BANA_TEST_LARGE_CLOUD==='1';
const doc={marker:'saved deck and notes unchanged',_banaSyncRevision:8};
if(full)doc.existingStudyBackup='學'.repeat(326000);
const cloudRecord=(doc,field)=>{
  const v=doc[packed];
  return v?JSON.parse(gunzipSync(Buffer.from(v,'base64')).toString())[field===words?'words':'practice']:doc[field];
};
const reader={id:'tp_'+t,mode:'short-read',section:'read',pos:1,started:t,finished:t+10000,deadline:t+720000,
  ids:['read1','read5'],answers:{read1:0,read5:0},flags:[],shortSectionAnswered:true,
  score:{correct:1,total:2,listening:{correct:0,total:0},reading:{correct:1,total:2}},
  banaUnderstandingV1:{read1:{prompt:{ok:false,selected:'你幾點起床？'}}}};
const ears={id:'tp_'+(t+2),mode:'short-listen',section:'listen',pos:1,started:t+2,deadline:t+480000,
  ids:['listen1','listen4'],answers:{listen1:0},flags:[]};
const waiting={millis:450000,attempt:ears,parkedAt:t+25000};
const g=(record,read=true)=>({read,records:[[record],[],[],[],[]],
  ledger:[{skill:0,context:record.context,missed:!record.ok,lastWrongDay:record.ok?null:day}],cycle:0});
const gA=g({context:0,ok:true}),gB=g({context:1,ok:false});
const aWords=['오늘','내일','어제','지금','아침','점심','저녁','주말','시간','도착','출근','퇴근','도로','버스','기차','역','출발','도서관','달력','전화','예약','날짜','요일','올해','매일','계절','가을','한국어','공부','연습'];
const bWords=['가족','부모님','아버지','어머니','형','오빠','누나','언니','동생','친구','동네','회사','학교','공책','연필','가방','옷','신발','전화','사진','노래','표','공연','강아지','우유','해변','토끼','구름','잎','책상'];
const vocab=(keys,n)=>({keys,passed:keys.slice(0,n),missed:[],passesByMode:{recognition:keys.slice(0,n),dictation:[]},mode:'recognition',quiz:!!n,pos:n});
const bankKey='b1a4_green_study_empty_v3';
const bank=keys=>[{languageFolderId:'demo',name:'練習題庫',content:keys.map(w=>w+'\t 詞義'+w).join('\n')}];
function payload(side){
  const a=side==='phone',keys=a?aWords:bWords;
  return {
    [examKey]:{attempt:null,history:a?[reader]:[],shortPractice:{done:a?{read:reader.id}:{},paused:a?{}:{listen:waiting}}},
    [planKey]:{days:{[day]:a?{read:true}:{listen:true,grammar:true}},wordDays:{[day]:vocab(keys,a?2:0)},banks:['id:demo']},
    [gKey]:{[day]:{copula:a?gA:gB}},
    [scores]:{1:{edition:35,read:a?79:null,listen:a?null:71,saved:t+(a?7000:8000)}},[bankKey]:bank(keys)
  };
}
const mergeA={history:[reader],grammar:{[day]:{copula:gA}},flags:{[day]:{read:{on:false,at}}}};
const mergeB={split:{done:{read:reader.id},paused:{listen:waiting}},grammar:{[day]:{copula:gB}},flags:{[day]:{read:true,listen:true}}};
const joined=core.join(mergeA,mergeB);
assert.equal(core.encode(joined),core.encode(core.join(mergeB,mergeA)));
assert.equal(core.encode(joined),core.encode(core.decode(core.encode(joined))));
assert.deepEqual(joined.grammar[day].copula.records[0],[{context:0,ok:true},{context:1,ok:false}]);
assert.equal(joined.grammar[day].copula.ledger.some(x=>x.missed),true);
assert.equal(joined.flags[day].read.on,false,'a real edit off outranks an earlier checked flag');
assert.equal(joined.history[0].banaUnderstandingV1.read1.prompt.ok,false);
assert.equal(joined.split.paused.listen[0].attempt.answers.listen1,0);
assert.equal(core.join(joined,{split:{roundAt:at,done:{},paused:{}}}).split.done.read,undefined);
assert.equal(core.join(joined,{history:[{...ears,finished:at,score:{correct:0}}]}).split.paused.listen,undefined);
assert.throws(()=>core.decode('{"v":0}'),/format/);

(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 let raw={...doc},pending=Promise.resolve(),writes=0,readCalls=0;
 const pages=new Set(),errors=[];
 async function page(side,{owner=auth,uid=auth,seed=payload(side),watch=true}={}){
   const p=await b.newPage({viewport:side==='phone'?{width:393,height:823}:{width:820,height:1180},isMobile:true,hasTouch:true});
   p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{errors.push('unexpected prompt '+d.message());d.dismiss()});
   await p.exposeFunction('fireTestRead', u=>{
     assert.equal(u,uid);
     readCalls++;
     return raw;
   });
   await p.exposeFunction('fireTestWrite', async (u,prior,delta)=>{
     assert.equal(u,uid);
     if(JSON.stringify(raw)!==prior)return false;
     assert.ok(Object.keys(delta).every(k=>k===practice||k===words||k===packed),'no change to the main backup');
     const next={...raw,...delta};
     if(full){
       const size=Object.entries(next).reduce((n,[k,v])=>n+Buffer.byteLength(k)+1+(typeof v==='string'?Buffer.byteLength(v)+1:8),80);
       if(size>1048576)throw Error('Document exceeds the maximum size of 1048576 bytes');
     }
     writes++;raw=next;
     const changed=structuredClone(raw);
     pending=pending.then(()=>Promise.all([...pages].filter(q=>!q.isClosed()).map(q=>q.evaluate(doc=>window.testEmit?.(doc),changed))));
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
   await p.evaluate(doc=>window.testEmit(doc),raw);
   await p.locator('.bottom-nav button[data-tab=topik]').click();
   await p.locator('#tpStudyMore > summary').click();
   return p;
 }
 const eventually=async check=>{
   for(let i=0;i<120;i++){if(await check())return;await new Promise(r=>setTimeout(r,100));}
   assert.fail('expected synchronized record not observed');
 };
 const status=p=>p.locator('#tpAutoSyncStatus');
 const wait=async(p,regex)=>status(p).getByText(regex).waitFor({timeout:15000});
 const local=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
 try{
   const a=await page('phone'),bp=await page('tablet');
   await wait(a,/進度已同步/);await wait(bp,/進度已同步/);
   await bp.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).history.length===1,examKey);
   await a.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).shortPractice.paused.listen?.attempt.answers.listen1===0,examKey);
   assert.equal((await local(bp,examKey)).history[0].banaUnderstandingV1.read1.prompt.ok,false);
   assert.deepEqual((await local(bp,gKey))[day].copula.records[0],[{context:0,ok:true},{context:1,ok:false}]);
   assert.equal((await local(bp,gKey))[day].copula.ledger.at(-1).missed,true);
   assert.equal((await local(a,planKey)).days[day].listen,true);
   assert.equal((await local(bp,planKey)).days[day].read,true);
   assert.equal((await local(bp,scores))[1].read,79);
   assert.equal((await local(a,scores))[1].listen,71);
   const canonical=word.current(cloudRecord(raw,words),day);
   assert.deepEqual((await local(bp,planKey)).wordDays[day].keys,canonical.rows.map(r=>r[0]));
   assert.equal(canonical.recognition.length,2,'device that already studied keeps its answers');
   assert.deepEqual((await local(bp,bankKey)).filter(f=>f.languageFolderId==='demo'),bank(bWords));
   if(full){
     assert.ok(raw[packed],'the old 970 KB guard would have rejected this account');
     assert.equal(raw[practice],undefined);
     assert.equal(raw.existingStudyBackup,doc.existingStudyBackup);
     assert.ok(Buffer.byteLength(raw[packed])<4096,'TOPIK remains compact without rewriting the existing backup');
   }
   assert.equal(raw.marker,doc.marker);assert.equal(raw._banaSyncRevision,8);
   assert.equal(await a.evaluate(()=>window.mockUtterances.length),0);
   await bp.getByRole('button',{name:'看閱讀錯題／解析',exact:true}).click();
   assert.match(await bp.locator('.tp-understand-totals').textContent(),/待加強/);
   assert.equal(await bp.locator('[data-review-guide=read1]').count(),1);
   await bp.locator('[data-tp=home]').click();
   await bp.getByRole('button',{name:'繼續聽力',exact:true}).click();
   assert.match(await bp.locator('.tp-exam-top').textContent(),/聽力 · 2\/2/);
   assert.equal(await bp.locator('progress').getAttribute('value'),'1');
   assert.equal(await bp.evaluate(()=>window.mockUtterances.length),0);
   // An offline phone's active quiz is not replaced when a cloud snapshot arrives.
   await bp.locator('.tp-exam-top [data-tp=home]').click();
   await wait(bp,/進度已同步/);
   await eventually(()=>core.decode(cloudRecord(raw,practice)).split.paused.listen?.[0]?.parkedAt===at);
   await bp.getByRole('button',{name:'看閱讀錯題／解析',exact:true}).click();
   await bp.context().setOffline(true);
   const q=bp.locator('[data-review-guide=read1]');
   await q.locator(':scope > summary').click();
   await q.getByText('考我這題的中文意思（兩小題）').click();
   await q.locator('[data-meaning-side=answer]').getByRole('button',{name:'學校',exact:true}).click();
   await bp.locator('[data-tp=home]').click();
   await wait(bp,/離線/);
   assert.equal(core.decode(cloudRecord(raw,practice)).history[0].banaUnderstandingV1.read1.answer,undefined);
   await bp.context().setOffline(false);
   await eventually(()=>core.decode(cloudRecord(raw,practice)).history[0].banaUnderstandingV1.read1.answer?.ok);
   await a.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).history[0].banaUnderstandingV1.read1.answer?.ok,examKey);
   const cSeed=payload('tablet');
   cSeed[planKey].wordDays[day]=vocab(bWords,1);
   const conflict=await page('tablet',{seed:cSeed});
   await wait(conflict,/兩台的今日單字不同且都已作答/);
   assert.equal((await local(conflict,planKey)).wordDays[day].passesByMode.recognition.length,1);
   assert.equal((await local(conflict,planKey)).wordDays[day].keys[0],bWords[0]);
   assert.equal(word.current(cloudRecord(raw,words),day).rows[0][0],aWords[0]);
   await conflict.close();
   const steady=writes;
   await new Promise(r=>setTimeout(r,1250));
   assert.equal(writes,steady,'cloud observer settles rather than writing in a loop');
   const beforeReads=readCalls;
   const foreign=await page('phone',{owner:'previous-owner',uid:'other-owner',watch:false});
   await wait(foreign,/等候這台裝置確認帳號/);
   assert.equal(readCalls,beforeReads,'no TOPIK reads with mismatched ownership');
   assert.equal(writes,steady);
   assert.deepEqual(errors,[]);
   console.log('Two devices auto-merge existing reading mistakes, waiting listening answers, grammar, vocabulary and historical scores with no button or dialog.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
