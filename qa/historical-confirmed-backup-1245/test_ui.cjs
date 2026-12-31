'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
const parts=['root.BanaWordArchive1238=Object.freeze','root.BanaStoryLibrary=Object.freeze','root.BANAStoryModel=Object.freeze','root.BanaStoryGenerator=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.BanaStoryDemo=Object.freeze','root.Bana2027Season=Object.freeze','root.BanaSourceSpellingFix=Object.freeze'];
const d=Date.parse('2026-12-25')/86400000,current=Date.parse('2026-12-31')/86400000;
const words=s=>s.split('|').map(v=>{const i=v.indexOf(':');return{ko:v.slice(0,i),zh:v.slice(i+1)};});
const family=words('베개:枕頭|담요:毯子|쓰레기통:垃圾桶|쓰레기봉투:垃圾袋|상자:箱子|봉투:信封；袋子|비닐봉지:塑膠袋|바구니:籃子|테이프:膠帶|풀:膠水；草|건전지:乾電池|전선:電線|콘센트:插座|스위치:開關|성냥:火柴|라이터:打火機|양초:蠟燭|바지:褲子|원피스:洋裝|셔츠:襯衫|티셔츠:T恤|블라우스:女用襯衫|코트:大衣|재킷:夾克|점퍼:外套|양복:西裝|한복:韓服|속옷:內衣褲|잠옷:睡衣|운동복:運動服');
const food=words('과일:水果|사과:蘋果|바나나:香蕉|고기:肉|생선:魚（食材）|야채:蔬菜');
const record=(rows,scope='daily',day=d,source=scope==='topik'?'topik':'daily')=>({day,scope,source,rows});
const baseline=process.argv.includes('--baseline');
async function run(file){
 const s=fs.readFileSync(file,'utf8'),app=scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa1244={reviewLoad,load,historicalRead1241,historicalPlan1241,historyEntries,historicalSource1242,historicalArchiveGroups1242,historicalTargets1242};root.BanaIntegratedStories=Object.freeze');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:file.includes('android')?393:1440,height:900}}),errs=[],outside=[];
 page.on('pageerror',e=>errs.push(e.message));
 await page.route('**/*',r=>{if(r.request().url()==='http://localhost/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><main id="trigger"></main>'});outside.push(r.request().url());return r.abort();});
 await page.goto('http://localhost/');
 await page.evaluate(({d,current,family,food})=>{
  Date.now=()=>current*86400000;
  window.fixtureUID='qa';window.reg={reads:0,decode:0,transaction:0,cache:false,pending:false,doc:{legacy:[{day:d+1,scope:'daily',source:'daily',rows:food},{day:d,scope:'topik',source:'topik',rows:food}]}};
  localStorage.setItem('banaSyncOwner','qa');localStorage.setItem('legacyFixture',JSON.stringify({banks:239,words:5638,answers:[7]}));
  window.banaDailyMustCloud={uid:()=>fixtureUID};window.banaDailyWords={storyAssignedDays:async()=>[],previousMastered:()=>[],storyPriorAttempts:()=>[],courseP1Status:()=>({assigned:false})};
  window.banaCourseP1Topik={storyAssignedDays:()=>[],storyPriorAttempts:()=>[]};
  window.BanaStoryAudio={stopWithin:()=>{},play:()=>true};window.Bana2027UI={ready:()=>true,cards:()=>{throw Error('no new assignment')},reviewRows:()=>[]};window.Bana2027Transition={pause:()=>true};window.getOpenAiKey=()=>null;
 },{d,current,family,food});
 for(const n of parts)await page.addScriptTag({content:scriptFor(s,n)});
 await page.evaluate(()=>{
  // Execute the production archive transport, not a stubbed readDay.
  window.banaWordArchiveAccount1238=BanaWordArchive1238.transport({
   uidNow:()=>fixtureUID,storage:localStorage,now:()=>Math.floor((Date.now()+28800000)/86400000),
   refs:id=>({get:async opt=>{if(id!==fixtureUID||opt.source!=='server')throw Error('unauthorized read');reg.reads++;return {exists:true,data:()=>reg.doc,metadata:{fromCache:reg.cache,hasPendingWrites:reg.pending},isCurrent:()=>true};}}),
   transaction:()=>{reg.transaction++;throw Error('writes forbidden');},writeAllowed:()=>{throw Error('write gate forbidden');},
   cloudRows:async(doc,uid)=>{if(doc!==reg.doc||uid!==fixtureUID)throw Error('wrong snapshot');reg.decode++;return doc.legacy||[];}
  });
 });
 await page.addScriptTag({content:app});
 const dlg=page.locator('#banaStoryFlowDialog'),groups=dlg.locator('[data-bana-historical-group]');
 const launch=async()=>{await page.evaluate(x=>BanaIntegratedStories.calendarOpen('daily',document.getElementById('trigger'),x),d);await dlg.getByRole('button',{name:'接續這天的補做故事',exact:true}).click();};

 const old=await page.evaluate(()=>localStorage.getItem('legacyFixture')),oldState=await page.evaluate(()=>JSON.stringify(qa1244.load('qa')));
 await launch();await groups.first().waitFor();assert.equal(await groups.count(),5);
 assert.equal((await dlg.getByText('依已確認的 12/25 原字表 30 字補故事；只補讀，不重派、不算新字。').count()),1);
 const recovered=await page.evaluate(d=>qa1244.historicalRead1241('qa','daily',d),d);
 assert.equal(recovered.userBackup1245,true);assert.deepEqual(recovered.accepted,[record(family)]);assert.deepEqual(recovered.conflicts,[]);
 const actual=await page.evaluate(({d,family})=>{const record={day:d,scope:'daily',source:'daily',rows:family};return qa1244.historicalArchiveGroups1242('qa',record).map((rows,i)=>{const item={...record,rows,episode:i+1};const story=qa1244.historicalSource1242('qa',item);return {rows,story};});},{d,family});
 assert.equal(actual.length,5);assert.deepEqual(actual.flatMap(x=>x.rows),family);
 actual.forEach(({story,rows},i)=>{
  assert(story,'story '+(i+1));assert(story.paragraphs.length>=3);assert.equal(new Set(story.paragraphs.flatMap(p=>p.marks.map(m=>m.id))).size,6);
  assert.equal(story.questions.filter(q=>q.kind==='context').length,6);
  for(const q of story.questions){assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);assert(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4);}
  console.log(file,'ACTUAL supplied original group',i+1,rows.map(w=>w.ko).join(' / '),story.title,story.questions.length,'questions');
 });
 for(let i=0;i<5;i++){
  assert.equal(await groups.count(),5-i);
  const name=(await groups.first().locator('p.bws-kr').innerText()).trim();
  assert.equal(name,family.slice(i*6,i*6+6).map(w=>w.ko).join('、'));
  await groups.first().getByRole('button',{name:'產生這組故事'}).click();
  await dlg.getByRole('button',{name:'取消高亮，開始作答'}).waitFor();
  assert.equal(await dlg.locator('.bsf-chip').count(),6);
  await dlg.getByRole('button',{name:'回單字練習',exact:true}).click();
  await dlg.locator('[data-bana-calendar-word-date]').waitFor();
  assert.equal(await dlg.locator('[data-bana-date-word-scope=daily] li').count(),30);
  assert.equal(await dlg.getByRole('button',{name:'接續這天的單字練習',exact:true}).count(),0);
  assert.deepEqual(await dlg.locator('[data-bana-date-word-scope=daily] li b').allTextContents(),family.map(w=>w.ko));
  await dlg.getByRole('button',{name:'接續這天的補做故事',exact:true}).click();
  if(i<4)await groups.first().waitFor();else await dlg.getByText('可核對的歷史組別已有故事。').waitFor();
 }
 assert.equal(await groups.count(),0);
 const saved=await page.evaluate(()=>qa1244.reviewLoad('qa'));assert.equal(saved.length,5);assert(saved.every(x=>x.answers===null&&x.day===d&&x.scope==='daily'));
 assert.equal(await page.evaluate(()=>localStorage.getItem('legacyFixture')),old);
 assert.equal(await page.evaluate(()=>JSON.stringify(qa1244.load('qa'))),oldState);
 // The same exact original list, if later present, wins instead of backup.
 await page.evaluate(({d,family,food})=>{reg.doc={legacy:[{day:d,scope:'daily',source:'daily',rows:food}]};},{d,family,food});
 const original=await page.evaluate(d=>qa1244.historicalRead1241('qa','daily',d),d);
 assert.deepEqual(original.accepted,[record(food)]);assert.equal(original.userBackup1245,false);
 // Distinct complete variants remain conflicts.
 await page.evaluate(({d,family,food})=>{reg.doc.legacy.push({day:d,scope:'daily',source:'daily',rows:family});},{d,family,food});
 const conflict=await page.evaluate(d=>qa1244.historicalRead1241('qa','daily',d),d);assert.deepEqual(conflict.conflicts,['daily']);assert.equal(conflict.userBackup1245,false);
 await page.evaluate(()=>{reg.doc={legacy:[]};reg.cache=true});
 const denied=await page.evaluate(d=>qa1244.historicalRead1241('qa','daily',d),d);assert.equal(denied.userBackup1245,false);
 await page.evaluate(()=>{reg.cache=false});
 const unrelated=await page.evaluate(async d=>[await qa1244.historicalRead1241('qa','daily',d-1),await qa1244.historicalRead1241('qa','topik',d),await qa1244.historicalRead1241('qa','daily',d+1)],d);
 assert(unrelated.every(x=>!x.userBackup1245&&!x.accepted.length));
 assert.equal(await page.evaluate(()=>reg.transaction),0);assert.equal(await page.evaluate(()=>localStorage.getItem('legacyFixture')),old);assert.equal(errs.length,0,errs.join('\n'));assert.equal(outside.filter(x=>/firebase|firestore/i.test(x)).length,0);
 console.log(file,'PASS five original six-word groups, return exact 30, story-only storage, no prior score or assignment write; different original and conflict preserved');
 }finally{await browser.close();}
}
(async()=>{for(const f of process.argv.slice(2))await run(f)})().catch(e=>{console.error(e);process.exit(1)});
