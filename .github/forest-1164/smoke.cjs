const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base='http://127.0.0.1:8897/';
const now=new Date('2026-12-17T11:19:00Z');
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
 localStorage.setItem(scopedKey(),JSON.stringify({start:now()-1,days:{[now()-1]:{}}}));
 render();
};`;
function inject(file){
 const s=fs.readFileSync(file,'utf8');
 return s.replace('window.banaCourseP1Topik=Object.freeze({',seed+'\nwindow.banaCourseP1Topik=Object.freeze({')
  .replace('window.banaCourseP1=Object.freeze({render,',fixture+'\nwindow.banaCourseP1=Object.freeze({render,');
}
const targets={word:'#tpBody #tpFoxRows,#tpBody [data-tpfox-group],#tpBody [data-tp="muse17-vocab-start"]',
 grammar:'#tpBody #tpdgProgress',dialogue:'#dialogueReaderView',listen:'#tpBody bana-original-listening',
 read:'#tpBody .tp-exam-top',redo:'#tpBody .tp-space-word'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});
 try{
  for(const [file,width,height] of [['index.html',360,760],['desktop.html',1150,850],['.forest-test-mobile/index.html',360,760]].filter(([f])=>fs.existsSync(f))){
    const body=inject(file);
    for(const [key,selector] of Object.entries(targets)){
      const p=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500});
      await p.clock.setFixedTime(now);
      await p.route('**/*',r=>{
        const u=r.request().url(),path=u.slice(base.length);
        if(u===base+file)return r.fulfill({body,contentType:'text/html;charset=utf-8'});
        if(path.startsWith('.forest-test-mobile/bana-original-listening/')&&u.startsWith(base))return r.fulfill({path:path.slice('.forest-test-mobile/'.length)});
        return /^(data:|blob:)/.test(u)||u.startsWith(base)?r.continue():r.abort();
      });
      try{
        await p.goto(base+file,{waitUntil:'load',timeout:35000});
        await p.evaluate(()=>window.forestSetUp1164());
        const panel=p.locator('#banaCourseP1Home');
        const c=panel.locator('.bfs-task[data-kind="'+key+'"]');
        assert.equal(await panel.locator('.bfs-task').count(),6);
        assert.match(await panel.locator('.bfs-task[data-kind=word]').textContent(),/22\/30/);
        assert.match(await panel.locator('.bfs-task[data-kind=redo]').textContent(),/120 字到期/);
        assert.equal(await panel.locator('[data-course-p1-action=check-in]').isDisabled(),true);
        assert.equal(await panel.locator('[data-course-p1-sprint]').isHidden(),true);
        assert.match(await panel.locator('[data-course-p1-carry]').textContent(),/補昨天/);
        if(width<500)await c.tap({timeout:8000});else await c.click({timeout:8000});
        await p.locator(selector).first().waitFor({state:'visible',timeout:8000});
        assert.equal(await panel.locator('.bfs-detail-drawer:visible').count(),0);
        if(key==='dialogue')assert.match(await p.locator(selector).innerText(),/안녕하세요/);
        if(key==='listen')await p.locator(selector).getByRole('button',{name:'播放本題'}).waitFor({state:'visible',timeout:8000});
        if(key==='redo')assert.match(await p.locator(selector).innerText(),/到期舊字/);
        assert.equal(await panel.locator('[data-course-p1-action=check-in]').isDisabled(),true);
        assert.match(await panel.locator('.bfs-task[data-kind=word]').textContent(),/22\/30/);
        console.log(file,key,'direct route with actual 22/30, 120 due, and carry; check-in still locked');
      } catch(err){
        const detail=await p.evaluate(()=>({body:document.getElementById('tpBody')?.innerText.slice(0,400),issue:document.querySelector('#banaCourseP1Home>[role=status]')?.textContent}));
        console.error(file,key,detail);
        throw err;
      } finally {await p.close();}
    }
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});