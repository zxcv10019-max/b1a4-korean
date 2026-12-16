const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const html = require('node:fs').readFileSync(process.argv[2] || 'index.html');
const url = 'http://127.0.0.1:49646/index.html';
const instant = Date.parse('2026-12-12T02:00:00Z');
const day = Math.floor((instant + 8 * 3600000) / 86400000);
const plan = 'bana_topik_april_17week_v1';
const words = '오늘 내일 어제 지금 아침 점심 저녁 주말 시간 도착 출근 퇴근 도로 버스 기차 역 출발 도서관 달력 전화 예약 날짜 요일 올해 매일 계절 가을 한국어 공부 연습'.split(' ');
const pairs = words.map((word, i) => [word, '詞義 '+(i+1)]);
const answerFor = new Map(pairs.map(([word,meaning])=>[meaning,word]));

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome', args:['--no-sandbox']});
  async function run(wrongCount, viewport) {
    const page = await browser.newPage(viewport);
    try {
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.clock.setFixedTime(new Date(instant));
      await page.addInitScript(({plan,pairs}) => {
        const bank = 'b1a4_green_study_empty_v3';
        if (!localStorage.getItem(plan)) localStorage.setItem(plan, JSON.stringify({days:{},banks:['id:test-reread']}));
        if (!localStorage.getItem(bank)) localStorage.setItem(bank, JSON.stringify([{name:'測試題庫',languageFolderId:'test-reread',content:pairs.map(row=>row.join('\t')).join('\n')}]));
      }, {plan,pairs});
      await page.route('**/*', route => route.request().url() === url ?
        route.fulfill({body:html,contentType:'text/html; charset=utf-8'}) : route.fulfill({status:404,body:''}));
      await page.goto(url,{waitUntil:'domcontentloaded'});
      const open=()=>page.locator('#banaTopikToday [data-prep-home="prep-words"]').click();
      const button=act=>page.locator('#tpBody [data-tp="muse17-vocab-'+act+'"]');
      const mode=key=>page.locator('#tpBody [data-tp="muse17-vocab-mode"][data-mode="'+key+'"]').click();
      const panel=page.locator('#tp17WeakSummary');
      const reread=page.locator('[data-dictation-reread]');
      const form=page.locator('#tp17DictationForm');
      const getDay=()=>page.evaluate(({plan,day})=>JSON.parse(localStorage.getItem(plan)).wordDays[day],{plan,day});
      const prompt=()=>page.locator('#tpBody .tp17-box h3').textContent();
      const submit=async value=>{
        await form.locator('input').fill(value);
        await form.locator('button[type=submit]').click();
      };
      await open();
      if(wrongCount===6){
        await mode('recognition');
        await button('start').click();
        for(let i=0;i<2;i++){
          const meaning=page.locator('#tpBody [data-chinese-meaning-form]');
          if(await meaning.count()){
            const ko=await meaning.locator('label').textContent();
            await meaning.locator('input').fill(new Map(pairs).get(ko));
            await meaning.locator('[type=submit]').click();
            await meaning.getByRole('button',{name:/下一題/}).click();
          }else{
            const ko=await prompt();
            const option=page.locator('#tpBody [data-tp=muse17-vocab-answer]').getByText(new Map(pairs).get(ko),{exact:true});
            await option.click();await button('next').click();
          }
        }
        await mode('dictation');
      }else await button('start').click();
      const missed=[];
      for(let i=0;i<30;i++){
        const ko=answerFor.get(await prompt());assert.ok(ko,'real shuffled question');
        if(i<wrongCount)missed.push(ko);
        await submit(i<wrongCount?'틀림':ko);
        if(i===wrongCount-1){
          assert.equal(await reread.count(),0,'finish the round before branching');
          assert.equal(await button('next').textContent(),'下一題');
        }
        if(i===29)assert.equal(await button('next').textContent(),wrongCount>5?'先重讀錯字':'看默寫結果');
        await button('next').click();
      }
      const before=await getDay();
      assert.equal(before.passesByMode.dictation.length,30-wrongCount);
      assert.equal(before.passesByMode.recognition.length,wrongCount>5?2:0);
      assert.equal(await panel.locator('li').count(),wrongCount);
      if(wrongCount>5){
        assert.equal(await reread.count(),1);
        const expected=pairs.filter(([ko])=>missed.includes(ko));
        assert.deepEqual(await reread.locator('li').evaluateAll(rows=>rows.map(r=>[r.querySelector('b').textContent,r.querySelector('span').textContent])),expected);
        assert.equal(await reread.locator('h4').evaluate(el=>document.activeElement===el),true);
        assert.equal(await form.count(),0);
        assert.equal(await button('retest').textContent(),'讀完了，重考錯字');
        assert.equal(await reread.evaluate(el=>el.scrollWidth<=el.clientWidth+2),true);
        await mode('recognition');
        assert.equal(await reread.count(),0);
        await mode('dictation');
        assert.equal(await reread.count(),1);
        await page.reload({waitUntil:'domcontentloaded'});await open();
        assert.equal(await reread.count(),1,'still shows the required read-through after reload');
        const after=await getDay();
        assert.deepEqual(after.passesByMode,before.passesByMode);
        assert.deepEqual(after.dictationRetestV1,before.dictationRetestV1);
      }else{
        assert.equal(await reread.count(),0);
        assert.equal(await button('retest').textContent(),'只重考不熟的字');
      }
      await button('retest').click();
      const retry=[];
      for(let i=0;i<wrongCount;i++){
        const ko=answerFor.get(await prompt());assert.ok(ko);retry.push(ko);
        await submit(ko);await button('next').click();
      }
      assert.deepEqual(retry.sort(),missed.sort(),'retest includes only the originally wrong words');
      assert.equal(await reread.count(),0);
      const final=await getDay();
      assert.equal(final.passesByMode.dictation.length,30);
      assert.deepEqual(final.passesByMode.recognition,before.passesByMode.recognition);
      assert.deepEqual(final.missed,before.missed,'wrong-book history remains available');
      assert.deepEqual(errors,[]);
    }finally{ await page.close(); }
  }
  try{
    await Promise.all([
      run(6,{viewport:{width:360,height:788},isMobile:true,hasTouch:true}),
      run(5,{viewport:{width:1150,height:800}}),
    ]);
    console.log('TOPIK: 6 mistakes requires rereading wrong words; 5 uses the old route; persists over reload and mode switching; scores and wrong-book history are preserved.');
  }finally{ await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
