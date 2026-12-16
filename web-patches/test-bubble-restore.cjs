const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||'index.html'),url='http://bana-bubble-restore.test/';
const yesterday='2026-12-15',today='2026-12-16',key='bana_daily_word_pocket_v1';
const original='괜찮다 오랜만 다행이다 귀엽다 장난 웃기다 농담 진심 궁금하다 근황'.split(' ');
const current='괜찮다 오랜만 기대하다 응원하다 반갑다 아쉽다 산책 동네 도착하다 챙기다'.split(' ');
const core='설레다 소식 답장 바쁘다 기다리다 퇴근하다 출근하다 피곤하다 쉬다 늦다 우산 쌀쌀하다 흐리다 포근하다 잠들다 깨다 늦잠 예약하다 듣다 연습하다 틀리다 기억나다 미루다 서두르다 천천히 편하다 편집하다 충전하다 메모 확인하다'.split(' ');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:390,height:570}});
  await p.clock.setFixedTime(new Date(today+'T11:00:00+08:00'));
  await p.addInitScript(({key,today,yesterday,current,core})=>{
   if(localStorage.getItem(key))return;
   localStorage.setItem(key,JSON.stringify({days:{[yesterday]:{ids:core,passed:core,missed:[],redo:[],queues:[[],[],[]],started:[true,true,true],group:0,custom:{}}},
      bubbleDays:{[today]:{ids:current,passed:[current[0]],recognition:[current[2]],started:true,queue:current.slice(1)}}}));
  },{key,today,yesterday,current,core});
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>window.banaTopik.setMiniStudy(true));
  await p.locator('.bana-mini-head').getByRole('button',{name:'每日必背'}).click();
  const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const mini=p.locator('#tpBody[data-bwp-mini]');
  const before=(await state()).days[today];
  await mini.locator('[data-bwp-mini-bubble-carry]').click();
  await mini.getByText('還原 12/15 的原字表',{exact:true}).click();
  const words=mini.getByRole('textbox',{name:'原本的十個泡泡單字'});
  const apply=mini.getByRole('button',{name:'確認還原這 10 字'});
  await words.fill(original.slice(0,5).join('\n'));
  assert.ok(await apply.isDisabled());
  assert.equal((await state()).bubbleDays[yesterday],undefined);
  await words.fill(original.join('\n'));
  assert.equal(await mini.locator('[data-bwp-restore-bubble] ol li').count(),10);
  await apply.click();
  const after=await state(), old=after.bubbleDays[yesterday],present=after.bubbleDays[today];
  assert.deepEqual(old.ids,original);
  assert.equal(old.started,false);
  assert.deepEqual(after.days[today],before);
  assert.deepEqual(present.passed,[current[0]]);
  assert.deepEqual(present.recognition,[current[2]]);
  assert.equal(present.ids.length,10);
  assert.ok(!present.ids.includes(current[1]));
  assert.ok(current.slice(2).every(w=>present.ids.includes(w)));
  assert.deepEqual(after.bubbleRecoveryBackups[today].ids,current);
  await mini.getByRole('button',{name:'開始泡泡默寫'}).click();
  assert.deepEqual((await state()).bubbleDays[yesterday].queue.slice().sort(),original.slice().sort());
  console.log('Restore accepts ten exact originals; only uncredited duplicates change, completed dictation and meaning scores survive.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
