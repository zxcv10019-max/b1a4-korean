const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {chromium}=require('playwright');
const html=readFileSync(process.argv[2]||'index.html','utf8');
const key='bana_daily_word_pocket_v1:owner-x', now='2026-12-16', prev='2026-12-15';
const core=['설레다','소식','답장','바쁘다','기다리다','퇴근하다','출근하다','피곤하다','쉬다','늦다','기대하다','응원하다','보고 싶다','반갑다','아쉽다','산책','동네','골목','도착하다','챙기다','깜빡하다','가끔','갑자기','아까','벌써','간식','따뜻하다','매콤하다','고소하다','포장하다'];
const bubble=['오랜만','괜찮다','다행이다','귀엽다','장난','웃기다','농담','진심','궁금하다','근황'];
function seed(){
 return {days:{[prev]:{ids:core,passed:core.slice(0,-1),missed:[],redo:[],group:0,custom:{},queues:[[],[],[core.at(-1)]],started:[true,true,true]}},
 bubbleDays:{[prev]:{ids:bubble,passed:bubble,started:true,queue:[]}}};
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  for(const [width,withRecord] of [[393,true],[995,false]]){
   const p=await b.newPage({viewport:{width,height:800},isMobile:width<500,hasTouch:width<500});
   await p.clock.setFixedTime(new Date(now+'T19:00:00+08:00'));
   await p.addInitScript(({key,data})=>{
     localStorage.setItem('banaSyncOwner','owner-x');
     window.banaDailyMustCloud={uid:()=> 'owner-x'};
     if(data)localStorage.setItem(key,JSON.stringify(data));
   },{key,data:withRecord?seed():null});
   await p.route('**/*',r=>r.request().url()==='http://bana-carry.test/'?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
   await p.goto('http://bana-carry.test/',{waitUntil:'domcontentloaded'});
   const link=p.locator('#banaTopikToday [data-bwp-carry-day="'+prev+'"]');
   await link.waitFor();
   assert.match(await link.innerText(),withRecord?/還有 1 字/:/還有 40 字/);
   await link.click();
   const lesson=p.locator('#banaDailyWordsPage.active');
   await lesson.getByRole('heading',{name:/補做 12\/15/}).waitFor();
   assert.equal(await lesson.locator('.bwp-required').count(),0);
   if(withRecord){
    const input=lesson.locator('#bwpResponse');
    await input.fill(core.at(-1));
    await input.press('Enter');
    await lesson.getByText('答對了！',{exact:true}).waitFor();
    const data=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    assert.deepEqual(data.days[prev].passed,core);
    assert.ok(!data.days[now]);
   }
   await lesson.getByRole('button',{name:'回今天的每日必背'}).click();
   await lesson.getByRole('heading',{name:'小狐狸的每日必背',exact:true}).waitFor();
   await lesson.locator('.bwp-back').click();
   if(withRecord)assert.equal(await link.count(),0);
   else assert.match(await link.innerText(),/還有 40 字/);
   assert.match(await p.locator('#banaTopikToday [data-bwp-entry=home]').innerText(),/0\/40/);
   await p.close();
  }
  console.log('Carryover: fully missed day and partial day both show; exact original queue, completion, separate current-day counters, and real mobile/desktop routes verified.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
