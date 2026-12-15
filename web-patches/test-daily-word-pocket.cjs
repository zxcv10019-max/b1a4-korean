const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {readFileSync} = require('node:fs');
const body = readFileSync(process.argv[2] || 'index.html');
const url = 'http://127.0.0.1:49317/index.html';
const key = 'bana_daily_word_pocket_v1';
const topik = 'bana_topik_april_17week_v1';
const bankKey = 'b1a4_green_study_empty_v3';
const t = Date.parse('2026-12-12T15:58:00Z'), today = '2026-12-12', tomorrow = '2026-12-13';
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome',args:['--no-sandbox']});
  try {
    const p = await browser.newPage({viewport:{width:393,height:823},isMobile:true,hasTouch:true});
    const errors = [];
    p.on('pageerror', error => errors.push(error.message));
    await p.clock.setFixedTime(new Date(t));
    await p.addInitScript(({topik,bankKey}) => {
      if (!localStorage.getItem(topik)) localStorage.setItem(topik, JSON.stringify({banks:[],days:{},wordDays:{}}));
      if (!localStorage.getItem(bankKey)) localStorage.setItem(bankKey, JSON.stringify([
        {name:'大家的韓國語 第九課',content:'늦가을\t深秋',cardMeta:{늦가을:{example:'늦가을이에요.', exampleZh:'是深秋。'}}},
        {name:'TOPIK 生活題庫',content:'산골\t山村'},
        {name:'其他雜記',content:'거문고\t玄琴'},
      ]));
    }, {topik,bankKey});
    await p.route('**/*', r => r.request().url() === url ?
      r.fulfill({body,contentType:'text/html; charset=utf-8'}) : r.fulfill({status:404,body:''}));
    await p.goto(url, {waitUntil:'domcontentloaded'});
    const entry = p.locator('#home [data-bwp-entry=home]');
    const current = p.locator('#banaDailyWordsPage.active');
    const state = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
    const item = async () => (await state()).days[today];
    const currentWord = async () => {
      const day = await item(); return day.queues[day.group][0];
    };
    // Fixed per-page shuffle seed: use the same real Fisher-Yates paths in CI and locally.
    await p.evaluate(()=>{let seed=23;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);});
    const getTopik = () => p.evaluate(k => localStorage.getItem(k), topik);
    const getBanks = () => p.evaluate(k => localStorage.getItem(k), bankKey);
    const original = await getTopik(), banksBefore = await getBanks();
    const back = () => current.getByRole('button',{name:'‹ 返回'}).click();
    const start = () => current.locator('[data-bwp=start]').click();
    const next = () => current.locator('[data-bwp=next]').click();
    const tab = g => current.locator('[data-group="'+g+'"]').click();
    await entry.click();
    assert.equal(await current.locator('.bwp-word').count(), 10);
    const groupTabs=current.locator('.bwp-tabs .bwp-tab');
    assert.equal(await groupTabs.count(),4);
    const rects=await groupTabs.evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
    assert.ok(rects.every((r,i)=>r.top===rects[0].top&&r.width>=44&&(!i||r.left>rects[i-1].left)));
    assert.match(await current.locator('.bwp-head').textContent(), /已背會 0\/40/);
    assert.equal(await current.locator('.bwp-art').evaluate(el => el.naturalWidth > 0), true);
    const initial = await item();
    assert.equal(new Set(initial.ids).size, 30);
    assert.equal(initial.ids[0], '늦가을');
    assert.equal(initial.custom.늦가을[2], '늦가을이에요.');
    await current.getByRole('button',{name:'泡泡 10 字・0/10'}).click();
    const bubble=current.locator('[data-bwp-bubble]');
    assert.equal(await bubble.locator('.bwp-word').count(),10);
    await bubble.getByRole('button',{name:'開始泡泡默寫'}).click();
    const startBubble=(await state()).bubbleDays[today];
    assert.equal(new Set(startBubble.ids).size,10);
    assert.ok(startBubble.ids.every(w=>!initial.ids.includes(w)));
    for(let n=0;n<11;n++){
      const row=(await state()).bubbleDays[today];
      await bubble.locator('#bwpBubbleAnswer').fill(n===0?'가나다':row.queue[0]);
      await bubble.getByRole('button',{name:'送出答案'}).click();
      await bubble.getByRole('button',{name:'繼續 ›'}).click();
    }
    assert.match(await bubble.textContent(),/已背會 10\/10/);
    assert.equal(await current.locator('[data-bwp-bubble-tab]').getAttribute('aria-pressed'),'true');
    await tab(0);
    assert.equal(await bubble.count(),0);
    assert.equal(await current.locator('[data-group="0"]').getAttribute('aria-pressed'),'true');
    assert.deepEqual(await item(),initial);
    assert.match(await current.locator('.bwp-head').textContent(), /已背會 10\/40/);
    await start();
    const day = await item();
    assert.notDeepEqual(day.queues[0], day.ids.slice(0, 10));
    const missed = await currentWord();
    const input = current.locator('#bwpResponse');
    await input.fill('가나다');
    await input.dispatchEvent('compositionstart');
    await input.press('Enter');
    assert.equal(await currentWord(), missed);
    await input.dispatchEvent('compositionend');
    await input.press('Enter');
    assert.match(await current.locator('.bwp-result').textContent(), /等一下再考/);
    assert.equal((await item()).queues[0].at(-1), missed);
    await next();
    const pointer = await currentWord();
    await tab(1);
    assert.equal(await current.locator('.bwp-word').count(), 10);
    assert.match(await current.locator('.bwp-intro').textContent(), /第 2 組/);
    await tab(0);
    assert.equal(await currentWord(), pointer);
    await input.fill(pointer.normalize('NFD'));
    await input.press('Enter');
    await next();
    await p.reload({waitUntil:'domcontentloaded'});
    assert.match(await current.locator('.bwp-head').textContent(), /已背會 11\/40/);
    const respond = async () => {
      const word = await currentWord();
      await input.fill(word);
      await current.getByRole('button',{name:'送出答案'}).click();
      await next();
    };
    for(let i=0;i<9;i++) await respond();
    assert.match(await current.locator('.bwp-result').textContent(), /這組 10 個字都背會了/);
    assert.doesNotMatch(await current.locator('.bwp-head').textContent(), /今日完成/);
    for(let group=1;group<3;group++) {
      await current.getByRole('button',{name:'去第 '+(group+1)+' 組 ›'}).click();
      await start();
      for(let j=0;j<10;j++) await respond();
    }
    assert.match(await current.locator('.bwp-result').textContent(), /今天 40 個字都背會了/);
    await back();
    assert.match(await entry.textContent(), /已背會 40\/40.*今日完成/);
    assert.equal(await getTopik(), original);
    assert.equal(await getBanks(), banksBefore);

    await p.clock.setFixedTime(new Date(t + 4 * 60000));
    await p.setViewportSize({width:320,height:686});
    await entry.click();
    assert.match(await current.locator('.bwp-head').textContent(), /已背會 0\/40/);
    const following = (await state()).days[tomorrow];
    assert.equal(following.ids[0], missed);
    assert.equal(new Set(following.ids).size, 30);
    assert.equal(following.ids.filter(x => day.ids.includes(x)).length, 1);
    assert.equal(await current.locator('.bwp-redo').count(), 1);
    await current.locator('[data-bwp-bubble-tab]').click();
    await current.getByRole('button',{name:'開始泡泡默寫'}).click();
    const bubbleTomorrow=(await state()).bubbleDays[tomorrow];
    assert.equal(bubbleTomorrow.ids.length,10);
    assert.ok(bubbleTomorrow.ids.every(word=>!following.ids.includes(word)));
    assert.equal(await current.locator('.bwp-shell').evaluate(e => e.scrollWidth <= e.clientWidth + 1), true);
    await p.goBack({waitUntil:'domcontentloaded'});
    assert.equal(await p.locator('#home.active').count(), 1);
    // Open successive days until the authored cards are exhausted; expand
    // from a matching personal bank without drawing from TOPIK or misc notes.
    let sawLocal = false, sawExample = false;
    for (let days=2;days<9;days++) {
      const future = t + days*86400000 + 4*60000;
      await p.clock.setFixedTime(new Date(future));
      await entry.click();
      const dayKey = new Date(future + 8 * 3600000).toISOString().slice(0,10);
      const row = (await state()).days[dayKey];
      assert.equal(new Set(row.ids).size, 30);
      assert.ok(!row.ids.includes('산골') && !row.ids.includes('거문고'));
      if (row.ids.includes('늦가을')) {
        sawLocal = true;
        sawExample = row.custom.늦가을[2] === '늦가을이에요.';
      }
      await back();
    }
    assert.ok(sawLocal && sawExample);
    await p.locator('#home .bt-text-button').click();
    await p.locator('#practiceHub [data-bwp-entry=practiceHub]').click();
    await back();
    assert.equal(await p.locator('#practiceHub.active').count(), 1);
    await p.locator('.bottom-nav button[data-tab=topik]').click();
    assert.equal(await p.locator('#tpMask').isVisible(), true);
    assert.deepEqual(errors, []);
    console.log('30 distinct words in three groups; exact recall, per-group resume, day rollover, missed retest, private-bank supplement, mobile 393/320, original TOPIK unchanged.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
