const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const [file,version]=process.argv.slice(2);
assert(file && /^[1-9][0-9]{0,8}$/.test(version||''),'Usage: node test-release.cjs file.html versionCode');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox']});
 try{
 for(const width of [390,1220]){
  const p=await browser.newPage({viewport:{width,height:800}, reducedMotion:'reduce'}), errs=[], urls=[];
  await p.route(/^https?:/,r=>{urls.push(r.request().url());return r.abort()});
  p.on('pageerror',e=>errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-16T08:00:00Z'));
  await p.goto(pathToFileURL(require('path').resolve(file)).href,{waitUntil:'load'});const footer=p.locator('#bana-content-version-footer');
  assert.equal(await footer.count(),1);
  assert.equal(await p.locator('meta[name=bana-content-version]').getAttribute('content'),version);
  assert(await footer.isHidden());
  const snapshot=()=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>key!=='b1a4_last_page')));
  const saved=await snapshot();
  await p.evaluate(()=>goBottomTab('profile'));
  assert(await footer.isVisible());
  assert.match(await footer.innerText(),new RegExp('目前內容版本：'+version+'$'));
  assert(await footer.evaluate(el=>el.closest('section').id==='profile'));
  await p.evaluate(()=>goBottomTab('home'));assert(await footer.isHidden());
  assert.deepEqual(await snapshot(),saved,'Existing navigation preference excepted, footer must not write storage');
  await p.evaluate(()=>window.banaTopik.open());
  assert.equal(await p.locator('#tpMask .bfv-tail').count(),1);
  assert.equal(await p.locator('#tpMask .bfv-sprint button').count(),0);
  const word=p.locator('#tpMask [data-forest-subject=word]');
  assert.equal(await word.locator('.tp-daily-forest-friend-name').textContent(),'小狐狸的單字卡');
  const originalFox=await word.locator('.tp-daily-forest-icon').evaluate(node=>({
    restored:!node.querySelector('svg')&&!node.classList.contains('bfv-word-art'),
    image:getComputedStyle(node,'::before').backgroundImage,
    position:getComputedStyle(node,'::before').backgroundPosition
  }));
  const foxDialogue=await p.locator('#tpMask .bfv-dialogue').evaluate(node=>({
     image:getComputedStyle(node).backgroundImage,position:getComputedStyle(node).backgroundPosition
  }));
  assert(originalFox.restored&&originalFox.image.startsWith('url('));
  assert.equal(originalFox.image,foxDialogue.image);
  assert.equal(originalFox.position,foxDialogue.position);
  assert.equal(await p.locator('#tpMask').getByText('刺蝟',{exact:false}).count(),0);
  const motion=p.locator('#tpMask .bfv-controls button');assert((await motion.boundingBox()).height>=44);
  const before=await snapshot();await motion.click();assert.deepEqual(await snapshot(),before);
  assert.equal(await p.locator('#tp17Daily').getAttribute('data-bfv-motion'),'off');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errs,[]);
  assert(!urls.some(u=>/updates\/latest\.json/.test(u)));
  console.log(file,width,version,'PASS installed marker / profile-only / TOPIK / no learning data writes');
  await p.close();
 }
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1)});
