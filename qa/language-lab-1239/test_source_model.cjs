/* Pure source model regression: synthetic source records only, no account or network. */
'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
require('./data.js');const S=require('./source.js'),D=globalThis.BanaLanguageLabData1239;
const BOOK='大家的韓國語',m=(id,n=2)=>({id,sourceBook:BOOK,sourceLesson:n}),v=(id,term,definition,n=2)=>({...m(id,n),term,definition,bankId:'fixture-bank-'+n,bankName:'隔離假資料'}),l=(id,role,kr,zh)=>({id,role,kr,zh});
const g={...m('fixture-g-topic'),title:'은/는',groupId:'source:fixture-g-topic',raw:{meaning:'主題助詞',rule:'收音有無決定 은/는。',examples:[{kr:'저는 오늘 집에서 공부해요.',zh:'我今天在家學習。'}],contentBlocksVersion:1,notebookBlocks:[{type:'text',text:'原始假資料筆記'}]}};
const gObj={...m('fixture-g-object'),title:'을/를',groupId:'source:fixture-g-object',raw:{meaning:'受詞助詞',examples:[{kr:'커피를 마셔요.',zh:'喝咖啡。'}]}};
const dialogue={...m('fixture-d'),title:'假資料對話',grammarIds:[g.id,gObj.id],vocabIds:['k','h','c','o','me'],raw:{lines:[l('r1','A','저는 오늘 집에서 공부해요.','我今天在家學習。'),l('r2','B','지금 커피를 마셔요.','現在喝咖啡。'),l('r3','A','친구는 학교에 가요.','朋友去學校。'),l('r4','B','저는 집에서 집에서 쉬어요.','我在家，在家休息。')]}};
const fixture={grammar:[g,gObj],dialogue:[dialogue],vocabulary:[v('k','집','家'),v('h','오늘','今天'),v('c','커피','咖啡'),v('o','공부하다','學習'),v('me','저','我'),v('v1','가다','去'),v('v2','먹다','吃'),v('v3','마시다','喝水（非精確）'),v('v10','쓰다','寫；使用'),v('false','가다','以前',3)]};
const clone=x=>JSON.parse(JSON.stringify(x));
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.freeze(x);for(const v of Object.values(x))freeze(v);}return x;};
const original=JSON.stringify(fixture);freeze(fixture);
for(const value of ['','abc','한글・中文🙂','a'.repeat(130000)])assert.equal(S.sha256(value),crypto.createHash('sha256').update(value,'utf8').digest('hex'));
const r=S.build(fixture,D);assert.deepEqual(r.counts,{dialogue:1,blocks:2,verbs:4,particles:4});
assert.equal(JSON.stringify(fixture),original);
assert.deepEqual(r.items,{dialogue:r.dialogues,blocks:r.blocks,verbs:r.verbs,particles:r.particles});assert.equal(r.reason,null);
assert.deepEqual(r.dialogues[0].lines,dialogue.raw.lines.map(l=>[l.role,l.kr,l.zh]));
assert.equal(r.dialogues[0].sourceGrammar.id,g.id);assert.deepEqual(r.dialogues[0].sourceGrammar.original.notebookBlocks,g.raw.notebookBlocks);
assert.equal(r.dialogues[0].example.join(''),g.raw.examples[0].kr);
assert.equal(r.dialogues[0].source.lesson,2);assert.equal(r.dialogues[0].source.dialogueId,dialogue.id);
assert.deepEqual(r.dialogues[0].source.grammarIds,[g.id,gObj.id]);assert.equal(r.dialogues[0].words[0][2],'家');
assert.equal(r.dialogues[0].source.vocabIds.includes('o'),false,'lemma not present literally in source lines');
for(const q of r.dialogues[0].qs){assert.equal(q.choices.length,3);assert.equal(new Set(q.choices).size,3);assert.equal(q.answer,0);}
for(const x of [...r.blocks,r.dialogues[0].arrange]){assert(x.words.length>=3&&x.words.length<=8);assert.equal(new Set(x.words.map(w=>w.replace(/[.!?]+$/g,''))).size,x.words.length);assert.equal(dialogue.raw.lines.find(l=>l.id===x.source.lineIds[0]).kr,x.words.join(' '));assert(x.source.vocabIds.length);}
assert(!r.blocks.some(b=>b.source.lineIds.includes('r4')),'duplicate tokens refused');
assert(r.verbs.some(v=>v.base==='쓰다'&&v.zh==='寫；使用'));assert(!r.verbs.some(v=>v.base==='마시다'),'meaning mismatch is not automatically equivalent');
assert(!r.verbs.some(v=>v.source.vocabIds.includes('false')),'homograph not conflated');
for(const x of r.particles){assert(x.source.grammarIds.every(id=>fixture.grammar.some(g=>g.id===id)));assert(x.source.vocabIds.length);assert.equal(x.source.lesson,2);}
for(const t of ['dialogue','blocks','verbs','particles']){const ids=S.assessmentIds(r,t);assert(ids.size>0);assert([...ids].every(id=>S.validProgressId(t,id)));for(const other of ['dialogue','blocks','verbs','particles'].filter(x=>x!==t))assert([...ids].every(id=>!S.validProgressId(other,id)));assert(!S.validProgressId(t,'d-cafe-1'));assert(!S.validProgressId(t,'s_d_'+'a'.repeat(64)+'-4'));}
assert.deepEqual(S.build(clone(fixture),D),r,'stable across devices and readonly');
const mutated=clone(fixture);mutated.dialogue[0].raw.lines[0].zh='我今天在家讀書。';const after=S.build(mutated,D);assert.notEqual(after.dialogues[0].id,r.dialogues[0].id);assert(!S.assessmentIds(after,'dialogue').has(r.dialogues[0].qs[0].id),'old answer ID not accepted for changed content');assert.equal(after.verbs[0].id,r.verbs[0].id,'unrelated source edit does not alter verb progress');
const foreign=clone(fixture);for(const t of ['grammar','dialogue','vocabulary'])for(const row of foreign[t])row.sourceBook='TOPIK';assert.deepEqual(S.build(foreign,D).counts,{dialogue:0,blocks:0,verbs:0,particles:0});
assert.equal(S.build(null,D).reason,'SOURCE_UNAVAILABLE');
const invalidLesson=clone(fixture);for(const t of ['grammar','dialogue','vocabulary'])for(const row of invalidLesson[t])row.sourceLesson=null;assert.equal(S.build(invalidLesson,D).reason,'TEXTBOOK_SOURCE_NOT_FOUND');
const noLink=clone(fixture);noLink.dialogue[0].grammarIds=[];const nl=S.build(noLink,D);assert.equal(nl.counts.dialogue,0);assert(nl.reasons.dialogue.NO_LINKED_TEXTBOOK_GRAMMAR_EXAMPLE);
const noWords=clone(fixture);noWords.dialogue[0].vocabIds=[];const nw=S.build(noWords,D);assert.equal(nw.counts.dialogue,0);assert.equal(nw.counts.blocks,0);assert(nw.reasons.dialogue.NO_LINKED_TEXTBOOK_VOCABULARY);
const duplicate=clone(fixture);duplicate.dialogue[0].raw.lines[1].id='r1';assert.equal(S.build(duplicate,D).counts.dialogue,0);
const ambiguous=clone(fixture);ambiguous.dialogue[0].raw.lines[1].zh=ambiguous.dialogue[0].raw.lines[0].zh;ambiguous.dialogue[0].raw.lines[2].zh=ambiguous.dialogue[0].raw.lines[0].zh;assert.equal(S.build(ambiguous,D).counts.dialogue,0);
const invalid=clone(fixture);invalid.dialogue[0].raw.lines[1].zh='';assert.equal(S.build(invalid,D).counts.dialogue,0);
console.log('PASS source model: four independent source-backed pools, exact A/B and linked original notes, unique blocks, exact verb meaning and particle title/word evidence, immutable bank, SHA256 vectors and stable opaque IDs, absent source, stale/ambiguous content rejected; fixture only.');
