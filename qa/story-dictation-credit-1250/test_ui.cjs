const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright');
const file=process.argv[2],s=fs.readFileSync(file,'utf8');
function scriptFor(n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
try {
const page=await browser.newPage({viewport:{width:390,height:844}});
await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><body></body></html>'}));await page.goto('https://bana-isolated.invalid/');
await page.evaluate(()=>{let uid='qa';window.banaDailyMustCloud={uid:()=>uid};window.setQAOwner=x=>uid=x;localStorage.setItem('banaSyncOwner','qa');window.getOpenAiKey=()=>null;window.BanaDesktopWide={active:()=>false};window.fetch=async()=>({ok:true,json:async()=>({schema:1,storyProgressWrite:false,storyMainFlow:false,storyDailyGate:false,storyLibraryWrite:false})});const date=Date.UTC(2027,0,1,5);Date.now=()=>date;});
for(const marker of ['root.BANAStoryModel=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.Bana2027Season=Object.freeze'])await page.addScriptTag({content:scriptFor(marker)});
await page.addScriptTag({content:scriptFor('root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={load,write,ensureStory,show,start,finish,recallTodo1248,passedStoryWords1248,refreshStoryProgress1248,storyStats1230,upgradeReading1249,storyMissTodo1249,creditStoryRecall1250,reconcileStoryRecall1250,getDialog,setView:v=>view=v,getView:()=>view};root.BanaIntegratedStories=Object.freeze')});
const parse=x=>x.split('|').map(z=>z.split('/'));
const daily=parse('오/五|오이/小黃瓜|아이/孩子|우유/牛奶|여우/狐狸|나무/樹|누나/男生叫的姐姐|나라/國家|라디오/收音機|오리/鴨子|우리/我們|어머니/母親|오후/下午|하루/一天|바나나/香蕉|나비/蝴蝶|두부/豆腐|야구/棒球|고기/肉|구두/皮鞋|모자/帽子|씨앗/種子|가수/歌手|주스/果汁|사자/獅子|꼬마/小孩、小鬼|꼬리/尾巴|카드/卡片|코끼리/大象|머리띠/髮箍|토마토/番茄|오토바이/摩托車');
const topik=parse('가족/家人|부모님/父母|아버지/父親|어머니/母親|형/哥哥（男性稱呼）|오빠/哥哥（女性稱呼）|누나/姊姊（男性稱呼）|언니/姊姊（女性稱呼）|동생/弟弟；妹妹|친구/朋友|학생/學生|선생님/老師|회사원/公司職員|의사/醫師|이름/名字|나라/國家|한국/韓國|대만/臺灣|집/家；房子|방/房間|학교/學校|회사/公司|책/書|공책/筆記本|연필/鉛筆|가방/包包|옷/衣服|신발/鞋子|전화/電話|사진/照片');
await page.evaluate(({daily,topik})=>{
  const S=Bana2027Season,M=BANAStoryModel,D=S.START,state=M.empty(),plan=S.schedule({start:D,daily,topik},D)[D];
  for(const source of ['daily','topik']){
    M.registerLocked(state,{day:D,source,rows:plan[source].map(([ko,zh])=>({ko,zh}))});
    const p=document.createElement('p');p.dataset.storySeason1248=JSON.stringify([source,D,30]);document.body.append(p);
    for(const [ko,zh] of plan[source]){const row=document.createElement('div');row.textContent=ko+' '+zh;document.body.append(row);BanaIntegratedStories.watchStoryWord(row,source,D,ko,zh);}
  }
  window.qaCredits={daily:[],topik:[]};for(const source of ['daily','topik']){
 const api={creditStoryRecall1250:(uid,day,ko,zh,mode)=>{if(uid!=='qa'||day!==D||!plan[source].some(([a,b])=>a===ko&&b===zh))return false;
 const key=JSON.stringify([ko,zh,mode]);if(!qaCredits[source].includes(key))qaCredits[source].push(key);return true;}};
 if(source==='daily')window.banaDailyWords=api;else window.banaCourseP1Topik=api;
 }
 state.answers={legacy:{[D-1]:{ko:true,zh:true}}};qa.write('qa',state);
  localStorage.setItem('legacy-unrelated','keep');qa.refreshStoryProgress1248();
},{daily,topik});
const begin=async(source,n=0,phase='D1',initial=false,upgrade=false)=>page.evaluate(async({source,n,phase,initial,upgrade})=>{
 const D=Bana2027Season.START,batch=qa.load('qa').batches[D][source][n],story=await qa.ensureStory('qa',{batch,phase},{onlyMissing:true,localOnly:true});
 const state=qa.load('qa'),b=state.batches[D][source][n],old=b.answered[phase];
 // 1247's real offline January 1 fixture has seven questions; add an eighth only in the synthetic TOPIK test to cover the reported 8/8 UI.
 if(source==='topik'&&n===0&&phase==='D1'&&story.questions.length===7){
   story.questions.push({...structuredClone(story.questions[0]),prompt:'隔離測試附加題：'+story.questions[0].prompt});
   b.stories[phase]=story;qa.write('qa',state);
 }
 const v={id:'qa',source,job:{batch:b,phase},stage:old?.submitted?'practice':initial?'study':'quiz',story,responses:{...(old?.responses||{})},errors:{},modeActions:{...(old?.practice||{})}};
 qa.setView(v);if(upgrade)v.story=qa.upgradeReading1249(v,story);qa.show(v);return v.story.questions.map(q=>q.answer);
},{source,n,phase,initial,upgrade});
const stats=()=>page.evaluate(()=>{const D=Bana2027Season.START;return {daily:qa.storyStats1230('daily',D),topik:qa.storyStats1230('topik',D),dailyBadges:[...document.querySelectorAll('[data-story-word1248]')].filter(n=>JSON.parse(n.dataset.storyWord1248)[0]==='daily'&&n.querySelector('[data-story-word-pass1248]')).length,topikBadges:[...document.querySelectorAll('[data-story-word1248]')].filter(n=>JSON.parse(n.dataset.storyWord1248)[0]==='topik'&&n.querySelector('[data-story-word-pass1248]')).length,stage:qa.getView()?.stage,legacy:localStorage.getItem('legacy-unrelated')};});
const readThenQuiz=async(source)=>{
 const answers=await begin(source,0,'D1',true);
 assert.equal(await page.locator('.bws-zh:visible').count(),0);
 await page.getByRole('button',{name:'顯示中文',exact:true}).click();
 assert((await page.locator('.bws-zh:visible').count())>=3);
 await page.getByRole('button',{name:'隱藏中文',exact:true}).click();
 assert.equal(await page.locator('.bws-zh:visible').count(),0);
 await page.getByRole('button',{name:'顯示中文',exact:true}).click();
 await page.getByRole('button',{name:'下一步',exact:true}).click();
 assert.equal(await page.locator('.bws-zh:visible').count(),0);
 assert.equal(await page.getByRole('button',{name:'隱藏中文',exact:true}).count(),0);
 return answers;
};
const answers=await readThenQuiz('daily');
assert.equal(answers.length,7);
assert.equal((await stats()).daily.learned,0);
for(let i=0;i<answers.length;i++){
 const fs=page.locator('.bsf-questions > fieldset:visible');await fs.locator('input').nth(answers[i]).check();
 if(i===0){assert.equal((await stats()).daily.learned,0);}
 await page.locator('.bana-step-action-1245').click();
}
await page.waitForFunction(()=>qa.getView().stage==='done');
let a=await stats();assert.equal(a.daily.learned,6);assert.equal(a.dailyBadges,6);assert((await page.locator('[data-story-season1248]').first().textContent()).includes('6/30'));assert.equal(a.topik.learned,0);assert.equal(a.topikBadges,0);assert.equal(a.legacy,'keep');
assert(await page.getByText('查看訂正・7/7 題正確',{exact:true}).count());assert.equal(await page.getByRole('button',{name:'完成這個階段'}).count(),0);
const frozen=await page.evaluate(()=>JSON.stringify(qa.load('qa').batches[Bana2027Season.START].daily[0]));
await begin('daily');assert.equal((await stats()).daily.learned,6);assert.equal(await page.evaluate(()=>JSON.stringify(qa.load('qa').batches[Bana2027Season.START].daily[0])),frozen);
const t=await readThenQuiz('topik');assert.equal(t.length,8);
let fs1=page.locator('.bsf-questions > fieldset:visible');await fs1.locator('input').nth((t[0]+1)%4).check();assert.equal((await stats()).topik.learned,0);await page.locator('.bana-step-action-1245').click(); 
for(let i=0;i<t.length;i++){await page.locator('.bsf-questions > fieldset:visible input').nth(t[i]).check();await page.locator('.bana-step-action-1245').click();}
await page.waitForFunction(()=>qa.getView().stage==='done');a=await stats();assert.equal(a.daily.learned,6);assert.equal(a.topik.learned,6);assert.equal(a.topikBadges,6);assert.equal(a.daily.mastered,0);assert.equal(a.topik.mastered,0);
console.log('PASS real DOM optional complete Chinese translation hidden when answering, 7/7 and 8/8 auto completion, wrong retry, duplicate open, independent 6/30 counters and badges, no mastery or old record change');
// Real 1245 sequential reading practice module, with all 6 original
// words tested in both directions, regardless of the core/recognition split.
for(const id of ['bana-language-lab-1239-data','bana-story-context-1240-source','bana-story-context-1240-ui']){
 const marker='<script id="'+id+'">',pos=s.indexOf(marker);assert(pos>=0,id);
 await page.addScriptTag({content:s.slice(pos+marker.length,s.indexOf('</script>',pos))});
}
for(const source of ['daily','topik']){
 const answers=await begin(source,1,'D1',true,true);assert.equal(answers.length,3);
 const words=await page.evaluate(()=>qa.getView().job.batch.targets.map(w=>({ko:w.ko,zh:w.zh})));
 assert.equal(words.length,6);
 await page.getByRole('button',{name:'顯示中文',exact:true}).click();
 await page.locator('[data-bana-practice-start1245]').click();
 assert.equal(await page.locator('.bws-zh:visible').count(),0);
 const scope=page.locator('[data-bana-story-steps1245]'),action=scope.locator('.bana-step-action-1245');
 for(let index=0;index<12;index++){
  const word=words[index%6],direction=index<6?'zh':'ko',card=scope.locator('[data-practice-type1245="word"]');
  assert.equal(await card.getAttribute('data-word-direction1248'),direction);
  assert.equal(await card.locator('.bana-step-prompt-1245').textContent(),direction==='zh'?word.ko:word.zh);
  const input=card.getByLabel('故事單字默寫'),expected=direction==='zh'?word.zh:word.ko;
  assert.equal(await input.getAttribute('lang'),direction==='zh'?'zh-Hant':'ko');
  if(index===0||index===6){
   await input.fill('錯誤xyz');await action.click();const feedback=await scope.locator('.bana-step-feedback-1245').textContent();
   assert(feedback.includes('正解：'+expected)&&feedback.includes('下次故事短考複習'));assert.equal(await action.textContent(),'下一步');
   await action.click();continue;
  }
  await input.fill(expected);await action.click();assert.equal(await scope.locator('.bana-step-feedback-1245').textContent(),'✓ 正確');
  assert.equal(await page.locator('.bws-zh:visible').count(),0);await action.click();
 }
 const m=await page.evaluate(()=>{const v=qa.getView();return BanaStoryPractice1240.verifiedModel1243(v.story,v.job.batch.targets,null)});
 if(await scope.locator('[data-practice-type1245="block"]').count()){
  const count=await scope.locator('[data-tile]').count();
  for(let x=0;x<count;x++)await scope.locator('[data-tile="'+x+'"]').click();
  await action.click();
 }
 if(await scope.locator('[data-practice-type1245="particle"]').count()){
  await scope.locator('[data-choice="'+m.particle.answer+'"]').click();await action.click();await action.click();
 }
 if(await scope.locator('[data-practice-type1245="verb"]').count()){
  const card=scope.locator('[data-practice-type1245="verb"]');assert.equal(await card.locator('input').count(),0);
  const shown=await card.textContent();assert(shown.includes(m.verb.answer)&&shown.includes(m.verb.base)&&shown.includes(m.verb.tense)&&shown.includes('動詞變化教學'));
  assert.equal(await action.textContent(),'下一步');await action.click();
 }else throw Error('fixture expected an original story verb');
 assert.equal((await page.evaluate(()=>qa.getView().stage)),'quiz');
 const questions=await page.evaluate(()=>qa.getView().story.questions);assert.equal(questions.length,3);assert(questions.every(q=>q.kind==='comprehension'));
 for(let i=0;i<answers.length;i++){await page.locator('.bsf-questions > fieldset:visible input').nth(answers[i]).check();await page.locator('.bana-step-action-1245').click();}
 await page.waitForFunction(()=>qa.getView().stage==='done');
 const actual=await page.evaluate(source=>qa.load('qa').batches[Bana2027Season.START][source][1].answered.D1,source);
 assert.equal(Object.keys(actual.responses).length,3);assert.equal(Object.keys(actual.practice).filter(k=>k.startsWith('story-dictation1250:')).length,10);const credits=await page.evaluate(source=>qaCredits[source],source);assert.equal(credits.length,10);assert(!credits.some(k=>JSON.parse(k)[0]===words[0].ko));assert.equal(Object.keys(actual.errors).filter(k=>k.startsWith('story-miss1249:')).length,2);
 console.log('PASS',source,'all six words both ways; wrong words reveal exact answer and continue; verb is teaching only; 3 reading questions auto finish and persist 2 misses');
}
// The next scheduled short quiz consumes the exact miss entries, not an extra daily task.
await page.evaluate(()=>{Date.now=()=>Date.UTC(2027,0,4,5);});
await page.evaluate(async()=>{
 const D=Bana2027Season.START,source='daily',phase='D2',batch=qa.load('qa').batches[D][source][1],story=await qa.ensureStory('qa',{batch,phase},{onlyMissing:true,localOnly:true}),state=qa.load('qa'),b=state.batches[D][source][1];
 const v={id:'qa',source,job:{batch:b,phase},story,stage:'quiz',modeActions:{},errors:{},responses:{}};qa.setView(v);qa.show(v);
});
const shortAnswers=await page.evaluate(()=>qa.getView().story.questions.map(q=>q.answer));
for(let i=0;i<shortAnswers.length;i++)await page.locator('.bsf-questions > fieldset').nth(i).locator('input').nth(shortAnswers[i]).check();
await page.getByRole('button',{name:'交卷看訂正',exact:true}).click();
const misses=await page.evaluate(()=>qa.storyMissTodo1249(qa.getView()));assert.equal(misses.length,2);
for(let i=0;i<misses.length;i++){
 const field=page.getByLabel('故事錯題默寫'),parent=page.locator('form').filter({has:field});
 await field.fill(i===0?'錯xyz':misses[i].answer);await parent.getByRole('button',{name:'核對答案'}).click();
 await parent.getByRole('button',{name:'下一步'}).click();
}
await page.waitForFunction(()=>qa.getView().stage==='done');
await page.evaluate(()=>{
 const D=Bana2027Season.START,b=qa.load('qa').batches[D].daily[1];if(Object.keys(b.answered.D2.errors).filter(x=>x.startsWith('story-miss1249:')).length!==1)throw Error('D2 wrong recall was not saved');
 const v={id:'qa',source:'daily',job:{batch:b,phase:'D3'},modeActions:{},demo:false};if(qa.storyMissTodo1249(v).length!==1)throw Error('Only repeated miss should carry into D3');
});
console.log('PASS next scheduled short quiz reviews 2 previous word misses; only repeated miss deferred; untouched TOPIK and actual reading score kept');
await page.evaluate(()=>{window.setQAOwner('other');qa.refreshStoryProgress1248();});
a=await stats();assert.equal(a.dailyBadges,0);assert.equal(a.topikBadges,0);
assert.equal(await page.evaluate(()=>qa.reconcileStoryRecall1250('daily',Bana2027Season.START)),false);console.log('PASS account switch hides prior indicators, and no cross-track credit');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
