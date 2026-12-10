const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
  try {
    const page = await browser.newPage({ viewport: { width:393, height:852 } });
    await page.route(/^https?:/, route => route.abort());
    await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
    await page.evaluate(() => {
      folders.push({
        name:'測試題庫', languageFolderId:'fox-test',
        content:Array.from({length:34}, (_, i) => ['단어' + (i + 1), '測試意思' + (i + 1)].join('\t')).join('\n'),
        cardMeta:{단어1:{example:'단어를 공부해요.', exampleZh:'讀單字。'}}
      });
      openWordList(folders.length - 1);
    });
    const rows = page.locator('#wlBody .bn-compact-word');
    await rows.first().waitFor();
    const bank = page.locator('#wordListOverlay');
    assert.equal(await bank.getByRole('heading', {name:'測試題庫',exact:true}).count(), 1);
    assert.equal(await bank.getByRole('heading', {name:'題庫進度',exact:true}).count(), 1);
    assert.equal(await bank.locator('.bana-bank-language-actions').count(), 0);
    await bank.getByText('通關規則', {exact:true}).click();
    assert.match(await bank.locator('.wl-progress-rules[open]').textContent(), /80%/);
    const search = bank.getByRole('searchbox', {name:'搜尋單字'});
    await search.fill('測試意思34');
    await rows.first().waitFor();
    assert.equal(await bank.locator('#wlBody .bn-compact-word:visible').count(), 1);
    assert.equal(await bank.locator('.wl-progress-rules[open]').count(), 1);
    await search.clear();
    await rows.first().waitFor();
    for (const [width, columns] of [[320,2],[393,2],[1280,4]]) {
      await page.setViewportSize({width,height:852});
      assert.equal(await bank.locator('#wlStudyView').evaluate(element =>
        element.scrollWidth <= element.clientWidth + 1
      ), true);
      assert.equal(await rows.evaluateAll(items =>
        new Set(items.map(item => item.getBoundingClientRect().left)).size
      ), columns);
    }
    await page.setViewportSize({width:393,height:852});
    const geometry = await rows.evaluateAll(items => {
      const first = items[0];
      const term = first.querySelector('.wc-term').getBoundingClientRect();
      const meaning = first.querySelector('.wc-def').getBoundingClientRect();
      return {
        count: items.length,
        columns: new Set(items.map(item => item.getBoundingClientRect().left)).size,
        aligned: Math.abs(term.left - meaning.left) < 1 && term.bottom <= meaning.top + 1,
        rowHeight: first.getBoundingClientRect().height
      };
    });
    assert.equal(geometry.count, 34);
    assert.equal(geometry.columns, 2);
    assert.equal(geometry.aligned, true);
    assert.ok(geometry.rowHeight <= 78);
    const first = rows.first();
    await first.locator('.wf-word-heart').click();
    await page.locator('#bnWordFilters').getByRole('button', { name: '收藏', exact: true }).click();
    assert.equal(await page.locator('#wlBody .bn-compact-word:visible').count(), 1);
    await search.fill('測試意思1');
    await rows.first().waitFor();
    const grammar = page.locator('#grammar');
    await page.evaluate(() => {
      const index = wlCurrentFolder;
      closeWordList();
      banaOpenBankLanguage(index, 'grammar');
    });
    assert.equal(await grammar.getByRole('heading', {name:'測試題庫 · 文法',exact:true}).isVisible(), true);
    await grammar.getByRole('button', {name:'← 返回單字',exact:true}).click();
    await bank.locator('.bn-compact-word:visible').first().waitFor();
    assert.equal(await search.inputValue(), '測試意思1');
    assert.equal(await bank.getByRole('button', {name:'收藏',exact:true}).getAttribute('aria-pressed'), 'true');
    assert.equal(await bank.locator('.bn-compact-word:visible').count(), 1);
    assert.equal(await bank.locator('#wlTitle').textContent(), '測試題庫');
    await first.locator('.bn-open-word').click();
    assert.equal(await page.locator('#bnWordTitle').textContent(), '단어1');
    assert.match(await page.locator('#bnWordMask .bn-word-examples').textContent(), /讀單字/);
    await page.locator('#bnWordMask').getByRole('button', { name: '關閉', exact: true }).click();
    await page.locator('#wlStartBtn').click();
    assert.equal(await page.locator('#foxNotebook').evaluate(node =>
      getComputedStyle(node).fontFamily === getComputedStyle(document.body).fontFamily
    ), true);
    const words = page.locator('#foxRows .fox-word strong');
    const layout = () => words.evaluateAll(items => new Set(items.map(item => item.getBoundingClientRect().left)).size);
    assert.equal(await words.count(), 10);
    assert.equal(await words.first().textContent(), '단어1');
    assert.equal(await layout(), 1);
    assert.equal(await page.locator('#foxPageSummary').textContent(), '第 1 頁 · 10 個單字');
    assert.equal(await page.locator('#foxProgress span').count(), 3);
    assert.equal(await page.locator('.fox-mascot span').evaluate(async node => {
      const style = getComputedStyle(node);
      const toURL = value => new URL(value.trim().slice(5, -2), document.baseURI).href;
      const mascot = new Image();
      mascot.src = toURL(style.backgroundImage);
      await mascot.decode();
      return mascot.src === toURL(style.getPropertyValue('--bana-friends'));
    }), true);
    await page.locator('#foxCover').click();
    assert.equal(await page.locator('.fox-meaning').first().textContent(), '••••');
    await page.locator('.fox-heart').first().click();
    await words.first().click();
    assert.match(await page.locator('#foxExamples').textContent(), /讀單字/);
    for (const id of ['foxWordNote', 'foxGrammarNote']) {
      await page.locator('#' + id).click();
      await page.locator('#foxText').fill(id);
      await page.getByRole('button', { name:'儲存筆記' }).click();
    }
    await page.locator('#foxClose').click();
    await page.reload();
    await page.evaluate(() => quickStartFlash(folders.findIndex(f => f.languageFolderId === 'fox-test')));
    assert.equal(await page.locator('.fox-heart').first().getAttribute('aria-pressed'), 'true');
    await words.first().click();
    assert.equal(await page.locator('#foxNoteList p').count(), 2);
    await page.locator('#foxClose').click();
    await page.setViewportSize({ width:1280, height:900 });
    assert.equal(await layout(), 2);
    await page.evaluate(() => { shuffle = items => items.slice().reverse(); });
    await page.locator('#foxShuffle').click();
    assert.equal(await words.first().textContent(), '단어34');
    await page.locator('#foxShuffle').click();
    assert.equal(await words.first().textContent(), '단어1');
    await page.locator('#foxNext').click();
    assert.equal(await words.first().textContent(), '단어11');
    assert.equal(await page.locator('#foxProgress .is-reached').count(), 2);
    await page.locator('#foxGroup').selectOption('1');
    assert.equal(await words.count(), 4);
    assert.equal(await page.locator('#foxPageSummary').textContent(), '第 1 頁 · 4 個單字');
    await page.locator('#foxQuiz').click();
    assert.equal(await page.evaluate(() => testCards.length), 8);
    await page.evaluate(() => {
      setTestMode('ko');
      if (testCards.length !== 4 || testCards.some(word => Number(word.term.slice(2)) < 31)) throw Error('Group quiz scope lost');
      goPage('practiceHub');
      goPage('test');
      makeTest();
    });
    assert.equal(await page.evaluate(() => testCards.length), 34);
    await page.evaluate(() => {
      folders.push({name:'另一個題庫',languageFolderId:'fox-test-second',content:'학교\t學校'});
      openWordList(folders.length - 1);
    });
    await rows.first().waitFor();
    assert.equal(await bank.getByRole('heading', {name:'另一個題庫',exact:true}).count(), 1);
    assert.equal(await bank.locator('#wlBody .bn-compact-word:visible').count(), 1);
    await page.evaluate(() => {
      closeWordList();
      for (const key of Object.keys(folderPracticeStats)) delete folderPracticeStats[key];
      folders.push({name:'空白題庫',languageFolderId:'fox-test-empty',content:''});
      folderPracticeStats[folders.length - 1] = {lastStudy:'2026-12-10T09:00:00Z'};
      goPage('home');
    });
    const homeWords = page.locator('#home [onclick="banaStartHomeWords()"]');
    assert.equal(await homeWords.getByText('單字練習', {exact:true}).isVisible(), true);
    await homeWords.click();
    const chooser = page.getByRole('dialog', {name:'選擇題庫'});
    await chooser.locator('input').fill('空白題庫');
    assert.equal(await chooser.locator('.bt-picker-bank').count(), 0);
    await chooser.locator('input').fill('測試題庫');
    await chooser.locator('.bt-picker-bank').filter({hasText:'測試題庫'}).click();
    assert.match(await page.locator('#flash.active #foxBank').textContent(), /測試題庫/);
    await page.evaluate(() => {
      const index = folders.findIndex(f => f.languageFolderId === 'fox-test-second');
      folderPracticeStats[index] = {lastStudy:new Date().toISOString()};
      goPage('home');
    });
    await homeWords.click();
    assert.match(await page.locator('#flash.active #foxBank').textContent(), /另一個題庫/);
    assert.equal(await chooser.count(), 0);
    console.log('Bank page, homepage shortcut and fox notebook pass layout, search, filtering, reload and quiz scope checks.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
