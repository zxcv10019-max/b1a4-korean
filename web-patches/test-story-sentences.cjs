const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true});try{
const page=await browser.newPage({viewport:{width:393,height:852}});await page.route(/^https?:/,r=>r.abort());await page.goto('file://'+path.resolve('index.html'));await page.waitForFunction(()=>!!window.banaWordStories);
const helpers=await page.evaluate(()=>{
 const api=banaWordStories;
 const rows=api.storyReadingRows({paragraphs:[{kr:'나는 우유를 샀어요. 친구는 물을 샀어요.',zh:'我買了牛奶。朋友買了水。'}]});
 const mismatch=api.storyReadingRows({paragraphs:[{kr:'학교에 가요. 친구를 만나요.',zh:'去學校與朋友見面。'}]});
 return {rows,mismatch,decimal:api.splitStorySentences('우유는 3.14달러예요. 물도 샀어요.'),newline:api.splitStorySentences('안녕하세요!\n반가워요.')};
});assert.equal(helpers.rows.length,2);assert.equal(helpers.rows[1].zh,'朋友買了水。');assert.equal(helpers.mismatch[0].zh,'');assert.equal(helpers.mismatch[1].wholeParagraph,true);assert.equal(helpers.decimal.length,2);assert.equal(helpers.newline.length,2);
await page.evaluate(()=>{
 folders.push({name:'Sentence test',languageFolderId:'sentence-test',content:'학교\t學校\n친구\t朋友'});
 getOpenAiKey=()=> 'mock';window.__sentenceCalls=0;
 callAI=async(prompt)=>{window.__sentenceCalls++;window.__sentencePrompt=prompt;return {title:'放學後',
 paragraphs:[
 {kr:'오늘은 {{1|친구}}와 함께 {{0|학교}}에 갔어요.',zh:'今天和朋友一起去了學校。'},
 {kr:'수업이 끝난 후, 우리는 마트에 가서 음료수를 샀어요.',zh:'下課後，我們去超市買了飲料。'},
 {kr:'나는 우유를 사고, 친구는 물을 샀어요.',zh:'我買牛奶，朋友買水。'},
 {kr:'마트에서 나와서 나무 아래에서 음료수를 마셨어요.',zh:'離開超市後，我們在樹下喝飲料。'},
 {kr:'그때, 여우가 나무 옆에 나타났어요. 우리는 여우를 보고 놀랐어요.',zh:'那時狐狸出現在樹旁。我們看到狐狸很驚訝。'}
 ],newWords:[]};};
 banaWordStories.open('bank_sentence-test');
});await page.getByRole('button',{name:'產生這篇故事',exact:true}).click();await page.locator('.bws-reading-paper').waitFor();
assert.equal(await page.locator('.bws-reading-paper .bws-kr').count(),6);
assert.equal(await page.locator('.bws-kr').nth(4).textContent(),'그때, 여우가 나무 옆에 나타났어요.');
assert.equal(await page.locator('.bws-kr').nth(5).textContent(),'우리는 여우를 보고 놀랐어요.');
await page.getByRole('button',{name:'韓中對照',exact:true}).click();
assert.equal(await page.locator('.bws-inline-zh').nth(5).textContent(),'我們看到狐狸很驚訝。');
assert.ok(await page.evaluate(()=>window.__sentencePrompt.includes('每筆只能放一個完整韓文句子')));
const before=await page.evaluate(()=>{const p=folders.find(f=>f.languageFolderId==='sentence-test').wordStoryPlans[0];p.articles[0].readAt=12345;p.articles[0].quizResult={correct:2,total:2};return JSON.stringify(p)});
await page.evaluate(()=>{window.__spoken=[];Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{cancel(){},getVoices(){return[]},speak(u){window.__spoken.push(u.text)}}});window.SpeechSynthesisUtterance=function(text){this.text=text}});
await page.getByRole('button',{name:'從第 6 句開始朗讀',exact:true}).click();
assert.equal(await page.evaluate(()=>window.__spoken[0]),'우리는 여우를 보고 놀랐어요.');
assert.equal(await page.locator('#bwsPara5').evaluate(n=>n.classList.contains('is-speaking')),true);
await page.getByRole('button',{name:'關閉',exact:true}).click();
await page.evaluate(()=>banaWordStories.open('bank_sentence-test'));await page.getByRole('button',{name:'閱讀文章',exact:true}).click();
assert.equal(await page.locator('.bws-kr').count(),6);
const after=await page.evaluate(()=>JSON.stringify(folders.find(f=>f.languageFolderId==='sentence-test').wordStoryPlans[0]));
assert.equal(after,before);assert.equal(await page.evaluate(()=>window.__sentenceCalls),1);
console.log(JSON.stringify({passed:true,sixSentenceRows:true,alignedTranslations:true,unmatchedTranslationLabel:true,sentenceAudio:true,savedStoryAndQuizPreserved:true,paidRequests:0}));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
