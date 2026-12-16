const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const html=readFileSync(process.argv[2]||'index.html');
const url='http://127.0.0.1:49638/index.html';
const date=Date.parse('2026-12-12T02:00:00Z');
const day=Math.floor((date+8*3600000)/86400000);
const plan='bana_topik_april_17week_v1';
const pairs=[
 ['가족','家人'],['부모님','父母'],['아버지','父親'],['어머니','母親'],['형','哥哥（男性稱呼）'],['오빠','哥哥（女性稱呼）'],
 ['누나','姊姊（男性稱呼）'],['언니','姊姊（女性稱呼）'],['동생','弟弟、妹妹'],['친구','朋友'],
 ['학생','學生'],['선생님','老師'],['회사원','公司職員'],['학교','學校'],['집','家'],['도서관','圖書館'],
 ['식당','餐廳'],['가게','商店'],['병원','醫院'],['공원','公園'],['우유','牛奶'],['고기','肉'],['사과','蘋果'],
 ['오리','鴨子'],['여우','狐狸'],['나무','樹'],['나라','國家'],['라디오','收音機'],['오이','小黃瓜'],['아이','孩子'],
];
const dict=new Map(pairs.map(([ko,zh])=>[zh,ko])),recogn=new Map(pairs);
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await p.clock.setFixedTime(new Date(date));
    await p.addInitScript(({pairs,plan})=>{
      if(!localStorage.getItem(plan))localStorage.setItem(plan,JSON.stringify({days:{},wordDays:{},banks:['id:test-notebook']}));
      const bank='b1a4_green_study_empty_v3';
      if(!localStorage.getItem(bank))localStorage.setItem(bank,JSON.stringify([{name:'我的單字',languageFolderId:'test-notebook',content:pairs.map(x=>x.join('\t')).join('\n')}]));
    },{pairs,plan});
    await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
    await p.goto(url,{waitUntil:'domcontentloaded'});
    const open=()=>p.locator('#banaTopikToday [data-prep-home="prep-words"]').click();
    const review=()=>p.locator('#tpBody [data-tp=muse17-vocab-list]').click();
    const start=()=>p.locator('#tpBody [data-tp=muse17-vocab-start]').click();
    const next=()=>p.locator('#tpBody [data-tp=muse17-vocab-next]').click();
    const mode=value=>p.locator('#tpBody [data-mode="'+value+'"]').click();
    const prompt=()=>p.locator('#tpBody .tp17-box h3').textContent();
    const state=()=>p.evaluate(({plan,day})=>JSON.parse(localStorage.getItem(plan)).wordDays[day],{plan,day});
    await open();
    assert.deepEqual(await p.locator('#tpFoxRows [lang=ko]').allTextContents(),pairs.slice(0,10).map(x=>x[0]));
    assert.equal((await state()).shuffleStartedV1,undefined,'study does not start a quiz');
    await start();
    const twoWrong=[],dictOrder=[];
    for(let i=0;i<30;i++){
      const value=dict.get(await prompt());assert.ok(value);
      dictOrder.push(value);
      if(i===3||i===13)twoWrong.push(value);
      await p.locator('#tp17DictationInput').fill(twoWrong.includes(value)?'틀림':value);
      await p.locator('#tp17DictationForm button').click();
      await next();
      if(i===5){
        const saved=await prompt();
        await p.reload({waitUntil:'domcontentloaded'});
        await open();
        assert.equal(await prompt(),saved);
      }
    }
    assert.equal(new Set(dictOrder).size,30);
    assert.notDeepEqual(dictOrder,pairs.map(x=>x[0]));
    assert.deepEqual((await state()).dictationRetestV1.wrong,twoWrong);
    await p.locator('#tpBody [data-tp=muse17-vocab-retest]').click();
    const retested=[];
    for(let i=0;i<2;i++){
      const value=dict.get(await prompt());retested.push(value);
      await p.locator('#tp17DictationInput').fill(value);
      await p.locator('#tp17DictationForm button').click();await next();
    }
    assert.deepEqual(retested.sort(),twoWrong.sort());
    await review();await mode('recognition');await start();
    const recogOrder=[];
    const typed=await p.locator('#bana-chinese-meaning-script').count()>0;
    const form=p.locator('#tpBody [data-chinese-meaning-form]');
    for(let i=0;i<30;i++){
      const value=typed?await form.locator('label').innerText():await prompt();assert.ok(recogn.has(value));
      recogOrder.push(value);
      if(typed){
        await form.locator('input').fill(recogn.get(value));
        await form.locator('[type=submit]').click();
        assert.match(await form.getByRole('status').innerText(),/^正確/);
        await form.locator('[type=submit]').click();
      }else{
        await p.getByRole('button',{name:recogn.get(value),exact:true}).click();await next();
      }
    }
    assert.equal(new Set(recogOrder).size,30);
    assert.notDeepEqual(recogOrder,pairs.map(x=>x[0]));
    assert.notDeepEqual(recogOrder,dictOrder);
    assert.equal((await state()).passesByMode.dictation.length,30);
    assert.equal((await state()).passesByMode.recognition.length,30);
    console.log('Both TOPIK quiz modes have different shuffled orders; reload preserves resume; dictation retries only wrong words; preview order stays unchanged.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
