const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/tmp/bana-listen-check/chrome-headless-shell-linux64/chrome-headless-shell',args:['--no-sandbox']});
 try{
 for(const route of ['group','all','chinese']){
  const p=await b.newPage({viewport:{width:393,height:810},isMobile:true,hasTouch:true});
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8895/')?r.continue():r.abort());
  await p.goto('http://127.0.0.1:8895/index.html',{waitUntil:'load',timeout:45000});
  await p.evaluate(()=>window.banaTopik.open());
  await p.locator('#tp17Daily [data-tp=muse17-vocab]').evaluate(x=>x.click());
  const pairs=[];
  const groups=await p.locator('[data-tpfox-group]').count();
  for(let idx=0;idx<groups;idx++){
    await p.locator('[data-tpfox-group="'+idx+'"]').evaluate(x=>x.click());
    pairs.push(...await p.locator('#tpFoxRows li').evaluateAll(ls=>ls.map(li=>[li.querySelector('b[lang=ko]').textContent.trim(),li.querySelector('.tp-fox-zh').textContent.trim()])));
  }
  await p.locator('[data-tpfox-group="0"]').evaluate(x=>x.click());
  assert.ok(pairs.length>3,'Preview vocabulary map missing');
  if(route==='group')await p.getByRole('button',{name:/默寫第 1 組/}).evaluate(x=>x.click());
  else {
    if(route==='chinese')await p.locator('#tpBody [data-mode=recognition]').evaluate(x=>x.click());
    const start=p.locator('#tpBody [data-tp=muse17-vocab-start]');
    if(await start.count())await start.first().evaluate(x=>x.click());
  }
  const form=p.locator('#tpBody [data-chinese-meaning-form]');
  await form.waitFor({timeout:5000});
  const field=form.locator('input');
  await field.focus();
  await p.evaluate(()=>{
   Object.defineProperty(window.visualViewport,'height',{configurable:true,get:()=>window.innerHeight-285});
   window.visualViewport.dispatchEvent(new Event('resize'));
   window.sameDictationField=document.activeElement;
  });
  const dock=await form.evaluate(f=>({position:getComputedStyle(f).position,bottom:Math.round(f.getBoundingClientRect().bottom),safe:Math.round(window.visualViewport.height)}));
  assert.equal(dock.position,'fixed');
  assert.ok(Math.abs(dock.bottom-dock.safe)<=2,JSON.stringify(dock));
  const word=async()=>form.locator('label').innerText();
  const prompt=await word();
  let answer=pairs.find(([ko,zh])=>route==='chinese'?ko===prompt:zh===prompt)?.[route==='chinese'?1:0];
  assert.ok(answer,'Missing preview pair: '+prompt);
  await field.fill(answer);
  if(route==='group') await form.getByRole('button',{name:'確認',exact:true}).tap();
  else await field.press('Enter');
  await p.waitForFunction(prior=>document.querySelector('#tpBody [data-chinese-meaning-form] label')?.textContent!==prior,prompt);
  assert.equal(await p.evaluate(()=>document.activeElement===window.sameDictationField),true);
  assert.equal(await form.getByText('參考答案',{exact:false}).count(),0);
  await field.fill(route==='chinese'?'香蕉桌椅電腦':'아무렇게나');
  await field.press('Enter');
  if(route==='chinese') await form.getByRole('button',{name:'算錯',exact:true}).tap();
  await form.getByRole('button',{name:/下一題/}).waitFor();
  assert.match(await form.locator('[role=status]').innerText(),/參考答案/);
  assert.ok(await p.evaluate(()=>document.activeElement===window.sameDictationField));
  await field.press('Enter');
  assert.equal(await p.evaluate(()=>document.activeElement===window.sameDictationField),true);
  console.log('Pass:',route,'keyboard dock, correct auto-advance/no reference, wrong reference then Enter, same input');
  await p.close();
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
