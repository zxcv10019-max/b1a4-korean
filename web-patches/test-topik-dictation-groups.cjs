const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {chromium}=require('playwright');
const html=readFileSync(process.argv[2]||'index.html','utf8'),url='http://127.0.0.1:49721/';
const localPlan='bana_topik_april_17week_v1';
const weeklyKey='bana_weekly_dictation_v1';
const sampleDay='2026-12-20T11:00:00+08:00';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const page=await b.newPage({viewport:{width:390,height:820},isMobile:true,hasTouch:true});
  await page.clock.setFixedTime(new Date('2026-12-14T11:00:00+08:00'));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const daily=page.locator('#banaDailyWordsPage');
  await page.locator('#home .bwp-entry').click();
  await daily.locator('.bwp-tab[data-group="1"]').click();
  const before=await daily.locator('.bwp-word-line .bwp-meaning').allTextContents();
  assert.equal(before.length,10);
  await daily.getByRole('button',{name:'遮住中文',exact:true}).click();
  assert.equal(await daily.locator('.bwp-meaning').count(),0);
  assert.equal(await daily.locator('.bwp-translation').count(),0);
  assert.equal(await daily.locator('.bwp-word-line strong').count(),10);
  await daily.getByRole('button',{name:'遮住韓文',exact:true}).click();
  assert.equal(await daily.locator('.bwp-word-line strong').count(),0);
  assert.equal(await daily.locator('.bwp-example[lang=ko]').count(),0);
  assert.deepEqual(await daily.locator('.bwp-word-line .bwp-meaning').allTextContents(),before);
  assert.match(await daily.locator('.bwp-tab[aria-pressed="true"]').innerText(),/第 2 組/);
  await daily.getByRole('button',{name:'顯示韓文',exact:true}).click();
  await daily.getByRole('button',{name:'默寫第 2 組',exact:true}).click();
  assert.match(await daily.locator('.bwp-hint').innerText(),/這組/);
  await daily.locator('.bwp-tab[data-group="0"]').click();
  await daily.locator('.bwp-tab[data-group="1"]').click();
  assert.equal(await daily.locator('#bwpResponse').isVisible(),true,'same daily group resumes');
  await daily.locator('.bwp-back').click();
  await page.locator('#banaTopikBottomNav').click();
  await page.locator('[data-forest-subject="word"] [data-tp=muse17-vocab]').click();
  await page.locator('#tpFoxGroupTab1').click();
  const words=await page.locator('#tpFoxRows li').evaluateAll(rows=>Object.fromEntries(rows.map(n=>[n.querySelector('.tp-fox-zh').textContent,n.querySelector('b').textContent])));
  assert.equal(Object.keys(words).length,10);
  await page.getByRole('button',{name:'默寫第 2 組',exact:true}).click();
  assert.match(await page.locator('.tp-grouped-dictation h3').innerText(),/第 2 組/);
  for(let i=0;i<10;i++){
    const zh=await page.locator('.tp-grouped-dictation h4').innerText();
    assert.ok(words[zh],'only words in the chosen group');
    await page.locator('#tp17DictationInput').fill(words[zh]);
    await page.locator('#tp17DictationForm button').click();
    await page.getByRole('button',{name:i<9?'下一題':'看這組結果',exact:true}).click();
    if(i===2){
      await page.getByRole('button',{name:'‹ 回單字組別',exact:true}).click();
      await page.getByRole('button',{name:'默寫第 2 組',exact:true}).click();
      assert.match(await page.locator('.tp-grouped-dictation .tp17-box').innerText(),/通過 3\/10/);
    }
  }
  assert.match(await page.locator('.tp-grouped-dictation').innerText(),/這組全數通過/);
  const progress=await page.evaluate(k=>Object.values(JSON.parse(localStorage.getItem(k)).wordDays).at(-1),localPlan);
  assert.equal(progress.passesByMode.dictation.length,10);assert.equal(progress.passesByMode.recognition.length,0);
  assert.ok(Object.values(words).every(w=>progress.passesByMode.dictation.includes(w)));
  assert.deepEqual(errors,[]);
  await page.close();
  const weekly=await b.newPage({viewport:{width:390,height:820},isMobile:true,hasTouch:true});
  await weekly.clock.setFixedTime(new Date(sampleDay));
  const bad=[];weekly.on('pageerror',e=>bad.push(e.message));
  await weekly.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
  await weekly.goto(url,{waitUntil:'domcontentloaded'});
  const startWeekly=kind=>weekly.evaluate(source=>{
    let view=document.querySelector('#weeklyTestHost');
    if(!view){view=document.createElement('div');view.id='weeklyTestHost';document.body.replaceChildren(view);}
    const root=source==='daily'?'생활':'한국';
    const day=Math.floor(Date.now()/86400000);
    const rows=Array.from({length:210},(_,i)=>({ko:root+String(i),zh:source+' '+i,day:day-Math.floor(i/30),weak:i<11}));
    window.banaWeeklyDictation.open(source,view,()=>rows,()=>{});
  },kind);
  const records=()=>weekly.evaluate(keys=>keys.flatMap(k=>Object.values(JSON.parse(localStorage.getItem(k))?.guest||{})),[weeklyKey,'bana_weekly_daily150_v1']);
  for(const kind of ['daily','topik']){
    const amount=kind==='daily'?150:100;
    await startWeekly(kind);
    await weekly.getByRole('button',{name:'開始這回 '+amount+' 字',exact:true}).click();
    const record=(await records()).find(r=>r.kind===kind);
    assert.equal(record.rows.length,amount);
    assert.equal(new Set(record.rows.map(r=>r[0])).size,amount);
    assert.equal(record.rows.filter(r=>r[0].startsWith(kind==='daily'?'생활':'한국')).length,amount);
    const choices=Object.fromEntries(record.rows.map(([ko,zh])=>[zh,ko]));
    for(let i=0;i<amount;i++){
      if(i===14||i===57){
       await startWeekly(kind);
       assert.match(await weekly.locator('.bana-weekly-paper').innerText(),new RegExp('第 '+(i+1)+'／'+amount+' 題'),'weekly resume does not split into groups');
      }
      if(i===13){await weekly.getByRole('button',{name:'想不起來',exact:true}).click();continue;}
      const zh=await weekly.locator('.bana-weekly-paper h4').innerText();
      await weekly.locator('#banaWeeklyWordAnswer').fill(choices[zh]);
      await weekly.getByRole('button',{name:'下一題',exact:true}).click();
    }
    assert.doesNotMatch(await weekly.locator('.bana-weekly-paper').innerText(),new RegExp((amount-1)+'／'+amount));
    await weekly.getByRole('button',{name:'交卷看成績',exact:true}).click();
    assert.match(await weekly.locator('.bana-weekly-paper').innerText(),new RegExp((amount-1)+'／'+amount));
    const stored=(await records()).find(r=>r.kind===kind);
    assert.notEqual(stored.submitted,0);assert.equal(Object.keys(stored.answers).length,amount);
  }
  assert.equal((await records()).length,2);
  assert.deepEqual(bad,[]);
  await weekly.close();
  let server={};
  async function cloudPage(){
    const p=await b.newPage({viewport:{width:390,height:820}});
    await p.clock.setFixedTime(new Date(sampleDay));
    await p.exposeFunction('readWeeklyFixture',uid=>server[uid]||{});
    await p.exposeFunction('writeWeeklyFixture',(uid,saved)=>server[uid]=saved);
    await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.evaluate(()=>{
      window.testWeeklyOwner='learner-one';
      window.banaWeeklyDictationCloud={
        uid:()=>window.testWeeklyOwner,
        run:async(uid,active,merge)=>{
          if(!active())throw Error('auth');
          const before=await window.readWeeklyFixture(uid);
          return await window.writeWeeklyFixture(uid,merge(before));
        }
      };
      const view=document.createElement('div');view.id='weeklyCloudTest';document.body.replaceChildren(view);
      const day=Math.floor(Date.now()/86400000);
      const rows=Array.from({length:110},(_,i)=>({ko:'연습'+i,zh:'練習 '+i,day:day-Math.floor(i/30)}));
      window.banaWeeklyDictation.open('topik',view,()=>rows,()=>{});
    });
    return p;
  }
  const phone=await cloudPage();
  await phone.getByRole('button',{name:'開始這回 100 字',exact:true}).click();
  await phone.locator('#banaWeeklyWordAnswer').fill('테스트');
  await phone.getByRole('button',{name:'下一題',exact:true}).click();
  for(let i=0;i<75&&!Object.values(server['learner-one']||{})[0]?.answers[0];i++)
    await new Promise(r=>setTimeout(r,100));
  assert.equal(Object.values(server['learner-one']||{})[0]?.answers[0]?.value,'테스트');
  const desktop=await cloudPage();
  await desktop.getByText('第 2／100 題 · 交卷後才顯示正解',{exact:true}).waitFor({timeout:6000});
  await desktop.evaluate(()=>{window.testWeeklyOwner='other-account';window.dispatchEvent(new Event('bana-topik-cloud-auth'));});
  assert.equal(await desktop.getByRole('button',{name:'開始這回 100 字',exact:true}).isVisible(),true);
  await desktop.close();await phone.close();
  console.log('Daily vocabulary covers and group resume; TOPIK ten-word daily scope; separate Sunday daily 150-word and TOPIK 100-word tests; no answers shown early; same-account weekly resume and account isolation.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
