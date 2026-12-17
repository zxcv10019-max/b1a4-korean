const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright');
const start='http://127.0.0.1:8897/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});
 try{
 for(const [name,width,height] of [['index.html',360,680],['desktop.html',1160,850]]){
  const p=await b.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500});
  await p.route('**/*',r=>{
    const u=r.request().url();
    if(u===start+name){
      const file=fs.readFileSync(name,'utf8').replace('window.banaCourseP1=Object.freeze({render,','window.forestFixtureForTest=()=>{const m=courseReady(model());dialogues.push({id:"__fixture_dialogue",title:"測試當課對話",lines:[{role:"A",kr:"안녕하세요",zh:"你好"}],patterns:[]});m.e.lesson.dialogs=[{id:"__fixture_dialogue"}];m.e.tw.passed=22;m.e.localDue=120;m.blocked=true;m.coreDone=false;renderPanel(by("banaCourseP1Home"),m);};\nwindow.banaCourseP1=Object.freeze({render,');
      return r.fulfill({body:file,contentType:'text/html;charset=utf-8'});
    }
    return /^(data:|blob:)/.test(u)||u.startsWith(start)?r.continue():r.abort();
  });
  await p.goto(start+name,{waitUntil:'load',timeout:45000});
  const panel=p.locator('#banaCourseP1Home');
  await panel.locator('[data-course-p1-action=activate]').evaluate(el=>el.click());
  await panel.locator('.bfs-scene').waitFor({timeout:10000});
  assert.equal(await p.locator('[name=bana-content-version]').getAttribute('content'),'1163');
  assert.equal(await panel.locator('.bfs-task').count(),6);
  assert.equal(await panel.locator('[data-course-p1-item]:visible').count(),0);
  // Follow the default vocabulary card all the way into the actual existing 30-word view.
  await panel.locator('.bfs-task[data-kind=word]').evaluate(el=>el.click());
  await p.waitForFunction(()=>document.querySelector('#tpBody #tpFoxRows,#tpBody [data-tpfox-group],#tpBody [data-tp="muse17-vocab-start"]'));
  await p.evaluate(()=>{window.banaTopik?.close?.(false);goPage('home');});
  const current=()=>p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
  const before=await current();
  await p.evaluate(()=>window.forestFixtureForTest());
  assert.match(await panel.locator('.bfs-task[data-kind=word]').textContent(),/22\/30/);
  assert.match(await panel.locator('.bfs-utility-rail summary').first().textContent(),/120 字到期/);
  assert.equal(await panel.locator('[data-course-p1-action=topik-word]').isDisabled(),true);
  await panel.locator('.bfs-task[data-kind=word]').evaluate(el=>el.click());
  assert.match(await panel.locator('.bfs-detail-drawer').innerText(),/先完成下面的到期複習或錯題/);
  await panel.locator('.bfs-drawer-close').evaluate(el=>el.click());
  assert.equal(await panel.locator('[data-course-p1-item]:visible').count(),0);
  assert.equal(await current(),before,'read-only fixture and locked card should not touch records');
  const dlg=panel.locator('.bfs-task[data-kind=dialogue]');
  assert.match(await dlg.textContent(),/看當課對話/);
  await dlg.click();
  await p.locator('#dialogueReaderView').waitFor({state:'visible'});
  assert.match(await p.locator('#dialogueReaderView').innerText(),/안녕하세요/);
  assert.equal(await p.locator('.bfs-detail-drawer:visible').count(),0);
  await p.locator('#dialogueReaderView [onclick="closeDialogueReader()"]').click();
  await panel.locator('.bfs-scene').waitFor({state:'visible'});
  console.log(name,'original direct vocabulary route, 22/30 and 120 from fixture, gate reason, no study record changes, direct dialogue and return');
  await p.close();
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
