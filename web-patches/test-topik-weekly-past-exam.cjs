const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  await page.clock.setFixedTime(new Date('2026-12-12T08:00:00+08:00'));
  await page.route(/^https?:/,r=>r.abort());
  await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  const open=async()=>{await page.locator('#banaTopikBottomNav').click();await page.locator('#tpStudyOfficial > summary').click();};
  await open();
  const panel=page.locator('#tpWeeklyPast'), s=key=>page.locator('#tpWeeklyPast-'+key), txt=()=>panel.locator('#tpWeeklyPastStatus').innerText();
  await panel.waitFor();
  assert.match(await panel.innerText(),/每週一回 TOPIK I 歷屆真題/);
  assert.match(await panel.innerText(),/第 1 週.*第 35 屆/);
  const official=(name)=>panel.getByRole('link',{name}).getAttribute('href');
  assert.equal(await official('開啟官方閱讀 ↗'),'https://www.topik.go.kr/TWSTDY/TWSTDY0090.do?sGrade=1&sNo=35&sType=r');
  assert.equal(await official('開啟官方聽力 ↗'),'https://www.topik.go.kr/TWSTDY/TWSTDY0090.do?sGrade=1&sNo=35&sType=h');
  await panel.getByText('記分數（或貼上官方結果）',{exact:true}).click();
  await s('read').fill('74');
  await panel.getByText('儲存本週分數',{exact:true}).click();
  assert.match(await txt(),/閱讀已完成，聽力待補/);
  assert.doesNotMatch(await txt(),/200/);
  await page.reload();
  await open();
  assert.match(await txt(),/聽力待補/);
  await panel.getByText('記分數（或貼上官方結果）',{exact:true}).click();
  assert.equal(await s('read').inputValue(),'74');
  await s('listen-paste').fill('총 문제 수 : 40\n푼 문제 수 : 40\n총 점수 : 70 점');
  await panel.getByText('儲存本週分數',{exact:true}).click();
  assert.match(await panel.locator('#tpWeeklyPastNotice').innerText(),/找不到有效的官方分數/);
  assert.match(await txt(),/聽力待補/);
  await s('listen-paste').fill('총 문제 수 : 30\n푼 문제 수 : 30\n총 점수 : 70 점');
  await panel.getByText('儲存本週分數',{exact:true}).click();
  assert.match(await txt(),/本週已完成.*144 \/ 200.*達 TOPIK I 2 級門檻/);
  // Catalog links must remain available after weekly score/edition lock.
  const catalog=panel.locator('#tpPastCatalog');
  await panel.getByText('切換本週試卷',{exact:true}).click();
  assert.equal(await panel.locator('#tpWeeklyPastEdition').isDisabled(),true);
  await panel.getByText('全部已驗證歷屆題（12 屆）',{exact:true}).click();
  const editions=[102,96,91,83,64,60,52,47,41,37,36,35];
  assert.deepEqual(await catalog.locator('[data-edition]').evaluateAll(rows=>rows.map(row=>Number(row.dataset.edition))),editions);
  for(const edition of editions){
    for(const [section,label] of [['r','閱讀'],['h','聽力']]){
      const link=catalog.getByRole('link',{name:'第 '+edition+' 屆'+label+' ↗',exact:true});
      assert.equal(await link.getAttribute('href'),'https://www.topik.go.kr/TWSTDY/TWSTDY0090.do?sGrade=1&sNo='+edition+'&sType='+section);
      assert.equal(await link.getAttribute('target'),'_blank');
    }
  }
  assert.match(await catalog.innerText(),/自行對答案，不會自動評分/);
  assert.equal(await catalog.getByRole('link',{name:/學習資料室/}).getAttribute('href'),'https://www.topik.go.kr/TWSTDY/TWSTDY0100.do');
  // Actually activate a different edition from the locked week. Stub third-party
  // response and assert the new tab navigates without changing local records.
  const prior=await page.evaluate(()=>localStorage.getItem('bana_topik_weekly_past_v1'));
  const catalogURL='https://www.topik.go.kr/TWSTDY/TWSTDY0090.do?sGrade=1&sNo=102&sType=r';
  await page.context().route(catalogURL,route=>route.fulfill({status:200,contentType:'text/plain',body:'Official exam link test stub'}));
  const [officialTab]=await Promise.all([page.waitForEvent('popup'),catalog.getByRole('link',{name:'第 102 屆閱讀 ↗',exact:true}).click()]);
  await officialTab.waitForLoadState();
  assert.equal(officialTab.url(),catalogURL);
  await officialTab.close();
  assert.equal(await page.evaluate(()=>localStorage.getItem('bana_topik_weekly_past_v1')),prior);
  assert.match(await txt(),/144 \/ 200/);
  await page.locator('#tpStudySchedule > summary').click();
  const week=page.locator('#tp17Week');
  await week.selectOption('2');
  assert.match(await panel.innerText(),/第 2 週.*第 36 屆/);
  assert.match(await txt(),/尚未記分/);
  await panel.getByText('切換本週試卷',{exact:true}).click();
  await panel.locator('#tpWeeklyPastEdition').selectOption('35');
  await panel.getByText('選這一屆',{exact:true}).click();
  assert.match(await panel.innerText(),/重做／複習/);
  assert.match(await panel.innerText(),/這份也排在第 1 週/);
  assert.match(await txt(),/尚未記分/);
  await panel.getByText('過往每週成績',{exact:true}).click();
  assert.match(await panel.locator('#tpWeeklyPastHistory').innerText(),/第 1 週.*144 \/ 200/);
  await week.selectOption('17');
  assert.match(await panel.innerText(),/本週為重練，不算新試卷/);
  await week.selectOption('1');
  assert.match(await txt(),/144 \/ 200/);
  const mobile=await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+2);
  assert.equal(mobile,true);
  console.log('Weekly TOPIK official paper: app launch, separate official section links, partial/reload, score import validation, level thresholds, locked weekly editions, independent 12-edition catalog, external popup, repeats and history.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
