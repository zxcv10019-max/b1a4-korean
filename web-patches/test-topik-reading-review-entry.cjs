const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {chromium}=require('playwright');
const html=readFileSync(process.argv[2]||'index.html','utf8'),url='http://127.0.0.1:49716/index.html';
const key='bana_topik_i_mock_v1';
const marker=html.indexOf(", KEY='"+key+"'");
const data=JSON.parse(html.slice(html.lastIndexOf('const DATA=',marker)+'const DATA='.length,marker));
const prefix='const tpStationReadingBankV2=';
const bankLine=html.split(String.fromCharCode(10)).find(line=>line.startsWith(prefix));
assert.ok(bankLine,'original station-only question bank is present');
const bank=JSON.parse(bankLine.slice(prefix.length,-1));
const questions=Object.fromEntries([...data.questions,...bank.map(row=>row.q)].map(q=>[q.id,q]));
assert.equal(data.questions.length,70,'full mock stays unchanged');
assert.equal(bank.length,10);
assert.equal(new Set(bank.map(({q})=>q.id)).size,10);
assert.equal(bank.filter(({q})=>q.kind.endsWith('mismatch')).length,2);
assert.equal(bank.filter(({q})=>['topic','main'].includes(q.kind)).length,2);
assert.ok(bank.every(({q,guide})=>q.options.length===4&&guide.optionReasons.length===4&&guide.vocab.length>=3));
const today=new Date('2026-12-14T09:00:00+08:00');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{
    const p=await b.newPage({viewport:{width:390,height:804},isMobile:true,hasTouch:true});
    p.on('dialog',d=>d.accept());
    await p.clock.setFixedTime(today);
    await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
    const open=()=>p.locator('#banaTopikBottomNav').click();
    const stored=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'{}'),key);
    const modal=p.locator('#tpBody'),read=modal.locator('[data-forest-subject="read"] [data-tp="muse17-read"]');
    const action=name=>modal.locator('[data-tp="'+name+'"]');
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await open();
    await read.click();
    const first=(await stored()).attempt;
    assert.equal(first.mode,'muse17-read');
    assert.deepEqual(first.ids,bank.map(({q})=>q.id));
    assert.equal(await modal.locator('[data-station-reading-ten]').count(),1);
    assert.doesNotMatch(await modal.innerText(),/這段文字在說什麼|本題單字|正解與理由/);
    for(let i=0;i<first.ids.length;i++){
      const answer=questions[first.ids[i]].answer;
      await modal.locator('[data-tp="answer"][data-i="'+(i===0?(answer+1)%4:answer)+'"]').click();
      if(i+1<first.ids.length)await action('next').click();
    }
    await action('submit').click();
    assert.equal((await stored()).history[0].score.correct,9);
    const snapshot=(await stored()).history[0];
    await p.locator('#tpMask [data-tp=close]').click();
    await p.reload({waitUntil:'domcontentloaded'});
    await open();
    assert.match(await read.innerText(),/看錯題解析/);
    await read.click();
    assert.match(await modal.locator('.tp-result small').innerText(),/2026-12-14.*站內閱讀錯題解析/);
    assert.equal(await modal.locator('.tp-reviews > details').count(),1);
    const wrong=modal.locator('[data-review-guide="'+first.ids[0]+'"]');
    assert.equal(await wrong.evaluate(x=>x.open),true);
    assert.equal(await wrong.locator('.tp-understand-explain').evaluate(x=>x.open),true);
    assert.equal(await wrong.getByText('正解與理由',{exact:true}).isVisible(),true);
    assert.equal(await wrong.locator('.tp-station-option-why').count(),4);
    assert.ok(await wrong.locator('[data-tp-guide-word]').count()>=3);
    assert.match(await wrong.locator('.tp-guide-translation').textContent(),/盆栽/);
    assert.equal((await stored()).history[0].id,snapshot.id);
    await action('filter').click();
    assert.equal(await modal.locator('.tp-reviews > details').count(),10);
    await action('muse17-read-again').click();
    const retry=(await stored()).attempt;
    assert.equal(retry.mode,'muse17-read');
    for(const [i,id] of retry.ids.entries()){
      await modal.locator('[data-tp="answer"][data-i="'+questions[id].answer+'"]').click();
      if(i===0){
        await p.locator('#tpMask [data-tp=close]').click();
        await open();
        assert.match(await read.innerText(),/繼續站內閱讀/);
        await read.click();
        assert.deepEqual((await stored()).attempt.answers,{[id]:questions[id].answer});
      }
      if(i+1<retry.ids.length)await action('next').click();
    }
    await action('submit').click();
    await action('home').click();
    await read.click();
    assert.match(await modal.locator('.tp-reviews').innerText(),/這回沒有待加強的題目/);
    assert.equal(await modal.locator('.tp-reviews > details').count(),0);
    await action('filter').click();
    assert.equal(await modal.locator('.tp-reviews > details').count(),10);
    assert.equal((await stored()).history[0].score.correct,10);
    const legacy=await p.evaluate(({key,original})=>{
      const s=JSON.parse(localStorage.getItem(key));
      const last=s.history[0],q=original[0];
      const item={...last,id:'tp_'+(Date.now()-100)+'-oldset',finished:Date.now()+50,
        ids:[q.id],pos:0,answers:{[q.id]:(q.answer+1)%4},score:{correct:0,total:1,reading:{correct:0,total:1},listening:{correct:0,total:0}}};
      s.history.unshift(item);
      localStorage.setItem(key,JSON.stringify(s));
      return q.id;
    },{key,original:data.questions.filter(q=>q.section==='read')});
    await p.reload({waitUntil:'domcontentloaded'});
    await open();await read.click();
    assert.equal(await modal.locator('[data-review-guide="'+legacy+'"]').count(),1,'old station result remains readable');
    console.log('Station-only mixed TOPIK I ten-question paper: no premature Chinese or answers, graded and explained, resumes after reopening, old scores retain their original questions, full mock bank unchanged.');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
