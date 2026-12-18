const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const base='http://127.0.0.1:8897/';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});try{
 for(const [file,width] of [['desktop.html',1120],['index.html',390],['android.html',390]]){
  const p=await b.newPage({viewport:{width,height:840},isMobile:width<500,hasTouch:width<500});
  const raw=fs.readFileSync('stage/'+file,'utf8').replace('// BANA_RETURN_TO_FOREST_1171',`window.verifyForestReturn=()=>{open();muse17Review();};\n// BANA_RETURN_TO_FOREST_1171`);
  await p.route('**/*',r=>r.request().url()===base+file?r.fulfill({contentType:'text/html; charset=utf-8',body:raw}):r.abort());
  await p.goto(base+file,{waitUntil:'load'});
  await p.evaluate(()=>{goBottomTab('home');verifyForestReturn();});
  await p.locator('#tpMask').getByRole('button',{name:'回備考森林'}).click({timeout:8000});
  await p.locator('#forest.active #banaCourseP1Home').waitFor({state:'visible',timeout:8000});
  assert.equal(await p.locator('#tpMask').count(),0);
  assert.equal(await p.locator('#banaTopikBottomNav').getAttribute('aria-current'),'page');
  assert.equal(await p.locator('#home.active').count(),0);
  console.log(file,'clicked the real return button: forest active and overlay closed');
  await p.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
