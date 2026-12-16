const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {chromium}=require('playwright');
const html=readFileSync(process.argv[2]||'index.html');
const entry='http://127.0.0.1:49489/index.html';
const storeKey='bana_topik_official_mistakes_v1',gradeKey='bana_topik_weekly_past_v1';
const synthetic='제83회 TOPIK I 읽기<div id="test_37"><p class="q1">37. 다음을 읽으십시오.</p>'+
  '<a title="보기 1번" href="javascript:select_answer(a37_1)"><span class="answer">1</span> 집</a>'+
  '<a title="보기 2번 오답" href="javascript:select_answer(a37_2)"><span class="answer_no">2</span> 친구</a>'+
  '<a title="보기 3번 정답" href="javascript:select_answer(a37_3)"><span class="answer_ok">3</span> 학교</a>'+
  '<a title="보기 4번" href="javascript:select_answer(a37_4)"><span>4</span> 공원</a></div>'+
  '<div id="test_38"><a title="보기 1번 정답" href="javascript:select_answer(a38_1)">1 가다</a></div>'+
  '<img src="https://fixture.invalid/s-not-fetch" alt="" onerror="window.insecure=1">';
const reading=require('./topik-official-reading-links.json');
const report={options:[{n:2,zh:'朋友'},{n:3,zh:'學校'}],meaning:'請閱讀文字，選符合內容的地方。',why:'這題原文在說學校。',trap:'朋友不是一個地點。',lines:[{ko:'저는 학교에서 공부합니다.',zh:'我在學校讀書。'},{ko:'누가 왔어요?',zh:'不應憑空加入。'}],vocab:[{ko:'학교',zh:'學校',example:'학교에 가요.',exampleZh:'我去學校。'}]};
async function annotationTransport(){
  const uid='fixture-owner',saved={existingBackup:true};
  const env={
    Blob,CompressionStream,DecompressionStream,TextDecoder,Uint8Array,atob,btoa,
    firebaseAuth:{currentUser:{uid}},refs:()=>({}),
    firebaseDb:{runTransaction:fn=>fn({get:async()=>({exists:true,data:()=>({...saved})}),
      set:(_ref,patch,options)=>{assert.equal(options.merge,true);Object.assign(saved,patch);}})},
    topikPracticeField:'legacyPractice',topikTodayField:'legacyToday',
    topikCanPack:()=>true,topikCodec:async stream=>new Uint8Array(await new Response(stream).arrayBuffer()),
    topikEncodedSize:text=>Buffer.byteLength(text),topikStorageCapacityError:()=>false,window:{}
  };
  require('node:vm').runInNewContext(readFileSync(require('node:path').join(__dirname,'topik-official-review-transport.js'),'utf8'),env);
  const cloud=env.window.banaTopikOfficialReviewCloud;
  const annotation={'83:read:38':{prompt:{at:1797178500000,text:'留在帳號內',marks:[]}}};
  await cloud.run(uid,()=>true,old=>old,()=>annotation);
  assert.equal(saved._banaTopikOfficialReviewV1,undefined,'saving annotations alone does not rewrite old notebook');
  const payload=saved._banaTopikOfficialAnnotationsV1;
  assert.ok(typeof payload==='string'&&payload.length>20);
  await cloud.run(uid,()=>true,()=>({sample:true}));
  assert.equal(saved._banaTopikOfficialAnnotationsV1,payload,'older clients write only their field');
  const received=await cloud.run(uid,()=>true,old=>old,old=>old);
  assert.equal(JSON.stringify(received.annotations),JSON.stringify(annotation));
  assert.equal(saved.existingBackup,true);
  await assert.rejects(()=>cloud.run('someone-else',()=>true,old=>old,()=>({})),/auth/);
  assert.equal(saved._banaTopikOfficialAnnotationsV1,payload);
}
(async()=>{
 await annotationTransport();
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  const seen=[],errors=[],external=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-13T08:00:00+08:00'));
  await p.addInitScript(()=>{
   if(!localStorage.getItem('bana_topik_weekly_past_v1'))localStorage.setItem('bana_topik_weekly_past_v1',JSON.stringify({1:{edition:83,read:70,listen:null,saved:1765620000000}}));
   if(!localStorage.getItem('bana_topik_plan_2027_v1'))localStorage.setItem('bana_topik_plan_2027_v1',JSON.stringify({level:1,records:{'1:83':{edition:83,level:1,listen:64,read:0,write:0,total:64,saved:1797100000000}}}));
   localStorage.setItem('b1a4OpenAiKey','fixture-only');
   window.fixtureSpeech=[];
   Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{lang:'ko-KR'}],addEventListener(){},cancel(){},speak(u){window.fixtureSpeech.push(u.text);u.onend?.();}}});
   Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class{constructor(t){this.text=t}}});
  });
  await p.route('**/*',r=>{
   const url=r.request().url();
   if(url===entry)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
   if(url==='https://api.openai.com/v1/chat/completions'){
     seen.push(r.request().postDataJSON());
     return r.fulfill({json:{choices:[{message:{content:JSON.stringify(report)}}]}});
   }
   if(url.includes('fixture.invalid'))external.push(url);
   return r.fulfill({status:200,body:''});
  });
  const start=async()=>{
    await p.getByRole('button',{name:/歷屆試題錯題/}).click();
    assert.equal(await p.locator('#tpOfficialMistakes').evaluate(el=>el.open),true);
  };
  const raw=k=>p.evaluate(k=>localStorage.getItem(k),k);
  const paste=(fixture,text='')=>p.locator('#tpOfficialMissPaste').evaluate((node,[fixture,text])=>{
    const dt=new DataTransfer();if(fixture)dt.setData('text/html',fixture);if(text)dt.setData('text/plain',text);
    node.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:dt}));
  },[fixture,text]);
  await p.goto(entry,{waitUntil:'domcontentloaded'});
  await start();
  const panel=p.locator('#tpOfficialMistakes'),status=panel.locator('#tpOfficialMissStatus');
  const standalone=()=>p.locator('#tp17Daily + #tpStudyStandaloneNotebook #tpOfficialMistakes').count();
  assert.equal(await standalone(),1,'notebook is separate, directly below the daily tasks');
  assert.equal(await p.locator('#tpStudyPocket #tpOfficialMistakes').count(),0,'do not leave a duplicate in the pocket');
  assert.equal(await panel.count(),1);
  assert.equal(await p.locator('#tpStudyStandaloneNotebook + #tpStudyMock + #tpStudyPocket + #tpStudyMore').count(),1,'main groups are in agreed order');
  assert.equal(await p.locator('#tpStudyMock #tpSplitTitle').count(),1,'short practice in the station mock grouping');
  assert.equal(await p.locator('#tpStudyMock #tpForestExamTitle').count(),1,'full mock and reading extension in the same grouping');
  assert.equal(await p.locator('#tpStudyOfficial #tpPastCatalog').count(),1);
  assert.equal(await p.locator('#tpStudyMore #tpTodaySync').count(),1);
  await p.locator('#tpStudyRecords > summary').click();
  await p.getByRole('button',{name:'記本週官方分數',exact:true}).click();
  assert.equal(await p.locator('#tpWeeklyPastScoreForm').isVisible(),true,'records shortcut reveals the original official form');
  await p.locator('#tpStudySchedule > summary').click();
  const existingNotebook=await panel.elementHandle();
  await panel.locator('.tp-official-miss-manual > summary').click();
  await panel.locator('#tpOfficialMissManual').fill('37,2,3');
  const week=p.locator('#tp17Week'),initialWeek=await week.inputValue();
  await week.selectOption(initialWeek==='1'?'2':'1');
  assert.equal(await standalone(),1,'standalone order persists after switching week');
  assert.equal(await panel.evaluate((node,existing)=>node===existing,existingNotebook),true,'move the existing notebook without recreating it');
  assert.equal(await panel.locator('#tpOfficialMissManual').inputValue(),'37,2,3','leave the pending manual entry intact');
  await panel.locator('#tpOfficialMissManual').fill('');
  await week.selectOption(initialWeek);
  assert.equal(await standalone(),1);
  assert.equal(await panel.locator('[data-om-edition]').inputValue(),'83');
  const firstTaken=panel.locator('#tpOfficialTaken');
  assert.deepEqual(await firstTaken.locator('[data-om-action="review-taken"] b').allTextContents(),
    ['第 83 屆 聽力','第 83 屆 閱讀'],'older zero placeholder does not create a newer reading attempt');
  assert.equal(await panel.locator('[data-om-side]').inputValue(),'listen','default opens the most recent taken section');
  const grades=await raw(gradeKey);
  // Verify a scored zero is different from an untested planned paper.
  await p.evaluate(key=>{
    const previous=JSON.parse(localStorage.getItem(key)),second={edition:102,read:0,listen:null,saved:1797000000000};
    localStorage.setItem(key,JSON.stringify({...previous,2:second,3:{edition:52,read:null,listen:null,saved:1797175000000}}));
    window.dispatchEvent(new Event('bana-transcript-evidence'));
  },gradeKey);
  assert.deepEqual(await firstTaken.locator('[data-om-action="review-taken"] b').allTextContents(),
    ['第 83 屆 聽力','第 102 屆 閱讀','第 83 屆 閱讀']);
  assert.match(await firstTaken.getByRole('button',{name:/102 屆 閱讀/}).innerText(),/0／100/);
  await firstTaken.getByRole('button',{name:/102 屆 閱讀/}).click();
  assert.equal(await panel.locator('[data-om-edition]').inputValue(),'102');
  assert.equal(await panel.locator('[data-om-side]').inputValue(),'read');
  assert.match(await firstTaken.innerText(),/匯入逐題結果後才能看到錯題/);
  await p.evaluate(([key,original])=>{
    localStorage.setItem(key,original);
    window.dispatchEvent(new Event('bana-transcript-evidence'));
  },[gradeKey,grades]);
  await firstTaken.getByRole('button',{name:/83 屆 聽力/}).click();
  await panel.locator('[data-om-side]').selectOption('listen');
  assert.match(await panel.locator('.tp-official-miss-source').innerText(),/不用貼音檔/);
  assert.equal(await panel.locator('[data-tptr-shelf="83"] [data-tptr-file]').count(),1);
  assert.equal(await panel.getByRole('link',{name:'下載第 83 屆官方逐字稿 PDF ↗',exact:true}).count(),1);
  await panel.locator('[data-om-edition]').selectOption('35');
  assert.match(await panel.locator('[data-tptr-shelf="35"]').innerText(),/聽力交卷並記分後/);
  assert.equal(await panel.locator('[data-tptr-shelf="35"] [data-tptr-file]').count(),0);
  await panel.locator('[data-om-edition]').selectOption('83');
  await p.getByRole('button',{name:'整理這屆閱讀錯題',exact:true}).click();
  assert.equal(await panel.locator('[data-om-edition]').inputValue(),'83');
  assert.equal(await panel.locator('[data-om-side]').inputValue(),'read');
  assert.equal(await panel.locator('.tp-official-miss-source').getByRole('link',{name:'同屆閱讀原題 PDF ↗',exact:true}).getAttribute('href'),reading[83].url+'#page=2');
  assert.equal(await raw(gradeKey),grades);
  await paste('', '총 문제 수 : 40\n정답 : 29\n오답 : 11\n총 점수 : 70 점');
  assert.match(await status.textContent(),/沒讀到逐題/);
  assert.equal(await raw(storeKey),null,'must not fabricate wrong questions from a total');
  await paste(synthetic);
  assert.match(await status.textContent(),/找到 1 題/);
  assert.match(await panel.locator('[data-om-preview]').textContent(),/第 37 題 ② → ③/);
  assert.equal(await panel.locator('[data-om-side]').inputValue(),'read');
  assert.equal(seen.length,0,'pasting must not make a paid request');
  await panel.getByRole('button',{name:'存進錯題手帳',exact:true}).click();
  assert.deepEqual(Object.keys(JSON.parse(await raw(storeKey))),['83:read:37']);
  assert.equal(await raw(gradeKey),grades);
  assert.deepEqual(external,[],'inert pasted HTML must not request external resources');
  assert.equal(await p.evaluate(()=>window.insecure),undefined);
  const row=panel.locator('[data-om-key="83:read:37"]');
  assert.equal(await row.getByRole('link',{name:'同屆閱讀原題 PDF ↗',exact:true}).getAttribute('href'),reading[83].url+'#page=3');
  assert.equal(await row.getByRole('link',{name:'同屆逐字稿 PDF ↗',exact:true}).count(),0);
  await row.getByRole('button',{name:'產生中文解析與單字',exact:true}).click();
  await row.locator('.tp-official-miss-guide').waitFor();
  assert.match(await row.innerText(),/原文／逐字稿不足/);
  assert.doesNotMatch(await row.locator('.tp-official-miss-guide').innerText(),/朋友不是一個地點/);
  assert.equal(JSON.parse(await raw(storeKey))['83:read:37'].parsed.why,'');
  assert.equal(seen.length,1);
  await row.locator('[data-om-context]').fill('저는 학교에서 공부합니다.');
  await row.getByRole('button',{name:'產生中文解析與單字',exact:true}).click();
  await row.getByText(report.why,{exact:true}).waitFor();
  assert.match(await row.innerText(),/你選的哪裡不合/);
  assert.match(await row.innerText(),/我去學校/);
  assert.match(await row.innerText(),/我在學校讀書/);
  assert.match(await row.locator('.tp-official-option-zh').innerText(),/③\s+학교\s*·\s*學校/);
  assert.doesNotMatch(await row.innerText(),/不應憑空加入/);
  assert.equal(seen.length,2);
  await row.getByRole('button',{name:'播放單字：학교',exact:true}).click();
  assert.deepEqual(await p.evaluate(()=>window.fixtureSpeech),['학교']);
  assert.equal(await raw(gradeKey),grades);
  await p.reload();await start();
  // Selector stays on the stored official week; reveal the exact section again.
  await panel.locator('[data-om-side]').selectOption('read');
  const reopened=panel.locator('[data-om-key="83:read:37"]');
  await reopened.locator(':scope > summary').click();
  assert.equal(await reopened.getByText(report.why,{exact:true}).isVisible(),true);
  await panel.locator('[data-om-edition]').selectOption('35');
  await paste(synthetic);
  assert.match(await status.textContent(),/官網結果是第 83 屆/);
  assert.equal(await panel.locator('[data-om-preview]').count(),0);
  await panel.locator('[data-om-edition]').selectOption('83');
  await panel.locator('.tp-official-miss-manual summary').click();
  await panel.locator('#tpOfficialMissManual').fill('39,1,2');
  await panel.getByRole('button',{name:'預覽手動錯題',exact:true}).click();
  await panel.getByRole('button',{name:'存進錯題手帳',exact:true}).click();
  const second=panel.locator('[data-om-key="83:read:39"]');
  await second.getByRole('button',{name:'產生中文解析與單字',exact:true}).click();
  assert.match(await second.locator('[data-om-item-status]').textContent(),/只有題號和答案/);
  assert.equal(seen.length,2,'a question with no evidence must not request AI');
  await second.getByText('貼回 ChatGPT 的解析',{exact:true}).click();
  await second.locator('[data-om-pasted]').fill(JSON.stringify(report));
  await second.getByRole('button',{name:'儲存這份解析',exact:true}).click();
  assert.equal(await second.getByText(report.why,{exact:true}).isVisible(),true);
  assert.equal(await raw(gradeKey),grades);
  await p.setViewportSize({width:320,height:780});
  assert.equal(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);
  assert.deepEqual(errors,[]);
  const scoreForm=p.locator('#tpPrepScoreForm');
  await scoreForm.evaluate(e=>{for(let parent=e.parentElement;parent;parent=parent.parentElement){if(parent.tagName==='DETAILS')parent.open=true;}});
  const scoreList=p.locator('#tpPrepScores'),planKey='bana_topik_plan_2027_v1';
  await scoreList.getByRole('button',{name:'第 83 屆 閱讀其實未測',exact:true}).click();
  const plan=()=>raw(planKey).then(JSON.parse);
  let legacy=(await plan()).records['1:83'];
  assert.equal(legacy.listen,64);assert.equal(legacy.read,null);assert.equal(legacy.total,null);
  assert.match(await scoreList.innerText(),/聽力 64\/100.*閱讀 未測/);
  assert.doesNotMatch(await scoreList.innerText(),/64\/200/);
  const set=(n,v)=>scoreForm.locator(n).fill(v);
  const submit=()=>scoreForm.getByRole('button',{name:'儲存分數',exact:true}).click();
  await set('#tpPrepEdition','96');await set('#tpPrepSL','80');await submit();
  let p96=(await plan()).records['1:96'];
  assert.equal(p96.listen,80);assert.equal(p96.read,null);assert.equal(p96.total,null);
  await set('#tpPrepEdition','52');await set('#tpPrepSR','68');await submit();
  assert.equal(await p.locator('#tpPastCatalog [data-edition="52"] [data-tptr-open]').count(),0);
  await set('#tpPrepEdition','96');await set('#tpPrepSR','70');await submit();
  p96=(await plan()).records['1:96'];
  assert.equal(p96.listen,80);assert.equal(p96.read,70);assert.equal(p96.total,150);
  await set('#tpPrepEdition','91');await set('#tpPrepSL','0');await submit();
  assert.equal((await plan()).records['1:91'].listen,0,'a zero explicitly entered is a real score, not a blank');
  const merged=await p.evaluate(({legacy,p96})=>{
    const older={edition:83,level:1,listen:64,read:0,write:0,total:64,saved:1797100000000};
    const read={edition:96,level:1,read:70,listen:null,saved:p96.scoreTimes.read,scoreTimes:{read:p96.scoreTimes.read}};
    const listen={edition:96,level:1,listen:80,read:null,saved:p96.scoreTimes.listen,scoreTimes:{listen:p96.scoreTimes.listen}};
    return [window.BanaTopikPracticeMerge.join({records:{'1:83':older}},{records:{'1:83':legacy}}).records['1:83'],
       window.BanaTopikPracticeMerge.join({records:{'1:96':read}},{records:{'1:96':listen}}).records['1:96']];
  },{legacy,p96});
  assert.equal(merged[0].read,null,'other devices must not restore an old mistaken zero');
  assert.equal(merged[1].total,150,'independent per-device scores merge into the same edition');
  const archive=p.locator('#tpPastCatalog');
  for(const edition of Object.keys(reading)){
    const item=archive.locator('[data-edition="'+edition+'"]');
    assert.equal(await item.locator('[data-tptr-open]').count(),[83,91,96].includes(Number(edition))?1:0);
    assert.equal(await item.getByRole('link',{name:/逐字稿/,includeHidden:true}).count(),0);
  }
  for(const [edition,paper] of Object.entries(reading)){
    const expected=paper.url+'#page='+paper.starts[0][1];
    assert.equal(await archive.locator('[data-edition="'+edition+'"]').getByRole('link',{name:'第 '+edition+' 屆閱讀原題 PDF ↗',exact:true,includeHidden:true}).getAttribute('href'),expected);
  }
  assert.equal(await raw(gradeKey),grades,'the older score editor must never change the separate weekly score store');
  const sample={format:'bana-topik-official-review-v1',id:'test-83-read-1',edition:83,side:'read',date:'2026-12-14',
    updated:1797178500000,score:32,notes:{38:{at:1797178500000,text:'【單字】\n• 학교: 學校\n• 내용：內容\n\n【補充】\n既有筆記：這題先看題意。'}},items:[37,38,39].map((q,i)=>({q,mine:[2,null,3][i],right:3,
      prompt:'最適合的選項是哪個？',context:'저는 학교에서 공부합니다.',option:{1:'집',2:'친구',3:'학교',4:'공원'},
      parsed:{...report,options:[{n:1,zh:'家'},{n:2,zh:'朋友'},{n:3,zh:'學校'},{n:4,zh:'公園'}]}}))};
  let server={},annotations={},owner='testOwner1';const clients=[p];
  async function waitFixture(test,label){
    for(let i=0;i<100;i++){
      if(test())return;
      await new Promise(resolve=>setTimeout(resolve,60));
    }
    assert.ok(test(),label);
  }
  const setup=async page=>{
    await page.exposeFunction('fixtureReadReview',uid=>{assert.equal(uid,owner);return {packs:server,annotations};});
    await page.exposeFunction('fixtureRunReview',(uid,map,annotationMap)=>{
      assert.equal(uid,owner,'must not cross accounts');
      server={...server,...map};annotations={...annotations,...annotationMap};
      return {packs:server,annotations};
    });
    await page.evaluate(uid=>{
      window.fixtureOwner=uid;
      window.banaTopikOfficialReviewCloud={uid:()=>window.fixtureOwner,
        run:async(uid,active,merge,mergeAnnotations)=>{
          if(!active())throw Error('auth');
          const before=await window.fixtureReadReview(uid);
          return await window.fixtureRunReview(uid,merge(before.packs),mergeAnnotations(before.annotations));}};
    },owner);
  };
  await setup(p);
  {
    let payload={name:'閱讀錯題包.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(sample))};
    await panel.locator('[data-om-review-file]').setInputFiles(payload);
    await panel.getByText('第 83 屆 閱讀 · 3 題',{exact:true}).waitFor();
    const pk='bana_topik_official_packs_v1';
    assert.equal(await raw(pk),null,'preview must not save or sync');
    assert.deepEqual(server,{});
    await panel.getByRole('button',{name:'匯入整份解析'}).click();
    await panel.getByText('錯題包已同步',{exact:true}).waitFor();
    assert.equal(JSON.parse(await raw(pk))['account:testOwner1'][sample.id].items[1].mine,null);
    const review=panel.locator('.tp-miss-pack-result');
    assert.match(await review.innerText(),/閱讀 32／100/);
    assert.equal(await review.locator('[data-om-key]').count(),2);
    await review.getByRole('button',{name:'全部 3'}).click();
    assert.equal(await review.locator('[data-om-key]').count(),3);
    const pkRow=review.locator('[data-om-key="pack:test-83-read-1:38"]');
    assert.match(await pkRow.locator(':scope > summary').innerText(),/未作答.*正解/);
    await pkRow.locator(':scope > summary').click();
    assert.equal(await pkRow.locator('.tp-miss-korean-original').evaluate(x=>x.open),true,'Korean original is shown without a second click');
    assert.match(await pkRow.innerText(),/저는 학교에서 공부합니다/);
    assert.match(await pkRow.locator('.tp-official-option-zh').innerText(),/③\s+학교\s*·\s*學校/);
    assert.equal(await pkRow.getByText('本題單字與我的補充',{exact:true}).count(),0);
    assert.ok(await pkRow.evaluate(row=>Boolean(row.querySelector('.tp-official-miss-bilingual').compareDocumentPosition(row.querySelector('.tp-official-option-zh'))&Node.DOCUMENT_POSITION_FOLLOWING)));
    assert.equal(await pkRow.locator('[data-om-note-shelf]').evaluate(x=>x.open),false);
    assert.equal(await pkRow.locator('[data-om-annotation][open]').count(),0);
    assert.equal(await pkRow.locator('[data-om-note-archive]').evaluate(x=>x.open),false);
    const fresh=review.locator('[data-om-key]').last();
    await fresh.locator(':scope > summary').click();
    assert.equal(await fresh.locator('[data-om-note-archive]').count(),0);
    await fresh.locator('[data-om-note-shelf] > summary').click();
    await fresh.locator('[data-om-note-content="extra"]').fill('先標重點');
    await fresh.getByRole('button',{name:'儲存這題筆記'}).click();
    await fresh.getByText('小筆記已存。',{exact:true}).waitFor();
    await fresh.locator(':scope > summary').click();
    await pkRow.locator('[data-om-note-shelf] > summary').click();
    await pkRow.locator('[data-om-note-archive] > summary').click();
    assert.equal(await pkRow.getByRole('button',{name:'播放單字：학교'}).count(),1);
    const noteKey='pack:test-83-read-1:38';
    const promptNote=pkRow.locator('[data-om-annotation="prompt"]');
    const choiceNote=pkRow.locator('[data-om-annotation="choice2"]');
    assert.equal(await pkRow.locator('[data-om-annotation]').count(),5);
    assert.match(await choiceNote.locator('..').innerText(),/②\s+친구\s*·\s*朋友/);
    await promptNote.locator(':scope > summary').click();
    const promptEditor=promptNote.locator('[data-om-note-content=prompt]');
    await promptEditor.fill('題目要我挑最符合的選項');
    await choiceNote.locator(':scope > summary').click();
    const choiceEditor=choiceNote.locator('[data-om-note-content=choice2]');
    await choiceEditor.fill('친구＝朋友，不是地點');
    await choiceEditor.evaluate(editor=>{
      const r=document.createRange(),sel=window.getSelection();
      r.setStart(editor.firstChild,0);r.setEnd(editor.firstChild,2);sel.removeAllRanges();sel.addRange(r);
    });
    await choiceNote.getByRole('button',{name:'粗體',exact:true}).click();
    await choiceNote.getByRole('button',{name:'文字顏色：森林綠',exact:true}).click();
    const saveLabel='儲存這個筆記';
    await choiceNote.getByRole('button',{name:saveLabel}).click();
    await choiceNote.getByText('這個筆記已儲存。',{exact:true}).waitFor();
    await waitFixture(()=>annotations[noteKey]?.choice2?.text==='친구＝朋友，不是地點','choice note synced');
    assert.equal(annotations[noteKey].prompt,undefined,'saving an option does not save another draft');
    assert.equal(await promptEditor.textContent(),'題目要我挑最符合的選項');
    assert.equal(await choiceEditor.locator('[data-note-color="sage"] strong').textContent(),'친구');
    await promptNote.getByRole('button',{name:saveLabel}).click();
    await waitFixture(()=>annotations[noteKey]?.prompt?.text==='題目要我挑最符合的選項','prompt note synced');
    assert.equal(annotations[noteKey].choice2.text,'친구＝朋友，不是地點');
    const scopedWord=async(note,ko,zh,memo)=>{
      const area=note.locator('[data-om-scoped-words]');
      await area.getByRole('button',{name:'＋ 新增單字',exact:true}).click();
      const entry=area.locator('[data-om-note-vocab-row]').last();
      await entry.getByRole('textbox',{name:'韓文',exact:true}).fill(ko);
      await entry.getByRole('textbox',{name:'中文',exact:true}).fill(zh);
      await entry.getByRole('textbox',{name:'這個單字的補充',exact:true}).fill(memo);
      await entry.getByRole('button',{name:'儲存這個單字'}).click();
      await entry.getByText('這個單字已儲存。').waitFor();
    };
    await scopedWord(promptNote,'무엇','什麼','問主題');
    await scopedWord(choiceNote,'친구','朋友','此處是人');
    await choiceNote.locator(':scope > summary').click();
    assert.equal(await choiceEditor.isVisible(),false);
    await choiceNote.locator(':scope > summary').click();
    assert.ok(await choiceNote.locator('[data-om-note-vocab-row] > summary').evaluate(x=>x.getBoundingClientRect().height<=38),'compact closed-row dimensions');
    await waitFixture(()=>Object.values(annotations).some(v=>v.prompt?.text.includes('問主題')&&v.choice2?.text.includes('此處是人')),'scoped words sync separately from notes');
    assert.equal(await promptEditor.textContent(),'題目要我挑最符合的選項');
    assert.equal(await choiceEditor.textContent(),'친구＝朋友，不是地點');
    const vocabCards=pkRow.locator('.tp-miss-pack-note [data-om-note-wordlist]');
    const extraBox=pkRow.locator('[data-om-note-content="extra"]');
    assert.equal(await extraBox.textContent(),'既有筆記：這題先看題意。','preserve legacy question note');
    const school=vocabCards.locator('[data-om-note-vocab-row]').filter({hasText:'학교'});
    assert.equal(await school.count(),1,'question vocab and an old note about the same word are one item');
    assert.equal(await pkRow.getByRole('button',{name:'播放單字：학교',exact:true}).count(),1);
    const content=vocabCards.locator('[data-om-note-vocab-row]').filter({hasText:'내용'});
    assert.equal(await content.count(),1,'a legacy bullet is an independent entry');
    await school.locator(':scope > summary').click();
    const schoolMemo=school.getByRole('textbox',{name:'這個單字的補充'});
    await schoolMemo.fill('這裡是學校這個地點');
    await schoolMemo.evaluate(editor=>{
      const r=document.createRange(),sel=window.getSelection();
      r.setStart(editor.firstChild,0);r.setEnd(editor.firstChild,2);sel.removeAllRanges();sel.addRange(r);
    });
    await school.getByRole('group',{name:'這個單字的補充格式',exact:true}).getByRole('button',{name:'粗體'}).click();
    await school.getByRole('group',{name:'這個單字的補充格式',exact:true}).getByRole('button',{name:'文字顏色：莓紅'}).click();
    assert.equal(await schoolMemo.locator('[data-note-color="rose"] strong').textContent(),'這裡');
    await vocabCards.getByRole('button',{name:'＋ 新增單字',exact:true}).click();
    const myWord=vocabCards.locator('[data-om-note-vocab-row]').last();
    await myWord.getByRole('textbox',{name:'韓文',exact:true}).fill('친구');
    await myWord.getByRole('textbox',{name:'中文',exact:true}).fill('朋友');
    await myWord.getByRole('textbox',{name:'這個單字的補充',exact:true}).fill('這筆是我自己加的');
    await extraBox.fill('沒注意到是選不符合');
    const aligned=await vocabCards.locator('[data-om-word-preview-zh]').evaluateAll(cols=>cols.map(col=>col.getBoundingClientRect().left));
    assert.equal(new Set(aligned).size,1,'Chinese column stays aligned with and without a badge');
    const beforeBatch=await vocabCards.locator('[data-om-note-vocab-row]').count();
    await vocabCards.getByRole('button',{name:'批次新增'}).click();
    const textarea=vocabCards.locator('[data-om-note-word-paste]');
    await textarea.fill('제일＝最\n這行沒有韓文');
    await vocabCards.getByRole('button',{name:'加入這題'}).click();
    assert.match(await vocabCards.locator('[data-om-note-word-batch-status]').textContent(),/第 2 行/);
    assert.equal(await vocabCards.locator('[data-om-note-vocab-row]').count(),beforeBatch,'validation is all-or-nothing');
    await textarea.fill('- **제일**＝最｜比較程度\n가장\t最\t考試用法\n학교＝學校\n가장＝最');
    await vocabCards.getByRole('button',{name:'加入這題'}).click();
    assert.equal(await vocabCards.locator('[data-om-note-vocab-row]').count(),beforeBatch+2,'merge duplicates and keep both new cards');
    assert.equal(await schoolMemo.locator('[data-note-color="rose"] strong').textContent(),'這裡','batch keeps formatting on other cards');
    const batchCard=vocabCards.locator('[data-om-note-vocab-row]').filter({hasText:'제일'});
    await batchCard.locator(':scope > summary').click();
    assert.equal(await batchCard.getByRole('textbox',{name:'中文',exact:true}).textContent(),'最');
    assert.equal(await batchCard.getByRole('textbox',{name:'這個單字的補充',exact:true}).textContent(),'比較程度');
    await batchCard.getByRole('button',{name:'儲存這個單字',exact:true}).click();
    await batchCard.getByText('這個單字已儲存。',{exact:true}).waitFor();
    await waitFixture(()=>server[sample.id]?.notes?.['38']?.fields?.vocabulary?.text?.includes('韓｜제일'),'wait for one-card sync');
    const justOne=server[sample.id].notes['38'].fields;
    assert.match(justOne.vocabulary.text,/韓｜제일\n中｜最\n補｜比較程度/);
    assert.doesNotMatch(justOne.vocabulary.text,/韓｜친구|韓｜가장|這裡是學校這個地點/,'only this card was saved');
    assert.equal(justOne.extra.text,'既有筆記：這題先看題意。');
    assert.equal(await extraBox.textContent(),'沒注意到是選不符合','unsaved question memo stays on screen');
    assert.equal(await schoolMemo.locator('[data-note-color="rose"] strong').textContent(),'這裡','other unsaved card still on screen');
    await pkRow.getByRole('button',{name:'儲存這題筆記'}).click();
    await pkRow.getByText('小筆記已存。',{exact:true}).waitFor();
    await review.getByText('編輯測驗日期與分數',{exact:true}).click();
    await review.locator('[data-om-review-date]').fill('2026-12-15');
    await review.locator('[data-om-review-score]').fill('33');
    await review.getByRole('button',{name:'儲存日期和分數'}).click();
    await review.getByText(/2026-12-15 · 閱讀 33／100/).waitFor();
    await panel.getByText('錯題包已同步',{exact:true}).waitFor();
    await waitFixture(()=>server[sample.id]?.metadata?.score===33,'wait for the score save, not an earlier note sync');
    const saved=server[sample.id].notes['38'];
    assert.match(saved.fields.vocabulary.text,/【逐筆單字】/);
    assert.match(saved.fields.vocabulary.text,/韓｜학교\n中｜學校\n補｜這裡是學校這個地點/);
    assert.match(saved.fields.vocabulary.text,/韓｜내용\n中｜內容/);
    assert.match(saved.fields.vocabulary.text,/韓｜친구\n中｜朋友\n補｜這筆是我自己加的/);
    assert.equal(saved.fields.vocabulary.marks.some(mark=>mark[2]===1&&mark[3]==='rose'),true);
    assert.equal(saved.fields.extra.text,'沒注意到是選不符合');
    assert.equal(server[sample.id].metadata.score,33);
    assert.equal(await raw(gradeKey),grades);
    await panel.locator('[data-om-review-file]').setInputFiles({...payload,buffer:Buffer.from(JSON.stringify({...sample,side:'listen'}))});
    await panel.getByText('這不是可讀的小狐狸錯題包，原本紀錄沒有改動。').waitFor();
    assert.equal(Object.keys(server).length,1);
  }
  {
    const device=await b.newPage({viewport:{width:390,height:800},isMobile:true,hasTouch:true});
    clients.push(device);
    await device.route('**/*',r=>r.request().url()===entry?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:200,body:''}));
    await device.goto(entry,{waitUntil:'domcontentloaded'});
    await setup(device);
    await device.locator('#banaTopikBottomNav').click();
    await device.locator('#tpOfficialMistakes > summary').click();
    const other=device.locator('#tpOfficialMistakes');
    await other.getByText('錯題包已同步',{exact:true}).waitFor();
    await other.locator('[data-om-review-jump]').selectOption(sample.id);
    assert.match(await other.locator('.tp-miss-pack-result').innerText(),/2026-12-15 · 閱讀 33／100/);
    const otherRow=other.locator('[data-om-key="pack:test-83-read-1:38"]');
    await otherRow.locator(':scope > summary').click();
    await otherRow.locator('[data-om-note-shelf] > summary').click();
    await otherRow.locator('[data-om-note-archive] > summary').click();
    const otherVocab=otherRow.locator('.tp-miss-pack-note [data-om-note-wordlist]');
    const otherPrompt=otherRow.locator('[data-om-annotation="prompt"]');
    const otherChoice=otherRow.locator('[data-om-annotation="choice2"]');
    assert.equal(await otherPrompt.locator('[data-om-annotation-saved]').isVisible(),true);
    await otherChoice.locator(':scope > summary').click();
    assert.equal(await otherChoice.locator('[data-note-color="sage"] strong').textContent(),'친구');
    assert.equal(await otherChoice.locator('[data-om-note-content=choice2]').textContent(),'친구＝朋友，不是地點');
    const noteKey='pack:test-83-read-1:38';
    annotations[noteKey].choice4={at:annotations[noteKey].prompt.at+5000,text:'另一台的 ④ 筆記',marks:[]};
    await otherChoice.locator('[data-om-note-content=choice2]').fill('朋友不是地點');
    await otherChoice.getByRole('button',{name:'儲存這個筆記'}).click();
    await waitFixture(()=>annotations[noteKey].choice2.text==='朋友不是地點','separate annotated choice can be edited');
    assert.equal(annotations[noteKey].choice4.text,'另一台的 ④ 筆記');
    await otherPrompt.locator(':scope > summary').click();
    const syncedPrompt=otherPrompt.locator('[data-om-note-vocab-row]');
    const syncedChoice=otherChoice.locator('[data-om-note-vocab-row]');
    assert.match(await syncedPrompt.locator('summary').innerText(),/무엇\s+什麼/);
    assert.match(await syncedChoice.locator('summary').innerText(),/친구\s+朋友/);
    await syncedChoice.locator('summary').click();
    await syncedChoice.getByRole('button',{name:'移除這筆'}).click();
    await otherChoice.getByRole('button',{name:'儲存單字清單'}).click();
    assert.equal(await syncedChoice.count(),0);
    await waitFixture(()=>Object.entries(annotations).some(([k,v])=>k.startsWith('pack:scoped-vocab-v1-')&&v.choice2?.text===''&&v.prompt?.text.includes('問主題')),'deleting one option word keeps the question words');
    const otherSchool=otherVocab.locator('[data-om-note-vocab-row]').filter({hasText:'학교'});
    assert.equal(await otherSchool.count(),1);
    assert.equal(await otherVocab.locator('[data-om-note-vocab-row]').filter({hasText:'친구'}).count(),1);
    assert.equal(await otherVocab.locator('[data-om-note-vocab-row]').filter({hasText:'제일'}).count(),1);
    assert.equal(await otherVocab.locator('[data-om-note-vocab-row]').filter({hasText:'가장'}).count(),1);
    await otherSchool.locator(':scope > summary').click();
    assert.equal(await otherSchool.getByRole('textbox',{name:'這個單字的補充'}).textContent(),'這裡是學校這個地點');
    assert.equal(await otherSchool.locator('[data-note-color="rose"] strong').textContent(),'這裡');
    const otherExtra=otherRow.getByRole('textbox',{name:'整題補充',exact:true});
    assert.equal(await otherExtra.textContent(),'沒注意到是選不符合');
    const current=server[sample.id].notes['38'];
    await otherExtra.fill('下次先圈題幹');
    const remote=current.fields.vocabulary.text.replace('這裡是學校這個地點','課文中表示場所');
    server[sample.id].notes['38']={...current,at:current.at+5000,fields:{...current.fields,
      vocabulary:{text:remote,at:current.at+5000,marks:[]}}};
    await device.evaluate(()=>window.dispatchEvent(new Event('bana-topik-cloud-snapshot')));
    await device.waitForFunction(({id,text})=>JSON.parse(localStorage.getItem('bana_topik_official_packs_v1')||'{}')['account:testOwner1']?.[id]?.notes['38']?.fields?.vocabulary?.text===text,{id:sample.id,text:remote});
    assert.equal(await otherExtra.textContent(),'下次先圈題幹','remote sync does not destroy an unsaved note');
    await otherRow.getByRole('button',{name:'儲存這題筆記'}).click();
    await other.getByText('錯題包已同步',{exact:true}).waitFor();
    await waitFixture(()=>server[sample.id]?.notes?.['38']?.fields?.extra?.text==='下次先圈題幹',
      'wait for the latest supplemental note transaction');
    assert.equal(server[sample.id].notes['38'].fields.vocabulary.text,remote);
    assert.equal(server[sample.id].notes['38'].fields.extra.text,'下次先圈題幹');
    owner='separateUser';server={};annotations={};
    await device.evaluate(()=>{window.fixtureOwner='separateUser';window.dispatchEvent(new Event('bana-topik-cloud-auth'));});
    assert.equal(await other.locator('.tp-miss-pack-result').count(),0);
    assert.equal(await other.locator('[data-om-review-jump]').count(),0);
  }
  console.log('Official mistakes and private packet import: two-device merge, account isolation, scored display, unanswered state, source and option review, merged question and personal vocabulary, one note per word, audio, bold/color, legacy data and concurrent edits.');
 }finally{await b.close();}    
})().catch(e=>{console.error(e);process.exitCode=1});
