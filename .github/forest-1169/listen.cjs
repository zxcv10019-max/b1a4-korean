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
 if(scenario==='occupied'||scenario==='raced'||scenario==='exam'){
  const today=now(), bank=olEngine(),ids=bank.assign(bank.plan(d.start,today),new Set(),[],[]);
  const t=Date.now();
  const exam=scenario==='exam';
  d.sync={start:d.start,ol:{[today]:[ids,1,t,['1234567890abcdef1234567890abcdef',t+900000],exam?'exam':'practice',[2,null,null,null,null],[1,0,0,0,0],null,1,exam?1:0]}};
  mockWire=p1Wire.encode(d.sync);
  window.olMockRead1166=()=>p1Wire.decode(mockWire).ol[today];
  window.olMockRace1166=()=>{
    const packet=p1Wire.decode(mockWire), old=packet.ol[today];
    packet.ol[today]=[old[0],old[1]+1,old[2],['abcdef1234567890abcdef1234567890',t+900000],...old.slice(4)];
    mockWire=p1Wire.encode(packet);
  };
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
   for(const scenario of (file==='desktop.html'?['ok','occupied']:['ok','occupied','raced','exam','offline'])){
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
      const forestTab=p.locator('.bottom-nav button[data-tab="forest"]');
      if(width<500)await forestTab.tap();else await forestTab.click();
      const panel=p.locator('#forest.active > #banaCourseP1Home'),card=panel.locator('.bfs-task[data-kind=listen]');
      if(width<500)await card.tap({timeout:8000});else await card.click({timeout:8000});
      if(scenario==='ok'){
        const player=p.locator('#tpBody bana-original-listening');
        await player.getByRole('button',{name:'播放本題'}).waitFor({state:'visible',timeout:8000});
        assert.equal(await p.evaluate(()=>olReadDraft1165()),draft,'the old draft, its selected answer and deadline are unchanged');
        assert.equal(await panel.locator('[data-bana-ol-entry]').isHidden(),true);
        assert.equal(await panel.locator('[data-course-p1-action=check-in]').isDisabled(),true);
      } else if(['occupied','raced','exam'].includes(scenario)){
        const take=panel.getByRole('button',{name:'在這台繼續'});
        await take.waitFor({state:'visible',timeout:8000});
        const before=await p.evaluate(()=>olMockRead1166());
        assert.equal(before[1],1,'opening alone must not steal an active connection');
        if(scenario==='raced'){
          await p.evaluate(()=>olMockRace1166());await take.click();
          await take.waitFor({state:'visible',timeout:8000});
          assert.equal(await p.locator('#tpBody bana-original-listening').count(),0);
          const raced=await p.evaluate(()=>olMockRead1166());
          assert.equal(raced[3][0],'abcdef1234567890abcdef1234567890');
          assert.equal(raced[1],2);
        }
        await take.click();
        const player=p.locator('#tpBody bana-original-listening');
        await player.getByText('第 2 / 5 題').waitFor({state:'visible',timeout:8000});
        const after=await p.evaluate(()=>olMockRead1166());
        assert.equal(after[1],scenario==='raced'?3:2);
        assert.notEqual(after[3][0],before[3][0]);
        assert.notEqual(after[3][0],'abcdef1234567890abcdef1234567890');
        assert.deepEqual(after[0],before[0]);
        assert.equal(after[2],before[2]);
        assert.deepEqual(after.slice(4),before.slice(4),'answers, plays, mode and heard/reserved flags preserved exactly');
        assert.equal(await p.evaluate(()=>olReadDraft1165()),draft);
      } else{
        const reason={offline:'目前連不上同步',permission:'雲端沒有允許'}[scenario];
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
