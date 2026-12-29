const fs=require('fs'), assert=require('node:assert/strict'),{chromium}=require('playwright'),vm=require('vm');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);return s.slice(s.indexOf('>',s.lastIndexOf('<script',p))+1,s.indexOf('</script>',p))}
const pairs=[['시계','時鐘'],['커튼','窗簾'],['전등','電燈'],['전구','燈泡'],['스탠드','檯燈'],['드라이어','吹風機']];
async function run(file){
 const s=fs.readFileSync(file,'utf8'),model=scriptFor(s,'root.BANAStoryModel=Object.freeze'),gen=scriptFor(s,'root.BanaStoryGenerator=Object.freeze'),offline=scriptFor(s,'root.BanaOfflineLockedStory=Object.freeze'),season=scriptFor(s,'root.Bana2027Season=Object.freeze');
 let app=scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qaGrammar={show(v){view=v;show(v)},grammarQuestion1230,storyGrammarIndex1230,grammarMarks1230,restoreLibrary1230,historyEntries,load,write};root.BanaIntegratedStories=Object.freeze');
 const styles=[...s.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).filter(x=>x.includes('#banaStoryFlowDialog')).join('\n');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:file.includes('android')?390:1440,height:900}});
 await page.route('http://127.0.0.1:45558/',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><style>'+styles+'</style><main></main>'}));await page.goto('http://127.0.0.1:45558/');
 await page.evaluate(()=>{localStorage.setItem('banaSyncOwner','qa');localStorage.setItem('oldGrades','{"TOPIK":[1,0,1]}');
 const NativeDate=Date;window.Date=class extends NativeDate{static now(){return NativeDate.parse('2027-01-13T02:00:00Z')}};
 window.banaDailyMustCloud={uid:()=> 'qa'};window.banaDailyWords={previousMastered:()=>[],storyPriorAttempts:()=>[]};window.banaCourseP1Topik={storyPriorAttempts:()=>[]};window.BanaStoryAudio={stopWithin:()=>{},play:()=>true};
 window.Bana2027UI={ready:()=>true,cards:()=>[]};
 window.banaStoryLibraryAccount={active:uid=>uid==='qa'};
 const g=(id,title,sourceLesson,meaning,sourceBook='大家的韓國語',groupId='source:'+id)=>({id,title,sourceLesson,sourceBook,groupId,raw:{meaning}});
 window.banaCourseP0={snapshot:()=>({grammar:[g('cop','이에요/예요',1,'名詞＋是','大家的韓國語','alias:copula'),g('but','-지만',5,'但是','大家的韓國語','alias:contrast'),g('future','-(으)ㄹ 거예요',6,'未來式','大家的韓國語','alias:future'),g('past','-았/었어요',4,'過去式','大家的韓國語','alias:past'),g('request','-(으)세요',3,'請','大家的韓國語','alias:polite-request'),g('out','-고 싶다',8,'想要','TOPIK 檢定'),g('no','-고 있다',null,'正在') ]})};
 },{});
 for(const content of [model,gen,offline,season,app])await page.addScriptTag({content});
 const result=await page.evaluate(pairs=>{
  const first=Bana2027Season.day('2027-01-04'),targets=pairs.map(([ko,zh])=>({ko,zh,id:ko+'｜'+zh,source:'daily',first,track:'recognition'}));
  const paragraphs=[{plain:'시계와 커튼이 있어요.',zh:'有時鐘和窗簾。'},{plain:'전등은 새것이지만 전구는 오래됐어요.',zh:'電燈是新的但燈泡舊了。'},{plain:'스탠드를 켜고 드라이어를 사고 싶어요.',zh:'打開檯燈，想買吹風機。'}];
  const story={title:'生活故事・家裡的一天',scene:'집',phase:'D1',paragraphs,questions:[{kind:'comprehension',prompt:'무엇이 오래됐어요?',choices:['시계','전구','커튼','전등'],answer:1,explanation:'燈泡。'}],order:[0,1,2,3,4,5]};
  const marked=qaGrammar.grammarQuestion1230(story);
  const batch={id:first+':daily:locked:0',source:'daily',first,targets,stories:{D1:marked},complete:{},answered:{}};
  const state=BANAStoryModel.empty();state.batches[first]={daily:[batch]};
  window.qaGrammar.write('qa',state);window.fixture={story,marked,batch,first,state};
  window.v={id:'qa',source:'daily',demo:true,state,job:{batch,phase:'D1'},story:marked,stage:'study',modeActions:{},responses:{}};
  qaGrammar.show(v);
  return {original:story.questions.length,newCount:marked.questions.length,question:marked.questions.at(-1),rules:qaGrammar.storyGrammarIndex1230().map(x=>x.id),learned:BANAStoryModel.status(state,targets[0]).learned,mastered:BANAStoryModel.status(state,targets[0]).mastered};
 },pairs);
 assert.equal(result.original,1);assert.equal(result.newCount,2);assert(result.question.choices[result.question.answer].includes('第 5 課'));assert(!result.rules.includes('out')&&!result.rules.includes('no'));assert(!result.learned&&!result.mastered);
 const dlg=page.locator('#banaStoryFlowDialog');
 assert.equal(await dlg.locator('.bsf-mark').count(),6);assert.equal(await dlg.locator('.bsf-grammar-mark').count(),1);
 const colors=await page.evaluate(()=>[getComputedStyle(document.querySelector('.bsf-mark')).backgroundColor,getComputedStyle(document.querySelector('.bsf-grammar-mark')).backgroundColor,getComputedStyle(document.querySelector('.bsf-grammar-mark')).textDecorationLine]);
 assert.equal(colors[0],'rgb(255, 242, 168)');assert.equal(colors[1],'rgb(251, 226, 234)');assert(colors[2].includes('underline'));
 await dlg.locator('.bsf-grammar-mark').click();assert((await dlg.locator('.bsf-grammar-explain').innerText()).includes('第 5 課'));assert((await dlg.locator('.bsf-grammar-explain').innerText()).includes('但是'));
 await dlg.getByRole('button',{name:'取消高亮，開始作答'}).click();assert.equal(await dlg.locator('.bsf-grammar-mark,.bsf-mark,.bsf-grammar-explain').count(),0);
 assert.equal(await dlg.locator('fieldset').count(),2);
 const proof=await page.evaluate(()=>{
  const {batch,state,first}=fixture,w=batch.targets[0],status=()=>BANAStoryModel.status(state,w);
  batch.complete.D1=first;const learned=status();batch.complete.D2=first+1;batch.complete.D3=first+2;const before=status();batch.complete.D7=first+7;const done=status();batch.complete.D7=first+2;const invalid=status();
  return [learned.learned,learned.mastered,before.mastered,done.mastered,invalid.mastered];
 });
 assert.deepEqual(proof,[true,false,false,true,false]);
 await page.evaluate(()=>{
  const {batch,marked}=fixture;batch.complete={D1:batch.first};const short={title:'短考・認讀與聽音',phase:'D2',paragraphs:marked.paragraphs,questions:[{kind:'context',id:0,prompt:'시계가 있어요. 「시계」意思？',choices:['時鐘','手錶','日曆','碼錶'],answer:0,explanation:'時鐘'}]};batch.stories.D2=short;window.v={id:'qa',source:'daily',demo:true,state:fixture.state,job:{batch,phase:'D2'},story:short,stage:'practice',responses:{0:1},modeActions:{},errors:{}};qaGrammar.show(v);
 });
 assert.equal(await dlg.locator('.bws-story').count(),0);
 await dlg.getByRole('button',{name:'重讀原故事，再考錯題'}).click();assert.equal(await dlg.locator('.bws-story').count(),1);assert.equal(await dlg.locator('.bsf-mark').count(),6);
 await dlg.getByRole('button',{name:'已重讀，回到短考'}).click();assert.equal(await dlg.locator('.bws-story').count(),0);assert.equal(await dlg.locator('input:checked').count(),0);
 const cloud=await page.evaluate(()=>{
  const {first,marked}=fixture;const old=JSON.stringify(localStorage.getItem('oldGrades'));const state=qaGrammar.load('qa'),b=state.batches[first].daily[0];b.stories={};b.answered={};b.complete={};qaGrammar.write('qa',state);
  const row={kind:'原始故事',scope:'daily',day:first,phase:'D1',batchId:b.id,rows:b.targets.map(x=>({ko:x.ko,zh:x.zh})),story:marked};
  const receipt={storyId:'a',responses:marked.questions.map(q=>q.answer),completedDay:first};
  const merged=qaGrammar.restoreLibrary1230('qa',{stories:{a:row},receipts:{a:receipt}});
  const after=qaGrammar.load('qa'),newb=after.batches[first].daily[0],before=JSON.stringify(after);
  const second=qaGrammar.restoreLibrary1230('qa',{stories:{a:row},receipts:{a:receipt}});
  return {merged,completed:newb.complete.D1,unchanged:before===JSON.stringify(qaGrammar.load('qa')),second,old:old===JSON.stringify(localStorage.getItem('oldGrades')),first};
 });
 assert(cloud.merged.changed);assert.equal(cloud.completed,cloud.first);assert(cloud.unchanged&&!cloud.second.changed&&cloud.old);
 console.log(file,'PASS exact textbook-only grammar + pink/yellow + one grammar question; incorrect short review reread; distinct phase mastery; same-account immutable receipt restores new-season progress');
 }finally{await browser.close();}
}
(async()=>{for(const file of process.argv.slice(2))await run(file)})().catch(e=>{console.error(e);process.exit(1)});
