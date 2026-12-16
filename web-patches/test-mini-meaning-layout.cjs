const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||'index.html'),url='http://bana-meaning-layout.test/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,330],[426,575]]){
   const p=await b.newPage({viewport:{width,height}});
   await p.clock.setFixedTime(new Date('2026-12-16T11:30:00+08:00'));
   await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>window.banaTopik.setMiniStudy(true));
   const head=p.locator('.bana-mini-head'),body=p.locator('#tpBody');
   const assertOnOneScreen=async options=>{
    await options.first().waitFor();
    const rows=await options.evaluateAll(btns=>btns.map(x=>{
      const r=x.getBoundingClientRect(), d=x.closest('.tp-dialog').getBoundingClientRect();
      return {x:r.left,y:r.top,right:r.right,bottom:r.bottom,inView:r.bottom<=Math.min(d.bottom,innerHeight)+1&&r.top>=d.top-1&&r.right<=innerWidth+1};
    }));
    assert.equal(rows.length,4);
    assert.ok(rows.every(x=>x.inView),JSON.stringify(rows));
    assert.equal(rows[0].y,rows[1].y);
    assert.equal(rows[2].y,rows[3].y);
    assert.ok(rows[0].x<rows[1].x && rows[2].y>rows[0].y);
   };
   await body.getByRole('button',{name:'認讀意思',exact:true}).click();
   const topik=body.locator('.tp-options button');
   await assertOnOneScreen(topik);
   await topik.first().click();
   await body.getByRole('button',{name:'下一題'}).click();
   await assertOnOneScreen(topik);
   await body.getByRole('button',{name:'‹ 回單字組別'}).click();
   await head.getByRole('button',{name:'每日必背'}).click();
   const daily=p.locator('#tpBody[data-bwp-mini]');
   await p.evaluate(()=>{
    const k='bana_daily_word_pocket_v1',data=JSON.parse(localStorage.getItem(k));
    const row=data.days['2026-12-16'];row.started=[true,true,true];row.passed=row.ids.slice();row.queues=[[],[],[]];
    localStorage.setItem(k,JSON.stringify(data));
   });
   await p.reload({waitUntil:'domcontentloaded'});
   await p.evaluate(()=>window.banaTopik.setMiniStudy(true));
   await head.getByRole('button',{name:'每日必背'}).click();
   for(let i=0;i<3;i++){
    await daily.locator('[data-group="'+i+'"]').click();
    assert.equal(await daily.locator('.bwp-list .bwp-word').count(),10);
    assert.ok(await daily.getByText('本組默寫 10/10 ✓',{exact:true}).isVisible());
    assert.equal(await daily.locator('#bwpResponse').count(),0);
    const access=daily.locator('.bwp-head [data-bwp-meaning-entry=core]');
    assert.ok(await access.isVisible());
    await access.click();
    await assertOnOneScreen(daily.locator('[data-bwp-meaning] [aria-label="中文意思"] button'));
    await daily.getByRole('button',{name:'‹ 回這組單字'}).click();
   }
   await daily.locator('[data-bwp-bubble-tab]').click();
   await daily.locator('.bwp-head [data-bwp-meaning-entry=bubble]').click();
   await assertOnOneScreen(daily.locator('[data-bwp-meaning] [aria-label="中文意思"] button'));
   await p.close();
  }
 }finally{await b.close();}
 console.log('All four options fit in a two-by-two grid at 320x330 and 426x575. Recognition launches from completed daily groups, Bubble and TOPIK without scrolling.');
})().catch(e=>{console.error(e);process.exitCode=1});
