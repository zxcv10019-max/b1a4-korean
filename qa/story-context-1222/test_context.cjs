const fs=require('fs'),vm=require('vm'),assert=require('assert');
const s=fs.readFileSync(process.argv[2],'utf8');
const a=s.indexOf('root.BanaStoryGenerator=Object.freeze'),b=s.indexOf('root.BanaOfflineLockedStory=Object.freeze');
const start=s.lastIndexOf('<script>',a)+8,end=s.indexOf('</script>',b);
const root={}; const ctx=vm.createContext({console,globalThis:root,Math});
vm.runInContext(s.slice(start,end),ctx);
const x=s.indexOf('const reviewedDailyLexicon='),y=s.indexOf('async function createReview',x);
vm.runInContext('const root=globalThis;const G=root.BanaStoryGenerator;const iso=x=>String(x);'+s.slice(x,y)+';root.test=dailyReviewFallback;root.stock=sourceCatalog1221;root.stockContext=stockContext1221;root.reviewCategory=reviewCategory;',ctx);
const pairs1=[['아침','早上'],['목요일','星期四'],['덕분','多虧'],['모레','後天'],['월요일','星期一'],['일요일','星期日']];
const pairs2=[['점심','午餐'],['목소리','聲音'],['어린이날','兒童節'],['결혼식','婚禮'],['생일','生日'],['요일','星期幾']];
function check(pairs,source='daily'){
 let targets=pairs.map(([term,definition])=>({term,definition}));
 let story=root.test({source,day:20261228},[],targets,'D1',null,true,1);
 assert(story.questions.every(q=>q.choices.length===4&&new Set(q.choices).size===4&&q.answer>=0&&q.answer<4));
 assert(story.order.length===targets.length);
 return story;
}
for(const pairs of [pairs1,pairs2])for(const source of ['daily','topik']){
 const story=check(pairs,source); console.log(source, pairs.map(x=>x[0]).join(','),story.questions.length,'PASS',story.paragraphs.map(x=>x.plain).join(' / '));
}
let passed=0,failed=0,errors={},reason={};for(const row of root.stock){try{check([row.slice(0,2)]);passed++}catch(e){failed++;const why=/오늘은 .*에 대해 배워|이곳은 .*예요|이것은 .*예요|단어를 배워/u.test(row[2])?'generic-source':!root.stockContext({term:row[0],definition:row[1]},0)?'marker-not-verified':!row[4]&&!root.reviewCategory(row[0],row[1])?'no-category':'other';reason[why]=(reason[why]||0)+1;errors[e.code||e.message]=(errors[e.code||e.message]||0)+1}}
console.log(JSON.stringify({stock:root.stock.length,passed,failed,errors,reason}));
assert.throws(()=>check([['아침','汽車']]));
assert.equal(passed,1650,'all published-stock individual exact-sense rows must be covered');
assert.equal(passed+failed,1650);

let groupPass=0,groupFail=0,groupReasons={};for(let i=0;i<root.stock.length;i+=6){const rows=root.stock.slice(i,i+6);if(new Set(rows.map(r=>r[0])).size!==rows.length){groupFail++;groupReasons['duplicate-term']=(groupReasons['duplicate-term']||0)+1;continue;}try{check(rows.map(r=>r.slice(0,2)));groupPass++;}catch(e){groupFail++;groupReasons[e.code||e.message]=(groupReasons[e.code||e.message]||0)+1;}}console.log(JSON.stringify({groupPass,groupFail,groupReasons}));assert(groupPass>=270);

for(const alias of ['星期４','星期4','礼拜四','禮拜4','周4','週四（木曜日）','星期四／週4','木曜日','星期四（禮拜四）','星期四、禮拜四']){const p=pairs1.map(x=>x[0]==='목요일'?[x[0],alias]:x);check(p);check(p,'topik');}
for(const alias of ['星期６','禮拜6','礼拜六','週六（土曜日）','土曜日'])check([['토요일',alias]]);
for(const falseGloss of ['星期五','星期四／星期五','四個星期','四星期','星期四的早上','木材','木曜日（星期五）'])assert.throws(()=>check([['목요일',falseGloss]]));
console.log('PASS precise weekday aliases and contradictory wrong-date rejection');

for(const [term,alias] of [['아침','早飯（名詞）'],['점심','午間'],['목소리','說話的聲音'],['덕분','多虧某人或某事'],['모레','明天的下一天'],['요일','禮拜幾'],['결혼식','結婚的典禮'],['어린이날','儿童节'],['생일','生辰'],['볼펜','球珠筆'],['운전기사','駕駛員（N）'],['양산','太陽傘'],['한국어','韓國語（名詞）'],['필리핀','菲律賓共和國'],['토요일','星期六（土）'],['목요일','星期四（Thursday）'],['목요일','星期四（四）']])check([[term,alias]]);
for(const alias of ['星期四（土）','星期四（Friday）','星期四（五）','星期四（木曜日）／星期五'])assert.throws(()=>check([['목요일',alias]]));
assert.throws(()=>check([['아침','電車（名詞）']]));
console.log('PASS term-scoped variants, source annotations and contradictory date rejection');
