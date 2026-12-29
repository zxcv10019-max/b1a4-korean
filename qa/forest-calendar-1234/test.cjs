const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const {chromium}=require('playwright');
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return s.slice(i,j)}
const D=x=>Math.floor(Date.parse(x+'T00:00:00Z')/86400000);
async function run(file){
 const s=fs.readFileSync(file,'utf8'),story=cut(s,'// BANA_STORY_CALENDAR_1234','function storyStats1230'),forest=cut(s,'// BANA_FOREST_CALENDAR_1234','function forestSceneDraw');
 const testContext={displayKo:w=>w.ko,reviewCanonical:w=>({term:w.ko,definition:w.zh}),JSON,Map,Set};const ctx=vm.createContext(testContext);
 vm.runInContext(story+';globalThis.qa={calendarEvidence1234,calendarEvidenceSummary1234,calendarPair1234,calendarPass1234}',ctx);
 const one={ko:'가족',zh:'家人'},two={ko:'친구',zh:'朋友'},three={ko:'책',zh:'書'},d=D('2027-01-04');
 const row=(scope,rows,answers,phase='D1')=>({scope,rows,phase,day:d,story:{questions:[{answer:1},{answer:0}]},completed:!!answers,answerReceipts:answers?[{responses:answers}]:[]});
 const records=[row('daily',[one,two],[1,0]),row('daily',[two,one],[0,0]),row('topik',[three],[1,1]),row('topik',[three],[1,0],'D2')],before=JSON.stringify(records);
 const groups=ctx.qa.calendarEvidence1234(records).get(d);
 const pair=w=>ctx.qa.calendarPair1234(w,'daily'),summ=(g,expected)=>ctx.qa.calendarEvidenceSummary1234(g,expected.map(pair));
 assert.equal(summ(groups.daily,[one,two]).complete,true);assert.equal(summ(groups.daily,[one,two,three]).complete,false);
 assert.equal(summ(groups.topik,[three]).complete,false);assert.equal(summ(groups.topik,[three]).started,true);assert.equal(groups.daily.size,1);
 assert.equal(JSON.stringify(records),before);assert.equal(ctx.qa.calendarPass1234(row('daily',[one],null)),false);
 assert.equal(ctx.qa.calendarPass1234(row('daily',[one],[1])),false);assert.equal(ctx.qa.calendarPass1234(row('daily',[one],[1,0])),true);
 assert(s.includes('scene.append(day);\n  const calendar=forestCalendar1234(panel,p,old);if(calendar)scene.append(calendar);'));
 assert(s.includes("li.dataset.calendarDay=String(x.day);actionRow"));assert(s.includes("li.dataset.calendarDay=String(x.day);li.append(b)"));
 assert(s.includes("if(Number.isInteger(selectedDay)&&!days.includes(selectedDay))days.push(selectedDay)"));
 assert(s.includes("if(calendar)panel.append(calendar);\n    return;"));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:file.includes('android')?360:1440,height:900}});
 const css=cut(s,'<style id="bana-forest-calendar-1234">','<style id="bana-desktop-wide-1204">').replace(/<\/?style[^>]*>/g,'');
 await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;background:#faf7ee;font:16px sans-serif}button{font:inherit}'+css+'</style><section id="forest"><section id="banaCourseP1Home"><div class="bfs-day">六科</div><section data-course-p1-carry><h4>補昨天</h4><ul><li data-calendar-day="'+D('2027-01-03')+'"><button id="oldA">每日單字</button></li><li data-calendar-day="'+D('2026-12-24')+'"><button id="oldB">TOPIK</button></li></ul></section><section data-course-p1-carry data-missing-makeup1216><h4>補未派單字</h4><ul><li data-calendar-day="'+D('2026-12-24')+'"><button id="oldC">原始缺字</button></li></ul><p role="status"></p></section><section class="bfs-night">夜色衝刺</section></section></section>');
 await page.evaluate(({d,dec,sun})=>{
  window.node=(tag,label)=>{const n=document.createElement(tag);if(label!==undefined)n.textContent=label;return n};window.ready=()=>true;window.owner=()=>'qa';window.stamp=d=>new Date(d*86400000).toISOString().slice(0,10);window.events=[];
  window.Bana2027Season={START:d-3,current:x=>x>=d-3,vocabularyWeekend:x=>x>=d-3&&[0,6].includes(new Date(x*86400000).getUTCDay())};
  window.Bana2027UI={ready:()=>true,stats:(track,day)=>({new:0,review:day===sun?60:0,passed:day===sun?60:0}),openReview:(host,track,day)=>events.push(['review',track,day])};
  window.BanaIntegratedStories={calendarSummary:(a,b)=>({[dec]:{status:'growing',daily:{saved:2},topik:{saved:1}},[d]:{status:'passed',daily:{saved:5,complete:true},topik:{saved:5,complete:true}}}),calendarOpen:(track,b,day)=>events.push(['story',track,day]),calendarMakeup:(track,b,day)=>events.push(['makeup',track,day])};
  window.current={active:true,day:d};document.querySelector('#oldA').onclick=()=>events.push(['carry','A']);document.querySelector('#oldB').onclick=()=>events.push(['carry','B']);document.querySelector('#oldC').onclick=()=>events.push(['carry','C']);window.original=document.querySelector('#oldA')
 },{d,dec:D('2026-12-24'),sun:D('2027-01-03')}).catch(async e=>{throw e});
 await page.addScriptTag({content:forest+';window.mountCalendar=()=>{const p=document.getElementById("banaCourseP1Home");p.querySelector(".bfs-night").before(forestCalendar1234(p,current));};'});
 await page.evaluate(()=>mountCalendar());
 assert.equal(await page.locator('#forest .bfc-calendar').count(),1);
 assert.equal(await page.locator('.bfc-calendar').evaluate(e=>e.previousElementSibling.className),'bfs-day');
 assert.equal(await page.locator('.bfc-calendar').evaluate(e=>e.nextElementSibling.className),'bfs-night');
 assert.equal(await page.locator('#banaCourseP1Home > [data-course-p1-carry]').count(),0);
 assert.equal(await page.locator('.bfc-carry-host').isVisible(),false);
 assert.equal(await page.locator('.bfc-date[data-day="'+d+'"]').getAttribute('data-state'),'passed');
 assert.equal(await page.locator('.bfc-date[data-day="'+D('2027-01-03')+'"]').getAttribute('data-weekend'),'sun');
 assert.equal(await page.locator('.bfc-date[data-day="'+D('2027-01-02')+'"]').getAttribute('data-weekend'),'sat');
 assert(await page.locator('.bfc-date[data-day="'+(d+1)+'"]').isDisabled());
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.locator('.bfc-makeup-link').click();
 assert((await page.locator('.bfc-detail-head').innerText()).includes('2027-01-03'));
 assert.equal(await page.locator('#oldA').isVisible(),true);assert.equal(await page.locator('#oldB').isVisible(),false);
 assert(await page.evaluate(()=>document.querySelector('#oldA')===original));await page.locator('#oldA').click();
 await page.getByRole('button',{name:'上個月'}).click();
 assert((await page.locator('.bfc-monthbar strong').innerText()).includes('2026 年 12 月'));
 await page.locator('.bfc-date[data-day="'+D('2026-12-24')+'"]').click();
 assert.equal(await page.locator('#oldA').isVisible(),false);assert(await page.locator('#oldB').isVisible()&&await page.locator('#oldC').isVisible());
 await page.locator('#oldB').click();await page.locator('#oldC').click();
 await page.getByRole('button',{name:'每日單字故事・2 組',exact:true}).click();
 await page.getByRole('button',{name:'TOPIK 單字・補故事',exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>events),[['carry','A'],['carry','B'],['carry','C'],['story','daily',D('2026-12-24')],['makeup','topik',D('2026-12-24')]]);
 await page.getByRole('button',{name:'下個月'}).click();await page.locator('.bfc-date[data-day="'+D('2027-01-03')+'"]').click();
 await page.getByRole('button',{name:'TOPIK 單字複習 60/60'}).click();
 assert.deepEqual((await page.evaluate(()=>events)).at(-1),['review','topik',D('2027-01-03')]);
 console.log(file,'PASS read-only receipt proof (no false pass); weekend color/status; empty/future dates; exact dates and both tracks; existing makeup buttons moved once and retain handlers; mobile/desktop fit');
 }finally{await browser.close();}
}
(async()=>{for(const x of process.argv.slice(2))await run(x)})().catch(e=>{console.error(e);process.exit(1)});
