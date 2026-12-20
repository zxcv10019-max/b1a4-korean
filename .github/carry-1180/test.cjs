const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/workspace/scratch/8ba178a890c5/BANA-Forest-20261211-weekly-grammar/browser/chromium',args:['--no-sandbox']});
for(const [idx,file] of (process.argv.slice(2).length?process.argv.slice(2):['preview.html']).entries()){
const width=idx===1?1100:360;
const p=await b.newPage({viewport:{width,height:760},hasTouch:width===360,isMobile:width===360,timezoneId:'Asia/Taipei'});
const html=fs.readFileSync(file,'utf8').replace('// BANA_TOPIK_SPACING_END',`window.__spacing={
 open(){
   shell();
   const day=muse17Day(), pool=muse17WordPool(), words=['가족','부모님','은행'].map(x=>pool.get(x));words[2].zh;pool.set('은행',{...words[2],zh:'銀行；銀杏'});words[2]=pool.get('은행');
   muse17Store.wordDays={[day-2]:{keys:words.map(w=>w.ko),passed:words.map(w=>w.ko)}};
   muse17Store.srsReviewDays={};
   prepRouteStart('tp-space-open');tpSpaceRun.words.find(w=>w.ko==='은행').zh='銀行；銀杏';return tpSpaceRun.words.map(w=>w.ko);
 },
 answer(correct){const r=tpSpaceRun,w=r.words[r.pos];return r.choices.findIndex(s=>(s===w.zh)===correct);},
 state(){const r=tpSpaceRun;return {pos:r.pos,correct:r.correct,wrong:r.wrong,logged:muse17Store.srsReviewDays[r.day]}},
 fail(){const original=muse17Write;muse17Write=()=>false;return ()=>{muse17Write=original;};}
};\n// BANA_TOPIK_SPACING_END`);
await p.route('**/*',r=>r.request().url()==='http://localhost:3146/preview.html'?r.fulfill({contentType:'text/html',body:html}):r.abort());
await p.goto('http://localhost:3146/preview.html',{waitUntil:'domcontentloaded'}); await p.waitForFunction(()=>window.__spacing);
const words=await p.evaluate(()=>window.__spacing.open());
const pick=async correct=>p.locator('[data-tp="tp-space-answer"]').nth(await p.evaluate(c=>window.__spacing.answer(c),correct)).click();
assert.equal(words.length,3);
const opts=await p.locator('[data-tp=tp-space-answer]').allTextContents();
assert.equal(opts.length,4);assert.equal(new Set(opts).size,4);
assert(opts.includes('家人'));assert(opts.every(x=>['家人','親戚','父母','兄弟','姊妹','夫妻'].includes(x)));


await pick(true);
assert.match(await p.locator('.tp-space-word small').innerText(),/2\/3/);
assert.equal(await p.locator('[data-tp=tp-space-next]').count(),0);
assert.equal((await p.evaluate(()=>window.__spacing.state())).logged[words[0]],true);

await pick(false); assert.match(await p.locator('.tp-space-feedback').innerText(),/沒記熟/);
assert.equal((await p.evaluate(()=>window.__spacing.state())).logged[words[1]],false);
await p.locator('[data-tp=tp-space-next]').click();assert.match(await p.locator('.tp-space-word small').innerText(),/3\/3/);
assert.equal(await p.locator('[data-tp=tp-space-answer]').count(),0);await p.locator('[data-tp=tp-space-reveal]').click();assert.match(await p.locator('.tp-space-word [role=status]').first().innerText(),/銀行；銀杏/);await p.getByRole('button',{name:'我答對了',exact:true}).click();assert.match(await p.locator('.tp-space-summary').innerText(),/熟悉 2 字，明天再見 1 字/);
await p.close(); console.log(width,'PASS');
}
await b.close()})().catch(e=>{console.error(e);process.exit(1)});
