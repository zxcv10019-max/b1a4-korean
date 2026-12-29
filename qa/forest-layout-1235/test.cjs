const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
function cut(s,a,b){let i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return s.slice(i,j)}
const D=x=>Math.floor(Date.parse(x+'T00:00:00Z')/86400000);
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const file of process.argv.slice(2)){
 const s=fs.readFileSync(file,'utf8');
 const markup=s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
 const css=[...markup.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).join('\n');
 const renderer=cut(s,'// BANA_FOREST_CALENDAR_1234','function renderPanel') // fallback below if anchor differs
 const device=file.includes('android')?'android':'web';
 const sizes=process.env.BASELINE?[[393,'']]:device==='android'?[[360,''],[393,''],[523,''],[768,'bana-tablet-wide'],[1280,'bana-tablet-wide']]:[[360,''],[523,''],[1440,'bana-wide-desktop']];
 for(const [width,mode] of sizes){
  const page=await browser.newPage({viewport:{width,height:920},deviceScaleFactor:1});
  await page.setContent('<!doctype html><html class="'+mode+'"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style></head><body><div class="app"><main class="main"><div class="content"><section id="forest" class="page active"><section id="banaCourseP1Home"><header><h3>小狐狸的備考森林</h3><p>2026-12-29・每日核心 60 分鐘</p></header><section data-course-p1-carry><h4>補昨天</h4><ul><li data-calendar-day="'+D('2026-12-28')+'"><button>補單字</button></li></ul></section></section></section></div></main></div></body></html>',{waitUntil:'domcontentloaded'});
  await page.evaluate(({day})=>{
   window.node=(tag,label)=>{let n=document.createElement(tag);if(label!==undefined)n.textContent=label;return n};
   window.ready=()=>true;window.owner=()=>'test';window.stamp=d=>new Date(d*86400000).toISOString().slice(0,10);
   window.Bana2027Season={START:day+3,current:()=>false,vocabularyWeekend:()=>false};
   window.Bana2027Transition={pause:()=>true};window.BanaDailyFreshCandidate={DAY:'2026-12-22'};
   window.Bana2027UI={ready:()=>true,stats:()=>({new:0,review:0,passed:0})};
   window.BanaIntegratedStories={calendarSummary:()=>({[day-1]:{status:'growing',daily:{saved:5},topik:{saved:3}}})};
   window.rows=['word','grammar','dialogue','listen','read','redo'].map(x=>[x]);window.forestSceneMotion=false;window.forestScenePrior=null;
   window.forestScenePicture=(k,cls)=>{let a=node('span');a.className=cls;return a};
   window.forestTaskStatus=(k)=>k==='listen'?'5 題':k==='read'?'10 題':'待練習';
   window.forestUseCard=()=>{};window.launch=()=>{};window.olPaintEntry=()=>{};window.load=()=>({});window.courseStamped=()=>false;
   window.forestWeekFold=()=>{const a=node('details');a.className='bfs-week';a.append(node('summary','本週進度'));return a};
   window.current={active:true,day,review:false,state:{},e:{available:Object.fromEntries(rows.map(([k])=>[k,true])),dw:{},tw:{}},coreDone:false};
  },{day:D('2026-12-29')});
  await page.addScriptTag({content:renderer+';forestSceneDraw(document.getElementById("banaCourseP1Home"),current)'});
  const r=await page.evaluate(()=>{let sc=document.querySelector('.bfs-scene');let box=e=>{let r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,rows:getComputedStyle(e).gridTemplateRows,cols:getComputedStyle(e).gridTemplateColumns}};return {scene:box(sc),day:box(sc.querySelector('.bfs-day')),calendar:box(sc.querySelector('.bfc-calendar')),night:box(sc.querySelector('.bfs-night')),badge:box(sc.querySelector('.bfs-award')),cards:sc.querySelectorAll('.bfs-task').length,doc:document.documentElement.scrollWidth,viewport:innerWidth}});
  console.log(file,width,mode,JSON.stringify(r));
  if(process.env.SCREENSHOTS)await page.screenshot({path:process.env.SCREENSHOTS+'/'+device+'-'+width+'-'+(file.includes('desktop')?'desktop':'index')+'.png',fullPage:true});
  assert.equal(r.cards,6);
  if(process.env.BASELINE){assert(r.calendar.w<r.scene.w*.85||r.day.y>r.night.y||r.night.y<r.calendar.y+r.calendar.h-1,'1234 regression not reproduced');console.log('1234 regression reproduced');await page.close();continue;}
  for(const k of ['day','calendar']){assert(r[k].w>=r.scene.w-3,[file,width,k,'must span whole scene',r]);assert(r[k].h>0)}
  assert(r.calendar.y>=r.day.y+r.day.h-1,[file,width,'calendar below day',r]);assert(r.night.y>=r.calendar.y+r.calendar.h-1,[file,width,'night below calendar',r]);assert(r.badge.y>=r.calendar.y+r.calendar.h-1,[file,width,'badge below calendar',r]);
  if(!mode){assert(r.night.w>=r.scene.w-3);assert(r.badge.w>=r.scene.w-3);assert(r.badge.y>=r.night.y+r.night.h-1)}
  assert(r.doc<=r.viewport+1,[file,width,'horizontal overflow',r]);
  await page.close();
 }
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
