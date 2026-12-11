const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const html=readFileSync(process.argv[2]||'index.html');
const url='http://127.0.0.1:49638/index.html';
const date=Date.parse('2026-12-12T02:00:00Z');
const day=Math.floor((date+8*3600000)/86400000);
const plan='bana_topik_april_17week_v1';
const pairs=[
 ['가족','家人'],['부모님','父母'],['아버지','父親'],['어머니','母親'],['형','哥哥（男性稱呼）'],['오빠','哥哥（女性稱呼）'],
 ['누나','姊姊（男性稱呼）'],['언니','姊姊（女性稱呼）'],['동생','弟弟、妹妹'],['친구','朋友'],
 ['학생','學生'],['선생님','老師'],['회사원','公司職員'],['학교','學校'],['집','家'],['도서관','圖書館'],
 ['식당','餐廳'],['가게','商店'],['병원','醫院'],['공원','公園'],['우유','牛奶'],['고기','肉'],['사과','蘋果'],
 ['오리','鴨子'],['여우','狐狸'],['나무','樹'],['나라','國家'],['라디오','收音機'],['오이','小黃瓜'],['아이','孩子'],
];
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});
  try{
    for(const [previous,complete,legacy] of [[true,true,false],[false,true,false],[false,false,false],[false,false,true]]){
      const at=previous?'2026-12-11T14:54:00Z':'2026-12-12T02:00:00Z';
      const dayId=Math.floor((Date.parse(at)+8*3600000)/86400000);
      const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
      await p.clock.setFixedTime(new Date(at));
      await p.addInitScript(({pairs,plan,dayId,complete,legacy})=>{
        const test='agenda-test', bank='b1a4_green_study_empty_v3', keys=pairs.map(x=>x[0]);
        localStorage.setItem(bank,JSON.stringify([{name:'測試單字',languageFolderId:test,content:pairs.map(x=>x.join('\t')).join('\n')}]));
        const known=complete?keys:keys.slice(0,legacy?1:29);
        localStorage.setItem(plan,JSON.stringify({days:{},banks:['id:'+test],wordDays:{[dayId]:{keys:legacy?keys.slice(0,1):keys,passed:known,missed:[],quiz:true,pos:0,passesByMode:{recognition:known,dictation:[]}}}}));
      },{pairs,plan,dayId,complete,legacy});
      await p.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''}));
      await p.goto(url,{waitUntil:'domcontentloaded'});
      const home=p.locator('#banaTopikToday'), homeWords=home.locator('[data-prep-home="prep-words"]');
      const nextLabel=previous?'接著預習文法':'接著練文法';
      assert.equal(await homeWords.locator('b').textContent(),complete?nextLabel:'練 30 個新字');
      const seed=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).wordDays,kplan());
      await home.locator('[data-prep-home=plan]').click();
      if(complete){
        assert.equal(await p.locator('[data-forest-subject=word] [data-tp=muse17-vocab]').textContent(),'回看今天單字');
        assert.match(await p.locator('[data-forest-subject=word]').textContent(),/單字任務已完成/);
        if(previous&&process.env.AGENDA_PREVIEW)
          await p.screenshot({path:process.env.AGENDA_PREVIEW});
        await p.getByRole('button',{name:nextLabel,exact:true}).click();
        assert.equal(await p.locator('.tpdg-cards li').count(),2);
        await p.locator('[data-tp=close]').click();
        await homeWords.click();
        assert.equal(await p.locator('.tpdg-cards li').count(),2);
      }else{
        assert.equal(await p.locator('.tp-forest-next-grammar').count(),0);
        assert.equal(await p.locator('[data-forest-subject=word] [data-tp=muse17-vocab]').textContent(),'練 30 個新字');
      }
      assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).wordDays,kplan()),seed);
      await p.close();
    }
    console.log('Completed vocabulary promotes the real grammar route during baseline and study; partial progress does not; source records unchanged.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
function kplan(){return plan;}
