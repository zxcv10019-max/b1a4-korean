/* BANA 1240: pure, conservative practicum extraction from the exact existing story.
 * No repository data or learning history is written. No demo/fallback questions.
 */
(function(root){'use strict';
const BOOK='大家的韓國語', arr=x=>Array.isArray(x)?x:[],trim=x=>typeof x==='string'?x.trim():'';
const nfc=x=>trim(x).normalize('NFC').replace(/\s+/gu,' ');
const gloss=x=>[...new Set(nfc(x).normalize('NFKC').split(/\s*[/、;；，,]\s*/u).filter(Boolean))].sort().join('|');
const same=(a,b)=>nfc(a)===nfc(b), distinct=x=>[...new Set(x)];
const actual=x=>x&&trim(x.id)&&x.sourceBook===BOOK&&Number.isInteger(x.sourceLesson)&&x.sourceLesson>=1&&x.sourceLesson<=13;
const sourceOrder=(a,b)=>a.sourceLesson-b.sourceLesson||(a.id<b.id?-1:a.id>b.id?1:0);
function uniqueSource(items,test){
 const map=new Map(),duplicate=new Set();
 for(const x of arr(items))if(actual(x)&&test(x)){if(map.has(x.id))duplicate.add(x.id);else map.set(x.id,x);}
 for(const x of duplicate)map.delete(x);return [...map.values()].sort(sourceOrder);
}
const bookWord=x=>trim(x.term)&&trim(x.definition)&&trim(x.bankId)&&/[가-힣]/u.test(x.term)&&/[\u3400-\u9fff]/u.test(x.definition);
const bookNote=x=>trim(x.title)&&x.raw&&typeof x.raw==='object';
function cleanParagraph(p,i){
 if(!p||typeof p!=='object')return null;
 const raw=typeof p.kr==='string'?p.kr:'',restored=raw.replace(/\{\{\d+\|([^{}\n]+)\}\}/gu,'$1');
 const plain=typeof p.plain==='string'?p.plain:restored;
 if(!trim(plain)||/\{\{|\}\}/u.test(plain)||!/[가-힣]/u.test(plain)||!trim(p.zh))return null;
 // If marked text exists, it must agree with the authoritative plain string.
 if(raw&&restored!==plain)return null;
 return {plain,zh:p.zh,i,marks:arr(p.marks)};
}
const suffixes=['','에게서','한테서','에서는','에는','으로는','로는','부터는','까지는','에게는','으로','에서','에게','한테','께서','께','까지','부터','의','은','는','이','가','을','를','에','로','와','과','도','만'];
const tokens=x=>nfc(x).match(/[가-힣]+/gu)||[];
function wordOccurs(term,sentence){
 const a=tokens(term),b=tokens(sentence);if(!a.length||a.join(' ')!==nfc(term))return false;
 return b.some((_,i)=>i+a.length<=b.length&&a.every((x,j)=>j===a.length-1?suffixes.some(z=>b[i+j]===x+z):b[i+j]===x));
}
const vocabShape=v=>({id:v.id,bankId:v.bankId,bankName:trim(v.bankName),term:v.term,definition:v.definition,lesson:v.sourceLesson,sourceLesson:v.sourceLesson,sourceBook:BOOK});
const noteShape=g=>({id:g.id,title:g.title,lesson:g.sourceLesson,sourceLesson:g.sourceLesson,sourceBook:BOOK,groupId:trim(g.groupId),original:JSON.parse(JSON.stringify({meaning:g.raw.meaning??'',rule:g.raw.rule??'',note:g.raw.note??'',explanation:g.raw.explanation??'',contentBlocksVersion:g.raw.contentBlocksVersion??null,notebookBlocks:arr(g.raw.notebookBlocks),examples:arr(g.raw.examples),patterns:arr(g.raw.patterns)}))});
const targetTerm=t=>trim(t?.ko||t?.term),targetGloss=t=>trim(t?.zh||t?.definition);
function sourceForTerm(words,term,targets,meaning=null){
 const exact=words.filter(v=>same(v.term,term)),ts=arr(targets).filter(t=>same(targetTerm(t),term)).map(targetGloss).filter(Boolean);
 const targetDefs=distinct(ts.map(gloss));
 // Multiple exact target senses: do not choose between them.
 if(targetDefs.length>1)return null;
 const required=meaning==null?(targetDefs[0]||null):gloss(meaning);
 if(targetDefs.length&&required!==targetDefs[0])return null;
 const matching=required?exact.filter(v=>gloss(v.definition)===required):exact;
 if(!matching.length||distinct(matching.map(v=>gloss(v.definition))).length!==1)return null;
 return matching[0];
}
function sourceWordsIn(words,p,targets){
 const all=distinct(words.filter(v=>wordOccurs(v.term,p.plain)).map(v=>nfc(v.term)));
 return all.map(t=>sourceForTerm(words,t,targets)).filter(Boolean);
}
function sourceMeta(p,words,grammar=null){
 return {book:BOOK,sourceBook:BOOK,paragraph:p.i,lesson:grammar?.sourceLesson??words[0]?.sourceLesson??null,sourceLesson:grammar?.sourceLesson??words[0]?.sourceLesson??null,grammarId:grammar?.id??null,grammarIds:grammar?[grammar.id]:[],vocabIds:words.map(x=>x.id),vocabulary:words.map(vocabShape),sourceGrammar:grammar?noteShape(grammar):null};
}
function exactChunks(plain){
 // Each paragraph must be one complete sentence, not two sentence fragments.
 if(!/^[가-힣]+(?: [가-힣]+){2,7}[.!?。！？]$/u.test(plain))return null;
 const chunks=plain.split(' '),bare=chunks.map(x=>x.replace(/[.!?。！？]$/u,''));
 return distinct(bare).length===chunks.length?chunks:null;
}
const pairRules=[
 {family:'topic',pair:['은','는'],title:/(?:은\s*[/／·]\s*는|는\s*[/／·]\s*은)/u,consonant:'은',vowel:'는'},
 {family:'subject',pair:['이','가'],title:/(?:이\s*[/／·]\s*가|가\s*[/／·]\s*이)/u,consonant:'이',vowel:'가'},
 {family:'object',pair:['을','를'],title:/(?:을\s*[/／·]\s*를|를\s*[/／·]\s*을)/u,consonant:'을',vowel:'를'},
 {family:'with',pair:['과','와'],title:/(?:과\s*[/／·]\s*와|와\s*[/／·]\s*과)/u,consonant:'과',vowel:'와'},
 {family:'means',pair:['으로','로'],title:/(?:으로\s*[/／·]\s*로|로\s*[/／·]\s*으로|\(으\)로)/u,consonant:'으로',vowel:'로',rException:true}
];
function noteHasRule(g){
 const text=[g.raw?.meaning,g.raw?.rule,g.raw?.explanation,g.raw?.note,...arr(g.raw?.notebookBlocks).map(x=>x?.text)].filter(x=>typeof x==='string').join(' ');
 return !!trim(text)&&/[\u3400-\u9fff]/u.test(text);
}
function particleRule(g,r){
 if(!noteHasRule(g)||!r.title.test(g.title))return false;
 // Pair title explicitly confirms the allomorph exercise; semantic choices across
 // different functions are deliberately not offered.
 return true;
}
function endingExpected(stem,r){
 const last=[...stem].at(-1),c=last?.codePointAt(0);if(!c||c<0xac00||c>0xd7a3)return null;
 const tail=(c-0xac00)%28;if(!tail||r.rException&&tail===8)return r.vowel;return r.consonant;
}
function exactSpans(s,phrase){
 const out=[];for(let i=s.indexOf(phrase);i!==-1;i=s.indexOf(phrase,i+1)){
 const end=i+phrase.length;if(/[가-힣\p{L}\p{N}]/u.test(s[i-1]||'')||/[가-힣\p{L}\p{N}]/u.test(s[end]||''))continue;out.push({start:i,end});
 }return out;
}
const TENSE=['現在禮貌式','過去禮貌式','未來計畫'];
const tenseCodes=['present-polite','past-polite','future-plan'];
const tenseTitle=[/(?:아\s*[/／·]\s*어\s*요|아\s*[/／·]\s*어\s*[/／·]\s*해\s*요|아요\s*[/／·]\s*어요|아요.*어요|어요.*아요|해요)/u,/(?:았\s*[/／·]\s*었|았어요.*었어요|었어요.*았어요)/u,/(?:거예요|거에요)/u];
function tenseNote(notes,i){return notes.find(g=>noteHasRule(g)&&tenseTitle[i].test(g.title))||null;}
function build(story,snapshot,options={}){
 const out={block:null,particle:null,verb:null,reasons:{block:'NO_UNAMBIGUOUS_STORY_SENTENCE',particle:'NO_VERIFIED_STORY_PARTICLE',verb:'NO_VERIFIED_STORY_VERB'}};
 if(!story||!Array.isArray(story.paragraphs)){for(const k of Object.keys(out.reasons))out.reasons[k]='STORY_SOURCE_UNAVAILABLE';return out;}
 const paragraphs=story.paragraphs.map(cleanParagraph).filter(Boolean);
 if(!paragraphs.length){for(const k of Object.keys(out.reasons))out.reasons[k]='STORY_TEXT_UNVERIFIED';return out;}
 if(!snapshot){for(const k of Object.keys(out.reasons))out.reasons[k]='TEXTBOOK_SOURCE_UNAVAILABLE';return out;}
 const words=uniqueSource(snapshot.vocabulary,bookWord),notes=uniqueSource(snapshot.grammar,bookNote),targets=arr(options.targets);
 if(!words.length){for(const k of Object.keys(out.reasons))out.reasons[k]='TEXTBOOK_VOCABULARY_NOT_FOUND';return out;}
 for(const p of paragraphs){
  if(out.block)break;
  const chunks=exactChunks(p.plain),used=sourceWordsIn(words,p,targets);
  if(!chunks||!used.length)continue;
  const source=sourceMeta(p,used);
  out.block={sentence:p.plain,zh:p.zh,words:chunks,hint:'依原故事句序排列，不接受其他可能語序；韓文句尾標點保留。',source};out.reasons.block=null;
 }
 if(!notes.length)out.reasons.particle='TEXTBOOK_GRAMMAR_NOT_FOUND';
 outer:for(const p of paragraphs){
  // Cloze original attached noun particle only at a verified lexical boundary.
  for(const r of pairRules)for(const g of notes.filter(g=>particleRule(g,r))){
   for(const m of p.plain.matchAll(/[가-힣]+/gu)){
    const token=m[0];
    for(const correct of r.pair.slice().sort((a,b)=>b.length-a.length)){
     if(!token.endsWith(correct)||token.length<=correct.length)continue;
     const stem=token.slice(0,-correct.length),v=sourceForTerm(words,stem,targets);
     if(!v||endingExpected(stem,r)!==correct)continue;
     // Ambiguous segmentation: if the full eojeol is itself a verified noun/word,
     // or another same-stem choice is equally supported, don't ask.
     if(words.some(w=>same(w.term,token)))continue;
     const at=m.index+stem.length,end=at+correct.length,before=p.plain.slice(0,at),after=p.plain.slice(end);
     const choices=r.pair.slice(),answer=choices.indexOf(correct),source=sourceMeta(p,[v],g);
     if(answer<0||before+correct+after!==p.plain)continue;
     out.particle={sentence:p.plain,zh:p.zh,prompt:before+'＿＿'+after,before,after,choices,answer,correct,start:at,end,source,why:'依原題庫「'+g.title+'」的兩種形式，選擇與詞尾搭配且符合原故事的助詞。'};
     out.reasons.particle=null;break outer;
    }
   }
  }
 }
 const templates=options.templates||root.BanaLanguageLabData1239;
 if(!arr(templates?.verbs).length){out.reasons.verb='VETTED_VERB_TEMPLATES_UNAVAILABLE';return out;}
 // Prefer exact target-sense evidence. Noun-only groups may use an actual story verb
 // only when the source lemma has one verified gloss and the aligned Chinese paragraph
 // contains that gloss. Never assume an inflected homograph or conflicting target sense.
 const contextMatches=(paragraph,definition)=>distinct(nfc(definition).normalize('NFKC').split(/\s*[/、;；，,]\s*/u).filter(Boolean)).some(part=>/[\u3400-\u9fff]/u.test(part)&&nfc(paragraph).normalize('NFKC').includes(part));
 outer:for(const p of paragraphs)for(const v of arr(templates.verbs)){
  if(!trim(v.base)||!trim(v.zh)||arr(v.forms).length!==3)continue;
  const targetRows=targets.filter(t=>same(targetTerm(t),v.base));
  const targetExact=targetRows.some(t=>gloss(targetGloss(t))===gloss(v.zh));
  const word=sourceForTerm(words,v.base,targets,v.zh);if(!word)continue;
  if(targetRows.length&&!targetExact)continue;
  const lemmaRows=words.filter(w=>same(w.term,v.base));
  const contextProof=!targetRows.length&&lemmaRows.length>0&&distinct(lemmaRows.map(w=>gloss(w.definition))).length===1&&gloss(word.definition)===gloss(v.zh)&&contextMatches(p.zh,word.definition);
  if(!targetExact&&!contextProof)continue;
  for(let i=0;i<3;i++){
   const form=trim(v.forms[i]);if(!form||! /^[가-힣]+(?: [가-힣]+)*$/u.test(form))continue;
   if(arr(templates.verbs).some(other=>other!==v&&other.forms?.some(x=>same(x,form))&&!same(other.base,v.base)))continue;
   const spans=exactSpans(p.plain,form);if(spans.length!==1)continue;
   const {start,end}=spans[0],grammar=tenseNote(notes,i),before=p.plain.slice(0,start),after=p.plain.slice(end);
   // The vetted tense-specific template is itself exact; if an actual textbook tense note exists, expose it.
   out.verb={sentence:p.plain,zh:p.zh,prompt:before+'＿＿'+after,before,after,start,end,base:word.term,meaning:word.definition,tense:TENSE[i],tenseCode:tenseCodes[i],answer:form,why:v.why,source:sourceMeta(p,[word],grammar),tenseProof:targetExact?'VETTED_EXACT_FORM_IN_STORY':'VETTED_EXACT_FORM_IN_STORY_WITH_SOURCE_CHINESE_CONTEXT'};
   out.reasons.verb=null;break outer;
  }
 }
 return out;
}
function checkBlock(q,words){return !!q&&Array.isArray(words)&&words.length===q.words.length&&words.every((w,i)=>w===q.words[i]);}
function checkParticle(q,index){return !!q&&Number.isInteger(index)&&index===q.answer;}
function checkVerb(q,typed){return !!q&&typeof typed==='string'&&nfc(typed)===nfc(q.answer);}
root.BanaStoryContext1240=Object.freeze({build,checkBlock,checkParticle,checkVerb});
if(typeof module!=='undefined'&&module.exports)module.exports=root.BanaStoryContext1240;
})(globalThis);
