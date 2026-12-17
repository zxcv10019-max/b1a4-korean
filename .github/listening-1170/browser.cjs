const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base='http://127.0.0.1:8897/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});
 try{
 for(const sub of ['','.listening-test-mobile/']){
  const page=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(8000);
  const assets=base+sub+'bana-original-listening/';
  await page.route(base+'fixture',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:'<main id="panel"></main><script src="'+assets+'player-art.js"></script><script src="'+assets+'player.js"></script>'}));
  // Decode a valid short audio resource, but deliberately suppress the real play/ended events in this fixture.
  const wave=Buffer.alloc(3244);
  wave.write('RIFF');wave.writeUInt32LE(3236,4);wave.write('WAVEfmt ',8);wave.writeUInt32LE(16,16);
  wave.writeUInt16LE(1,20);wave.writeUInt16LE(1,22);wave.writeUInt32LE(16000,24);wave.writeUInt32LE(32000,28);
  wave.writeUInt16LE(2,32);wave.writeUInt16LE(16,34);wave.write('data',36);wave.writeUInt32LE(3200,40);
  await page.route('**/*.mp3',r=>r.fulfill({contentType:'audio/wav',body:wave}));
  await page.goto(base+'fixture');
  await page.evaluate(({assets})=>{
   let clock=0;
   Object.defineProperty(performance,'now',{value:()=>clock,configurable:true});
   window.bump=()=>{clock+=9000;};
   let opened=0;
   HTMLMediaElement.prototype.play=function(){
    const i=++opened;queueMicrotask(()=>{this.dispatchEvent(new Event('playing'));if(i>1)setTimeout(()=>this.dispatchEvent(new Event('ended')),40);});
    return Promise.resolve();
   };
   const qs=Array.from({length:5},(_,i)=>({id:'question-'+i,type:'response',promptKo:'듣고 고르십시오.',options:Array.from({length:4},(_,k)=>({ko:'답 '+k})),answerIndex:2,audio:{src:'audio/sample-'+i+'.mp3',verified:true}}));
   window.view=BanaOriginalListeningView.mount(document.getElementById('panel'),{questions:qs,assets,onSubmit:()=>({ok:true}),beforePlay:async()=>true});
  },{assets});
  const p=page.locator('bana-original-listening');
  assert.equal(await p.locator('.phones').count(),0);
  await p.getByRole('button',{name:'播放本題'}).click();
  await p.getByText('已播放 1 次').waitFor();
  await p.locator('fieldset label').nth(2).click();
  assert.ok(await p.getByRole('button',{name:'下一題'}).isDisabled());
  await page.evaluate(()=>bump());
  await p.getByText('音檔卡住了，可以重播這題；已選的答案保留。').waitFor();
  assert.equal((await page.evaluate(()=>view.getDraft())).answers['question-0'],2);
  await p.getByRole('button',{name:'重播本題'}).click();
  await p.getByRole('button',{name:'下一題'}).click();
  await p.getByText('第 2 / 5 題').waitFor();
  assert.equal((await page.evaluate(()=>view.getDraft())).plays['question-0'],2);
  console.log(sub||'website','stall → recover → advance with answer saved');
  await page.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
