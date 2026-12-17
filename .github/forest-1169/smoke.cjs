const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const base='http://127.0.0.1:8897/';
const seed=`window.forestSeedTopik1164=()=>{
 const day=muse17Day(), keys=[...muse17WordPool(day).keys()];
 if(keys.length<150)throw Error('test needs 150 vocabulary keys');
 const today=keys.slice(0,30),old=keys.slice(30,150);
 muse17Store.wordDays={ [day-1]:{keys:old,passesByMode:{recognition:[],dictation:old}},
   [day]:{keys:today,pos:22,passesByMode:{recognition:[],dictation:today.slice(0,22)}} };
 muse17Store.srsReviewDays={};
 muse17Write();
};`;
const fixture=`window.forestSetUp1164=()=>{
 const id="__fixture_conversation";
 dialogues.push({id,title:"測試當課對話",lines:[{role:"A",kr:"안녕하세요",zh:"你好"}],patterns:[]});
 forestSeedTopik1164();
 const old=book;book=()=>{const i=old();return {...i, dialogue:[{id}],lessons:(i?.lessons||[]).map(l=>({...l,dialogueIds:[id]}))};};
 // Isolated fixture: no real account and no live endpoints.
 localStorage.setItem(scopedKey(),JSON.stringify({start:now(),days:{}}));
 render();
};`;

const add=file=>fs.readFileSync(file,'utf8')
  .replace('window.banaCourseP1Topik=Object.freeze({',seed+'\nwindow.banaCourseP1Topik=Object.freeze({')
  .replace('window.banaCourseP1=Object.freeze({render,',fixture+'\nwindow.banaCourseP1=Object.freeze({render,');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});
 try{
  for(const [file,w,h] of [['index.html',390,840],['desktop.html',1100,850],['.forest-test-mobile/index.html',320,700]].filter(([f])=>fs.existsSync(f))){
   const p=await b.newPage({viewport:{width:w,height:h},hasTouch:w<500,isMobile:w<500});
   const html=add(file);
   await p.clock.setFixedTime(new Date('2026-12-17T12:08:00Z'));
   await p.route('**/*',r=>r.request().url()===base+file?r.fulfill({body:html,contentType:'text/html;charset=utf-8'}):r.request().url().startsWith(base)?r.continue():r.abort());
   await p.goto(base+file,{waitUntil:'load',timeout:35000});
   await p.evaluate(()=>{window.showCelebration=()=>{};window.forestSetUp1164();});
   const panel=p.locator('#banaCourseP1Home');
   const homeNav=p.locator('.bottom-nav button[data-tab="home"]');
   await homeNav.click();
   await p.locator('#home.active .bt-practice').waitFor({state:'visible'});
   assert.equal(await p.locator('#home #banaCourseP1Home').count(),0);
   assert.ok(await panel.isHidden());
   const before=await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).filter(([key])=>!key.includes('last_page')).sort()));
   const forestNav=p.locator('.bottom-nav').getByRole('button',{name:'備考森林',exact:true});
   assert.equal(await forestNav.count(),1);
   if(w<500)await forestNav.tap();else await forestNav.click();
   await p.waitForFunction(()=>document.activeElement===document.querySelector('#banaCourseP1Home header h3'));
   assert.equal(await p.locator('#forest.active > #banaCourseP1Home').count(),1);
   assert.ok(await p.locator('#home').isHidden());
   assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).filter(([key])=>!key.includes('last_page')).sort())),before);
   await homeNav.click();
   await p.locator('#home.active .bt-practice').waitFor({state:'visible'});
   assert.equal(await homeNav.getAttribute('aria-current'),'page');
   assert.ok(await panel.isHidden());
   await p.goBack();
   await panel.waitFor({state:'visible'});
   assert.equal(await forestNav.getAttribute('aria-current'),'page');
   assert.equal(await p.locator('#tpMask').count(),0);
   assert.equal(await forestNav.getAttribute('aria-current'),'page');
   assert.equal(await p.locator('.bottom-nav').getByRole('button',{name:'TOPIK',exact:true}).count(),0);
   assert.equal(await p.locator('[name=bana-content-version]').getAttribute('content'),'1169');
   assert.equal(await panel.locator('.bfs-task').count(),6);
   assert.equal(await panel.locator('.bfs-full-mascot').count(),6);
   assert.match(await panel.locator('header').innerText(),/小狐狸的備考森林/);
   assert.match(await panel.locator('.bfs-task[data-kind=word]').innerText(),/22\/30/);
   assert.match(await panel.locator('.bfs-task[data-kind=redo]').innerText(),/120 字到期/);
   assert.equal(await panel.locator('.bfs-week').evaluate(x=>x.open),false);
   const image=await p.evaluate(async()=>{
      const el=document.querySelector('.bfs-full-mascot'), cs=getComputedStyle(el);
      const img=new Image();
      img.src=cs.backgroundImage.slice(5,-2);
      await img.decode();
      return [img.naturalWidth,img.naturalHeight,el.getBoundingClientRect().width,el.getBoundingClientRect().height];
   });
   assert.deepEqual(image.slice(0,2),[1536,1024]);
   assert.ok(image[2]>32&&Math.abs(image[2]-image[3])<1);
   assert.ok(await p.locator('#banaTopikToday').isHidden());
   const record=()=>p.evaluate(()=>JSON.stringify(Object.entries(localStorage).filter(([key])=>!key.includes('last_page')).sort()));
   const prior=await record();
   await panel.locator('.bfs-week > summary').click();
   assert.match(await panel.locator('.bfs-week article').innerText(),/2027-04-11/);
   assert.equal(await panel.locator('.bfw-checks li').count(),4);
   assert.equal(await panel.locator('.bfw-outline li').count(),17);
   assert.equal(await record(),prior,"expanding the week only reads progress");
   await panel.locator('.bfs-task[data-kind=word]').click();
   await p.locator('#tpBody #tpFoxRows,#tpBody [data-tpfox-group],#tpBody [data-tp="muse17-vocab-start"]').first().waitFor({state:'visible',timeout:8000});
   await p.evaluate(()=>window.banaTopik.close(false));
   await panel.getByRole('button',{name:'TOPIK 工具：題庫、模考與紀錄'}).click();
   await p.getByRole('heading',{name:'TOPIK 題庫與紀錄',exact:true}).waitFor({state:'visible'});
   assert.equal(await p.locator('#tpBody .bfs-task:visible,#tpBody #tp17Daily .tp17-task:visible').count(),0);
   assert.equal(await p.locator('#tpStudyOfficial').count(),1);
   assert.equal(await p.locator('#tpStudyRecords').count(),1);
   await p.locator('#tpMask [data-tp=close]').click();
   await p.locator('#banaOfficialReviewHome').evaluate(el=>el.click());
   assert.equal(await p.locator('#tpMask').count(),1);
   assert.equal(await p.locator('#tpOfficialMistakes').evaluate(x=>x.open),true);
   await p.evaluate(()=>window.banaTopik.close(false));
   console.log(file,'home and forest open separate pages; tools and official mistake shortcut work');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
