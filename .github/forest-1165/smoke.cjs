const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base='http://127.0.0.1:8897/';
const now=new Date('2026-12-17T11:35:00Z');
const seed=`window.olOldDraft1165=()=>{
 shell();start('read');
 if(!state.attempt)throw Error('old draft could not start');
 state.attempt.answers[state.attempt.ids[0]]=1;persist();
 const draft=JSON.stringify(state.attempt);close(false);return draft;
};window.olReadDraft1165=()=>JSON.stringify(state.attempt);`;
const setup=`window.olFixture1165=(scenario)=>{
 window.olTestUid1165='testowner1165';
 localStorage.setItem('banaSyncOwner',window.olTestUid1165);
 let mockWire=null;let tail=Promise.resolve();
 window.banaCourseP1Cloud={uid:()=>window.olTestUid1165,eligible:()=>true,watch:()=>()=>{},
  run(uid,guard,reduce){
    const work=tail.then(async()=>{
      if(!guard()||uid!==window.olTestUid1165)throw Error('p1-auth');
      await new Promise(r=>setTimeout(r,150));
      if(scenario==='offline')throw Object.assign(Error('test network loss'),{code:'unavailable'});
      if(scenario==='permission')throw Object.assign(Error('test denied'),{code:'permission-denied'});
      const result=reduce(mockWire);
      if(!guard())throw Error('p1-auth');
      mockWire=result;return result;
    });tail=work.catch(()=>{});return work;
  }};
 const d=load();d.start=now()-1;
 if(scenario==='occupied'){
  const today=now(), bank=olEngine(),ids=bank.assign(bank.plan(d.start,today),new Set(),[],[]);
  const t=Date.now();
  d.sync={start:d.start,ol:{[today]:[ids,1,t,['1234567890abcdef1234567890abcdef',t+900000],null,[null,null,null,null,null],[0,0,0,0,0],null,0,0]}};
 }
 localStorage.setItem(scopedKey(),JSON.stringify(d));
 const old=olOldDraft1165();
 render();return old;
};`;
function inject(file){
 return fs.readFileSync(file,'utf8')
  .replace('window.banaCourseP1Topik=Object.freeze({',seed+'\nwindow.banaCourseP1Topik=Object.freeze({')
  .replace('const owner=()=>window.banaDailyMustCloud?.uid?.()||null;','const owner=()=>window.olTestUid1165||window.banaDailyMustCloud?.uid?.()||null;')
  .replace('window.banaCourseP1=Object.freeze({render,',setup+'\nwindow.banaCourseP1=Object.freeze({render,');
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});
 try {
  for(const [file,width] of [['index.html',358],['desktop.html',1100],['.forest-test-mobile/index.html',358]].filter(([f])=>fs.existsSync(f))) {
   const pageHtml=inject(file);
   for(const scenario of (file==='desktop.html'?['ok']:['ok','occupied','offline','permission'])){
    const p=await b.newPage({viewport:{width,height:760},isMobile:width<500,hasTouch:width<500});
    await p.clock.setFixedTime(now);
    await p.route('**/*',r=>{
      const u=r.request().url(),path=u.slice(base.length);
      if(u===base+file)return r.fulfill({body:pageHtml,contentType:'text/html;charset=utf-8'});
      if(u.startsWith(base+'.forest-test-mobile/bana-original-listening/'))return r.fulfill({path:path.slice('.forest-test-mobile/'.length)});
      return /^(data:|blob:)/.test(u)||u.startsWith(base)?r.continue():r.abort();
    });
    try{
      await p.goto(base+file,{waitUntil:'load',timeout:35000});
      const draft=await p.evaluate(s=>olFixture1165(s),scenario);
      const panel=p.locator('#banaCourseP1Home'),card=panel.locator('.bfs-task[data-kind=listen]');
      if(width<500)await card.tap({timeout:8000});else await card.click({timeout:8000});
      if(scenario==='ok'){
        const player=p.locator('#tpBody bana-original-listening');
        await player.getByRole('button',{name:'播放本題'}).waitFor({state:'visible',timeout:8000});
        assert.equal(await p.evaluate(()=>olReadDraft1165()),draft,'the old draft, its selected answer and deadline are unchanged');
        assert.equal(await panel.locator('[data-bana-ol-entry]').isHidden(),true);
        assert.equal(await panel.locator('[data-course-p1-action=check-in]').isDisabled(),true);
      } else{
        const reason={occupied:'另一台裝置',offline:'目前連不上同步',permission:'雲端沒有允許'}[scenario];
        await panel.getByText(reason,{exact:false}).waitFor({state:'visible',timeout:8000});
        assert.equal(await p.locator('#tpBody bana-original-listening').count(),0);
        assert.equal(await p.evaluate(()=>olReadDraft1165()),draft);
      }
      console.log(file,scenario,'visible outcome; existing timed attempt preserved');
    } finally{await p.close();}
   }
  }
 } finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
