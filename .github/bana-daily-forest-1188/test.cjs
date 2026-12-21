const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
for(const n of ['core','cloud','ui'])new vm.Script(fs.readFileSync(n+'-1188.js','utf8'));
require('./core-1188.js');
const c=global.BanaDailyReleaseCore;
const pairs=(x,n)=>Array.from({length:n},(_,i)=>[x+i,'詞義'+i]);
const today=[['배탈','肚子痛'],['상처','傷口'],['콧물','鼻水'],...pairs('T',27)];
const old={id:'old',uid:'real',day:'2026-12-21',status:'active',topikStamp:'same',topik:today,archive:{variants:[{ids:['original']}]},readbacks:{web:'1186',windows:'1186',android:'1186'},words:[['가정주부','家庭主婦'],['점원','店員'],['눈','雪'],['주부','家庭主婦'],...pairs('D',26)],answers:{ko:['가정주부','눈'],zh:['눈'],missed:['점원']}};
const snapshot={uid:old.uid,date:old.day,server:true,pending:false,topikStamp:old.topikStamp,topik:old.topik,receipt:old,mastered:[['가정주부','家庭主婦；家庭主婦角色'],['눈','眼睛']]};
const call=(s=snapshot,pool=[['배탈','肚子痛'],['상처','不同中文'],['은전기가','司機'],...pairs('N',7)])=>c.reduce({kind:'refresh-fresh',uid:old.uid,day:old.day,proof:{id:'old'},source:{id:'new',mastered:[['점원','店員']],pool}},s);
test('Exclude all known matches and overlaps, keep other senses and different Korean, replace only needed slots',()=>{
 const r=call();
 assert.equal(r.words.length,30);assert.equal(r.fresh1188.removed,2);
 assert.deepEqual(r.words.slice(0,2),[['눈','雪'],['주부','家庭主婦']]);
 assert.ok(r.words.some(w=>w.join()==='상처,不同中文'));assert.ok(!r.words.some(w=>['가정주부','점원','배탈','은전기가'].includes(w[0])));
 assert.deepEqual(r.topik,old.topik);assert.deepEqual(r.archive,old.archive);
 assert.deepEqual(r.fresh1188.previousAnswers,old.answers);assert.deepEqual(r.fresh1188.previousWords,old.words);
 assert.deepEqual(r.answers.ko,['눈']);assert.deepEqual(r.answers.zh,['눈']);
 assert.ok(c.acknowledged('refresh-fresh',r,r,{id:'old'}));
 assert.throws(()=>call({...snapshot,receipt:r}),/receipt-or-topik-changed/);
 assert.throws(()=>call({...snapshot,receipt:{...old,status:'pending'}}),/fresh-guard/);
 assert.throws(()=>call(snapshot,[]),/shortage/);
});
test('All three content targets keep the two original direct routes, with no reallocation console',()=>{
 for(const [name,target] of Object.entries({index:'web',desktop:'windows',android:'android'})){
  const h=fs.readFileSync(path.join(process.env.BANA_STAGE,name+'.html'),'utf8');
  assert.ok(h.includes('bana-forest-sprites-v1.png'));assert.ok(h.includes('bfs-word-pair'));
  assert.match(h,/<meta name="bana-content-version" content="1188">/);
  assert.ok(h.includes('<meta name="bana-content-target" content="'+target+'">'));
  assert.ok(h.includes("entry.onclick=()=>launch(task,p.day)"));
  assert.ok(h.includes("tally.firstChild.nodeValue=r.passed+'/'+r.total"));
  assert.ok(h.includes("window.banaDailyWords?.courseP1Open"));assert.ok(h.includes("topik.wordOpen(day)"));
  assert.ok(h.includes('bana-daily-forest-layout-1188'));
  assert.ok(!h.includes('兩台裝置安排了不同教材'));assert.ok(!h.includes('恢復同一份已核對候選清單'));
 }
});
