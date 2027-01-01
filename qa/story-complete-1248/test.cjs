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
await page.addScriptTag({content:scriptFor('root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={load,write,ensureStory,show,start,finish,recallTodo1248,passedStoryWords1248,refreshStoryProgress1248,storyStats1230,getDialog,setView:v=>view=v,getView:()=>view};root.BanaIntegratedStories=Object.freeze')});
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
  state.answers={legacy:{[D-1]:{ko:true,zh:true}}};qa.write('qa',state);
  localStorage.setItem('legacy-unrelated','keep');qa.refreshStoryProgress1248();
},{daily,topik});
const begin=async(source,n=0,phase='D1',initial=false)=>page.evaluate(async({source,n,phase,initial})=>{
 const D=Bana2027Season.START,batch=qa.load('qa').batches[D][source][n],story=await qa.ensureStory('qa',{batch,phase},{onlyMissing:true,localOnly:true});
 const state=qa.load('qa'),b=state.batches[D][source][n],old=b.answered[phase];
 // 1247's real offline January 1 fixture has seven questions; add an eighth only in the synthetic TOPIK test to cover the reported 8/8 UI.
 if(source==='topik'&&phase==='D1'&&story.questions.length===7){
   story.questions.push({...structuredClone(story.questions[0]),prompt:'隔離測試附加題：'+story.questions[0].prompt});
   b.stories[phase]=story;qa.write('qa',state);
 }
 const v={id:'qa',source,job:{batch:b,phase},stage:old?.submitted?'practice':initial?'study':'quiz',story,responses:{...(old?.responses||{})},errors:{},modeActions:{...(old?.practice||{})}};
 qa.setView(v);qa.show(v);return story.questions.map(q=>q.answer);
},{source,n,phase,initial});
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
await page.evaluate(()=>{window.setQAOwner('other');qa.refreshStoryProgress1248();});
a=await stats();assert.equal(a.dailyBadges,0);assert.equal(a.topikBadges,0);
console.log('PASS account switch hides prior indicators');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
