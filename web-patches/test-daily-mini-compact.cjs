const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||'index.html'),url='http://bana-compact.test/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  for(const width of [320,411]){
   const p=await b.newPage({viewport:{width,height:430}});
   await p.clock.setFixedTime(new Date('2026-12-16T10:40:00+08:00'));
   await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>window.banaTopik.setMiniStudy(true));
   await p.locator('.bana-mini-head').getByRole('button',{name:'每日必背'}).click();
   const mini=p.locator('#tpBody[data-bwp-mini]'),rows=mini.locator('.bwp-list .bwp-word');
   assert.equal(await rows.count(),10);
   const size=await rows.first().boundingBox();
   assert.ok(size.height>=38 && size.height<=40,`expected TOPIK 38px row, got ${size.height}`);
   const start=mini.getByRole('button',{name:/默寫第 1 組/});
   assert.ok((await start.boundingBox()).y<size.y);
   assert.ok((await start.boundingBox()).y<380,JSON.stringify(await start.boundingBox()));
   await mini.getByRole('button',{name:'遮住韓文'}).click();
   assert.equal(await rows.first().locator('strong').count(),0);
   await mini.getByRole('button',{name:'顯示韓文'}).click();
   assert.equal(await rows.first().locator('strong').count(),1);
   await mini.getByRole('button',{name:'看例句'}).click();
   assert.equal(await mini.getAttribute('data-bwp-examples'),'true');
   await mini.getByRole('button',{name:'收起例句'}).click();
   await mini.locator('[data-bwp-bubble-tab]').click();
   assert.equal(await rows.count(),10);
   const bs=await mini.getByRole('button',{name:'開始泡泡默寫'}).boundingBox();
   assert.ok(bs.y<(await rows.first().boundingBox()).y && bs.y<380,JSON.stringify(bs));
   assert.equal(await mini.locator('.bwp-shell').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await mini.getByRole('button',{name:'開始泡泡默寫'}).click();
   await mini.locator('#bwpBubbleAnswer').waitFor();
   assert.ok(!(await mini.locator('.bwp-tabs').isVisible()));
   await mini.getByRole('button',{name:'返回每日必背 30 字'}).click();
   assert.ok(await mini.locator('.bwp-tabs').isVisible());
   await mini.getByRole('button',{name:/默寫第 1 組/}).click();
   await mini.locator('#bwpResponse').waitFor();
   assert.ok(!(await mini.locator('.bwp-tabs').isVisible()));
   assert.ok(!(await mini.locator('.bwp-required').isVisible()));
   await mini.getByRole('button',{name:'先回去看單字'}).click();
   assert.ok(await mini.locator('.bwp-tabs').isVisible());
   await p.close();
  }
 }finally{await b.close();}
 console.log('Daily mini matches 38px TOPIK rows; 320px and 411px keep both dictation buttons above word lists; masking and optional examples remain.');
})().catch(e=>{console.error(e);process.exitCode=1});
