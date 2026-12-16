/* BANA_COURSE_P0_V1: read-only projection; never mutate original backup records. */
(function(root){
'use strict';
const BOOK='大家的韓國語',TOPIK='TOPIK 檢定',OTHER='其他';
const array=x=>Array.isArray(x)?x:[];
const text=x=>typeof x==='string'?x.normalize('NFKC').trim():'';
const integer=x=>Number.isSafeInteger(x)&&x>=0?x:0;
const list=x=>[...new Set(x.filter(Boolean))];
const normalize=x=>text(x).toLowerCase().replace(/[\s\-–—()（）·ㆍ／/、,，:：]/g,'');
const sameLine=x=>text(x).replace(/[\s.!?。！？]+/gu,'');
const INTRO='發音導入';
const lesson=x=>x===INTRO||/^(?:韓國|韓語|韓文)\s*40\s*音$/.test(text(x))?INTRO:x==='附錄'||/附錄|부록|appendix/i.test(text(x))?'附錄':
  Number.isInteger(Number(x))&&Number(x)>=1&&Number(x)<=13?Number(x):null;
const aliases=[
  ['polite-request','-(으)세요','으세요/세요','세요/으세요','-(으)세요 / -세요'],
  ['copula','이에요/예요','예요/이에요','N이에요/예요','이에요 / 예요 (名詞＋是)'],
  ['ability','-(으)ㄹ 수 있어요/없어요','-(으)ㄹ 수 있어요/없다','-(으)ㄹ 수 있다/없다','-(으)ㄹ 수 있다 / -(으)ㄹ 수 없다'],
  ['contrast','-지만','지만'],
  ['future','-(으)ㄹ 거예요','-을 거예요/-ㄹ 거예요','-ㄹ 거예요/-을 거예요','-(으)ㄹ 거에요'],
  ['past','-았/었어요','-았어요/-었어요','-었어요/-았어요','-았/었/했어요','-았어요/었어요/했어요'],
  ['d-irregular','ㄷ不規則','ㄷ 불규칙','ㄷ不規則變化','ㄷ不規則活用']
];
const grammarKey=x=>normalize(text(x).replace(/^V(?=[-(])/i,'').replace(/\((?:名詞|動詞|形容詞|動、形|動詞、形容詞)\)/gu,'').replace(/[~～]/gu,''));
const confirmedVariants=[
  ['polite-request','세요/으세요','(動詞)세요/으세요;(動詞)지 마세요'],
  ['copula','(名詞)예요/이예요','(名詞)예요/이에요'],
  ['ability','-(으)ㄹ 수 있어요','(動詞)ㄹ/을 수 있다/없다'],
  ['future','(動詞)ㄹ/을 거예요'],
  ['d-irregular','「ㄷ不規則」的變化','「ㄷ」不規則變化']
];
const known=new Map([...aliases,...confirmedVariants].flatMap(([id,...forms])=>forms.map(k=>[grammarKey(k),id])));
// Only link clear forms in the same lesson. Keep uncertain morphology unlinked.
const dialogueForms=[
  [/입니까.*입니다|입니다.*입니까/u,/[가-힣]+(?:입니다|입니까)(?=\s|[.?!]|$)/u],
  [/은\/는.*입니다/u,/[가-힣]+[은는]\s+[^.?!]*입니다(?=\s|[.?!]|$)/u],
  [/이\/가.*아닙니다/u,/[가-힣]+[이가]\s+[^.?!]*아닙니다(?=\s|[.?!]|$)/u],
  [/이\/가\s*있습니다\/없습니다/u,/[가-힣]+[이가]\s+(?:있습니다|없습니다)(?=\s|[.?!]|$)/u],
  [/地點.*位置.*에 있습니다/u,/[가-힣]+에\s+있습니다(?=\s|[.?!]|$)/u],
  [/에서.*을\/를.*(?:ㅂ|ᄇ)니다/u,/[가-힣]+에서\s+[^.?!]*[을를]\s+[^.?!]*니다(?=\s|[.?!]|$)/u],
  [/^안 .*습니다/u,/(?:^|\s)안\s+[가-힣]+니다(?=\s|[.?!]|$)/u],
  [/지 않다/u,/[가-힣]+지\s+않[가-힣]*(?=\s|[.?!]|$)/u],
  [/고 싶다/u,/[가-힣]+고\s+싶[가-힣]*(?=\s|[.?!]|$)/u],
  [/고 있다/u,/[가-힣]+고\s+있[가-힣]*(?=\s|[.?!]|$)/u],
  [/에게.*주다/u,/[가-힣]+에게\s+[^.?!]*(?:줘요|줍니다|줬어요|주었어요)(?=\s|[.?!]|$)/u],
  [/러\/으러 가다/u,/[가-힣]+러\s+(?:가[가-힣]*|와[가-힣]*|왔[가-힣]*)(?=\s|[.?!]|$)/u],
  [/에서.*까지/u,/[가-힣]+에서\s+[가-힣]+까지(?=\s|[.?!]|$)/u]
];
function containsForm(g,ko){
  const title=text(g.title);
  const end='(?=\\s|[.?!]|$)';
  const family=g.groupId.slice(6);
  const familyPattern={copula:'[가-힣]+(?:이에요|예요)',future:'[가-힣]+\\s+거예요',contrast:'[가-힣]+지만',
    ability:'[가-힣]+\\s+수\\s+(?:있|없)[가-힣]*','polite-request':'(?:[가-힣]+세요|지\\s+마세요)',past:'[가-힣]+(?:았어요|었어요|했어요)'}[family];
  return (g.groupId.startsWith('alias:')&&familyPattern&&new RegExp(familyPattern+end,'u').test(ko))||
    dialogueForms.some(([cue,form])=>cue.test(title)&&form.test(ko));
}
const counts=(x)=>{const m=x?.mastery||{},correct=integer(m.correct??m.correctCount),wrong=integer(m.wrong),total=Math.max(correct+wrong,integer(m.attempts));
  return {percent:total?Math.round(100*correct/total):0,attempts:total,correctCount:correct,lastPracticedAt:typeof m.lastPracticedAt==='string'?m.lastPracticedAt:Number.isFinite(m.lastPracticedAt)?m.lastPracticedAt:null};};
function parseCards(raw){
  return String(raw||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).map(line=>{
    const p=line.includes('\t')?line.split('\t'):line.includes(' - ')?line.split(' - '):line.includes(',')?line.split(','):line.split(/\s{2,}/);
    return {term:(p[0]||'').trim(),definition:p.slice(1).join(' ').trim()};
  }).filter(x=>x.term&&x.definition);
}
function courseLesson(value){
  const explicit=lesson(value);if(explicit!==null)return explicit;
  const s=text(value),zh=s.match(/第\s*([一二三四五六七八九十]{1,2})\s*[課课]/u);
  if(zh){const n=['','一','二','三','四','五','六','七','八','九','十','十一','十二','十三'].indexOf(zh[1]);if(n>0)return n;}
  const m=s.match(/(?:第\s*(\d{1,2})\s*[課课]|(?:^|\s)(\d{1,2})\s*[課课과](?=$|\s|[・:：.、-])|lesson\s*(\d{1,2})(?!\d))/iu);
  const number=m||(s.match(/^\s*(0?[1-9]|1[0-3])(?=\s*[｜|：:])/u));
  return number?lesson(number[1]||number[2]||number[3]):null;
}
const topikLevel=x=>['I','1','TOPIK I','TOPIK 1'].includes(text(String(x??'')).toUpperCase())?'TOPIK I':
  ['II','2','TOPIK II','TOPIK 2'].includes(text(String(x??'')).toUpperCase())?'TOPIK II':null;
const custom=(rules,kind,id)=>Object.hasOwn(rules?.[kind]||{},id)?rules[kind][id]||{}:{};
function build(snapshot={},overrides={},parser=parseCards){
  const groups=new Map(array(snapshot.groups).filter(Boolean).map(g=>[g.id,g]));
  const cats=new Map(array(snapshot.categories).filter(Boolean).map(c=>[c.id,c]));
  // In older backups chapter groups use lesson titles, not numbers. Use the
  // existing book's saved group order, after the introductory alphabet unit.
  // Explicit numbers or corrections always win. Never number unrelated books.
  const groupLessons=new Map(),nextByBook=new Map();
  for(const g of groups.values()){
    const cat=cats.get(g.categoryId);
    if(!/大家的韓國語|大家的韩国语/.test(text(cat?.name)))continue;
    const corrected=courseLesson(custom(overrides,'groups',g.id).sourceLesson), named=courseLesson(g.name);
    let next=nextByBook.get(g.categoryId)||1;
    const id=corrected??named??(next<=13?next:null);
    if(id!==null)groupLessons.set(g.id,id);
    if(typeof id==='number')next=Math.max(next,id+1);
    nextByBook.set(g.categoryId,next);
  }
  const bankGroup=f=>f?.groupId;
  const owner=l=>l?.kind==='grp'?l.id:l?.kind==='sub'?subs.get(l.id)?.groupId:l?.kind==='bank'?bankGroup(banksById.get(l.id)):null;
  const subs=new Map(array(snapshot.subfolders).filter(Boolean).map(s=>[s.id,s]));
  const banks=array(snapshot.folders);
  const banksById=new Map(banks.filter(f=>f?.languageFolderId||f?.id).map(f=>[f.languageFolderId||f.id,f]));
  function groupPath(id){const g=groups.get(id);return [cats.get(g?.categoryId)?.name,g?.name].filter(Boolean);}
  function bankPath(f){if(!f)return [];return [...groupPath(f.groupId),subs.get(f.subfolderId)?.name,f.name].filter(Boolean);}
  function location(a){
    if(a?.kind==='bank')return bankPath(banksById.get(a.id));
    if(a?.kind==='sub'){const s=subs.get(a.id);return [...groupPath(s?.groupId),s?.name].filter(Boolean);}
    if(a?.kind==='grp')return groupPath(a.id);
    if(a?.kind==='cat')return [cats.get(a.id)?.name].filter(Boolean);
    return [];
  }
  function metadata(raw,where,o={},groupId=null){
    const origin=text(o.sourceBook||raw.sourceBook);
    const builtin=typeof raw.id==='string'&&/^bana_topik_i_grammar_\d+$/.test(raw.id);
    const course=origin===BOOK||(!origin&&where.some(n=>/大家的韓國語|大家的韩国语/.test(text(n))));
    const topik=origin===TOPIK||(!origin&&!course&&(builtin||where.some(n=>/TOPIK\s*檢定|TOPIK\s*I\b/i.test(text(n)))));
    const sourceBook=course?BOOK:topik?TOPIK:OTHER;
    const inferred=course?([...where].reverse().map(courseLesson).find(x=>x!==null)??groupLessons.get(groupId)):null;
    const sourceLesson=course?(courseLesson(o.sourceLesson??raw.sourceLesson)??inferred??null):null;
    return {sourceBook,sourceLesson,topikLevel:topikLevel(o.topikLevel??raw.topikLevel)||(topik?(where.some(n=>/TOPIK\s*II\b/i.test(text(n)))?'TOPIK II':'TOPIK I'):null),
      mappedBy:o.sourceBook!=null||o.sourceLesson!=null?'人工對應':course&&inferred!=null?'資料夾':builtin?'TOPIK 題庫 ID':'原始欄位／未對應'};
  }
  const grammar=array(snapshot.grammarPoints).filter(g=>g&&text(g.id)).map(g=>{
    const o=custom(overrides,'grammar',g.id),m=metadata(g,location(g.libraryFolder),o,owner(g.libraryFolder));
    const title=text(g.title),key=grammarKey(title);
    // Only confirmed aliases cross sources; an uncertain near-match keeps its own node and raw record.
    const alias=o.distinct===true?null:text(o.alias)||([BOOK,TOPIK].includes(m.sourceBook)?known.get(key):null);
    return {id:g.id,title,...m,groupId:alias?'alias:'+alias:'source:'+g.id,mastery:counts(g),
      linkedDialogueIds:[],raw:g};
  });
  const grById=new Map(grammar.map(g=>[g.id,g]));
  const dialogue=array(snapshot.dialogues).filter(d=>d&&text(d.id)).map(d=>{
    const o=custom(overrides,'dialogues',d.id);
    return {id:d.id,title:text(d.title),...metadata(d,location(d.libraryFolder),o,owner(d.libraryFolder)),grammarIds:[],vocabIds:[],
      practiceRecords:array(d.practiceRecords).slice(),raw:d};
  });
  const diaById=new Map(dialogue.map(d=>[d.id,d]));
  const vocabulary=[];
  banks.forEach((bank,index)=>{
    if(!bank)return;
    const id=String(bank.languageFolderId||bank.id||'bank-index:'+index);
    const o=custom(overrides,'banks',id),m=metadata(bank,bankPath(bank),o,bankGroup(bank));
    const ordinal=new Map();
    for(const word of parser(bank.content)){
      const phrase=text(word.term),def=text(word.definition),token=JSON.stringify([phrase,def]);
      const sequence=ordinal.get(token)||0;ordinal.set(token,sequence+1);
      const wordId=JSON.stringify([id,phrase,def,sequence]);
      const saved=custom(overrides,'vocabulary',wordId);
      vocabulary.push({id:wordId,bankId:id,bankName:bank.name,term:word.term,definition:word.definition,...m,
        exampleSentence:typeof saved.exampleSentence==='string'?saved.exampleSentence:typeof word.exampleSentence==='string'?word.exampleSentence:null,
        exampleSource:saved.exampleSource??word.exampleSource??null,grammarIds:array(saved.grammarIds??word.grammarIds).filter(id=>grById.has(id))});
    }
  });
  const vocabById=new Map(vocabulary.map(v=>[v.id,v]));
  function link(g,d){if(!g||!d)return;if(!g.linkedDialogueIds.includes(d.id))g.linkedDialogueIds.push(d.id);if(!d.grammarIds.includes(g.id))d.grammarIds.push(g.id);}
  for(const g of grammar)for(const id of list([...array(g.raw.linkedDialogueIds),...array(custom(overrides,'grammar',g.id).linkedDialogueIds)]))link(g,diaById.get(id));
  for(const d of dialogue){
    const o=custom(overrides,'dialogues',d.id);
    for(const id of list([...array(d.raw.grammarIds),...array(o.grammarIds)]))link(grById.get(id),d);
    d.vocabIds=list([...array(d.raw.vocabIds),...array(o.vocabIds)]).filter(id=>vocabById.has(id));
  }
  const pairs=x=>array(x).filter(r=>text(r?.kr)).map(r=>({kr:text(r.kr),zh:text(r.zh)}));
  const mk=(map,key)=>{if(!map.has(key))map.set(key,[]);return map.get(key);};
  const byGrammarLesson=new Map(),byDialogueLesson=new Map(),byWordLesson=new Map();
  for(const g of grammar)if(g.sourceLesson!==null)mk(byGrammarLesson,g.sourceLesson).push(g);
  for(const d of dialogue)if(d.sourceLesson!==null)mk(byDialogueLesson,d.sourceLesson).push(d);
  for(const v of vocabulary)if(v.sourceLesson!==null)mk(byWordLesson,v.sourceLesson).push(v);
  const particles=new Set(['','이','가','은','는','을','를','에','에서','의','와','과','하고','도','만','부터','까지','에게','한테','으로','로','이나','나','라도','처럼','마다']);
  const wordsIn=(line,words)=>{
    const tokens=text(line).match(/[가-힣]+/gu)||[];
    const hits=new Set();for(const token of tokens)for(const suffix of particles){
      if(suffix&&!token.endsWith(suffix))continue;
      const stem=suffix?token.slice(0,-suffix.length):token;
      for(const w of words.get(stem)||[])hits.add(w);
    }
    for(const [term,items] of words)if(term.includes(' ')&&tokens.join(' ').includes(term)&&
      (' '+tokens.join(' ')+' ').includes(' '+term+' '))for(const item of items)hits.add(item);
    return hits;
  };
  const lessons=[];
  for(const i of [INTRO,...Array.from({length:13},(_,n)=>n+1),'附錄']){
    const gs=byGrammarLesson.get(i)||[],ds=byDialogueLesson.get(i)||[],vs=byWordLesson.get(i)||[];
    const words=new Map(vs.filter(w=>/^[가-힣]+(?: [가-힣]+)*$/u.test(text(w.term))).map(w=>[text(w.term),[]]));
    for(const w of vs)words.get(text(w.term))?.push(w);
    const lookup=new Map();
    for(const g of gs)for(const e of pairs(g.raw.examples))mk(lookup,sameLine(e.kr)).push(g);
    const setExample=(v,e,source,ids)=>{
      if(!v.exampleSentence){v.exampleSentence=e.kr;v.exampleSource=source;}
      v.grammarIds=list([...v.grammarIds,...ids]);
    };
    for(const d of ds){
      const dWords=new Set(d.vocabIds);
      for(const e of pairs(d.raw.lines)){
        const matches=[...new Set([...(lookup.get(sameLine(e.kr))||[]),...gs.filter(g=>containsForm(g,e.kr))])];
        for(const g of matches)link(g,d);
        for(const v of wordsIn(e.kr,words)){
          dWords.add(v.id);setExample(v,e,{type:'dialogue',id:d.id,lesson:i,zh:e.zh},matches.map(g=>g.id));
        }
      }
      d.vocabIds=[...dWords];
    }
    for(const g of gs)for(const e of pairs(g.raw.examples))for(const v of wordsIn(e.kr,words))
      setExample(v,e,{type:'grammar',id:g.id,lesson:i,zh:e.zh},[g.id]);
    lessons.push({lesson:i,grammarIds:gs.map(g=>g.id),dialogueIds:ds.map(d=>d.id),vocabIds:vs.map(v=>v.id)});
  }
  const grouped=new Map();
  for(const g of grammar)mk(grouped,g.groupId).push(g);
  const grammarGroups=[...grouped].map(([id,rows])=>{
    const representative=rows.find(g=>g.sourceBook===BOOK)||rows[0];
    const sources=[...new Map(rows.map(g=>[JSON.stringify([g.sourceBook,g.sourceLesson,g.topikLevel]),
      {sourceBook:g.sourceBook,sourceLesson:g.sourceLesson,topikLevel:g.topikLevel}])).values()];
    return {id,title:representative.title,sourceIds:rows.map(r=>r.id),sources,linkedDialogueIds:list(rows.flatMap(r=>r.linkedDialogueIds))};
  });
  return {version:1,grammar,grammarGroups,dialogue,vocabulary,lessons,inventory:{
    banks:banks.length,words:vocabulary.length,grammarRecords:array(snapshot.grammarPoints).length,grammarGroups:grammarGroups.length,
    dialogues:array(snapshot.dialogues).length,expressions:array(snapshot.sentenceEntries).filter(x=>x?.isDailyExpression||Array.isArray(x?.dailyLines)&&x.dailyLines.length).length,
    unmappedTextbook:[...grammar,...dialogue].filter(r=>r.sourceBook===BOOK&&r.sourceLesson===null).length,
    examples:vocabulary.filter(v=>v.exampleSentence).length}};
}
function sourceLabel(s){return s.sourceBook===BOOK?BOOK+(s.sourceLesson==='附錄'?'・附錄':s.sourceLesson===INTRO?'・發音導入':s.sourceLesson?' 第 '+s.sourceLesson+' 課':'・課別待核對'):
  s.sourceBook===TOPIK?(s.topikLevel||TOPIK):s.topikLevel||OTHER;}
const api=Object.freeze({build,sourceLabel,parseCards});
root.BanaCourseP0Core=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
