'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict'),F=require('../historical-makeup-1241/fixture.cjs');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
const parts=['root.BANAStoryModel=Object.freeze','root.BanaStoryGenerator=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.BanaStoryDemo=Object.freeze','root.Bana2027Season=Object.freeze','root.BanaSourceSpellingFix=Object.freeze'];
async function run(file){
 const s=fs.readFileSync(file,'utf8'),app=scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa1241={reviewLoad,reviewSave,reviewKey,createIdolReview1231,storage,load,mountMakeup,historyEntries};root.BanaIntegratedStories=Object.freeze');
 const styles=[...s.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).filter(x=>x.includes('#banaStoryFlowDialog')).join('\n');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:file.includes('android')?393:1440,height:900}}),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>{if(r.request().url()==='http://fixture.local/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><style>'+styles+'</style><main id="trigger"></main>'});external.push(r.request().url());return r.abort();});await page.goto('http://fixture.local/');
 await page.evaluate(({archive,source,D30})=>{
  Date.now=()=>D30*86400000;window.fixtureUID='qa';window.archiveReads=[];window.sourceReads=[];window.fixtureArchive=archive;window.fixtureSource=source;
  localStorage.setItem('banaSyncOwner','qa');localStorage.setItem('legacyFixture',JSON.stringify({banks:239,words:5638,daily:[1,2],topik:[3,4],answers:[9]}));
  window.banaDailyMustCloud={uid:()=>fixtureUID};window.banaDailyWords={storyAssignedDays:async date=>{sourceReads.push(['daily',date]);return fixtureSource.filter(x=>x.source==='daily'&&(!date||Date.parse(date+'T00:00:00Z')/86400000===x.day));},previousMastered:()=>[],storyPriorAttempts:()=>[],courseP1Status:()=>({assigned:false})};
  window.banaCourseP1Topik={storyAssignedDays:()=>{sourceReads.push(['topik']);return fixtureSource.filter(x=>x.source==='topik');},storyPriorAttempts:()=>[]};
  window.banaWordArchiveAccount1238={active:id=>id===fixtureUID,readDay:async(id,d,source)=>{archiveReads.push([id,d,source]);return fixtureArchive.filter(x=>x.day===d&&x.source===source);}};
  window.BanaStoryAudio={stopWithin:()=>{},play:()=>true};window.Bana2027UI={ready:()=>true,cards:()=>{throw Error('no new assignment read')},reviewRows:()=>[]};window.Bana2027Transition={pause:()=>true};window.getOpenAiKey=()=>null;
 },{archive:F.archive,source:F.source,D30:F.D30});
 for(const n of parts)await page.addScriptTag({content:scriptFor(s,n)});await page.addScriptTag({content:app});
 const dlg=page.locator('#banaStoryFlowDialog'),group=dlg.locator('[data-bana-historical-group]');
 // Saved first group plus answers, calendar must still expose remaining six.
 const old=await page.evaluate(async({D21,groups})=>{const rows=groups[10],scope='daily',item={day:D21,source:scope,scope,rows,key:qa1241.reviewKey(scope,D21,rows),episode:1};const x=await qa1241.createIdolReview1231('qa',item,1,{historicalMakeup:true});x.answers=x.story.questions.map(q=>q.answer);qa1241.reviewSave('qa',[x]);return JSON.stringify(x);},{D21:F.D21,groups:F.groups});
 const state=await page.evaluate(()=>JSON.stringify(qa1241.load('qa')));
 await page.evaluate(d=>BanaIntegratedStories.calendarOpen('daily',document.getElementById('trigger'),d),F.D21);
 await dlg.getByRole('button',{name:'接續這天的補做故事',exact:true}).click();await group.first().waitFor();assert.equal(await group.count(),6);assert.equal(await dlg.locator('[data-bana-historical-makeup-date]').getAttribute('data-bana-historical-makeup-date'),String(F.D21));assert.equal(await group.last().locator('h3').innerText().then(x=>x.includes('4 字')),true);
 await group.first().getByRole('button',{name:'產生這組故事'}).click();await dlg.getByRole('button',{name:'取消高亮，開始作答'}).waitFor();assert.equal(await dlg.locator('.idol-perch-1231').count(),1);assert.equal(await dlg.locator('.bsf-chip').count(),6);
 const marks=dlg.locator('.bsf-mark');assert(await marks.count()>0);await marks.first().click();assert(await dlg.locator('.bsf-glossary').count()>0);
 await dlg.getByRole('button',{name:'取消高亮，開始作答'}).click();assert.equal(await marks.count(),0);assert.equal(await dlg.locator('.idol-perch-1231').count(),1);
 const answers=await page.evaluate(()=>qa1241.reviewLoad('qa').at(-1).story.questions.map(q=>q.answer));
 for(const [i,a]of answers.entries())await dlg.locator('fieldset').nth(i).locator('input[type=radio]').nth(a).check();
 await dlg.getByRole('button',{name:'交卷後看中文'}).click();await dlg.getByRole('button',{name:'返回這天的補做故事',exact:true}).waitFor();assert.equal(await page.evaluate(()=>JSON.stringify(qa1241.reviewLoad('qa')[0])),old);
 await dlg.getByRole('button',{name:'返回這天的補做故事',exact:true}).click();await group.first().waitFor();assert.equal(await group.count(),5);
 // Direct selected date via calendar with no saved story, on both tracks.
 for(const [d,source,n]of [[F.D25,'daily',5],[F.D25,'topik',3],[F.D28,'topik',2]]){
  await page.evaluate(({d,source})=>BanaIntegratedStories.calendarOpen(source,document.getElementById('trigger'),d),{d,source});
  await dlg.getByRole('button',{name:'接續這天的補做故事',exact:true}).click();await group.first().waitFor();assert.equal(await group.count(),1);
  assert((await group.first().locator('h3').innerText()).includes(n+' 字'));
  await group.first().getByRole('button',{name:'產生這組故事'}).click();await dlg.getByRole('button',{name:'取消高亮，開始作答'}).waitFor();assert.equal(await dlg.locator('.bsf-chip').count(),n);assert.equal(await dlg.locator('.idol-perch-1231').count(),1);
  const r=await page.evaluate(()=>qa1241.reviewLoad('qa').at(-1));assert.equal(r.day,d);assert.equal(r.scope,source);assert.equal(r.rows.length,n);assert.equal(r.bulk,true);
  // Return to exact selected date word list, not current words.
  await dlg.getByRole('button',{name:'回單字練習',exact:true}).click();await dlg.locator('[data-bana-calendar-word-date]').waitFor();assert.equal(await dlg.locator('[data-bana-calendar-word-date]').getAttribute('data-bana-calendar-word-date'),String(d));assert.equal(await dlg.locator('[data-bana-calendar-word-source]').getAttribute('data-bana-calendar-word-source'),source);
 }
 // Dated 12/28 diagnostic: original 5/3/5 target rows, not a generic six-row regrouping.
 const rows=x=>x.split('|').map(v=>{const i=v.indexOf(':');return {ko:v.slice(0,i),zh:v.slice(i+1)};});
 const reported=[rows('날:日|무슨 날:什麼日子|어버이날:父母節|한글날:韓文日|크리스마스:聖誕節'),rows('추석:中秋節|양력:國曆|음력:農曆'),rows('시험:考試|졸업식:畢業典禮|약속:約會|동창회:同學會|수업:上課')];
 await page.evaluate(({d,rows})=>{window.fixtureArchive=fixtureArchive.filter(x=>x.day!==d||x.scope!=='daily');fixtureArchive.push({day:d,source:'daily',scope:'daily',rows});}, {d:F.D28,rows:reported.flat()});
 await page.evaluate(d=>BanaIntegratedStories.calendarOpen('daily',document.getElementById('trigger'),d),F.D28);
 await dlg.getByRole('button',{name:'接續這天的補做故事',exact:true}).click();
 await group.first().waitFor();assert.equal(await group.count(),3);
 for(let i=0;i<3;i++){
  await group.first().getByRole('button',{name:'產生這組故事'}).click();
  await dlg.getByRole('button',{name:'取消高亮，開始作答'}).waitFor();
  const saved=await page.evaluate(()=>qa1241.reviewLoad('qa').at(-1));
  assert.equal(saved.day,F.D28);assert.equal(saved.scope,'daily');assert.deepEqual(saved.rows,reported[i]);
  assert.equal(await dlg.locator('.idol-perch-1231').count(),1);
  await page.evaluate(d=>BanaIntegratedStories.calendarMakeup('daily',document.getElementById('trigger'),d),F.D28);
  if(i<2)await group.first().waitFor();
  else await dlg.getByText('可核對的歷史組別已有故事。').waitFor();
 }
 console.log(file,'PASS exact archived 12/28 daily 5/3/5 target groups opened without reassigning or changing old scores');
 // Direct make-up list entry must also support a historical partial without new assignment.
 await page.evaluate(({d,rows})=>{const host=document.getElementById('trigger');qa1241.mountMakeup(host,'topik',d,rows,'topik');document.getElementById('banaStoryFlowDialog')?.close();},{d:F.D28,rows:F.groups[3]});
 await dlg.waitFor({state:'hidden'});await page.getByRole('button',{name:'讀這天的單字故事',exact:true}).click();await dlg.getByText('可核對的歷史組別已有故事。').waitFor();assert.equal(await group.count(),0);
 // Same-account authoritative conflict cannot generate a story.
 await page.evaluate(({D25,groups})=>{fixtureArchive.push({day:D25,scope:'daily',source:'daily',rows:groups[0]});},{D25:F.D25,groups:F.groups});
 await page.evaluate(d=>BanaIntegratedStories.calendarMakeup('daily',document.getElementById('trigger'),d),F.D25);await dlg.getByText(/STORY_HISTORICAL_DECK_CONFLICT/).waitFor();assert.equal(await group.count(),0);
 const saved=await page.evaluate(()=>JSON.stringify(qa1241.reviewLoad('qa')));
 await page.evaluate(d=>{fixtureUID='other';BanaIntegratedStories.calendarMakeup('daily',document.getElementById('trigger'),d);},F.D21);await dlg.getByText(/STORY_HISTORICAL_OWNER/).waitFor();assert.equal(await group.count(),0);
 assert.equal(await page.evaluate(()=>JSON.stringify(qa1241.reviewLoad('qa'))),saved);
 assert.equal(await page.evaluate(()=>JSON.stringify(qa1241.load('qa'))),state);assert.equal(await page.evaluate(()=>localStorage.getItem('legacyFixture')),JSON.stringify({banks:239,words:5638,daily:[1,2],topik:[3,4],answers:[9]}));
 assert.equal(external.filter(x=>/firebase|firestore/i.test(x)).length,0);assert.equal(errors.length,0,errors.join('\n'));
 console.log(file,'PASS actual calendar→date-specific history/makeup→natural story→click word and quiz, selected date return and direct partial entry, same-account conflict/owner checks, old score and 239/5638 invariant, no real writes');
 }finally{await browser.close();}
}
(async()=>{for(const f of process.argv.slice(2))await run(f)})().catch(e=>{console.error(e);process.exit(1)});
