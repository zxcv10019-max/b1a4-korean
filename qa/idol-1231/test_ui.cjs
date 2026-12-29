const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
const rows=[['비','雨'],['우산','雨傘'],['버스','公車'],['약속','約定'],['늦다','遲到'],['연락하다','聯絡']];
async function run(file){
 const s=fs.readFileSync(file,'utf8'),parts=['root.BANAStoryModel=Object.freeze','root.BanaStoryGenerator=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.BanaStoryDemo=Object.freeze','root.Bana2027Season=Object.freeze'].map(x=>scriptFor(s,x));
 const app=scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qaIdol={show(v){view=v;show(v)},idolPerch1231,idolReady1231,idolEligible1231,storyRegenPlan1228,drawStoryHistory};root.BanaIntegratedStories=Object.freeze');
 const styles=[...s.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).filter(x=>x.includes('#banaStoryFlowDialog')).join('\n');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{const page=await browser.newPage({viewport:{width:file.includes('android')?390:1440,height:900}});
 await page.route('http://127.0.0.1:45559/',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><style>'+styles+'</style><main></main>'}));await page.goto('http://127.0.0.1:45559/');
 await page.evaluate(()=>{localStorage.setItem('banaSyncOwner','qa');window.banaDailyMustCloud={uid:()=> 'qa'};window.banaDailyWords={previousMastered:()=>[],storyPriorAttempts:()=>[]};window.banaCourseP1Topik={storyPriorAttempts:()=>[]};window.BanaStoryAudio={stopWithin:()=>{},play:()=>true};window.Bana2027UI={ready:()=>true,cards:()=>[]};});
 for(const content of [...parts,app])await page.addScriptTag({content});
 await page.evaluate(rows=>{window.fixtureRows=rows;window.make=(source,phase)=>{const first=Bana2027Season.day('2027-01-04'),targets=fixtureRows.map(([ko,zh])=>({ko,zh,id:ko,track:'recognition',source,first})),story=BanaStoryDemo.story(phase,null,()=>.47),batch={id:first+':'+source+':locked:0',source,first,targets,stories:{D1:BanaStoryDemo.story('D1',null,()=>.47),[phase]:story},answered:{},complete:{}};return {id:'qa',source,demo:false,job:{phase,batch},story,responses:{},modeActions:{},stage:phase==='D1'?'study':'quiz'};};},rows);
 for(const source of ['daily','topik']){
  await page.evaluate(source=>{window.v=make(source,'D1');qaIdol.show(v)},source);
  const dlg=page.locator('#banaStoryFlowDialog');
  assert.equal(await dlg.locator('.idol-perch-1231').count(),1);assert.equal(await dlg.locator('.bsf-fox,.bsf-forest-word-fox').count(),0);
  await dlg.locator('.idol-perch-1231').evaluate(img=>img.decode());
  const bounds=await dlg.locator('.idol-frame-1231').evaluate(el=>{const a=el.querySelector('img'),paper=el.querySelector('.bws-story'),x=a.getBoundingClientRect(),y=paper.getBoundingClientRect();return {top:x.top,artBottom:x.bottom,frameTop:y.top,width:a.naturalWidth,children:[...paper.children].map(x=>x.tagName)}});
  assert(bounds.width>500&&bounds.top<bounds.frameTop&&bounds.artBottom>bounds.frameTop&&bounds.children.every(x=>x==='P'));
  assert.equal(await dlg.locator('.bsf-chip').count(),6);await dlg.getByRole('button',{name:'作答解鎖下一集'}).click();
  assert.equal(await dlg.locator('.idol-perch-1231,.bsf-mark').count(),0);
  for(const phase of ['D2','D3','D7']){await page.evaluate(({source,phase})=>{window.v=make(source,phase);qaIdol.show(v)},{source,phase});assert.equal(await dlg.locator('.idol-perch-1231,.bws-story').count(),0);}
  console.log(file,source,'PASS mascot image perched above story-only frame, no fox, quiz and D2/3/7 keep short-test layout');
 }
 }finally{await browser.close();}
}
(async()=>{for(const file of process.argv.slice(2))await run(file)})().catch(e=>{console.error(e);process.exit(1)});
