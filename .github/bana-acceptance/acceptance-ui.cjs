const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const output=path.resolve(process.env.STORY_EVIDENCE||'evidence');
const html=path.resolve(process.env.STORY_HTML||'patched/own-preview.html');
const sprite=path.resolve(process.env.STORY_SPRITE||'../BANA-1182-word-card-fit/bana-forest-sprites-v1.png');
const D=['D1','D2','D3','D7'], offsets=[0,1,2,6];
const date0=Date.parse('2026-12-21T01:49:00Z');
const words=['비','우산','버스','약속','늦다','연락하다'];
// Copy-reviewed positive fixture, deliberately independent of the code that creates stories.
const expected={
D1:['오늘은 비가 와서 우산을 가져왔어요.','친구와 약속이 있어서 버스를 탔어요.','길이 막혀서 늦었어요.','그래서 친구에게 연락했어요.'],
D2:['저녁에 동생과 약속이 있었어요.','늦을 것 같아서 동생에게 먼저 연락했어요.','버스에서 내리자 갑자기 비가 왔어요.','저는 우산이 없어서 식당으로 뛰어갔어요.'],
D3:['학교에 가기 전에 비가 왔어요.','저는 우산을 들고 버스를 기다렸어요.','수업에 늦을 것 같아서 선생님께 연락했어요.','수업 후에 선생님과 이야기할 약속이 있었어요.'],
D7:['도서관에서 친구와 만날 약속이 있었어요.','밖에 비가 와서 우산을 들고 나갔어요.','버스가 늦게 와서 약속 시간에 조금 늦었어요.','도서관 앞에 도착한 뒤 친구에게 연락했어요.']
};
const clozeAnswers=['비','우산','버스','약속','늦어요','연락해요'];
fs.mkdirSync(output,{recursive:true});const rows=[];
function report(test,input,expected,actual,pass,evidence=''){
 rows.push({test,input,expected,actual,pass,evidence});
 fs.writeFileSync(path.join(output,'ui-results.json'),JSON.stringify(rows,null,2));
 console.log(pass?'PASS':'FAIL',test,actual,evidence);
}
async function shot(d,w,n){const f=path.join(output,`${w}px-${n}.png`);await d.screenshot({path:f,animations:'disabled'});return path.basename(f);}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/tmp/chromium',args:['--no-sandbox']});
 try{
 for(const w of (process.env.STORY_WIDTHS||'390,1100').split(',').map(Number)){
  const p=await browser.newPage({viewport:{width:w,height:820},hasTouch:w<450,isMobile:w<450,timezoneId:'Asia/Taipei'});
  const errors=[];p.on('pageerror',err=>errors.push(String(err)));
  const origin='http://localhost:3146';
  const src=fs.readFileSync(html,'utf8')
    .replace('function tpGroupDeck(day,index){',`window.__seedTopikStory=()=>{const keys=['얼굴','눈','코','입','비','우산'];muse17Store.wordDays||={};muse17Store.wordDays[muse17Day()]={keys,passed:[],passesByMode:{dictation:[],recognition:[]},missed:[],pos:0,quiz:false,topikSyncRowsV1:keys.map(k=>[k,'測試意思'])};};\nfunction tpGroupDeck(day,index){`)
    .replace('const accountGate=Boolean(auth.uid||!auth.resolved);','const accountGate=false; // isolated, guest network disabled');
  assert.ok(src.includes('window.__seedTopikStory='));
  await p.clock.setFixedTime(new Date(date0));
  await p.route('**/*',r=>r.request().url()===origin+'/index.html'?r.fulfill({contentType:'text/html; charset=utf-8',body:src}):r.request().url()===origin+'/bana-forest-sprites-v1.png'?r.fulfill({contentType:'image/png',path:sprite}):r.abort());
  await p.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.BanaIntegratedStories && window.__seedTopikStory);
  const snapshots=await p.evaluate(()=>{
    const all={};for(const d of ['D1','D2','D3','D7'])all[d]=window.BanaStoryDemo.story(d,d==='D2'?all.D1:null,()=>.5);
    const day=Math.floor((Date.now()+8*3600000)/86400000);
    localStorage.setItem('bana_course_p1_plan_v1',JSON.stringify({start:day}));
    window.__seedTopikStory();window.banaTopikCrossReady=()=>true;goBottomTab('forest');window.banaCourseP1.render();
    return {all,words:window.BanaStoryDemo.rows.map(x=>x[0])};
  });
  assert.deepEqual(snapshots.words,words);
  await p.locator('#banaCourseP1Home [data-word-task=daily-word-study]').click();
  await p.locator('[data-bana-story-entry=daily]').waitFor({timeout:10000});
  await p.locator('#banaDailyWordsPage').getByRole('button',{name:'‹ 回備考森林'}).click();
  await p.locator('#banaCourseP1Home [data-word-task=topik-word]').click();
  await p.locator('#tpBody [data-bana-story-entry=topik]').waitFor({timeout:10000});
  report(w+'px Daily/TOPIK 入口','相同網站隔離瀏覽器','兩入口都有故事區','每日單字、TOPIK 單字都找到故事區',true);
  await p.evaluate(()=>{
    let seed=12345;
    Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
    window.banaTopikPlayer.play=(word,el,opts)=>{window.__heard=word;opts.status.textContent='播放完畢，可以再聽一次。';return true;};
    window.BanaIntegratedStories.launchDemo(document.body);
  });
  const dlg=p.locator('#banaStoryFlowDialog');const positions=[];
  await dlg.locator('mark').first().waitFor();
  assert.equal(await dlg.locator('mark').count(),6);
  assert.equal(await dlg.locator('mark button,.bws-zh').count(),0,'no pre-submit translation interaction');
  assert.deepEqual(await dlg.locator('.bws-kr').allTextContents(),expected.D1);
  assert.equal(await dlg.locator('.bsf-trail li').count(),7);
  assert.equal(await dlg.locator('.bsf-trail [aria-current=step]').innerText(),'1');
  assert.match(await dlg.locator('.bsf-forest-word-fox').evaluate(x=>getComputedStyle(x).backgroundImage),/bana-forest-sprites-v1\.png/);
  const highlight=await shot(dlg,w,'D1-highlight');
  await dlg.getByRole('button',{name:'取消高亮，開始作答'}).click();
  assert.equal(await dlg.locator('mark,.bws-zh').count(),0);
  await dlg.getByRole('button',{name:'交卷後看中文'}).click();
  assert.equal(await dlg.locator('.bws-zh').count(),0);
  report(w+'px D1 高亮／交卷前保密',words.join('、'),'先 6 高亮、作答時 0、空白交卷不顯中文','6 → 0 標記，空白交卷也沒有翻譯',true,highlight);
  for(let d=0;d<D.length;d++){
    const phase=D[d],story=snapshots.all[phase];
    await dlg.locator('[data-stage=quiz]').waitFor();
    const heading=await dlg.locator('.bws-head').evaluate(e=>{
      const titles=[e.querySelector('h2'),e.querySelector('button')].map(x=>{
        const r=document.createRange();r.selectNodeContents(x);
        return [new Set([...r.getClientRects()].map(y=>Math.round(y.top))).size, x.scrollWidth<=x.clientWidth+2];
      });
      return titles;
    });
    assert.deepEqual(heading,[[1,true],[1,true]],phase+' heading overflow or split');
    const choices=await dlg.locator('.bsf-choice').evaluateAll(rs=>rs.map(r=>{
      const g=getComputedStyle(r),s=getComputedStyle(r.querySelector('span'));
      return {colors:[g.backgroundColor,g.borderColor,g.color,g.outlineStyle,g.fontWeight],align:s.textAlign,flow:g.writingMode,h:r.clientHeight,width:r.getBoundingClientRect().width/r.parentElement.getBoundingClientRect().width,checked:r.querySelector('input').checked};
    }));
    assert.ok(choices.length>0);assert.equal(new Set(choices.map(r=>r.colors.join('|'))).size,1);
    assert.ok(choices.every(q=>!q.checked&&q.align==='left'&&q.flow==='horizontal-tb'&&q.h>=42&&q.width>.85),phase+' option layout');
    assert.equal(await dlg.locator('mark,.bws-zh').count(),0);
    if(phase==='D3'){
      assert.equal(await dlg.locator('.bws-kr').count(),0,'cloze answer passage leaked');
      assert.equal(await dlg.locator('legend').count(),6);
      assert.equal((await dlg.locator('legend').allTextContents()).filter(x=>x.includes('___')).length,6);
      assert.deepEqual(story.questions.map(q=>q.choices[q.answer]),clozeAnswers);
    } else{
      assert.deepEqual(await dlg.locator('.bws-kr').allTextContents(),expected[phase]);
      if(phase==='D2'){
       assert.notEqual(story.scene,snapshots.all.D1.scene);
       assert.notDeepEqual(story.order,snapshots.all.D1.order);
       assert.deepEqual(story.order.slice().sort(),snapshots.all.D1.order.slice().sort());
      }
      if(phase==='D7')assert.equal(story.questions.filter(q=>q.kind==='context').length,6);
    }
    const s=await shot(dlg,w,phase+'-quiz-no-hints');
    for(const [i,q] of story.questions.entries()){
      const row=dlg.locator('fieldset').nth(i);
      const labels=await row.locator('label span').allTextContents();
      const position=labels.indexOf(q.choices[q.answer]);
      assert.ok(position>=0);positions.push(position+1);
      const option=row.locator('label').nth(position),box=await option.boundingBox();
      await option.click({position:{x:box.width-9,y:10}});
      assert.equal(await option.locator('input').isChecked(),true);
    }
    await dlg.getByRole('button',{name:'交卷後看中文'}).click();
    assert.deepEqual(await dlg.locator('.bws-zh:visible').allTextContents(),story.paragraphs.map(x=>x.zh),phase+' correct submission must show translation before recall');
    if(phase==='D1')await shot(dlg,w,'D1-translation-after-submit');
    const start=dlg.getByRole('button',{name:'開始單字練習'});
    if(await start.count())await start.click();
    const mode={};
    for(let i=0;i<18&&!await dlg.getByRole('button',{name:'完成這個階段'}).count();i++){
      const field=dlg.locator('form input');await field.waitFor();
      const kind=await field.getAttribute('aria-label');mode[kind]=(mode[kind]||0)+1;
      let val;
      if(kind.includes('聽發音')){
        assert.equal(await dlg.locator('form button').isDisabled(),true,'listening must be played before answering');
        await dlg.getByRole('button',{name:'播放韓文'}).click();
        val=await p.evaluate(()=>window.__heard);
      }else val=await dlg.locator('.bsf-prompt').textContent();
      const answer=await p.evaluate(v=>{const row=window.BanaStoryDemo.rows.find(r=>r.includes(v));return row[0]===v?row[1]:row[0];},val);
      await field.fill(answer);await dlg.locator('form button').click();
    }
    if(phase==='D2')assert.equal(mode['聽發音，寫中文意思'],4);
    await dlg.getByRole('button',{name:'完成這個階段'}).click();
    const elapsed=await p.evaluate(t=>Math.floor((Date.now()-t)/86400000),date0);
    assert.equal(elapsed,offsets[d]);
    report(w+'px '+phase+' 畫面與流程','固定六字、模擬天數 '+(elapsed+1),'題型正確、標題一行、選項等樣靠左且整列可點、交卷後才顯示翻譯',`${story.title}；${story.questions.length} 題，${Object.entries(mode).map(([k,n])=>k+' '+n).join('、')||'直接完成'}`,true,s);
    if(d<3){
      await p.clock.setFixedTime(new Date(date0+offsets[d+1]*86400000));
      await dlg.getByRole('button',{name:/^示範 第/}).click();
    }
  }
  assert.match(await dlg.innerText(),/示範進度不計入/);
  assert.equal(errors.filter(x=>/Story|bws|banaStory/i.test(x)).length,0,errors.join('\n'));
  assert.ok(new Set(positions).size>=3,positions.join(','));
  report(w+'px 實際正解位置', '固定亂數種子','至少 3 種位置，結果仍會正確評分',positions.join('、'),true);
  await p.close();
 }
 } catch(e){report('UI 驗收中止',html,'每項斷言通過',String(e),false);throw e;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
