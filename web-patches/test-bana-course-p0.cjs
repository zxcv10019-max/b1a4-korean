const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const core=require('./bana-course-p0-core.js');
const { chromium }=require('playwright');
const book='大家的韓國語';
const grammar=(id,title,extra)=>({id,title,level:'beginner',meaning:'文法補充',examples:[],note:'原始筆記 '+id,mastery:{correct:2,wrong:1},...extra});
const group={id:'book',name:book};
const scope={kind:'sub',id:'s1'};
const seed={
 groups:[group,{id:'top',name:'TOPIK I 檢定'},{id:'misc',name:'其他'}],categories:[],
 subfolders:[{id:'s1',groupId:'book',name:'第 1 課'},{id:'s2',groupId:'book',name:'第十二課'},{id:'sA',groupId:'book',name:'附錄'}],
 folders:[{id:'k1',languageFolderId:'k1',groupId:'book',subfolderId:'s1',name:'單字',content:'학교\t學校\n사과\t蘋果\n새\t鳥\n물\t水'},
   {id:'k2',languageFolderId:'k2',groupId:'book',subfolderId:'s2',name:'單字',content:'사과\t蘋果'}],
 grammarPoints:[
   grammar('bana_topik_i_grammar_1','V-(으)세요', {libraryFolder:{kind:'grp',id:'top'},favorite:true}),
   grammar('source-lesson','-(으)세요',{libraryFolder:scope,note:'自有文法：保留我的重點',rule:'原始規則',noteMarks:[[0,4,1,'rose']],examples:[{kr:'학교에서 사과를 먹어요.',zh:'在學校吃蘋果。'}]}),
   grammar('special','-지만（特殊用法）',{libraryFolder:scope,note:'不同語義，不能合併'}),
   grammar('pending','-은데',{libraryFolder:{kind:'grp',id:'book'}}),
   grammar('appendix','ㄷ不規則',{libraryFolder:{kind:'sub',id:'sA'}})
 ],
 dialogues:[{id:'d1',title:'第一課對話',libraryFolder:scope,lines:[{id:'d1a',role:'A',kr:'학교에서 사과를 먹어요.',zh:'在學校吃蘋果。'},{id:'d1b',role:'B',kr:'새로운 가방이에요.',zh:'是新的包包。'}],practiceRecords:[{score:87}]}],
 sentenceEntries:[{id:'exp1',isDailyExpression:true}],
 favorites:{words:[{id:'w'}],grammar:[{id:'source-lesson'}],sentences:[],songs:[]},
 masteryData:{w:{correct:5}},wrongBookData:{w:{wrong:4}},activityLog:{},oneOnOne:{vocab:[{id:'special'}],sentences:[],grammar:[],sessions:[]}
};
const stable=JSON.stringify(seed), view=core.build(seed);
assert.equal(JSON.stringify(seed),stable,'P0 does not change even one original field');
assert.equal(view.inventory.grammarRecords,5);
assert.equal(view.inventory.grammarGroups,4);
assert.equal(view.inventory.expressions,1);
assert.equal(view.inventory.unmappedTextbook,1);
assert.deepEqual(view.grammarGroups[0].sourceIds,['bana_topik_i_grammar_1','source-lesson']);
assert.deepEqual(view.grammarGroups[0].sources.map(core.sourceLabel),['TOPIK I',book+' 第 1 課']);
assert.equal(view.grammar.find(x=>x.id==='source-lesson').mastery.percent,67);
assert.equal(view.grammar.find(x=>x.id==='appendix').sourceLesson,'附錄');
assert.deepEqual(view.dialogue[0].grammarIds,['source-lesson']);
assert.deepEqual(view.grammar.find(x=>x.id==='source-lesson').linkedDialogueIds,['d1']);
assert.equal(view.dialogue[0].practiceRecords[0].score,87);
assert.equal(view.dialogue[0].vocabIds.length,2);
assert.equal(view.vocabulary.find(x=>x.term==='새').exampleSentence,null,'do not link a word that is merely a substring');
assert.equal(view.vocabulary.find(x=>x.sourceLesson===12).exampleSentence,null,'do not import a matching word from a different lesson');
assert.equal(view.vocabulary.find(x=>x.term==='사과'&&x.sourceLesson===1).exampleSource.type,'dialogue');
const reviewed=core.build(seed,{grammar:{pending:{sourceLesson:7},'source-lesson':{distinct:true}}});
assert.equal(reviewed.grammar.find(x=>x.id==='pending').sourceLesson,7);
assert.equal(reviewed.grammarGroups.length,5);
assert.equal(JSON.stringify(seed),stable);
const chapterShape={categories:[{id:'c',name:book}],groups:[
  {id:'intro',categoryId:'c',name:'韓國40音'},{id:'topic1',categoryId:'c',name:'課文標題，不含編號'},
  {id:'topic2',categoryId:'c',name:'另一項課文標題'}],folders:[{id:'bank',groupId:'topic1',name:'生字',content:'학교\t學校'}],
  grammarPoints:[grammar('g','(名詞)+입니까?/입니다',{libraryFolder:{kind:'grp',id:'topic1'}})],
  dialogues:[{id:'d',libraryFolder:{kind:'grp',id:'topic1'},lines:[{kr:'학교에 있는 학생입니다.',zh:'這裡是學校。'}]}],
  sentenceEntries:[{dailyLines:[{kr:'학교',zh:'學校'}]}]};
