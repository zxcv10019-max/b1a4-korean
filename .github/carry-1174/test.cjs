const assert=require('node:assert/strict'), fs=require('node:fs'), {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/workspace/scratch/8ba178a890c5/BANA-Forest-20261211-weekly-grammar/browser/chromium',headless:true,args:['--no-sandbox']});
 for(const file of process.argv.slice(2).length?process.argv.slice(2):['fixed.html','desktop-fixed.html']){
   const page=await browser.newPage({viewport:{width:393,height:760},hasTouch:true,isMobile:true,timezoneId:'Asia/Taipei'});
   await page.clock.setFixedTime(new Date('2026-12-18T03:00:00Z'));
   await page.route('**/*',route=>route.request().url()==='http://localhost:3146/'+file?route.fulfill({contentType:'text/html',body:fs.readFileSync(file,'utf8').replace('  window.banaDailyWords = {', '  window.__fixture={model,load:()=>load(),save,groupWords:(...a)=>groupWords(...a),open};\n  window.banaDailyWords = {')}):route.abort());
   page.on("pageerror", e=>console.error("PAGE", String(e)));
   await page.goto('http://localhost:3146/'+file);
   const seed=await page.evaluate(()=>{
      const d=window.__fixture,[data,old]=d.model(true);
      const ids=old.ids;
      const x={...old,group:0,passed:[ids[0]],started:[true,false,false],missed:[],queues:[d.groupWords(old,0).slice(1),[],[]]};
      data.days['2026-12-17']=x;d.save(data);
      const today=JSON.stringify(d.load().days['2026-12-18']);
      if(!window.banaDailyWords.courseP1Open('2026-12-17'))throw Error('route');
      return {first:ids[1],second:ids[2],today};
   });
   const field=page.locator('#bwpCarryAnswer'), status=page.locator('[data-bwp-carry-dictation] [role=status]');
   await field.waitFor({timeout:5000});
   assert.equal(await page.locator('#bwpTitle').textContent(),'補做 12/17 的每日必背');
   await page.evaluate(()=>window.initialField=document.querySelector('#bwpCarryAnswer'));
   await field.fill('틀린답');
   await field.press('Enter');
   assert.match(await status.textContent(),/參考答案/);
   await field.press('Enter');
   assert.equal(await field.inputValue(),'');
   assert.equal(await page.evaluate(()=>document.activeElement===window.initialField),true);
   await field.fill(seed.second);
   await field.press('Enter');
   assert.equal(await status.textContent(),'');
   assert.equal(await page.evaluate(()=>document.activeElement===window.initialField),true);
   const saved=await page.evaluate(()=>({past:window.__fixture.load().days['2026-12-17'],today:JSON.stringify(window.__fixture.load().days['2026-12-18'])}));
   assert.equal(saved.today,seed.today);
   assert.equal(saved.past.passed.length,2);
   assert(saved.past.passed.includes(seed.second));
   assert(saved.past.missed.includes(seed.first));
   assert.equal(saved.past.queues[0].at(-1),seed.first);
   await page.locator('[data-bwp-meaning-entry=core]').click();
   await page.locator('#bwpChineseMeaningInput').waitFor({timeout:5000});
   assert.equal(await page.locator('#bwpCarryAnswer').count(),0);
   console.log(file,'PASS: 12/17 historical queue, Enter, stable keyboard input, Chinese entry, today unchanged');
   await page.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
