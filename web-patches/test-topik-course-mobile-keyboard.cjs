const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const src=readFileSync(process.argv[2]||'index.html','utf8');
const i=src.lastIndexOf('})();',src.indexOf('</script>',src.indexOf('<script id="bana-topik-script">')));
const html=src.slice(0,i)+'\nwindow.exerciseCourse={open:openStudy,answer:()=>DATA.sets[studyGroup].words[lesson(studyGroup).quizIndex%30][1]};\n'+src.slice(i);
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:389,height:510},isMobile:true,hasTouch:true});const errors=[];
  p.on('pageerror',x=>errors.push(x.message));
  await p.route('**/*',r=>r.request().url()==='https://course.test/'?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
  await p.addInitScript(()=>localStorage.setItem('bana_topik_50day_v1',JSON.stringify({groups:{0:{read:Array.from({length:30},(_,i)=>i),pos:0,passed:[0,1,2],quizIndex:3,attempts:3,feedback:null}}})));
  await p.goto('https://course.test/');
  await p.locator('#banaTopikBottomNav').click();
  await p.evaluate(()=>window.exerciseCourse.open(0));
  const q=p.locator('#tpCourseAnswer'),action=p.locator('#tpCourseTouchRow button');
  await q.waitFor();const before=await p.evaluate(()=>{window.savedAnswerNode=document.activeElement;return document.activeElement.id;});
  assert.equal(before,'tpCourseAnswer');
  await q.fill(await p.evaluate(()=>window.exerciseCourse.answer()));
  const first=await q.boundingBox(),confirm=await action.boundingBox();
  assert.ok(Math.abs(first.y-confirm.y)<3&&confirm.y+confirm.height<=510);
  await action.tap();
  assert.equal(await action.innerText(),'繼續');
  assert.ok(await p.evaluate(()=>window.savedAnswerNode===document.querySelector('#tpCourseAnswer')&&document.activeElement===window.savedAnswerNode&&!window.savedAnswerNode.readOnly));
  assert.match(await p.locator('.tp-course-feedback').innerText(),/答對了/);
  await action.tap();
  assert.equal(await action.innerText(),'送出答案');
  assert.equal(await q.inputValue(),'');
  assert.ok(await p.evaluate(()=>window.savedAnswerNode===document.querySelector('#tpCourseAnswer')&&document.activeElement===window.savedAnswerNode));
  assert.deepEqual(errors,[]);
  console.log('Compact touchscreen row stays above simulated keyboard; input identity and focus unchanged after confirm and continue');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
