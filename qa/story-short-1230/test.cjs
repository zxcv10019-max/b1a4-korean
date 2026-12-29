const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);return s.slice(s.indexOf('>',s.lastIndexOf('<script',p))+1,s.indexOf('</script>',p))}
const rows=[['비','雨'],['우산','雨傘'],['버스','公車'],['약속','約定'],['늦다','遲到'],['연락하다','聯絡']];
async function run(file){
 const s=fs.readFileSync(file,'utf8'),model=scriptFor(s,'root.BANAStoryModel=Object.freeze'),gen=scriptFor(s,'root.BanaStoryGenerator=Object.freeze'),offline=scriptFor(s,'root.BanaOfflineLockedStory=Object.freeze'),demo=scriptFor(s,'root.BanaStoryDemo=Object.freeze');
 let app=scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={show(v){view=v;show(v)},shortItems1230,shortStory1230,correctQuestions,visibleStoryRows1227,bulkCollect};root.BanaIntegratedStories=Object.freeze');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.BANA_TEST_CHROME?{executablePath:process.env.BANA_TEST_CHROME}:{})});
 try{
 const page=await browser.newPage({viewport:{width:file.includes('android')?390:1440,height:900}});await page.route('http://127.0.0.1:45556/',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><main></main>'}));await page.goto('http://127.0.0.1:45556/');
 await page.evaluate(()=>{window.banaDailyMustCloud={uid:()=> 'qa'};window.banaDailyWords={previousMastered:()=>[],storyPriorAttempts:()=>[]};window.banaCourseP1Topik={storyPriorAttempts:()=>[]};window.BanaStoryAudio={stopWithin:()=>{}};window.Bana2027Season={current:()=>false};});
 for(const content of [model,gen,offline,demo,app])await page.addScriptTag({content});
 await page.evaluate(({rows})=>{window.fixtureRows=rows;window.fixture=(phase,source)=>{const story=BanaStoryDemo.story(phase,null,()=>.47),targets=fixtureRows.map(([ko,zh],i)=>({ko,zh,id:ko,track:'recognition',first:20815,source}));const batch={id:'fixture-'+source,source,first:20815,targets,stories:{[phase]:story},answered:{},complete:{}};return {id:'qa',source,demo:true,job:{batch,phase},story,responses:{},modeActions:{},stage:phase==='D1'?'study':'quiz'};};},{rows});
 await page.addScriptTag({content:scriptFor(s,'root.Bana2027Season=Object.freeze')});
 const planChecks=await page.evaluate(()=>{
  const S=Bana2027Season,D=S.day,first=D('2027-01-01'),friday=D('2027-01-08'),sat=D('2027-01-09'),sun=D('2027-01-10'),mon=D('2027-01-11');
  const state=BANAStoryModel.empty(),batch=fixture('D1','daily').job.batch;batch.first=friday;batch.complete={D1:friday};
  state.batches[friday]={daily:[batch]};
  const d=BANAStoryModel.due;return [S.vocabularyWeekend(first),S.vocabularyWeekend(first+1),S.vocabularyWeekend(sun),d(state,sat,'daily').length,d(state,sun,'daily').length,d(state,mon,'daily')[0]?.phase];
 });
 assert.deepEqual(planChecks,[false,true,true,0,0,'D2']);
 const rf=s.slice(s.indexOf('function renderPanel(panel,p){'),s.indexOf('function render(){',s.indexOf('function renderPanel(panel,p){')));
 await page.evaluate(rf=>{
   window.Bana2027UI={status(host,track){const p=document.createElement('p');p.textContent=track+'認讀';host.append(p)},stats(){return {new:0,review:150,passed:0}}};
   const scope=new Function('panel','p','const node=(t,l)=>{const e=document.createElement(t);if(l!==undefined)e.textContent=l;return e};const stamp=d=>Bana2027Season.iso(d);const owner=()=>null;const issue="";'+rf+';renderPanel(panel,p);');
   const div=document.createElement('div');div.id='testWeekendForest';document.body.append(div);scope(div,{day:Bana2027Season.day('2027-01-10'),active:true,vocabularyWeekend:true,review:false});
 },rf);
 assert.equal(await page.locator('#testWeekendForest [data-season2027-weekend]').count(),1);
 assert.equal(await page.locator('#testWeekendForest h4').count(),3);
 assert.equal(await page.locator('#testWeekendForest [data-course-p1-item],#testWeekendForest [data-course-p1-sprint],#testWeekendForest [data-course-p1-due]').count(),0);
 assert.equal(await page.locator('#testWeekendForest button').count(),0);
 await page.locator('#testWeekendForest').evaluate(e=>e.remove());
 const dlg=page.locator('#banaStoryFlowDialog');
 for(const source of ['daily','topik']){
  await page.evaluate(source=>{window.v=fixture('D1',source);qa.show(v)},source);
  assert.equal(await dlg.locator('.bws-story').count(),1);
  assert.equal(await dlg.locator('.bsf-chip').count(),6);
  await dlg.getByRole('button',{name:'取消高亮，開始作答'}).click();
  assert.equal(await dlg.locator('.bws-story').count(),1);
  assert.equal(await dlg.locator('.bsf-mark').count(),0);
  for(const phase of ['D2','D3','D7']){
   const actual=await page.evaluate(({phase,source})=>{window.v=fixture(phase,source);window.original=JSON.stringify(v.story);qa.show(v);return qa.shortItems1230(v).map(x=>x.i)},{phase,source});
   assert(actual.length>0);
   assert.equal(await dlg.locator('.bws-story,.bsf-chip,.bsf-mark,.bws-zh').count(),0);
   assert.equal(await dlg.locator('fieldset').count(),actual.length);
   assert.equal(await dlg.getByRole('button',{name:'交卷看訂正'}).count(),1);
   const check=await page.evaluate(()=>{const c=qa.shortStory1230(v.story,v.job.phase);const copy=JSON.stringify(v.story)===original;v.stage='practice';for(const {i,q} of qa.shortItems1230(v))v.responses[i]=q.answer;qa.show(v);return {copy,count:c.questions.length,title:c.title,passed:qa.correctQuestions(v).every(x=>x!==false)};});
   assert(check.copy&&check.passed&&check.title.startsWith('短考・'));assert.equal(check.count,actual.length);
   assert.equal(await dlg.locator('.bws-story,.bws-zh').count(),0);
   assert((await dlg.locator('summary').first().textContent()).includes(actual.length+'/'+actual.length));
   console.log(file,source,phase,'PASS: independent questions, no full story before or after, original unchanged');
  }
 }
 }finally{await browser.close();}
}
(async()=>{for(const f of process.argv.slice(2))await run(f)})().catch(e=>{console.error(e);process.exit(1)});
