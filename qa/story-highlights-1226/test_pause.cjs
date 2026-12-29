const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
const files=process.argv.slice(2);
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j)}
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
try{for(const f of files){
 const s=fs.readFileSync(f,'utf8');
 const mount=cut(s,'function mountReview(host,source){','function openSeasonReview(');
 const pausedTopik=cut(s,'function muse17Vocab(startQuiz=false,mode=\'full\'){','  const season=window.Bana2027Season.current(day)');
 const pausedDaily=cut(s,'      if(window.Bana2027Transition.pause(bwpLessonDay())){','      if(window.Bana2027Season.current(bwpLessonDay())){');
 const season=cut(s,'function status(host,track,d=now()){',' function choices(rows,i,track){');
 const hist=cut(s,'function openStoryHistory(source,trigger,selectedDay=null','function mountReview(host,source){');
 const reading=cut(s,'function glossaryButton(v,w,caption,cls){','function passages(body,v,');
 const calendar=cut(s,'/* BANA_2027_TRANSITION_1217','</script>');
 const picker=cut(s,'async function openReviewPicker(source,trigger){','async function launchReview(');
 const testScript=`
 const root=window,log=[],host=document.querySelector('main'),oldData={wordDays:{20815:{keys:['학교'],passed:['학교']}}},before=JSON.stringify(oldData);
 let screen,view,miniHost=null,miniBack=null,date='2026-12-29',day=Date.parse(date)/86400000;
 const muse17Day=()=>day,banaDistinctDailyDate=()=> date,tpWordsAccount=()=>({uid:'test'}),muse17Store=oldData,el=()=>host;
 const tpWhOpen=()=>log.push('word-history'),bwpLessonDay=()=> date,goPage=()=>{},today=()=>day,now=()=>day;
 const node=(t,text,cl)=>{const e=document.createElement(t);if(text)e.textContent=text;if(cl)e.className=cl;return e};
 const tag=node,els=(t,cl,text)=>node(t,text,cl);
 const button=(text,cb,cl)=>{const b=node('button',text,cl);b.onclick=cb;return b};
 const libraryInfo=()=> '本機保留',libraryOwner=()=>false,syncLibrary=async()=>false;
 const owner=()=> 'test',iso=()=> '2026-12-28',frame=(title,desc)=>{const pane=document.querySelector('aside');pane.replaceChildren(node('h2',title),node('p',desc));return pane;};
 const reviewGroups=r=>[r],reviewLoad=()=>[],reviewKey=()=> '',historyEntries=(id,src)=>[{day:20815,scope:src,kind:'回訪故事',number:1,completed:true,score:1,rows:[{ko:'학교',zh:'學校'}],story:{title:'原本的故事',paragraphs:[{kr:'학교에 가요.',zh:'去學校。'}],questions:[{}]}}],historyScopeName=x=>x,historyPhaseName=x=>x,openBulk=()=>{log.push('bulk');frame('一鍵產生全部故事','')};
 const launchReview=()=>{},drawReview=()=>{},displayKo=w=>w.ko,reviewCanonical=w=>({term:w.ko,definition:w.zh});
 ${calendar}
 root.banaCourseP1Topik={storyReviewDays:()=>[{scope:'topik',source:'topik',day:20815,rows:[{ko:'학교',zh:'學校'}]}]};
 root.banaDailyWords={storyReviewDays:async()=>[{scope:'daily',source:'daily',day:20815,rows:[{ko:'책',zh:'書'}]}]};
 ${mount}
 ${picker}
 ${reading}
 ${hist}
 root.BanaIntegratedStories={mountReview,openReviewPicker,openSeasonReview:()=>log.push('season'),};
 ${pausedTopik}
 throw Error('new dispatch reached');
 }
 function dailyPause(){const waiting=els('section','bwp-result');${pausedDaily}throw Error('new dispatch reached');}
 let state={ready:true,new:0,review:0,passed:0};const stats=()=>state,ready=()=>state.ready,msg=()=> 'pending',ensure=()=>log.push('ensure'),S={wrongSaturday:()=>!state.review,newDay:()=>false,day:x=>x},SATURDAY=6,reviewRows=()=>[],openReview=()=>log.push('recognition');
 ${season}
 window.runTopik=d=>{date=d;day=Date.parse(d)/86400000;host.replaceChildren();return muse17Vocab()};
 window.runDaily=d=>{date=d;day=Date.parse(d)/86400000;host.replaceChildren();return dailyPause()};
 window.runSeason=(track,ready,review)=>{host.replaceChildren();state={ready,new:0,review,passed:0};status(host,track,day);};
 window.result=()=>({log,before,after:JSON.stringify(oldData),screen});
 `;
 const page=await browser.newPage({viewport:{width:393,height:852}});
 await page.setContent('<main></main><aside></aside>');
 await page.addScriptTag({content:testScript});
 for(const date of ['2026-12-29','2026-12-30','2026-12-31'])for(const [name,fn,track] of [['topik pause','runTopik','topik'],['daily pause','runDaily','daily']]){
   await page.evaluate(([f,d])=>window[f](d),[fn,date]);
   assert.equal(await page.getByText('舊字故事回訪',{exact:true}).count(),1);
   await page.getByText('舊字故事回訪',{exact:true}).click();
   await page.locator('aside select').waitFor();
   assert.match(await page.locator('aside select').innerText(),track==='topik'?/TOPIK 單字/:/每日單字/);
   assert.equal(await page.locator('aside').getByText('一鍵產生全部故事').count(),1);
   await page.locator('aside').getByText('歷史故事',{exact:true}).click();
   assert.equal(await page.locator('aside h2').innerText(),'歷史故事');
   await page.locator('aside').evaluate(e=>e.replaceChildren());
   await page.locator('main').getByText('歷史故事',{exact:true}).click();
   assert.equal(await page.locator('aside h2').innerText(),'歷史故事');
   await page.locator('aside').getByText('重讀這篇').click();
   assert.equal(await page.locator('aside h2').innerText(),'原本的故事');
   assert.equal(await page.locator('aside button.bsf-mark').count(),1);
   await page.locator('aside button.bsf-mark').click();
   assert.match(await page.locator('aside .bsf-glossary').innerText(),/學校/);
   await page.locator('aside').getByText('顯示中文').click();
   assert.equal(await page.locator('aside').getByText('去學校。').isVisible(),true);
   await page.locator('aside').evaluate(e=>e.replaceChildren());
   console.log(f,name,'PASS: old picker and saved history reachable');
 }
 for(const track of ['topik','daily'])for(const [ready,review] of [[false,0],[true,0],[true,150]]){
   await page.evaluate(([t,r,n])=>window.runSeason(t,r,n),[track,ready,review]);
   assert.equal(await page.locator('main').getByText('舊字故事回訪',{exact:true}).count(),1);
   assert.equal(await page.locator('main').getByText('歷史故事',{exact:true}).count(),1);
   assert.equal(await page.locator('main').getByText('本回故事複習',{exact:true}).count(),review?1:0);
   console.log(f,track,'season ready='+ready,'review='+review,'PASS');
 }
 const check=await page.evaluate(()=>window.result());assert.equal(check.before,check.after);
 await page.close();
}}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
