const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args:['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport:{width:393,height:852}, isMobile:true, hasTouch:true, deviceScaleFactor:2 });
    const prompts = [];
    await page.addInitScript(native => {
      window.foxAudio = [];
      if (native) {
        localStorage.setItem('bana_app_welcome_v1','1');
        window.BanaAndroid = {
          stopSpeech(){}, readLocalState(){return '{}'}, saveLocalState(){},
          speak(text, rate, id) {
            window.foxAudio.push(text);
            setTimeout(() => window.__banaSpeechDone(id, false), 5);
          }
        };
      } else {
        window.speechSynthesis.getVoices = () => [];
        window.speechSynthesis.speak = utterance => {
          window.foxAudio.push(utterance.text);
          setTimeout(() => utterance.onend?.(), 5);
        };
      }
      localStorage.setItem('b1a4OpenAiKey', 'test-fixture-only');
    }, Boolean(process.env.FOX_NATIVE));
    await page.route(/^https?:/, async route => {
      if (!route.request().url().startsWith('https://api.openai.com/')) return route.abort();
      const sent = route.request().postDataJSON().messages[0].content;
      prompts.push(sent);
      const sentences = Array.from({length:5}, (_,i) => ({kr:'단어를 공부해요 ' + (i+1) + '.',zh:'我在學第 ' + (i+1) + ' 個單字'}));
      const questions = sentences.slice(0,3).map((_,i)=>({sentenceIndex:i,wrong:['我在上班','我在喝水','昨天很冷'],explanation:'공부해요 是學習。'}));
      await route.fulfill({json:{choices:[{message:{content:JSON.stringify({title:'測試故事',sentences,questions})}}]}});
    });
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
    for (const [width, columns] of [[320,2],[393,2],[1280,process.env.FOX_NATIVE ? 2 : 4]]) {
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
    const home = page.locator('#home [onclick="banaStartHomeWords()"]');
    const nav = page.locator('.bottom-nav');
    assert.equal(await nav.locator('[data-tab="progressHub"]').count(), 0);
    assert.match(await nav.locator('[data-tab="flash"]').textContent(), /單字練習本/);
    const originalFox = await home.locator('.bana-learning-icon img').getAttribute('src');
    assert.ok(originalFox);
    assert.equal(await nav.locator('[data-tab="flash"] img').getAttribute('src'), originalFox);
    assert.equal(await page.locator('#foxNotebook img.fox-mascot').getAttribute('src'), originalFox);
    assert.notEqual(await nav.locator('[data-tab="home"] img').getAttribute('src'), originalFox);
    await page.locator('#foxBack').click();
    assert.ok(await bank.getByRole('heading', {name:'測試題庫',exact:true}).isVisible());
    await page.locator('#wlStartBtn').click();
    assert.equal(await nav.locator('[data-tab="flash"]').getAttribute('aria-current'), 'page');
    assert.equal(await page.locator('#flash > .topbar').isVisible(),false);
    await page.locator('#foxChangeBank').click();
    const bankChooser = page.getByRole('dialog',{name:'選擇題庫'});
    assert.ok(await bankChooser.isVisible());
    await bankChooser.getByRole('button',{name:'關閉',exact:true}).click();
    const terms = page.locator('#foxRows button[lang=ko]');
    const meanings = page.locator('#foxRows button[lang=zh-Hant]');
    assert.equal(await terms.count(), 10);
    assert.equal(await terms.first().textContent(), '단어1');
    assert.equal(await terms.last().textContent(), '단어10');
    for (const width of [320,393,1280]) {
      await page.setViewportSize({width,height:852});
      assert.ok(await page.locator('#foxNotebook').evaluate(n => n.scrollWidth <= n.clientWidth + 1));
      assert.equal(await terms.evaluateAll(l => new Set(l.map(n => n.getBoundingClientRect().left)).size),1);
      assert.ok(await meanings.first().evaluate(n=>n.getBoundingClientRect().left > n.closest('li').querySelector('[lang=ko]').getBoundingClientRect().left));
    }
    await page.setViewportSize({width:393,height:852});
    await page.evaluate(() => localStorage.setItem('bana_fox_word_notebook_v1', JSON.stringify({
      '["단어1","測試意思1"]':{weak:true,notes:[{type:'單字筆記',text:'原本筆記要保留'}]}
    })));
    const coverKorean = page.locator('#foxCover');
    const coverChinese = page.locator('#foxCoverChinese');
    const beforeCover = await page.evaluate(() => localStorage.getItem('bana_fox_workbook_v2'));
    await coverChinese.click();
    assert.equal(await terms.count(), 10);
    assert.equal(await meanings.count(), 0);
    assert.equal(await page.locator('#foxChineseLabel').isVisible(), false);
    assert.equal(await page.locator('#foxKoreanLabel').isVisible(), true);
    assert.equal(await coverChinese.textContent(), '顯示中文');
    assert.equal(await coverChinese.getAttribute('aria-pressed'), 'true');
    assert.equal(await coverKorean.getAttribute('aria-pressed'), 'false');
    await page.setViewportSize({width:320,height:852});
    assert.ok(await page.locator('#foxNotebook').evaluate(n => n.scrollWidth <= n.clientWidth + 1));
    assert.ok(await coverKorean.isVisible() && await coverChinese.isVisible());
    await page.setViewportSize({width:393,height:852});
    await coverKorean.click();
    assert.equal(await terms.count(), 0);
    assert.equal(await meanings.count(), 10);
    assert.equal(await coverKorean.textContent(), '顯示韓文');
    assert.equal(await coverChinese.textContent(), '遮住中文');
    await coverChinese.click();
    assert.equal(await terms.count(), 10);
    assert.equal(await meanings.count(), 0);
    await coverChinese.click();
    assert.equal(await terms.count(), 10);
    assert.equal(await meanings.count(), 10);
    assert.equal(await page.evaluate(() => localStorage.getItem('bana_fox_workbook_v2')), beforeCover);
    await coverChinese.click();
    await terms.first().click();
    assert.equal(await page.locator('#foxRows input').count(), 1);
    assert.equal(await page.locator('#foxSheet').count(), 0);
    await page.locator('#foxRows input').fill('고기');
    await page.locator('#foxRows').getByRole('button',{name:'儲存',exact:true}).click();
    assert.equal(await meanings.count(), 0);
    await coverChinese.click();
    await meanings.first().click();
    await page.locator('#foxRows input').fill('肉');
    await page.locator('#foxRows').getByRole('button',{name:'儲存',exact:true}).click();
    assert.equal(await terms.first().textContent(), '고기');
    assert.equal(await meanings.first().textContent(), '肉');
    assert.ok(await page.evaluate(() =>
      folders[current].content.startsWith('고기\t肉\n') &&
      folders[current].cardMeta['단어1'].example &&
      folders[current].cardMeta['고기'].example &&
      JSON.parse(localStorage.getItem('bana_fox_word_notebook_v1'))['["단어1","測試意思1"]'].notes.length === 1));
    await page.waitForFunction(() => document.getElementById('foxStoryStatus').textContent.includes('準備好'));
    assert.ok(prompts.some(p=>p.includes('"term":"고기","definition":"肉"')));
    await nav.locator('[data-tab="home"]').click();
    assert.equal(await home.locator('strong').textContent(), '繼續上次');
    assert.equal(await home.locator('strong').isVisible(), true);
    await home.click();

    if (process.env.FOX_SCREENSHOT) await page.screenshot({path:process.env.FOX_SCREENSHOT, fullPage:true});
    await page.locator('#foxQuiz').click();
    assert.equal(await page.locator('#foxStage').getByText('고기',{exact:true}).count(), 0);
    const spell = page.getByRole('textbox',{name:'聽力默寫答案'});
    const submit = page.locator('#foxStage').getByRole('button',{name:'送出',exact:true});
    await spell.fill('ผิด');
    await submit.click();
    assert.match(await page.locator('.fox-feedback').textContent(), /고기/);
    await page.locator('#foxStage').getByRole('button',{name:'下一步',exact:true}).click();
    await page.locator('#foxStage').getByRole('button',{name:'肉',exact:true}).click();
    await page.locator('#foxBack').click();
    assert.equal(await page.locator('#home').isVisible(), true);
    assert.equal(await home.locator('strong').textContent(), '繼續上次');
    await page.reload();
    await page.waitForFunction(() =>
      document.querySelector('#home [onclick="banaStartHomeWords()"] strong')?.textContent === '繼續上次');
    await home.click();
    assert.match(await page.locator('#foxStage .fox-dim').textContent(), /第 2／10/);
    await page.getByRole('button',{name:'播放韓文',exact:true}).click();
    assert.ok(await page.evaluate(() => window.foxAudio.includes('단어2')));
    for (let i=2; i<=10; i++) {
      await spell.fill('단어'+i);
      await submit.click();
      await page.locator('#foxStage').getByRole('button',{name:'測試意思'+i,exact:true}).click();
    }
    assert.match(await page.locator('#foxStage .fox-dim').textContent(), /第 1／10 字 · 還有 1 步/);
    await spell.fill('고기');
    await submit.click();
    assert.equal(await page.locator('#foxStage h3').textContent(),'10 個單字已背完');
    for (let i=1;i<=3;i++) {
      assert.equal(await page.locator('#foxStage .fox-choices button').count(),4);
      await page.locator('#foxStage').getByRole('button',{name:i===1?'我在上班':'我在學第 '+i+' 個單字',exact:true}).click();
      assert.ok(await page.locator('#foxStage .fox-feedback').textContent().then(x=>x.includes('공부해요')));
      await page.locator('#foxStage').getByRole('button',{name:i===3?'完成這組':'下一句',exact:true}).click();
    }
    assert.equal(await page.locator('#foxStage h3').textContent(),'這組完成');
    await nav.locator('[data-tab="home"]').click();
    assert.equal(await home.locator('strong').textContent(),'今天背 10 個');
    await nav.locator('[data-tab="flash"]').click();
    assert.equal(await terms.first().textContent(),'단어11');
    assert.equal(await terms.last().textContent(),'단어20');
    await nav.locator('[data-tab="profile"]').click();
    await page.getByRole('button',{name:'學習進度',exact:true}).click();
    assert.ok(await page.locator('#progressHub').isVisible());
    console.log('Existing word bank and mobile workbook: route, inline edit, cover, resume, retry, story and progress passed.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
