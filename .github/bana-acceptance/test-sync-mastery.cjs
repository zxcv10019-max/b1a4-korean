/* Offline acceptance harness. Loads the actual SDK/model/transport from the staged HTML.
 * Use: node test-sync-mastery.cjs <staged-html> [evidence.json]
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto, createHash } = require('node:crypto');

const htmlPath = path.resolve(process.argv[2] ||
  path.join(__dirname, '../BANA-integrated-stories/investigation-1183/preview.html'));
const evidencePath = path.resolve(process.argv[3] || path.join(__dirname, 'evidence-sync-mastery.json'));
const html = fs.readFileSync(htmlPath, 'utf8');
const sha = x => createHash('sha256').update(x).digest('hex');
const canon = x => {
  if (Array.isArray(x)) return '[' + x.map(canon).join(',') + ']';
  if (x && typeof x === 'object' && !ArrayBuffer.isView(x))
    return '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + canon(x[k])).join(',') + '}';
  if (ArrayBuffer.isView(x)) return JSON.stringify(Buffer.from(x).toString('base64'));
  return JSON.stringify(x);
};
const hex = x => sha(canon(x));
const plain = x => JSON.parse(JSON.stringify(x));
const start = Math.floor(Date.parse('2026-12-21T00:00:00Z') / 86400000);
const date = d => new Date(d * 86400000).toISOString().slice(0, 10);
const sourceScripts = [];
function grab(label, match) {
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const list = scripts.filter(([, att, body]) => match(att, body));
  assert.equal(list.length, 1, 'expected exactly one staged ' + label + ' script: ' + list.length);
  sourceScripts.push([label, list[0][2]]);
}
grab('shard-sdk', att => /\bid="bana-sync-v2-shards-client"/.test(att));
grab('story-model', (_, b) => b.includes('BANA_STORY_FLOW_MODEL_V1') && b.includes('root.BANAStoryModel=Object.freeze'));
grab('story-generator', (_, b) => /root\.BanaStoryGenerator=Object\.freeze/.test(b));
grab('story-fixture', (_, b) => /root\.BanaStoryDemo=Object\.freeze/.test(b));
grab('story-transport', (_, b) => /root\.BanaStorySync=Object\.freeze/.test(b));

const report = {
  scope: 'isolated synthetic account; independent VM clients with actual staged shard SDK; memory-backed driver, not production Firebase or physical devices',
  artifact: { path: htmlPath, sha256: sha(html), version: html.match(/bana-content-version" content="(\d+)"/)?.[1] || null },
  simulatedDates: [0, 1, 2, 6].map(d => date(start + d)),
  results: [], evidence: {}
};
let failures = 0;
async function test(name, input, expected, fn) {
  try {
    const actual = await fn();
    report.results.push({ name, input, expected, actual, status: 'PASS', evidence: 'evidence-sync-mastery.json#' + name });
    console.log('PASS ' + name + ': ' + (typeof actual === 'string' ? actual : JSON.stringify(actual)));
  } catch (error) {
    failures++;
    report.results.push({ name, input, expected, actual: error?.stack || String(error), status: 'FAIL', evidence: 'evidence-sync-mastery.json#' + name });
    console.error('FAIL ' + name + ': ' + (error?.stack || error));
  }
}
const uid = 'isolated-story-acceptance';
const pointer = 'banaSyncV2/' + uid + '/pointers/active';
const docs = new Map();
let writes = [];
function client(label) {
  const state = { label, account: uid, owner: uid, flag: false, decision: null, transactions: 0 };
  const mem = vm.createContext({ crypto: webcrypto, TextEncoder, TextDecoder, Uint8Array, console });
  for (const [label, script] of sourceScripts) vm.runInContext(script, mem, { filename: htmlPath + '#' + label });
  const backend = {
    uid: () => state.account,
    read: async key => docs.get(key) ?? null,
    watch: () => () => {},
    createMissing: async (add, compare) => {
      for (const { path, data } of add) {
        if (docs.has(path)) assert.ok(compare(docs.get(path), data), 'immutable content hash collision');
        else { docs.set(path, data); writes.push({ client: label, kind: 'shard-document', path }); }
      }
    },
    transaction: async work => {
      state.transactions++;
      return await work({
        read: async p => docs.get(p) ?? null,
        put: (p, v) => {
          assert.equal(p, pointer, 'only active pointer may be written through transaction');
          docs.set(p, v);
          writes.push({ client: label, kind: 'pointer-update', path: p });
        }
      });
    }
  };
  Object.assign(mem, { uid, backend, getOwner: () => state.owner, checkWrite: () => state.decision ? state.decision() : state.flag, start });
  vm.runInContext(`
    globalThis.store = BanaContentStore.buildStore({ uid, driver:backend, lanePlan:BanaLanePlan, canonical:BanaShardPlan.canonical });
    globalThis.logical = BanaV2Logical.logical({ uid, currentUid:backend.uid, store, canonical:BanaShardPlan.canonical });
    globalThis.bridge=BanaStorySync.transport({ uidNow:backend.uid, refFor:logical.refs, transaction:logical.transaction,
      storage:{getItem:k=>k==='banaSyncOwner'?getOwner():null}, writeAllowed:checkWrite });
  `, mem);
  return { state, mem, exec: js => vm.runInContext(js, mem) };
}
const fixture = {
  folders: Array.from({ length: 239 }, (_, bank) => ({
    id: 'isolated-bank-' + bank,
    title: '測試題庫 ' + bank,
    words: Array.from({ length: bank < 141 ? 24 : 23 }, (_, i) => ({
      id: 'fixture-word-' + bank + '-' + i, source: '既有題庫',
      ko: '기존 단어 예문을 유지합니다. ' + bank + '-' + i, zh: '既有單字釋義不可被故事流程改寫。' + bank + '-' + i
    }))
  })),
  grammarPoints: Array.from({ length: 72 }, (_, i) => ({ id: 'f-grammar-' + i, reviewed: i % 3 === 0 })),
  dialogues: Array.from({ length: 18 }, (_, i) => ({ id: 'f-dialogue-' + i, score: i })),
  stats: { attempts: 238, dailyStreak: 5 },
  masteryData: { originalCourse: { alreadyLearned: ['나무', '바다'], attempts: [1, 2, 3] } },
  _banaCourseP1V1: '{ "shape": "left exactly as-is", "passed": true }',
  _banaDailyMustProgressV1: JSON.stringify({ '2026-12-20': { ids: ['원래', '저장'], passed: ['저장'] } }),
  _banaDailyMustCheck15V1: JSON.stringify({ originalAttempt: [['원래', true, 123]] }),
  _banaTopikCompactV2: 'original-topik-packet-fixture',
  _banaTopikWordHistoryV1: 'original-cross-day-history-fixture',
  _banaWeeklyDaily150V1: '{ "score": 95, "tested": 150 }'
};
const counts = x => ({ banks: x.folders.length, words: x.folders.reduce((n, f) => n + f.words.length, 0), priorAttempts: x.stats.attempts });
const dbDigest = () => hex(Object.fromEntries(docs));
async function run() {
  const phone = client('phone'), web = client('web'), observer = client('observer');
  const { mem:p } = phone, { mem:w } = web, { mem:o } = observer;
  p.fixtureJSON = JSON.stringify(fixture);
  const typed = phone.exec(`(() => {
    const out = Object.fromEntries(Object.entries(JSON.parse(fixtureJSON)).map(([k,v])=>[k,BanaV2Logical.encode(v)]));
    out._legacyOpaque = {timestampValue:'2026-12-20T08:00:00.000Z'};
    return out;
  })()`);
  const before = await p.store.stage(typed, {});
  docs.set(pointer, { schema: 2, revision: before.revision, base: before.revision });
  for (const {mem} of [phone, web, observer]) await mem.logical.initialize(()=>{});
  const field = p.BanaStorySync.FIELD;
  assert.equal(field, '_banaStoryProgressV1');
  const old = Object.fromEntries(Object.entries(typed).map(([k,v]) => [k,hex(v)]));
  const baselineCounts = counts((await o.logical.refs(uid).get()).data());
  assert.deepEqual(baselineCounts, { banks:239, words:5638, priorAttempts:238 });
  report.evidence.legacyHashBefore = hex(typed);
  report.evidence.legacyFieldsSHA256Before = old;
  report.evidence.fixtureBefore = baselineCounts;
  const beforeLane = plain(docs.get('banaSyncV2/'+uid+'/versions/'+before.revision).laneRevisions);
  const initialDocuments = docs.size;
  // 5,638 full word objects should exercise the actual multi-document shard plan.
  assert.ok([...docs.keys()].filter(k => /\/lanes\/folders\/.*\/chunks\//.test(k)).length >= 2,
    'fixture must force real folder lane splitting');
  phone.exec(`
    globalThis.progress = BANAStoryModel.empty();
    globalThis.batch=BANAStoryModel.register(progress,{day:start,week:start,source:'daily',
      rows:BanaStoryDemo.rows.map(([ko,zh])=>({ko,zh})),dailyBudget:12})[0];
    batch.targets=BanaStoryDemo.rows.map(([ko],i)=>({...batch.targets.find(x=>x.ko===ko),track:i<2?'core':'recognition'}));
    batch.stories.D1=BanaStoryDemo.story('D1');
    batch.complete.D1=start;
    batch.answered.D1={submitted:true,responses:Object.fromEntries(batch.stories.D1.questions.map((q,i)=>[i,q.answer])),practice:{}};
    for(const word of batch.targets.slice(0,2)){
      BANAStoryModel.record(progress,word,'zh',start,true);
      BANAStoryModel.record(progress,word,'ko',start,true);
    }
  `);
  await test('stop-before', { switch: 'off', client: 'phone', phase: 'D1', words: 6 }, 'zero document or pointer writes, no story field', async () => {
    const initial= dbDigest(), markers=writes.length, nt=p && phone.state.transactions;
    await assert.rejects(p.bridge.submit(uid,p.progress), /story-progress-writes-off/);
    assert.equal(dbDigest(),initial);
    assert.equal(writes.length,markers);assert.equal(phone.state.transactions,nt);
    assert.ok(!Object.hasOwn((await o.store.active()).fields, field));
    return { untouchedDatabaseSha256: initial, newDocuments:docs.size-initialDocuments, writes:writes.length-markers, storyFieldPresent:false };
  });
  await test('enabled-day1-day2', { switch: 'on', clients: ['phone','web'], dates:[date(start),date(start+1)], targets:plain(p.batch.targets.map(w=>w.ko)) },
    'same six targets and batch ID across independently initialized clients, new D2 scene and order, with D1 receipt persisted', async()=>{
    phone.state.flag=true;
    const accepted=await p.bridge.submit(uid,p.progress);
    assert.equal(accepted.batches[start].daily[0].complete.D1,start);
    w.v= w.BanaStorySync.canonical(await w.bridge.read(uid));
    web.exec('globalThis.remote=BanaStorySync.withLocal(BANAStoryModel.empty(),BanaStorySync.decode(v));');
    assert.equal(w.BANAStoryModel.due(w.remote,start,'daily').length,0);
    const [d2]=w.BANAStoryModel.due(w.remote,start+1,'daily');
    assert.equal(d2.phase,'D2');
    assert.equal(d2.batch.id,p.batch.id);
    assert.deepEqual(plain(d2.batch.targets),plain(p.batch.targets));
    assert.deepEqual(plain(d2.batch.answered.D1.responses),plain(p.batch.answered.D1.responses));
    for(const word of d2.batch.targets.slice(0,2)){
      const status=w.BANAStoryModel.status(w.remote,word);
      assert.deepEqual(plain(status.dates),[start]);assert.equal(status.mastered,false);
    }
    const d1=d2.batch.variants.D1;
    const newStory=w.BanaStoryDemo.story('D2',d1);
    assert.notEqual(newStory.scene,d1.scene);
    assert.notEqual(newStory.order.join(','),d1.order.join(','));
    return { batch:d2.batch.id, targets:plain(d2.batch.targets.map(x=>x.ko)), phoneD1:date(start), websitePhase:d2.phase, websiteDate:date(d2.scheduled), scenes:[d1.scene,newStory.scene], permutations:[plain(d1.order),plain(newStory.order)], sameAnswerReceipt:true,coreCreditsAfterSync:1,masteredAfterSync:false };
  });
  await test('only-new-field-and-legacy-sha256', { switch:'on', banks:239, words:5638, priorAttempts:238 },
    'exactly _banaStoryProgressV1 added; every original field digest, baseline quantity and all non-story lane hashes unchanged', async()=>{
    const restored=(await o.store.active()).fields;
    assert.deepEqual(Object.keys(restored).filter(k=>!Object.hasOwn(typed,k)), [field]);
    const prior=Object.fromEntries(Object.entries(restored).filter(([k])=>k!==field));
    const after=Object.fromEntries(Object.entries(prior).map(([k,v])=>[k,hex(v)]));
    assert.deepEqual(after,old);
    assert.equal(hex(prior), report.evidence.legacyHashBefore);
    const afterCounts=counts((await o.logical.refs(uid).get()).data());
    assert.deepEqual(afterCounts,baselineCounts);
    const afterLane=plain(docs.get('banaSyncV2/'+uid+'/versions/'+docs.get(pointer).revision).laneRevisions);
    for(const [lane,digest] of Object.entries(beforeLane)) if(lane!=='legacy-extra')assert.equal(afterLane[lane],digest);
    report.evidence.legacyFieldsSHA256After=after;
    report.evidence.legacyHashAfter=hex(prior);
    return { added:[field], existingFieldsCompared:Object.keys(old).length, unchanged:afterCounts, beforeAndAfterSHA256:hex(prior), modifiedLanes:Object.keys(afterLane).filter(k=>afterLane[k]!==beforeLane[k]) };
  });
  await test('stop-race-and-again', { switch:'on→off during save, then off', proposed: 'D2 next answer', client: 'phone' },
    'both write attempts leave exact online hash, active pointer, and document count unchanged', async()=>{
    const initial=dbDigest(),markers=writes.length,oldRev=docs.get(pointer).revision, count=docs.size;
    const p2=phone.exec(`(() => {
      const next=JSON.parse(JSON.stringify(progress));const w=next.batches[start].daily[0].targets[0];
      BANAStoryModel.record(next,w,'ko',start+1,true);BANAStoryModel.record(next,w,'zh',start+1,true);return next;
    })()`);
    let switchChecks=0;
    phone.state.decision=()=>++switchChecks===1;
    await assert.rejects(p.bridge.submit(uid,p2),/story-progress-writes-off/);
    phone.state.decision=null;phone.state.flag=false;
    await assert.rejects(p.bridge.submit(uid,p2),/story-progress-writes-off/);
    assert.equal(switchChecks,2);
    assert.equal(writes.length,markers);assert.equal(docs.size,count);
    assert.equal(docs.get(pointer).revision,oldRev);assert.equal(dbDigest(),initial);
    assert.equal((await w.bridge.read(uid)).answers[p.batch.targets[0].id][start+1],undefined);
    return { switchChecks, rejectedTwice:true, writeCount:0, androidPendingNotUploaded:true, unchangedOnlineSha256:initial };
  });
  await test('repeat-and-account-isolation', { switch:'on', duplicate:'same D1', wrongOwner:'different account' }, 'duplicate is idempotent and other owner cannot read or write', async()=>{
    const initial=dbDigest(), markers=writes.length;
    phone.state.flag=true;
    await p.bridge.submit(uid,p.progress);
    phone.state.owner='another-account';
    await assert.rejects(p.bridge.submit(uid,p.progress), /story-progress-owner/);
    await assert.rejects(p.bridge.read(uid), /story-progress-owner/);
    phone.state.owner=uid;
    assert.equal(writes.length,markers);assert.equal(dbDigest(),initial);
    return { repeatWrites:0, wrongOwnerReadRejected:true, wrongOwnerWriteRejected:true };
  });
  await test('core-3-dates', { track:'核心字', D1:'repeat both modes 5 times and one error', D2:'both correct', D3:'both correct' },
    'same-day repeats count as one; two days not mastered; third distinct date achieves mastery', async()=>{
    const result=phone.exec(`(() => {
      const s=BANAStoryModel.empty(),word={id:'우산',track:'core',first:start},M=BANAStoryModel;
      for(let i=0;i<5;i++){M.record(s,word,'zh',start,true);M.record(s,word,'ko',start,true);}
      M.record(s,word,'ko',start,false);
      const afterD1=M.status(s,word);
      M.record(s,word,'zh',start+1,true);M.record(s,word,'ko',start+1,true);
      const afterD2=M.status(s,word);
      M.record(s,word,'zh',start+2,true);M.record(s,word,'ko',start+2,true);
      return [afterD1,afterD2,M.status(s,word)];
    })()`);
    assert.deepEqual(Array.from(result,x=>x.mastered), [false,false,true]);
    assert.deepEqual(Array.from(result,x=>x.dates.length), [1,2,3]);
    return plain(result).map((x,i)=>({ phase:['D1','D2','D3'][i], creditedDates:x.dates.map(date), mastered:x.mastered }));
  });
  await test('recognition-audio-context', { track:'認讀字', D1:'zh/audio/context/ko attempts', D2:'zh, wrong then correct audio', 'D3/D6':'context attempted early', D7:'new unhighlighted context correct' },
    'D1 cannot be credited; D2 without correct audio not enough; D3/D6 context rejected; only D2 reading & listening and D7 context yields mastery', async()=>{
    const o=phone.exec(`(() => {
      const M=BANAStoryModel,s=M.empty(),w={id:'비',track:'recognition',first:start};
      const mode=(m,d,ok=true)=>M.record(s,w,m,start+d,ok);
      const sameDay=[mode('zh',0),mode('listen',0),mode('context',0),mode('ko',0)];
      const afterD1=M.status(s,w);
      mode('zh',1);mode('listen',1,false);const wrongAudio=M.status(s,w);
      mode('listen',1,true);const afterD2=M.status(s,w);
      const earlyContext=[mode('context',2),mode('context',5)];const beforeD7=M.status(s,w);
      const allowedOnD7=mode('context',6);const afterD7=M.status(s,w);
      return {sameDay,afterD1,wrongAudio,afterD2,earlyContext,beforeD7,allowedOnD7,afterD7};
    })()`);
    const x=plain(o);
    assert.deepEqual(x.sameDay,[false,false,false,false]);
    assert.equal(x.afterD1.mastered,false);assert.equal(x.wrongAudio.listen,false);
    assert.equal(x.afterD2.zh,true);assert.equal(x.afterD2.listen,true);assert.equal(x.afterD2.mastered,false);
    assert.deepEqual(x.earlyContext,[false,false]);assert.equal(x.beforeD7.mastered,false);
    assert.equal(x.allowedOnD7,true);assert.equal(x.afterD7.mastered,true);
    return { sameDayRejected:x.sameDay.every(v=>!v), incorrectAudioNotCredited:!x.wrongAudio.listen, prematureContextRejected:x.earlyContext.every(v=>!v), D1:x.afterD1.mastered,D2:x.afterD2.mastered,D6:x.beforeD7.mastered,D7:x.afterD7.mastered };
  });
  await test('schedule-1-2-3-7', { date:date(start), group:'fixed six', completes:['D1','D2','D3','D7'] }, 'phases become available exactly in order on four simulated dates; no repeat during same day or early day 7', async()=>{
    const phases=plain(phone.exec(`(() => {
      const M=BANAStoryModel,s=JSON.parse(JSON.stringify(progress)),b=s.batches[start].daily[0];b.complete={};
      const report=[];
      for(let offset=0;offset<8;offset++){
        const due=M.due(s,start+offset,'daily');
        report.push({offset,phase:due[0]?.phase||null});
        if(due.length)b.complete[due[0].phase]=start+offset;
        if(M.due(s,start+offset,'daily').length)throw Error('same day phase repeated');
      }
      return report;
    })()`));
    assert.deepEqual(phases.map(x=>x.phase),['D1','D2','D3',null,null,null,'D7',null]);
    return phases.map(x=>[date(start+x.offset),x.phase]);
  });
}
(async()=>{
  try { await run(); }
  catch(e) {
    failures++;report.results.push({ name:'fixture-setup', input:htmlPath, expected:'staged SDK initializes isolated fixture', actual:e?.stack||String(e), status:'FAIL' });
    console.error(e);
  }
  report.result = failures ? 'FAIL' : 'PASS';
  fs.writeFileSync(evidencePath, JSON.stringify(report,null,2)+'\n');
  console.log('Evidence: ' + evidencePath + ' — ' + report.result + ', ' + report.results.length + ' checks');
  process.exitCode = failures ? 1 : 0;
})();
