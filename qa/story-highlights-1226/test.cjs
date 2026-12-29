const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const sources=['daily','topik'];
const rows=[{ko:'엘리베이터',zh:'電梯'},{ko:'할아버지',zh:'爺爺'},{ko:'할머니',zh:'奶奶'},{ko:'지우개',zh:'橡皮擦'},{ko:'필통',zh:'筆盒'},{ko:'핸드폰',zh:'手機'}];
const text=['할아버지와 할머니가 엘리베이터를 타요.','필통에 지우개가 있어요.','핸드폰으로 전화를 해요.'];
const translations=['爺爺和奶奶搭電梯。','筆盒裡有橡皮擦。','用手機打電話。'];
const makeStory=()=>({title:'가족과 외출',scene:'가족',phase:'D1',paragraphs:text.map((plain,i)=>({plain,zh:translations[i],marks:rows.flatMap((w,id)=>{const start=plain.indexOf(w.ko);return start<0?[]:[{id,form:w.ko,start,end:start+w.ko.length}];}).sort((a,b)=>a.start-b.start)})),questions:[{kind:'comprehension',prompt:'무엇을 타요?',choices:['버스','엘리베이터','택시','기차'],answer:1,explanation:'電梯'}]});
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
async function run(file){
 const s=fs.readFileSync(file,'utf8'),model=scriptFor(s,'root.BANAStoryModel=Object.freeze'),gen=scriptFor(s,'root.BanaOfflineLockedStory=Object.freeze');
 let script=scriptFor(s,'root.BanaIntegratedStories=Object.freeze');
 script=script.replace('root.BanaIntegratedStories=Object.freeze','root.__qaStory={main(v){view=v;show(v);},review(v){view=v;drawReview(v);},history(v,row){view=v;drawStoryHistory(v,row);},openHistory(source){openStoryHistory(source,null);}};root.BanaIntegratedStories=Object.freeze');
 const styles=[...s.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).filter(x=>x.includes('#banaStoryFlowDialog')).join('\n');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:file.includes('android')?390:551,height:800}});
 await page.route('**/*',r=>r.request().url()==='http://127.0.0.1:45556/'?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><style>'+styles+'</style><main id="daily"></main><main id="topik"></main>'}):r.abort());
 await page.goto('http://127.0.0.1:45556/');
 await page.addScriptTag({content:model});await page.addScriptTag({content:gen});
 await page.evaluate(({rows,story})=>{
  window.UID='qa-account';window.D=20815;
  localStorage.setItem('banaSyncOwner',UID);localStorage.setItem('legacyAnswers','{"anything":[1,2,3]}');localStorage.setItem('oldWords','{"anything":["가방"]}');
  window.banaDailyMustCloud={uid:()=>UID};window.Bana2027Season={current:()=>false};window.Bana2027UI={cards:()=>[]};
  window.banaDailyWords={storyRows:()=>[],storyAssignedDays:async()=>[],storyReviewDays:async()=>[]};
  window.banaCourseP1Topik={storyRows:()=>[],storyAssignedDays:()=>[],storyReviewDays:()=>[],storyFrequency:()=>({})};
  window.BanaStoryAudio={play:(term)=>{window.audioCalls.push(term);return true;},stopWithin:()=>{}};window.audioCalls=[];
  const state=BANAStoryModel.empty();
  state.batches[D]={};
  for(const scope of ['daily','topik']){
   const targets=rows.map(w=>({...w,id:w.ko,source:scope,track:'recognition',first:D}));
   state.batches[D][scope]=[{id:'fixture-'+scope,first:D,source:scope,targets,stories:{D1:structuredClone(story)},answered:{},complete:{}}];
  }
  localStorage.setItem('bana_story_progress_account_preview_v2:'+UID,JSON.stringify(state));window.qaRows=rows;window.qaStory=story;window.qaState=structuredClone(state);
  window.getOpenAiKey=()=>{throw Error('must not regenerate');};
  Object.defineProperty(window,'banaStoryAccountProgress',{get(){throw Error('must not access legacy cloud story transport');}});
 },{rows,story:makeStory()});
 await page.addScriptTag({content:script});
 const dlg=page.locator('#banaStoryFlowDialog'),marks=()=>dlg.locator('button.bsf-mark'),chips=()=>dlg.locator('button.bsf-chip');
 async function readAndCheck(){
  assert.equal(await marks().count(),6);assert.equal(await chips().count(),6);
  assert.equal(await dlg.locator('.bsf-questions').count(),0);
  assert.equal(await dlg.locator('.bws-zh:visible').count(),0);
  for(let i=0;i<rows.length;i++){
   const mark=dlg.locator('button.bsf-mark').filter({hasText:new RegExp('^'+rows[i].ko+'$')});assert.equal(await mark.count(),1);
   await mark.click();assert((await dlg.locator('.bsf-glossary').innerText()).includes(rows[i].zh));
   await dlg.getByRole('button',{name:'播放 '+rows[i].ko+' 的韓文發音'}).click();
  }
  await chips().first().click();assert((await dlg.locator('.bsf-glossary').innerText()).includes(rows[0].zh));
  assert.deepEqual((await page.evaluate(()=>audioCalls)).slice(-6),rows.map(w=>w.ko));
 }
 async function quiz(){
  await dlg.getByRole('button',{name:'取消高亮，開始作答'}).click();
  assert.equal(await marks().count(),0);assert.equal(await chips().count(),0);assert.equal(await dlg.locator('.bsf-glossary').count(),0);
  assert.equal(await dlg.locator('.bws-zh:visible').count(),0);assert.equal(await dlg.locator('.bsf-questions').count(),1);
 }
 const before=await page.evaluate(()=>JSON.stringify([localStorage.getItem('legacyAnswers'),localStorage.getItem('oldWords'),localStorage.getItem('bana_story_progress_account_preview_v2:'+UID)]));
 for(const scope of sources){
  await page.evaluate(scope=>__qaStory.main({id:UID,source:scope,demo:true,stage:'study',job:{phase:'D1',batch:qaState.batches[D][scope][0]},story:structuredClone(qaStory),responses:{},modeActions:{}}),scope);
  await readAndCheck();await quiz();
  await page.evaluate(scope=>__qaStory.review({id:UID,source:scope,review:true,reviewStage:'study',responses:{},attempt:{day:D,scope,rows:qaRows,story:qaStory,answers:null}}),scope);
  await readAndCheck();await quiz();
  await page.evaluate(scope=>__qaStory.openHistory(scope),scope);
  await dlg.getByRole('button',{name:'重讀這篇'}).click();
  await readAndCheck();
  await dlg.getByRole('button',{name:'顯示中文'}).click();assert.equal(await dlg.locator('.bws-zh:visible').count(),3);
  await dlg.getByRole('button',{name:'隱藏中文'}).click();
  // Legacy plain-only archive can be re-read without rewriting or re-generating.
  await page.evaluate(scope=>{const story=structuredClone(qaStory);for(const p of story.paragraphs)delete p.marks;__qaStory.history({id:UID,source:scope},{kind:'回訪故事',scope,day:D,rows:qaRows,story,answerReceipts:[{responses:[1]}],score:1});},scope);
  await readAndCheck();assert((await dlg.innerText()).includes('已保存的故事作答 1 筆'));
  console.log('PASS',file,scope,'D1 reading, six glosses/audio, hidden quiz, review reading/quiz, original and legacy history, archived receipt');
 }
 assert.equal(before,await page.evaluate(()=>JSON.stringify([localStorage.getItem('legacyAnswers'),localStorage.getItem('oldWords'),localStorage.getItem('bana_story_progress_account_preview_v2:'+UID)])));
 console.log('PASS existing stories and progress byte-identical',file);
 }finally{await browser.close();}
}
(async()=>{for(const f of process.argv.slice(2))await run(f)})().catch(e=>{console.error(e);process.exit(1)});
