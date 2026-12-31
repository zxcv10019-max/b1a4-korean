'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
const parts=['root.BanaWordArchive1238=Object.freeze','root.BanaStoryLibrary=Object.freeze','root.BANAStoryModel=Object.freeze','root.BanaStoryGenerator=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.BanaStoryDemo=Object.freeze','root.Bana2027Season=Object.freeze','root.BanaSourceSpellingFix=Object.freeze'];
const d=Date.parse('2026-12-25')/86400000,current=Date.parse('2026-12-31')/86400000;
const words=s=>s.split('|').map(v=>{const i=v.indexOf(':');return{ko:v.slice(0,i),zh:v.slice(i+1)};});
const family=words('가족:家人|부모님:父母|아버지:父親|어머니:母親|형:哥哥（男性稱呼）|오빠:哥哥（女性稱呼）');
const food=words('과일:水果|사과:蘋果|바나나:香蕉|고기:肉|생선:魚（食材）|야채:蔬菜');
const record=(rows,scope='daily',day=d,source=scope==='topik'?'topik':'daily')=>({day,scope,source,rows});
const baseline=process.argv.includes('--baseline');
async function run(file){
 const s=fs.readFileSync(file,'utf8'),app=scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa1244={reviewLoad,load,historicalRead1241,historicalPlan1241,historyEntries};root.BanaIntegratedStories=Object.freeze');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:file.includes('android')?393:1440,height:900}}),errs=[],outside=[];
 page.on('pageerror',e=>errs.push(e.message));
 await page.route('**/*',r=>{if(r.request().url()==='http://localhost/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><main id="trigger"></main>'});outside.push(r.request().url());return r.abort();});
 await page.goto('http://localhost/');
 await page.evaluate(({d,current,family,food})=>{
  Date.now=()=>current*86400000;
  window.fixtureUID='qa';window.reg={reads:0,decode:0,transaction:0,cache:false,pending:false,doc:{legacy:[{day:d,scope:'daily',source:'daily',rows:family},{day:d+1,scope:'daily',source:'daily',rows:food},{day:d,scope:'topik',source:'topik',rows:food}]}};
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
 await launch();
 if(baseline){
  await dlg.getByText(/STORY_HISTORICAL_SOURCE_UNAVAILABLE/).waitFor();assert.equal(await groups.count(),0);
  assert.equal(await page.evaluate(()=>reg.decode),0);
  console.log(file,'BASELINE REPRO: server contains dated legacy Daily words but empty archive/local list -> STORY_HISTORICAL_SOURCE_UNAVAILABLE');
  return;
 }
 await groups.first().waitFor();assert.equal(await groups.count(),1);assert((await groups.first().locator('h3').innerText()).includes('6 字'));
 assert.equal(await dlg.locator('[data-bana-historical-makeup-date]').getAttribute('data-bana-historical-makeup-date'),String(d));
 const exact=await page.evaluate(({d})=>banaWordArchiveAccount1238.readDay('qa',d,'daily'),{d});assert.deepEqual(exact,[record(family)]);
 const all=await page.evaluate(({current})=>banaWordArchiveAccount1238.readHistorical('qa',current),{current});assert.equal(all.length,3);assert(all.some(r=>r.scope==='daily'&&r.day===d&&JSON.stringify(r.rows)===JSON.stringify(family)));
 // No duplicate variants, no other dates, no cross-track words in selected-day read.
 await page.evaluate(({d,family})=>reg.doc.legacy.push({day:d,scope:'daily',source:'daily',rows:family}),{d,family});
 assert.deepEqual(await page.evaluate(d=>banaWordArchiveAccount1238.readDay('qa',d,'daily'),d),[record(family)]);
 // Candidate actual UI open and original state preserved; no real cloud writes by this isolated fixture.
 await groups.first().getByRole('button',{name:'產生這組故事'}).click();
 await dlg.getByRole('button',{name:'取消高亮，開始作答'}).waitFor();
 assert.equal(await dlg.locator('.bsf-chip').count(),6);
 assert.equal(await page.evaluate(()=>JSON.stringify(qa1244.load('qa'))),oldState);
 assert.equal(await page.evaluate(()=>localStorage.getItem('legacyFixture')),old);
 await dlg.getByRole('button',{name:'回單字練習',exact:true}).click();
 await dlg.locator('[data-bana-calendar-word-date]').waitFor();assert.equal(await dlg.locator('[data-bana-date-word-scope=daily] li').count(),6);
 // Archive has an immutable different daily variant: not replaced by a raw source,
 // but a separate missing bubble record can be recovered from the verified same snapshot.
 await page.evaluate(async({d,current,family,food})=>{
  const archive=await BanaWordArchive1238.collect([{day:d,scope:'daily',source:'daily',rows:food}],current);
  if(archive.skipped.length||Object.keys(archive.fields).length!==1)throw Error('fixture archive not verified');
  reg.doc={...archive.fields,legacy:[{day:d,scope:'daily',source:'daily',rows:family},{day:d,scope:'bubble',source:'daily',rows:family}]};
 },{d,current,family,food});
 assert.deepEqual(await page.evaluate(d=>banaWordArchiveAccount1238.readDay('qa',d,'daily'),d),[record(food),record(family,'bubble')]);
 // Archive existing full scope not augmented on bulk fallback.
 const mixed=await page.evaluate(current=>banaWordArchiveAccount1238.readHistorical('qa',current),current);
 assert.deepEqual(mixed,[record(food),record(family,'bubble')]);
 // Distinct missing-scope source variants must remain separate and resolve as a conflict.
 await page.evaluate(({d,family,food})=>{reg.doc={legacy:[{day:d,scope:'daily',source:'daily',rows:family},{day:d,scope:'daily',source:'daily',rows:food}]};},{d,family,food});
 const conflict=await page.evaluate(d=>qa1244.historicalRead1241('qa','daily',d),d);
 assert.deepEqual(conflict.accepted,[]);assert.deepEqual(conflict.conflicts,['daily']);
 await page.evaluate(d=>BanaIntegratedStories.calendarMakeup('daily',document.getElementById('trigger'),d),d);
 await dlg.getByText(/STORY_HISTORICAL_DECK_CONFLICT/).waitFor();assert.equal(await groups.count(),0);
 // Incomplete legacy meanings may only corroborate an identical ordered Korean deck.
 await page.evaluate(({d,family})=>{reg.doc={legacy:[{day:d,scope:'daily',source:'daily',rows:family},{day:d,scope:'daily',source:'daily',rows:family.map(w=>({ko:w.ko,zh:''}))}]};},{d,family});
 const same=await page.evaluate(d=>qa1244.historicalRead1241('qa','daily',d),d);assert.deepEqual(same.accepted,[record(family)]);assert.deepEqual(same.conflicts,[]);
 await page.evaluate(({d,family,food})=>{reg.doc={legacy:[{day:d,scope:'daily',source:'daily',rows:family},{day:d,scope:'daily',source:'daily',rows:food.map(w=>({ko:w.ko,zh:''}))}]};},{d,family,food});
 const incomplete=await page.evaluate(d=>qa1244.historicalRead1241('qa','daily',d),d);assert.deepEqual(incomplete.accepted,[]);assert.deepEqual(incomplete.conflicts,['daily']);
 // Missing source remains explicitly unavailable on another day; no fabricated original.
 await page.evaluate(d=>{reg.doc={legacy:[]};BanaIntegratedStories.calendarMakeup('daily',document.getElementById('trigger'),d)},d-1);
 await dlg.getByText(/STORY_HISTORICAL_SOURCE_UNAVAILABLE/).waitFor();assert.equal(await groups.count(),0);
 // No fallback if snapshot is cached/pending or account differs.
 assert.equal(await page.evaluate(async d=>{reg.cache=true;try{await banaWordArchiveAccount1238.readDay('qa',d,'daily');return false}catch{return true}finally{reg.cache=false}},d),true);
 assert.equal(await page.evaluate(async d=>{reg.pending=true;try{await banaWordArchiveAccount1238.readDay('qa',d,'daily');return false}catch{return true}finally{reg.pending=false}},d),true);
 assert.equal(await page.evaluate(async d=>{fixtureUID='other';try{await banaWordArchiveAccount1238.readDay('qa',d,'daily');return false}catch{return true}finally{fixtureUID='qa'}},d),true);
 // Current/future dates never use the old-date fallback.
 assert.equal(await page.evaluate(async current=>{const before=reg.decode;await banaWordArchiveAccount1238.readDay('qa',current,'daily');return reg.decode===before;},current),true);
 assert.equal(await page.evaluate(()=>reg.transaction),0);assert.equal(await page.evaluate(()=>localStorage.getItem('legacyFixture')),old);
 assert.equal(await page.evaluate(()=>JSON.stringify(qa1244.load('qa'))),oldState);assert.equal(errs.length,0,errs.join('\n'));assert.equal(outside.filter(x=>/firebase|firestore/i.test(x)).length,0);
 console.log(file,'PASS actual dated entry/return; same-server legacy fallback selected date only; immutable archive, duplicate/variant conflict, absent source, stale and wrong owner rejection, no writes; synthetic fixture only');
 }finally{await browser.close();}
}
(async()=>{for(const f of process.argv.slice(2).filter(x=>x!=='--baseline'))await run(f)})().catch(e=>{console.error(e);process.exit(1)});
