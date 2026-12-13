const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const testUrl='http://127.0.0.1:49315/index.html';
const html=readFileSync(process.argv[2] || 'index.html');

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
      if (route.request().url()===testUrl) return route.fulfill({body:html,contentType:'text/html; charset=utf-8'});
      if (!route.request().url().startsWith('https://api.openai.com/')) return route.abort();
      const sent = route.request().postDataJSON().messages[0].content;
      prompts.push(sent);
      const sentences = Array.from({length:5}, (_,i) => ({kr:'단어를 공부해요 ' + (i+1) + '.',zh:'我在學第 ' + (i+1) + ' 個單字'}));
      const questions = sentences.slice(0,3).map((_,i)=>({sentenceIndex:i,wrong:['我在上班','我在喝水','昨天很冷']}));
      await route.fulfill({json:{choices:[{message:{content:JSON.stringify({title:'測試故事',sentences,questions})}}]}});
    });
    // A regular origin gives reloads consistent localStorage across Chrome runners.
    await page.goto(testUrl);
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
    assert.match(await nav.locator('[data-tab="topik"]').textContent(), /TOPIK/);
    const originalFox = await home.locator('.bana-learning-icon img').getAttribute('src');
    assert.ok(originalFox);
    assert.equal(await nav.locator('[data-tab="topik"] img').getAttribute('src'), originalFox);
    assert.equal(await page.locator('#foxNotebook img.fox-mascot').getAttribute('src'), originalFox);
    assert.notEqual(await nav.locator('[data-tab="home"] img').getAttribute('src'), originalFox);
    await page.locator('#foxBack').click();
    assert.ok(await bank.getByRole('heading', {name:'測試題庫',exact:true}).isVisible());
    await page.locator('#wlStartBtn').click();
    assert.equal(await nav.locator('[data-tab="home"]').getAttribute('aria-current'), 'page');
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
    const hearts = page.locator('#foxRows .fox-heart-play');
    const beforeCover = await page.evaluate(() => localStorage.getItem('bana_fox_workbook_v2'));
    assert.equal(await hearts.count(), 10);
    assert.equal(await hearts.first().getAttribute('aria-label'), '播放韓文：단어1');
    await hearts.first().click();
    assert.ok(await page.evaluate(() => window.foxAudio.includes('단어1')));
    assert.equal(await page.locator('#foxRows input').count(), 0);
    await coverChinese.click();
    assert.equal(await terms.count(), 10);
    assert.equal(await meanings.count(), 0);
    assert.equal(await page.locator('#foxChineseLabel').isVisible(), false);
    assert.equal(await page.locator('#foxKoreanLabel').isVisible(), true);
    assert.equal(await coverChinese.textContent(), '顯示中文');
    assert.equal(await coverChinese.getAttribute('aria-pressed'), 'true');
    assert.equal(await coverKorean.getAttribute('aria-pressed'), 'false');
    assert.equal(await hearts.count(),10);
    await page.setViewportSize({width:320,height:852});
    assert.ok(await page.locator('#foxNotebook').evaluate(n => n.scrollWidth <= n.clientWidth + 1));
    assert.ok(await coverKorean.isVisible() && await coverChinese.isVisible());
    assert.ok(await hearts.first().evaluate(b=>{
      const icon=b.querySelector('svg').getBoundingClientRect(), hit=b.getBoundingClientRect();
      const word=b.previousElementSibling.getBoundingClientRect(), row=b.closest('li').getBoundingClientRect();
      return icon.width===13 && hit.width>=32 && hit.height>=36 && word.right<=hit.left && hit.right<=row.right;
    }));
    await page.setViewportSize({width:393,height:852});
    await coverKorean.click();
    assert.equal(await terms.count(), 0);
    assert.equal(await meanings.count(), 10);
    assert.equal(await hearts.count(),0);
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
    assert.equal(await hearts.first().getAttribute('aria-label'),'播放韓文：고기');
    await hearts.first().click();
    assert.ok(await page.evaluate(() => window.foxAudio.includes('고기')));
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
    assert.ok(prompts.every(p=>!p.includes('explanation')));
    await page.locator('#foxPreview summary').click();
    const previewPairs = page.locator('#foxPreviewLines .fox-story-pair');
    assert.equal(await previewPairs.count(),5);
    assert.deepEqual(await previewPairs.first().locator('p:visible').allTextContents(), ['단어를 공부해요 1.','我在學第 1 個單字']);
    await nav.locator('[data-tab="home"]').click();
    assert.equal(await home.locator('strong').textContent(), '繼續上次');
    assert.equal(await home.locator('strong').isVisible(), true);
    await home.click();

    if (process.env.FOX_SCREENSHOT) await page.screenshot({path:process.env.FOX_SCREENSHOT, fullPage:true});
    await page.locator('#foxQuiz').click();
    assert.equal(await page.locator('#foxRows .fox-heart-play:visible').count(),0);
    const savedQuiz = () => page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem('bana_fox_workbook_v2'));
      return data.sessions[data.last];
    });
    const {round} = await savedQuiz();
    const bankOrder = Array.from({length:10}, (_, i) => i);
    const quizWords = round.filter(({step})=>step==='spell').map(({i})=>i);
    assert.deepEqual([...quizWords].sort((a,b)=>a-b), bankOrder);
    assert.notDeepEqual(quizWords, bankOrder);
    assert.deepEqual(round, quizWords.flatMap(i=>['spell','translate'].map(step=>({i,step}))));
    const term = i => i === 0 ? '고기' : '단어'+(i+1);
    const definition = i => i === 0 ? '肉' : '測試意思'+(i+1);
    const answer = name => page.locator('#foxStage').getByRole('button',{name,exact:true});
    const firstQuizWord = quizWords[0], lastQuizWord = quizWords.at(-1);
    assert.match(await page.locator('#foxStage .fox-dim').textContent(), /第 1／10/);
    assert.equal(await page.locator('#foxStage').getByText(term(firstQuizWord),{exact:true}).count(), 0);
    assert.ok(await page.evaluate(word => window.foxAudio.includes(word), term(firstQuizWord)));
    const spell = page.getByRole('textbox',{name:'聽力默寫答案'});
    const submit = page.locator('#foxStage').getByRole('button',{name:'送出',exact:true});
    await spell.fill('ผิด');
    await submit.click();
    assert.ok((await page.locator('.fox-feedback').textContent()).includes(term(firstQuizWord)));
    await answer('下一步').click();
    await answer(definition(firstQuizWord)).click();
    await page.locator('#foxBack').click();
    assert.equal(await page.locator('#home').isVisible(), true);
    assert.equal(await home.locator('strong').textContent(), '繼續上次');
    await page.reload();
    await page.waitForFunction(() =>
      document.querySelector('#home [onclick="banaStartHomeWords()"] strong')?.textContent === '繼續上次');
    await home.click();
    assert.match(await page.locator('#foxStage .fox-dim').textContent(), /第 2／10/);
    assert.deepEqual((await savedQuiz()).round, round);
    assert.equal((await savedQuiz()).pos, 2);
    await page.getByRole('button',{name:'播放韓文',exact:true}).click();
    assert.ok(await page.evaluate(word => window.foxAudio.includes(word), term(quizWords[1])));
    for (const i of quizWords.slice(1)) {
      await spell.fill(term(i));
      await submit.click();
      if (i === lastQuizWord) {
        await page.locator('#foxStage .fox-choices button').filter({hasNotText:definition(i)}).first().click();
        await answer('下一步').click();
      } else await answer(definition(i)).click();
    }
    assert.deepEqual((await savedQuiz()).round, [{i:lastQuizWord,step:'translate'}, {i:firstQuizWord,step:'spell'}]);
    assert.match(await page.locator('#foxStage .fox-dim').textContent(), /第 1／2 字 · 還有 2 步/);
    await answer(definition(lastQuizWord)).click();
    assert.match(await page.locator('#foxStage .fox-dim').textContent(), /第 2／2 字 · 還有 1 步/);
    await spell.fill(term(firstQuizWord));
    await submit.click();
    assert.ok(await page.locator('#foxStage').getByRole('heading',{name:'10 個單字已背完',exact:true}).isVisible());
    const reading = page.locator('#foxStoryReading');
    assert.equal(await reading.locator('p[lang=ko]').count(), 5);
    assert.ok((await reading.textContent()).includes('단어를 공부해요 5.'));
    assert.equal(await reading.locator('p[lang=zh-Hant]').count(), 5);
    assert.deepEqual(await reading.locator('.fox-story-pair').last().locator('p').allTextContents(), ['단어를 공부해요 5.','我在學第 5 個單字']);
    assert.equal(await page.locator('#foxStage .fox-choices').count(), 0);
    await page.evaluate(() => { window.foxAudio.length = 0; });
    await answer('播放整篇故事').click();
    await page.waitForFunction(() => window.foxAudio.length === 5);
    const readLines = Array.from({length:5}, (_,i) => '단어를 공부해요 '+(i+1)+'.');
    assert.deepEqual(await page.evaluate(() => window.foxAudio), readLines);
    await answer('播放整篇故事').waitFor(); // Returns to idle after the last sentence.
    await answer('開始句意題').click();
    const reread = page.locator('#foxStage details');
    await reread.getByText('回看韓文全文',{exact:true}).click();
    assert.equal(await reread.locator('p[lang=ko]:visible').count(), 5);
    assert.ok(!(await reread.textContent()).includes('我在學第'));
    assert.ok((await savedQuiz()).storyQuizStarted);
    for (let i=1;i<=3;i++) {
      assert.equal(await page.locator('#foxStage .fox-choices button').count(),4);
      await page.locator('#foxStage').getByRole('button',{name:i===1?'我在上班':'我在學第 '+i+' 個單字',exact:true}).click();
      assert.equal(await page.locator('#foxStage').getByRole('status').textContent(), i===1?'不正確':'正確');
      assert.equal(await page.locator('#foxStage .fox-correct').count(), i===1?0:1);
      assert.equal(await page.locator('#foxStage .fox-missed').count(), i===1?1:0);
      await page.locator('#foxStage').getByRole('button',{name:i===3?'完成這組':'下一句',exact:true}).click();
    }
    assert.equal(await page.locator('#foxStage h3').textContent(),'這組完成');
    await page.locator('#foxStage details').getByText('重讀完整故事',{exact:true}).click();
    assert.equal(await page.locator('#foxStage details p:visible').count(), 10);
    assert.ok((await page.locator('#foxStage details').textContent()).includes('我在學第 5 個單字'));
    assert.ok(await answer('播放整篇故事').isVisible());
    const beforeReview = await savedQuiz();
    const misses = page.locator('#foxMistakes');
    const journal = page.locator('#foxMistakeBook');
    assert.equal(await misses.textContent(),'錯題本 3');
    await misses.click();
    assert.ok(await journal.isVisible());
    assert.equal(await page.locator('#foxStage').isVisible(),false);
    for (const label of ['聽力默寫','單字翻譯','故事句意']) {
      assert.equal(await journal.locator('.fox-mistake-row').filter({hasText:label}).count(),1);
    }
    await journal.locator('.fox-mistake-row').filter({hasText:'故事句意'}).getByRole('button',{name:'重做',exact:true}).click();
    await journal.getByRole('button',{name:'我在學第 1 個單字',exact:true}).click();
    assert.equal(await journal.getByRole('status').textContent(),'正確，已移到已複習。');
    await journal.getByRole('button',{name:'回錯題列表',exact:true}).click();
    await journal.getByRole('button',{name:'已複習 1',exact:true}).click();
    assert.equal(await journal.locator('.fox-mistake-row').count(),1);
    await page.locator('#foxBack').click();
    assert.equal(await journal.isVisible(),false);
    assert.deepEqual(await savedQuiz(),beforeReview);
    await nav.locator('[data-tab="home"]').click();
    assert.equal(await home.locator('strong').textContent(),'今天背 10 個');
    await home.click();
    assert.equal(await terms.first().textContent(),'단어11');
    assert.equal(await terms.last().textContent(),'단어20');
    const oldRound = bankOrder.flatMap(i=>['spell','translate'].map(step=>({i,step})));
    await page.evaluate(round => {
      const key = 'bana_fox_workbook_v2', data = JSON.parse(localStorage.getItem(key));
      const old = data.sessions[data.last];
      delete old.shuffledQuiz;
      Object.assign(old,{phase:'quiz',round,pos:4,passed:{0:{translate:true},1:{spell:true,translate:true}},queued:[{i:0,step:'spell'}]});
      localStorage.setItem(key, JSON.stringify(data));
    }, oldRound);
    await page.reload();
    await nav.locator('[data-tab="home"]').click();
    await page.waitForFunction(() => document.querySelector('#home [onclick="banaStartHomeWords()"] strong')?.textContent === '繼續上次');
    await home.click();
    const migrated = await savedQuiz();
    assert.equal(migrated.pos, 4);
    assert.deepEqual(migrated.round.slice(0,6),oldRound.slice(0,6));
    assert.notDeepEqual(migrated.round.slice(6),oldRound.slice(6));
    assert.deepEqual(migrated.passed,{0:{translate:true},1:{spell:true,translate:true}});
    assert.deepEqual(migrated.queued,[{i:0,step:'spell'}]);
    assert.match(await page.locator('#foxStage .fox-dim').textContent(), /第 3／10/);
    await answer('播放韓文').click();
    assert.ok(await page.evaluate(() => window.foxAudio.includes('단어13')));
    assert.equal(await misses.textContent(),'錯題本 2');
    await nav.locator('[data-tab="profile"]').click();
    await page.getByRole('button',{name:'學習進度',exact:true}).click();
    assert.ok(await page.locator('#progressHub').isVisible());
    await page.evaluate(() => {
      const bankId='four-groups-test', key='bana_fox_workbook_v2', data=JSON.parse(localStorage.getItem(key));
      const cards=Array.from({length:88},(_,i)=>['한국'+(i+1),'翻譯'+(i+1)]);
      folders.push({name:'韓國40音',languageFolderId:bankId,content:cards.map(pair=>pair.join('\t')).join('\n')});
      ensureGraduationRecord(folders.length-1).viewed.push(...cards.slice(0,10).map(pair=>pair[0]));
      saveStorage();
      for(let group=0;group<4;group++){
        const id=bankId+':'+group, keys=cards.slice(group*10,group*10+10).map(pair=>JSON.stringify(pair));
        data.sessions[id]={id,bankId,group,keys,phase:'complete',passed:Object.fromEntries(keys.map((_,i)=>[i,{spell:true,translate:true}]))};
      }
      delete data.mistakeBookIntroduced;
      data.sessions['historical-story']={id:'historical-story',bankId,phase:'complete',keys:[],storyAnswers:{0:1},story:{title:'舊故事',sentences:[{kr:'안녕하세요.',zh:'你好。'}],questions:[{sentenceIndex:0,options:['你好。','再見。']}]}};
      localStorage.setItem(key,JSON.stringify(data));
    });
    await page.reload();
    assert.deepEqual(await page.evaluate(() => {
      const i=folders.findIndex(f=>f.languageFolderId==='four-groups-test');
      return [ensureGraduationRecord(i).viewed.length,makeForestFolderCard(folders[i],i).querySelector('.cat-count').textContent];
    }),[10,'40/88']);
    assert.equal(await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('bana_fox_workbook_v2')).mistakes).filter(e=>e.label==='舊故事'&&!e.reviewed).length),1);
    console.log('Workbook passed: practice, pronunciation, shuffled quiz, automatic mistakes by type, review, saved history and 40/88 progress.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
