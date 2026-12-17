const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const m=JSON.parse(fs.readFileSync('updates/latest.json')), source=fs.readFileSync('index.html','utf8'), entry=fs.readFileSync('desktop.html','utf8');
const markers=['BANA_COURSE_P0_V1','BANA_FOREST_VISUAL_V2_START','BANA_CHINESE_MEANING_DICTATION_V1','BANA_DAILY_CHECK_VISIBLE_KEYBOARD_START','BANA_DAILY_60_REPEAT_WRONG_V1_START','BANA_P1_ORIGINAL_LISTENING_COURSE_V1','setMiniStudy','bana-content-version'];
for(const text of [source,entry])for(const marker of markers)assert(text.includes(marker),marker);
assert(entry.length<5*1024*1024);
const types={'.html':'text/html;charset=utf-8','.js':'application/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{
 const f=path.resolve('.'+new URL(req.url,'http://localhost').pathname);
 if(!f.startsWith(process.cwd()+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
 res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});
 fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',resolve).on('error',reject));
 const browser=await chromium.launch({args:['--no-sandbox']});
 try{
  const l='http://127.0.0.1:'+server.address().port;
  const page=await browser.newPage({viewport:{width:560,height:800},serviceWorkers:'block'});
  await page.route('**/*',r=>r.request().url().startsWith(l+'/')?r.continue():r.abort());
  await page.goto(l+'/desktop.html?desktopOpacity=1&desktopBuild=0.3.6',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof window.banaTopik?.setMiniStudy==='function'&&window.BanaOriginalListeningManifest?.releaseApproved===true,{},{timeout:20000});
  const results=await page.evaluate(async()=>{
   const man=window.BanaOriginalListeningManifest;
   const first=man.questions[0].audio.src;
   const raw=await fetch('bana-original-listening/'+first);
   const asset=await raw.arrayBuffer();
   return {catalog:man.questions.length,mime:raw.headers.get('content-type'),bytes:asset.byteLength,footer:!!document.getElementById('bana-content-version')};
  });
  assert.equal(results.catalog,510);assert.equal(results.mime,'audio/mpeg');assert(results.bytes>1000&&results.footer);
  assert.equal(await page.evaluate(()=>window.banaTopik.setMiniStudy(true)),true);
  await page.setViewportSize({width:460,height:700});
  await page.waitForFunction(()=>document.documentElement.classList.contains('bana-mini-study')||document.body.classList.contains('bana-mini-study'));
  await page.evaluate(()=>window.banaTopik.setMiniStudy(false));
  await page.waitForFunction(()=>!document.documentElement.classList.contains('bana-mini-study')&&!document.body.classList.contains('bana-mini-study'));
  assert.equal(await page.evaluate(()=>!!window.banaCourseP1),true);
  console.log('Windows web entry + mini/complete switching + listening asset:',m.versionCode,results);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
