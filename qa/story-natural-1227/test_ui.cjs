const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
const rows=[['시계','鐘錶'],['커튼','窗簾'],['전등','電燈'],['전구','燈泡'],['스탠드','檯燈'],['드라이어','吹風機']].map(([ko,zh])=>({ko,zh}));
const old={title:'咖啡店裡聊近況',scene:'카페에서 만난 친구들',phase:'D1',paragraphs:[{plain:'친구들은 카페에서 만나서 각자의 일상을 이야기했어요.',zh:'朋友們聊日常。'},{plain:'민수는 “집에 시계가 있어요”라고 했고, 다른 친구는 “집에 커튼이 있어요”라고 말했어요.',zh:'舊例句。'},{plain:'유나는 “집에 전등이 있어요”라고 했고, 다른 친구는 “집에 전구가 있어요”라고 말했어요.',zh:'舊例句。'},{plain:'지우는 “집에 스탠드가 있어요”라고 했고, 다른 친구는 “집에 드라이어가 있어요”라고 말했어요.',zh:'舊例句。'}],questions:[{kind:'comprehension',prompt:'어디에서 만났어요?',choices:['카페','은행','학교','병원'],answer:0,explanation:'咖啡店'}],order:[0,1,2,3,4,5]};
async function run(file){
 const s=fs.readFileSync(file,'utf8'),model=scriptFor(s,'root.BANAStoryModel=Object.freeze'),gen=scriptFor(s,'root.BanaOfflineLockedStory=Object.freeze');
 let script=scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={openHistory:openStoryHistory,reviewSave,reviewLoad,reviewKey};root.BanaIntegratedStories=Object.freeze');
 const style=[...s.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).filter(x=>x.includes('#banaStoryFlowDialog')).join('\n');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{const page=await browser.newPage({viewport:{width:file.includes('android')?390:1440,height:850}});
 await page.route('**/*',r=>r.request().url()==='http://127.0.0.1:45556/'?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><style>'+style+'</style><main></main>'}):r.abort());
 await page.goto('http://127.0.0.1:45556/');await page.addScriptTag({content:model});await page.addScriptTag({content:gen});
 await page.evaluate(()=>{window.UID='qa';window.D=20812;localStorage.setItem('banaSyncOwner',UID);window.banaDailyMustCloud={uid:()=>UID};window.BanaDesktopWide={active:()=>true};window.getOpenAiKey=()=>null;window.Bana2027Season={current:()=>false};window.Bana2027UI={cards:()=>[]};window.BanaStoryAudio={play:()=>true,stopWithin:()=>{}};localStorage.setItem('old-progress','{\"done\":23}');});
 await page.addScriptTag({content:script});
 const dlg=page.locator('#banaStoryFlowDialog');
 for(const scope of ['daily','topik']){
  await page.evaluate(({scope,rows,old})=>{qa.reviewSave(UID,[...qa.reviewLoad(UID),{id:'old-'+scope,scope,day:D,rows,story:old,key:qa.reviewKey(scope,D,rows),answers:[0]}]);qa.openHistory(scope,null,D);},{scope,rows,old});
  await dlg.getByRole('button',{name:'重讀這篇',exact:true}).click();
  await dlg.getByRole('button',{name:'重新產生故事',exact:true}).click();
  await dlg.getByRole('button',{name:'取消高亮，開始作答'}).waitFor();
  assert.equal(await dlg.locator('button.bsf-mark').count(),6);
  const plain=await dlg.locator('.bsf-paper').innerText();
  assert(!plain.includes('집에 시계가 있어요')&&!plain.includes('각자의 일상을'));
  assert(plain.includes('전구')&&plain.includes('드라이어'));
  await dlg.locator('button.bsf-mark').first().click();
  assert((await dlg.locator('.bsf-glossary').innerText()).length>0);
  await dlg.getByRole('button',{name:'取消高亮，開始作答'}).click();
  assert.equal(await dlg.locator('button.bsf-mark').count(),0);
  assert.equal(await dlg.locator('fieldset').count(),7);
  assert.equal(await dlg.locator('fieldset input').count(),28);
  await page.evaluate(scope=>qa.openHistory(scope,null,D),scope);
  assert.equal(await dlg.getByRole('button',{name:'重讀這篇',exact:true}).count(),1);
  assert((await dlg.innerText()).includes('生活故事'));
  assert(!(await dlg.innerText()).includes('咖啡店裡聊近況'));
  assert.equal(await page.evaluate(scope=>qa.reviewLoad(UID).find(x=>x.id==='old-'+scope).answers[0],scope),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem('old-progress')),'{"done":23}');
  console.log('PASS',file,scope,'history regeneration, highlighter, quiz, old entry replaced in UI, prior answer retained');
 }
 }finally{await browser.close();}
}
(async()=>{for(const file of process.argv.slice(2))await run(file)})().catch(e=>{console.error(e);process.exit(1)});
