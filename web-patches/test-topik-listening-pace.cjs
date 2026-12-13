const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {chromium} = require('playwright');
const content = readFileSync(process.argv[2]||'index.html');
const nativeBoot = process.env.BANA_ANDROID_BOOT ? String(readFileSync(process.env.BANA_ANDROID_BOOT)) : '';
const url = 'http://127.0.0.1:49326/index.html';

(async()=>{
  const b = await chromium.launch({executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',args:['--no-sandbox']});
  const page = await b.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try {
    await page.clock.install({time:new Date('2026-12-13T13:15:00Z')});
    function setup(native){
      const voice={lang:'ko-KR',name:'fixture'};
      let current;
      window.__spoken=[];
      if(native){
        window.BanaAndroid={
          readLocalState:()=>'{}',saveLocalState:()=>{},
          speak:(text,rate,id)=>{current=id;window.__spoken.push({text,rate,lang:'ko-KR'});},
          stopSpeech:()=>{current=null;},
        };
        window.__end=()=>{const id=current;current=null;if(id)window.__banaSpeechDone(id,false);};
        window.__fail=()=>{const id=current;current=null;if(id)window.__banaSpeechDone(id,true);};
        return;
      }
      window.__end=()=>{const u=current; current=null;u?.onend?.({type:'end'});};
      window.__fail=()=>{const u=current; current=null;u?.onerror?.({error:'synthesis-failed'});};
      Object.defineProperty(window,'speechSynthesis',{value:{
        getVoices:()=>[voice], addEventListener:()=>{}, cancel:()=>{current=null},
        speak:u=>{current=u;window.__spoken.push({text:u.text,rate:u.rate,lang:u.lang});}
      }});
      window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
    }
    await page.addInitScript({content:'('+setup.toString()+')('+!!nativeBoot+');\n'+nativeBoot});
    await page.route('**/*',r=>r.request().url()===url?r.fulfill({body:content,contentType:'text/html; charset=utf-8'}):r.fulfill({status:200,body:''}));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.locator('.bottom-nav button[data-tab=topik]').click();
    const official = await page.locator('a[href*="TWSTDY0090.do"][href*="sType=h"]').first().getAttribute('href');
    assert.match(official,/^https:\/\/www\.topik\.go\.kr\//);
    const today = page.locator('#tp17Daily [data-tp="muse17-listen"]');
    await today.click();
    const play = page.locator('#tpBody [data-tp=play]');
    await play.waitFor();
    const queue = ()=>page.evaluate(()=>window.__spoken);
    const finish = ()=>page.evaluate(()=>window.__end());
    assert.deepEqual(await queue(),[]);
    assert.match(await page.locator('#tpTimer').textContent(),/^1[45]:\d\d$/);
    await play.click();
    assert.deepEqual(await queue(),[{text:'토요일에 만날까요?',rate:.72,lang:'ko-KR'}]);
    assert.equal(await play.getAttribute('aria-busy'),'true');
    await finish();
    await page.clock.runFor(350);
    assert.equal((await queue()).length,1,'speaker changes must pause');
    await page.clock.runFor(160);
    assert.deepEqual((await queue())[1],{text:'토요일은 일해요.',rate:.72,lang:'ko-KR'});
    await finish();
    await page.clock.runFor(160);
    assert.equal((await queue()).length,2,'sentence changes must pause');
    await page.clock.runFor(90);
    assert.deepEqual((await queue())[2],{text:'일요일은 괜찮아요.',rate:.72,lang:'ko-KR'});
    await finish();
    assert.equal(await play.getAttribute('aria-busy'),null);
    assert.match(await page.locator('#tpAudioStatus').textContent(),/播放完畢/);
    await play.click();
    assert.equal((await queue())[3].text,'토요일에 만날까요?');
    await finish();
    await page.locator('#tpBody [data-tp=next]').click();
    await page.clock.runFor(1000);
    assert.equal((await queue()).length,4,'next question must cancel a queued reply');
    await play.click();
    await page.evaluate(()=>window.__fail());
    await page.clock.runFor(1000);
    assert.equal((await queue()).length,5,'an error must not continue queued audio');
    assert.match(await page.locator('#tpAudioStatus').textContent(),/沒有播出/);
    await page.locator('#tpBody [data-tp=home]').click();
    assert.equal(await page.locator('a[href*="TWSTDY0090.do"][href*="sType=h"]').first().getAttribute('href'),official);
    // The generic single-word (e.g. vocabulary heart) still reads at the original speed.
    await page.evaluate(()=>window.banaTopikPlayer.play('고기'));
    assert.deepEqual((await queue()).at(-1),{text:'고기',rate:.85,lang:'ko-KR'});
    assert.deepEqual(errors,[]);
    console.log('TOPIK daily listening: .72, sentence/turn gaps, replay, navigation cancellation, error behavior, official link and vocabulary unchanged.');
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
