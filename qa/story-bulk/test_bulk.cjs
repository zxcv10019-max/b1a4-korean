const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');

async function verifySourceReaders(html,file){
 const topStart=html.indexOf('  storyAssignedDays(){'),topEnd=html.indexOf('  storyReviewDays(){',topStart);
 const dailyStart=html.indexOf('    async storyAssignedDays(){'),dailyEnd=html.indexOf('    async storyReviewDays(){',dailyStart);
 assert(topStart>=0&&topEnd>topStart&&dailyStart>=0&&dailyEnd>dailyStart);
 const tm=html.slice(topStart,topEnd),dm=html.slice(dailyStart,dailyEnd);
 const D=20815,A=[['가방','包包'],['책','書']],B=[['가방','書包'],['책','書']];
 const topFn=new Function('muse17Day','tpWordsAccount','tpWhBlocked','tpWordsBound','tpAutoEligible','localStorage','muse17Store','muse17WordPool','tpWhCloudRows','tpWordsVerified','return ({'+tm+'}).storyAssignedDays()');
 const storage={getItem:()=> 'qa'};
 const top=(cloud,bound=true)=>topFn(()=>D,()=>({uid:'qa',resolved:true}),()=>()=>false,()=>bound,()=>bound,storage,
  {wordDays:{[D-1]:{keys:A.map(x=>x[0]),topikSyncRowsV1:A},[D+1]:{keys:B.map(x=>x[0]),topikSyncRowsV1:B}}},
  ()=>new Map(),cloud,{uid:'qa',today:D,history:[]});
 assert.deepEqual(top([{day:D-1,rows:A}]),[{day:D-1,scope:'topik',source:'topik',rows:A.map(([ko,zh])=>({ko,zh}))}]);
 assert.equal(top([{day:D-1,rows:B}])[0].error,'STORY_TOPIK_ASSIGNED_CONFLICT');
 assert.equal(top([],false)[0].error,'STORY_TOPIK_ACCOUNT_PENDING');
 const dailyFn=new Function('bwpUid','date','load','bwpAllowed','localStorage','drelDay','details','bubbleClean','byWord','dnewSaved','window','return ({'+dm+'}).storyAssignedDays()');
 const received=[];
 const daily=await dailyFn(()=> 'qa',()=> '2026-12-28',()=>({days:{'2026-12-21':{ids:['동생']},'2026-12-22':{ids:['가방']},'2026-12-29':{ids:['책']}},bubbleDays:{'2026-12-20':{ids:['친구']}}}),()=>true,storage,'2026-12-22',
  (r,ko)=>[ko,'弟弟、妹妹'],x=>x,new Map([['친구',['친구','朋友']]]),()=>null,{banaDailyFreshCloud:{readStoryAssigned:async(uid,day)=>{received.push([uid,day]);return [{ko:'의사',zh:'醫生'}];}}});
 assert.deepEqual(received,[['qa','2026-12-22']]);
 assert.equal(daily.length,3);assert(daily.some(x=>x.rows[0].ko==='의사'));assert(!daily.some(x=>x.rows[0].ko==='가방'||x.rows[0].ko==='책'));
 // Exact active receipt, historical guard and server metadata: real original
 // validation function, synthetic owner, one narrow readonly read only.
 const fp=html.indexOf('window.banaDailyFreshCloud=(()=>{'),guard=html.indexOf(' function guard(uid,day,mutate=false){',fp),end=html.indexOf(' async function topikState(doc){',guard);
 const rp=html.indexOf(' async function readStoryAssigned(uid,day){',fp),rend=html.indexOf(' async function run(',rp);
 assert(fp>=0&&guard>fp&&end>guard&&rp>fp&&rend>rp);
 const cp=html.indexOf('root.BanaDailyFreshCandidate=Object.freeze'),cs=html.lastIndexOf('<script',cp),ce=html.indexOf('</script>',cp);
 const C=new Function(html.slice(html.indexOf('>',cs)+1,ce)+';return globalThis.BanaDailyFreshCandidate;')();
 const rows=base=>Array.from({length:30},(_,i)=>[String.fromCharCode(base+i),'詞'+i]);
 const receipt=C.plan({uid:'qa',day:'2026-12-22',revision:'a'.repeat(64),topik:rows(0xac00),pool:rows(0xb000),history:[],archive:{core:[],source:'server-no-day-row'}});
 let reads=0;
 const read=new Function('v2Uid','D','now','fail','refs','F','C',html.slice(guard,end)+html.slice(rp,rend)+';return readStoryAssigned("qa","2026-12-22")');
 const snapshot={exists:true,metadata:{fromCache:false,hasPendingWrites:false},isCurrent:()=>true,revision:'a'.repeat(64),data:()=>({[C.FIELD]:receipt})};
 const args=[()=> 'qa','2026-12-22',()=> '2026-12-28',e=>{throw Error(e);},uid=>({get:async options=>{assert.equal(uid,'qa');assert.equal(options.source,'server');reads++;return snapshot;}}),C.FIELD,C];
 assert.deepEqual(await read(...args),receipt.words.map(([ko,zh])=>({ko,zh})));assert.equal(reads,1);
 await assert.rejects(read(()=> 'different',...args.slice(1)));assert.equal(reads,1);
 console.log('PASS actual source readers: historical original receipt, owner, exact same deck, conflict and future date',file);
}

