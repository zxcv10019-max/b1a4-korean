const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 for(const [pageName,width,height,path] of [['mobile',360,667,'index.html'],['narrow',320,640,'index.html'],['desktop',1200,800,'desktop.html']]){
  const p=await b.newPage({viewport:{width,height},isMobile:pageName!=='desktop',hasTouch:pageName!=='desktop',reducedMotion:'reduce'});
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8895/')?r.continue():r.abort());
  await p.goto('http://127.0.0.1:8895/'+path,{waitUntil:'load',timeout:45000});
  const panel=p.locator('#banaCourseP1Home');
  await panel.locator('[data-course-p1-action=activate]').click({timeout:15000});
  const scene=panel.locator('.bfs-scene');
  await scene.waitFor({timeout:10000});
  assert.equal(await p.locator('[name=bana-content-version]').getAttribute('content'),'1161');
  assert.equal(await scene.locator('.bfs-task').count(),6);
  assert.equal(await scene.locator('.bfs-trail span').count(),6);
  assert.equal(await scene.locator('.bfs-sprints button:disabled').count(),3);
  assert.equal(await scene.locator('.bfs-award').getAttribute('data-earned'),'false');
  assert.equal(await panel.locator('[data-course-p1-item]').count(),6);
  const layout=await scene.evaluate(async s=>{
    await Promise.all([...s.images||s.querySelectorAll('img')].map(img=>img.decode()));
    const rect=s.getBoundingClientRect();
    return {width:rect.width,height:rect.height,overflow:s.scrollWidth>s.clientWidth,
      frame:s.closest('section').clientWidth,clipping:[...s.querySelectorAll('button')].some(b=>b.scrollWidth>b.clientWidth+2||b.getBoundingClientRect().left<rect.left||b.getBoundingClientRect().right>rect.right),button:[...s.querySelectorAll('button')].every(i=>i.offsetHeight>=44),
      text:[...s.querySelectorAll('small')].every(i=>parseFloat(getComputedStyle(i).fontSize)>=14)};
  });
  assert.ok(!layout.overflow&&!layout.clipping&&layout.width>=width-(pageName==='desktop'?110:60)&&layout.height<=height&&layout.button&&layout.text,JSON.stringify(layout));
  const storage=async()=>p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
  const before=await storage();
  await scene.getByRole('button',{name:'森林動畫'}).click();
  assert.equal(await scene.getAttribute('data-motion'),'off');
  await scene.getByRole('button',{name:/^聽力，/}).click();
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.courseP1Item),'listen');
  assert.equal(await storage(),before,'visual controls cannot write records');
  assert.equal(await panel.locator('[data-course-p1-action=listen]').count(),1);
  if(process.env.SCREENSHOT){await p.waitForTimeout(3200);await scene.screenshot({path:pageName+'.png'});}
  console.log(pageName,layout);
  await p.close();
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
