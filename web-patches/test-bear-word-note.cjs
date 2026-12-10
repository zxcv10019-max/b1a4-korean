const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH||'/tmp/chromium',args:['--no-sandbox']});
  try {
    const page = await browser.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
    if (process.env.BEAR_NATIVE) await page.addInitScript(() => {
      localStorage.setItem('bana_app_welcome_v1','1');
      window.BanaAndroid = {readLocalState:()=> '{}',saveLocalState(){},stopSpeech(){}};
    });
    await page.route(/^https?:/,route=>route.abort());
    await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
    await page.evaluate(()=>{
      folders.push({
        name:'韓國40音',languageFolderId:'bear-visual-test',content:'바나나\t香蕉\n딸기\t草莓',
        wordStoryPlans:[{articles:[
          {targets:[{term:'바나나'}],story:{title:'下午的棒球與香蕉',paragraphs:[{kr:'바나나를 먹어요.',zh:'我吃香蕉。'}]}},
          {targets:[{term:'바나나'}],story:{title:'下午的水果與運動',paragraphs:[{kr:'과일을 좋아해요.',zh:'我喜歡水果。'}]}}
        ]}]
      });
      openWordList(folders.length - 1);
    });
    const card = page.locator('#wlBody .bn-open-word').first();
    await card.click();
    const dialog = page.getByRole('dialog',{name:'바나나',exact:true});
    await dialog.waitFor();
    assert.equal(await dialog.locator('.bn-word-meaning').textContent(),'香蕉');
    const copy = await dialog.locator('.bn-mascot').getAttribute('src');
    assert.ok(copy && (await dialog.locator('.bn-mascot').evaluate(im=>im.complete && im.naturalWidth>0)));
    assert.equal(await dialog.locator('.bn-word-disclosure[open]').count(),0);
    assert.equal(await dialog.locator('.bn-word-story').getByText('2 篇',{exact:true}).isVisible(),true);
    assert.equal(await dialog.getByText('下午的棒球與香蕉',{exact:true}).isVisible(),false);
    for(const width of [320,393,1280]){
      await page.setViewportSize({width,height:852});
      assert.ok(await dialog.evaluate(node => node.getBoundingClientRect().width <= innerWidth && node.scrollWidth<=node.clientWidth+1));
      assert.ok(await dialog.evaluate(node => node.getBoundingClientRect().height < 440));
      assert.ok(await dialog.locator('.bn-word-reading').evaluate(node => getComputedStyle(node,'::before').content==='none'));
      assert.ok(await dialog.getByRole('button',{name:'編輯單字',exact:true}).isVisible());
    }
    await page.setViewportSize({width:393,height:852});
    if(process.env.BEAR_SCREENSHOT)await dialog.screenshot({path:process.env.BEAR_SCREENSHOT});
    await dialog.getByRole('button',{name:'♡ 收藏',exact:true}).click();
    assert.equal(await dialog.getByRole('button',{name:'♥ 已收藏',exact:true}).getAttribute('aria-pressed'),'true');
    await dialog.locator('.bn-word-disclosure').filter({hasText:'熟悉度'}).locator('summary').click();
    assert.ok(await dialog.getByText('答對 0 次 · 答錯 0 次',{exact:true}).isVisible());
    await dialog.locator('.bn-word-story>summary').click();
    await dialog.getByText('下午的棒球與香蕉',{exact:true}).click();
    assert.ok(await dialog.getByText('我吃香蕉。',{exact:true}).isVisible());
    await page.keyboard.press('Escape');
    assert.equal(await dialog.count(),0);
    assert.equal(await card.evaluate(n => document.activeElement===n),true);
    await card.click();
    await page.getByRole('dialog',{name:'바나나',exact:true}).getByRole('button',{name:'編輯單字',exact:true}).click();
    await page.locator('#cardEditorList').waitFor();
    assert.ok(await page.evaluate(()=>folders.at(-1).content==='바나나\t香蕉\n딸기\t草莓'));
    console.log('Bear note verified: compact at 320/393/1280, original bear, word and translation, working favorite, mastery, saved stories, close and edit.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
