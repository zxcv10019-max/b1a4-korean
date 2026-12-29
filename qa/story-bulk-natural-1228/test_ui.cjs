const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p))}
async function run(file){
 const s=fs.readFileSync(file,'utf8'),model=scriptFor(s,'root.BANAStoryModel=Object.freeze'),gen=scriptFor(s,'root.BanaOfflineLockedStory=Object.freeze');
 let script=scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={openHistory:openStoryHistory,reviewSave,reviewLoad,reviewKey,naturalPack1228,openStoryRegen1228};root.BanaIntegratedStories=Object.freeze');
 const css=[...s.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).filter(x=>x.includes('#banaStoryFlowDialog')).join('\n');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{const page=await browser.newPage({viewport:{width:file.includes('android')?390:551,height:850}});
 await page.route('**/*',r=>r.request().url()==='http://127.0.0.1:45556/'?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><style>'+css+'</style><main></main>'}):r.abort());
 await page.goto('http://127.0.0.1:45556/');await page.addScriptTag({content:model});await page.addScriptTag({content:gen});
 await page.evaluate(()=>{window.UID='qa';window.D=20812;localStorage.setItem('banaSyncOwner',UID);window.banaDailyMustCloud={uid:()=>UID};window.BanaDesktopWide={active:()=>!navigator.userAgent.includes('Android')};window.getOpenAiKey=()=>null;window.Bana2027Season={current:()=>false};window.Bana2027UI={cards:()=>[]};window.banaDailyWords={storyAssignedDays:async()=>[]};window.banaCourseP1Topik={storyAssignedDays:()=>[]};window.BanaStoryAudio={play:()=>true,stopWithin:()=>{}};localStorage.setItem('legacy-progress','{"complete":42}');});
 await page.addScriptTag({content:script});
 await page.evaluate(()=>{const old={title:'例句串讀・舊',scene:'카페에서 만난 친구들',phase:'D1',paragraphs:[{plain:'친구들은 카페에서 만나서 각자의 일상을 이야기했어요.',zh:'舊故事'}],questions:[{kind:'comprehension',prompt:'어디에서?',choices:['카페','은행','학교'],answer:0,explanation:'咖啡店'}],order:[0,1,2,3,4,5]};
  const raw=[...qa.naturalPack1228.slice(0,6).map((p,i)=>({scope:i%2?'daily':'topik',rows:p.words.map(w=>({ko:w.ko,zh:w.zh[0]}))})),{scope:'daily',rows:[{ko:'가방',zh:'完全不同且未核對的詞義'}]}].map((r,i)=>({...r,id:'old-'+i,day:D,key:qa.reviewKey(r.scope,D,r.rows),story:structuredClone(old),answers:[0]}));window.qaBefore=JSON.stringify(raw);qa.reviewSave(UID,raw);qa.openHistory('daily',null,D);});
 const dlg=page.locator('#banaStoryFlowDialog');
 await dlg.getByRole('button',{name:'一鍵重產舊故事',exact:true}).click();
 await dlg.getByText(/已重產 6・已有新版 0・待補情境 1・尚未處理 0/).waitFor({timeout:20000});
 await dlg.getByRole('button',{name:'閱讀這組',exact:true}).nth(5).waitFor({timeout:20000});
 assert.equal(await dlg.getByRole('button',{name:'閱讀這組',exact:true}).count(),6);
 await dlg.getByRole('button',{name:'複製全部待補詞組（僅韓中單字）',exact:true}).click();
 const pending=JSON.parse(await dlg.locator('textarea').inputValue());assert.equal(pending.groups.length,1);assert.equal(pending.groups[0].words[0].ko,'가방');assert(!JSON.stringify(pending).includes('old-'));
 assert.equal(await page.evaluate(()=>JSON.stringify(qa.reviewLoad(UID).slice(0,7))),await page.evaluate(()=>qaBefore));
 await dlg.getByRole('button',{name:'一鍵重產舊故事',exact:true}).click();
 await dlg.getByText(/已重產 0・已有新版 6・待補情境 1・尚未處理 0/).waitFor({timeout:20000});
 assert.equal(await page.evaluate(()=>qa.reviewLoad(UID).length),13);
 assert.equal(await page.evaluate(()=>localStorage.getItem('legacy-progress')),'{"complete":42}');
 console.log('PASS',file,'batch replacement, unknown preserved, export only words, retry only pending, all original answers preserved');
 }finally{await browser.close();}
}
(async()=>{for(const file of process.argv.slice(2))await run(file)})().catch(e=>{console.error(e);process.exit(1)});