async function run(file){
 const html=fs.readFileSync(file,'utf8');await verifySourceReaders(html,file);
 const scriptFor=needle=>{const p=html.indexOf(needle);assert(p>=0);const i=html.lastIndexOf('<script',p),j=html.indexOf('</script>',p);return html.slice(html.indexOf('>',i)+1,j);};
 const model=scriptFor('root.BANAStoryModel=Object.freeze'),generator=scriptFor('root.BanaOfflineLockedStory=Object.freeze'),integrated=scriptFor('root.BanaIntegratedStories=Object.freeze');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 await page.route('**/*',r=>r.request().url()==='http://127.0.0.1:45556/'?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><main id="daily"></main><main id="topik"></main>'}):r.abort());
 await page.goto('http://127.0.0.1:45556/');
 await page.addScriptTag({content:model});await page.addScriptTag({content:generator});
 await page.evaluate(()=>{
  const NativeDate=Date;window.NOW=NativeDate.parse('2026-12-28T02:00:00Z');
  window.Date=class extends NativeDate{static now(){return window.NOW;}};
  const D=Math.floor(Date.now()/86400000),row=(ko,zh)=>({ko,zh}),r=(day,scope,rows)=>({day,scope,source:scope==='topik'?'topik':'daily',rows});
  window.D=D;window.UID='qa-account';localStorage.setItem('banaSyncOwner',UID);localStorage.setItem('legacyAnswers','{"anything":[1,2,3]}');localStorage.setItem('oldWords','{"anything":["가방"]}');
  const rows1=[row('모델','模特兒'),row('동생','弟弟、妹妹'),row('이 사람','這個人'),row('회사 동료','同事'),row('여기','這裡'),row('식당','餐廳')];
  const rows2=[row('가족','家人'),row('부모님','父母'),row('아버지','父親'),row('어머니','母親'),row('형','哥哥（男性稱呼）'),row('오빠','哥哥（女性稱呼）')];
  const rows3=[row('물','水'),row('먹다','吃'),row('마시다','喝'),row('도서관','圖書館'),row('시장','市場'),row('공부하다','學習')];
  const rows4=[row('사과','蘋果'),row('바나나','香蕉'),row('빵','麵包'),row('고기','肉'),row('우유','牛奶'),row('커피','咖啡')];
  const fail=[row('쀍','看不懂的假詞')];
  window.dailyRows=[r(D,'daily',rows1),r(D-2,'daily',rows4),r(D-3,'daily',fail),r(D+1,'daily',rows1)];
  window.topikRows=[r(D,'topik',rows2),r(D-2,'topik',rows3),r(D-2,'topik',rows3),r(D+1,'topik',rows2)];
  const story={title:'小狐狸本機短篇・書店裡的字卡',phase:'D1',paragraphs:[{plain:'가방이 있어요.',zh:'有包包。'}],questions:[{choices:['包包','書'],answer:0}]};
  let s=BANAStoryModel.empty();s.batches[D-2]={daily:[{id:'old-shared',first:D-2,source:'daily',targets:rows4.map(w=>({...w,id:w.ko,source:'daily',track:'recognition',first:D-2})),stories:{D1:story},complete:{},answered:{D1:{responses:{0:1},practice:{test:true}}}}]};
  // Unanswered cached old-card title must also remain byte-for-byte.
  const untouched=structuredClone(s.batches[D-2].daily[0]);untouched.id='old-untouched';untouched.first=D-4;untouched.targets=untouched.targets.map(w=>({...w,first:D-4}));untouched.answered={};s.batches[D-4]={daily:[untouched]};
  window.initial=structuredClone(s);localStorage.setItem('bana_story_progress_account_preview_v2:'+UID,JSON.stringify(s));
  window.banaDailyMustCloud={uid:()=>UID};
  window.Bana2027Season={current:()=>false};window.Bana2027UI={cards:()=>[]};
  window.banaDailyWords={storyRows:d=>dailyRows.find(x=>new Date(x.day*86400000).toISOString().slice(0,10)===d)?.rows||[],storyAssignedDays:async()=>{
    if(window.defer){window.defer=false;return new Promise(r=>window.releaseRows=()=>{window.releaseRows=null;r(dailyRows);});}return dailyRows;
  }};
  window.banaCourseP1Topik={storyRows:d=>topikRows.find(x=>x.day===d)?.rows||[],storyAssignedDays:()=>topikRows,storyFrequency:()=>({})};
  window.getOpenAiKey=()=>{throw Error('must not use API');};
  Object.defineProperty(window,'banaStoryAccountProgress',{get(){throw Error('must not access cloud story transport');}});
 });
 await page.addScriptTag({content:integrated});
 await page.evaluate(()=>{BanaIntegratedStories.mount(document.getElementById('daily'),'daily');BanaIntegratedStories.mount(document.getElementById('topik'),'topik')});
 const bulk=page.getByRole('button',{name:'一鍵產生全部故事',exact:true}).first(),
 retry=page.getByRole('button',{name:'再檢查並只補剩餘故事'}),
 status=()=>page.locator('#banaStoryFlowDialog [role=status]').textContent(), wait=()=>retry.waitFor({timeout:60000});
 const data=()=>page.evaluate(()=>({s:JSON.parse(localStorage.getItem('bana_story_progress_account_preview_v2:qa-account')),r:JSON.parse(localStorage.getItem('bana_old_word_story_review_v1:qa-account')||'[]')}));
 assert.equal(await page.getByRole('button',{name:'一鍵產生全部故事',exact:true}).count(),2);
 await bulk.click();await wait();
 console.log(file,await status());assert((await status()).includes('已產生 3 組'));
 let r=await data(),initial=await page.evaluate(()=>initial);
 for(const [d,b] of Object.entries(initial.batches))assert.deepEqual(r.s.batches[d],b);
 assert.deepEqual(r.s.answers,initial.answers);
 let today=await page.evaluate(()=>D);
 for (let scope of ['daily','topik']) assert(r.s.batches[today][scope].every(b=>b.stories.D1&&Object.keys(b.answered).length===0&&Object.keys(b.complete).length===0));
 assert(!r.s.batches[today+1]);assert(!r.r.some(x=>x.day>today));
 assert(r.r.some(x=>x.scope==='topik'&&x.day===today-2&&x.bulk&&x.answers===null&&x.story));
 assert((await page.locator('#banaStoryFlowDialog').innerText()).includes('쀍'));
 let first=JSON.stringify(r);await retry.click();await wait();
 assert.equal(first,JSON.stringify(await data()));assert((await status()).includes('已產生 0 組'));
 console.log('PASS current, historical, duplicate and future, existing answered and untouched original, no API/sync, retry only missing');

 // Local quota failure must be reported, not silently marked successfully generated.
 await page.evaluate(()=>{
  dailyRows.push({scope:'daily',source:'daily',day:D-5,rows:[{ko:'여기',zh:'這裡'}]});
  window.failWrites=true;const set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(window.failWrites&&k.startsWith('bana_old_word_story_review_v1:'))throw Error('QuotaExceeded');return set.call(this,k,v);};
 });
 await retry.click();await wait();
 assert.equal(first,JSON.stringify(await data()));assert((await page.locator('#banaStoryFlowDialog').innerText()).includes('STORY_REVIEW_STORAGE'));
 await page.evaluate(()=>window.failWrites=false);await retry.click();await wait();assert((await status()).includes('已產生 1 組'));console.log('PASS storage failure leaves original unchanged; retry generates only missing');
 // Cancel while a source read is in progress; no story for newly discovered record.
 await page.evaluate(()=>{dailyRows.push({scope:'daily',source:'daily',day:D-6,rows:[{ko:'모델',zh:'模特兒'}]});window.defer=true;});
 const beforePause=JSON.stringify(await data());await retry.click();await page.waitForFunction(()=>typeof window.releaseRows==='function');
 await page.getByRole('button',{name:'停止（已完成會保留）'}).click();await page.evaluate(()=>releaseRows());await wait();
 assert((await status()).includes('已停止'));assert.equal(beforePause,JSON.stringify(await data()));
 // Close and reopen while read pending; wait for the old batch then resume once.
 await page.evaluate(()=>window.defer=true);await retry.click();await page.waitForFunction(()=>typeof releaseRows==='function');
 await page.getByRole('button',{name:'回單字練習'}).click();await page.locator('#banaStoryFlowDialog[open]').waitFor({state:'detached'});
 await bulk.click();await page.evaluate(()=>releaseRows());await wait();
 assert((await status()).includes('已產生 1 組'));console.log('PASS stop, close/re-entry serial generation');
 // No new word list is created on 12/29 (pause) or Jan 3 without assigned rows.
 await page.evaluate(()=>{dailyRows=dailyRows.filter(x=>x.day<=D);topikRows=topikRows.filter(x=>x.day<=D);NOW+=86400000;});
 await retry.click();await wait();r=await data();assert(!r.s.batches[today+1]);assert(!r.r.some(x=>x.day===today+1));
 await page.evaluate(()=>{NOW=Date.parse('2027-01-03T02:00:00Z');Bana2027Season.current=()=>true;Bana2027UI.ready=()=>false;});
 await retry.click();await wait();let now=await page.evaluate(()=>Math.floor(Date.now()/86400000));r=await data();assert(!r.s.batches[now]);assert(!r.r.some(x=>x.day===now));console.log('PASS pause and unassigned 2027 review-only day');
 // Account changed mid-read: hide prior account labels, no writes to it or new user.
 const beforeSwitch=JSON.stringify(await data());
 await page.evaluate(()=>{dailyRows.push({scope:'daily',source:'daily',day:D-7,rows:[{ko:'식당',zh:'餐廳'}]});window.defer=true;});
 await retry.click();await page.waitForFunction(()=>typeof releaseRows==='function');await page.evaluate(()=>{UID='qa-other';localStorage.setItem('banaSyncOwner',UID);releaseRows();});
 await page.getByText('帳號已切換，已停止；原故事保留。').waitFor();
 assert.equal(beforeSwitch,JSON.stringify(await data()));
 assert.equal(await page.evaluate(()=>localStorage.getItem('bana_old_word_story_review_v1:qa-other')),null);
 assert.equal(await page.evaluate(()=>localStorage.getItem('legacyAnswers')),'{"anything":[1,2,3]}');
 assert.equal(await page.evaluate(()=>localStorage.getItem('oldWords')),'{"anything":["가방"]}');
 console.log('PASS stale UID mid-await, unrelated old records untouched',file);
 }finally{await browser.close();}
}
(async()=>{for(const f of process.argv.slice(2))await run(f)})().catch(e=>{console.error(e);process.exit(1)});