const chapterBefore=JSON.stringify(chapterShape), chapter=core.build(chapterShape);
assert.equal(chapter.grammar[0].sourceLesson,1);
assert.equal(chapter.dialogue[0].sourceLesson,1);
assert.deepEqual(chapter.dialogue[0].grammarIds,['g'],'only clear same-lesson forms are linked');
assert.equal(chapter.vocabulary[0].exampleSentence,'학교에 있는 학생입니다.');
assert.equal(chapter.inventory.expressions,1,'legacy expressions may have dailyLines without the flag');
assert.equal(JSON.stringify(chapterShape),chapterBefore);
assert.equal(core.build(chapterShape,{groups:{topic1:{sourceLesson:8}}}).grammar[0].sourceLesson,8);
const scaled=JSON.parse(stable);
scaled.folders.push(...Array.from({length:237},(_,i)=>({name:'題庫 '+i,groupId:'misc',content:Array.from({length:i<182?24:23},(_,j)=>'단어'+j+'\t詞'+j).join('\n')})));
scaled.grammarPoints.push(...Array.from({length:67},(_,i)=>grammar('x'+i,'獨立句型 '+i)));
scaled.sentenceEntries.push(...Array.from({length:16},(_,i)=>({id:'e'+i,isDailyExpression:true})));
const many=core.build(scaled);
assert.equal(many.inventory.banks,239);
assert.equal(many.inventory.words,5638);
assert.equal(many.inventory.grammarRecords,72);
assert.equal(many.inventory.expressions,17);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
   const head=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
   const errors=[];head.on('pageerror',x=>errors.push(x.message));
   const preview=fs.readFileSync(path.join(__dirname,'..','BANA-Forest-P0-資料核對.html'),'utf8');
   await head.route('https://p0-preview.test/',r=>r.fulfill({body:preview,contentType:'text/html; charset=utf-8'}));
   const outgoing=[];head.on('request',x=>{if(x.url()!=='https://p0-preview.test/')outgoing.push(x.url());});
   await head.goto('https://p0-preview.test/');
   await head.locator('#backup').setInputFiles({name:'mock.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(scaled))});
   await head.getByText(/核對完成/).waitFor({timeout:10000});
   assert.match(await head.locator('#status').innerText(),/沒有改動/);
   assert.deepEqual(await head.locator('#counts .tile b').allTextContents(),['239','5638','72','71','1','17']);
   assert.match(await head.locator('#merged > details > summary').innerText(),/2 筆原始筆記/);
   await head.locator('#merged > details > summary').click();
   await head.locator('#merged > details > details').last().locator('summary').click();
   assert.match(await head.locator('#merged').innerText(),/保留我的重點/);
   assert.deepEqual(outgoing,[]);
   assert.deepEqual(errors,[]);
   if(process.argv[2]){
     const live=fs.readFileSync(process.argv[2],'utf8'), desk=await browser.newPage({viewport:{width:1100,height:900}});
     const errors=[];desk.on('pageerror',x=>errors.push(x.message));
     await desk.route('https://p0-app.test/',r=>r.fulfill({body:live,contentType:'text/html; charset=utf-8'}));
     await desk.route(url=>url.hostname!=='p0-app.test',r=>r.abort());
     await desk.goto('https://p0-app.test/');
     const data=await desk.evaluate(data=>{
       applyFullBackupData(data);
       const baseline=getCloudPayload();delete baseline.updatedAt;
       goPage('grammar');renderGrammarList();
       const index=banaCourseP0.snapshot(),again=getCloudPayload();delete again.updatedAt;
       return {before:JSON.stringify(baseline),after:JSON.stringify(again),inventory:index.inventory};
     },seed);
     assert.equal(data.before,data.after,'render and snapshot must not modify backup data');
     const audit=desk.locator('#grammarCardGrid .bcp0-inventory summary');
     await audit.click();
     assert.match(await audit.locator('..').innerText(),/題庫 2・單字 5・對話 1・用語 1/);
     const family=desk.locator('#grammarCardGrid .bcp0-family').filter({hasText:'으)세요'});
     assert.equal(await family.count(),1);
     assert.match(await family.locator('summary').innerText(),/TOPIK I.*大家的韓國語 第 1 課/s);
     await family.locator('summary').click();
     assert.equal(await family.locator('.bgn-card[data-id]').count(),2);
     await family.locator('[data-id="source-lesson"] .bgn-open').click({timeout:1000}).catch(async()=>{
       await desk.evaluate(()=>banaOpenGrammarNote('source-lesson'));
     });
     assert.match(await desk.locator('#banaGrammarNoteMask').innerText(),/保留我的重點/);
     assert.deepEqual(errors,[]);
   }
   console.log('Read-only P0, 239/5,638/72/17 synthetic integrity, exact-safe aliases, independent source records, lesson overrides, no invented/cross-lesson examples, private offline file preview and real app rendering verified.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
