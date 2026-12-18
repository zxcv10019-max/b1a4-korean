const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright');
const fixture=`window.wordCarryFixture=()=>{
 const yesterday=muse17Day()-1, rows=Array.from({length:30},(_,i)=>['연습'+i,'測試字 '+i]), keys=rows.map(x=>x[0]);
 const passed=keys.slice(0,22), weak=keys.slice(22);
 muse17Store.wordDays ||= {};
 muse17Store.wordDays[yesterday]={keys, topikSyncRowsV1:rows, passed:[...keys], missed:[...weak], pos:0, quiz:true,mode:'dictation',passesByMode:{recognition:[...keys],dictation:passed},
 dictationRetestV1:{seen:[...keys],wrong:[...weak],retrySeen:[...weak],retryStarted:true}};
 const initialToday=JSON.stringify(muse17Store.wordDays[muse17Day()]??null);
 window.carryReady=()=>({onlyOld:initialToday===JSON.stringify(muse17Store.wordDays[muse17Day()]??null),data:muse17Store.wordDays[yesterday],active:tpGroupSession?.day,day:yesterday});
 window.carryFull=()=>{tpGroupSession=null;tdPreview=false;muse17DrawVocab();};
 window.carryGrade=(value)=>muse17VocabGrade(value);
 window.carryQuestion=()=>muse17WordQuestion?.word;
 window.carryNext=()=>{muse17WordQuestion=muse17WordFeedback=null;muse17DrawVocab();};
 window.carryPick=()=>{const q=tpGroupDeck(yesterday,2);return tpGroupStatus(q.data,q.scope).retry[0];};
 window.carryGroupGrade=(word,v)=>tpGroupAnswer(tpGroupSession,word,v,document.createElement('p'));
 window.carryGroupNext=()=>{tpGroupSession.feedback=null;tpGroupDraw(true);};
 window.banaCourseP1Topik.wordOpen(yesterday);
};`;
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});try{
 const p=await b.newPage({viewport:{width:1100,height:840}}), url='http://127.0.0.1:8897/index.html';
 const src=fs.readFileSync('stage.html','utf8').replace('function tpGroupDeck(day,index){',fixture+'\nfunction tpGroupDeck(day,index){');
 await p.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html; charset=utf-8',body:src}):r.abort());
 await p.goto(url);await p.evaluate(()=>wordCarryFixture());
 await p.locator('[data-tpfox-group="2"]').click();
 await p.getByRole('button',{name:'默寫第 3 組'}).click();
 assert.equal(await p.evaluate(()=>carryReady().active===carryReady().day),true);
 const group=await p.evaluate(()=>carryPick());await p.evaluate(w=>{carryGroupGrade(w,'틀렸어요');carryGroupNext();},group);
 assert.equal(await p.evaluate(()=>carryReady().data.passesByMode.dictation.length),22);
 await p.evaluate(()=>{const w=carryPick();carryGroupGrade(w,w.ko);});
 assert.equal(await p.evaluate(()=>carryReady().data.passesByMode.dictation.length),23);
 await p.evaluate(()=>carryFull());
 await p.evaluate(()=>{carryGrade('틀렸어요');carryNext();});
 assert.equal(await p.evaluate(()=>carryReady().data.passesByMode.dictation.length),23);
 for(let i=0;i<7;i++)await p.evaluate(()=>{const w=carryQuestion();if(!w)throw Error('no remaining word');carryGrade(w);carryNext();});
 const out=await p.evaluate(()=>carryReady());
 assert.equal(out.data.passesByMode.dictation.length,30); assert.equal(out.data.passesByMode.recognition.length,30);assert.equal(out.onlyOld,true);
 console.log('Past grouped entry stays open; missed retries continue from 22/30 to 30/30; today untouched.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
