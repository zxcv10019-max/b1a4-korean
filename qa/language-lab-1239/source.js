/* BANA 1239 source-backed exercise model. Pure read-only projection of verified P0 textbook records.
   No personal bank is bundled. No fallback/demo exercises are returned by build(). */
(function(root){'use strict';
const BOOK='大家的韓國語',types=['dialogue','blocks','verbs','particles'];
const arr=x=>Array.isArray(x)?x:[],str=x=>typeof x==='string'?x.trim():'';
const nfc=x=>str(x).normalize('NFC').replace(/\s+/gu,' ');
const distinct=x=>[...new Set(x)];
const lessonOk=x=>Number.isInteger(x)&&x>=1&&x<=13;
const actual=x=>x&&str(x.id)&&x.sourceBook===BOOK&&lessonOk(x.sourceLesson);
const stable=x=>Array.isArray(x)?'['+x.map(stable).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}':JSON.stringify(x);
const K=Uint32Array.from([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
const ror=(x,n)=>(x>>>n)|(x<<(32-n));
function sha256(value){
 const b=new TextEncoder().encode(value),p=new Uint8Array(Math.ceil((b.length+9)/64)*64),dv=new DataView(p.buffer);p.set(b);p[b.length]=128;dv.setUint32(p.length-8,Math.floor(b.length/0x20000000));dv.setUint32(p.length-4,(b.length*8)>>>0);
 const h=Uint32Array.from([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]),w=new Uint32Array(64);
 for(let i=0;i<p.length;i+=64){for(let j=0;j<16;j++)w[j]=dv.getUint32(i+4*j);for(let j=16;j<64;j++){const a=w[j-15],z=w[j-2];w[j]=(w[j-16]+(ror(a,7)^ror(a,18)^(a>>>3))+w[j-7]+(ror(z,17)^ror(z,19)^(z>>>10)))>>>0;}let [a,b0,c,d,e,f,g,h0]=h;for(let j=0;j<64;j++){const t1=(h0+(ror(e,6)^ror(e,11)^ror(e,25))+((e&f)^(~e&g))+K[j]+w[j])>>>0,t2=((ror(a,2)^ror(a,13)^ror(a,22))+((a&b0)^(a&c)^(b0&c)))>>>0;h0=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b0;b0=a;a=(t1+t2)>>>0;}for(const [j,v] of [a,b0,c,d,e,f,g,h0].entries())h[j]=(h[j]+v)>>>0;}
 return Array.from(h,n=>n.toString(16).padStart(8,'0')).join('');
}
const hash=x=>sha256(stable(x)),sid=(kind,payload)=>'s_'+kind+'_'+hash({version:1,payload});
function validProgressId(t,id){
 const p={dialogue:/^s_d_[0-9a-f]{64}-(?:1|2|arrange)$/,blocks:/^s_b_[0-9a-f]{64}$/,verbs:/^s_v_[0-9a-f]{64}-[012]$/,particles:/^s_p_[0-9a-f]{64}$/};
 return typeof id==='string'&&!!p[t]?.test(id);
}
const pair=x=>x&&str(x.kr)&&str(x.zh)&&/[가-힣]/u.test(x.kr)&&/[\u3400-\u9fff]/u.test(x.zh);
const linesOf=d=>arr(d.raw?.lines).filter(x=>pair(x)&&str(x.id)&&['A','B'].includes(x.role));
const lexicalPart=x=>nfc(x).replace(/[.!?。！？,，、;；:：]+$/u,'');
const suffixes=['','이','가','은','는','을','를','에','에서','의','와','과','하고','도','만','부터','까지','에게','한테','으로','로','이나','나'];
const tok=s=>nfc(s).match(/[가-힣]+/gu)||[];
function wordOccurs(term,sentence){
 const a=tok(term),b=tok(sentence);if(!a.length||a.join(' ')!==nfc(term))return false;
 return b.some((_,i)=>i+a.length<=b.length&&a.every((x,j)=>j===a.length-1?suffixes.some(z=>b[i+j]===x+z):b[i+j]===x));
}
const copy=x=>JSON.parse(JSON.stringify(x));
const vocabMeta=v=>({id:v.id,bankId:str(v.bankId),bankName:str(v.bankName),term:v.term,definition:v.definition,sourceBook:BOOK,sourceLesson:v.sourceLesson});
const noteMeta=g=>({id:g.id,title:g.title,lesson:g.sourceLesson,sourceBook:BOOK,groupId:str(g.groupId),original:{meaning:typeof g.raw?.meaning==='string'?g.raw.meaning:'',rule:typeof g.raw?.rule==='string'?g.raw.rule:'',note:typeof g.raw?.note==='string'?g.raw.note:'',explanation:typeof g.raw?.explanation==='string'?g.raw.explanation:'',contentBlocksVersion:g.raw?.contentBlocksVersion===1?1:null,notebookBlocks:copy(arr(g.raw?.notebookBlocks)),patterns:copy(arr(g.raw?.patterns)),examples:copy(arr(g.raw?.examples))},rules:[]});
const asSource=(lesson,kind,details)=>({book:BOOK,sourceBook:BOOK,lesson,sourceLesson:lesson,kind,label:BOOK+' 第 '+lesson+' 課',...(details.vocabulary?.length?{bankName:details.vocabulary[0].bankName}:{}),...details});
const canonicalTitle=s=>nfc(s).normalize('NFKC');
const tagRules=[
 ['particle-topic',/(?:^|[^가-힣])(?:은\s*[/·]\s*는|는\s*[/·]\s*은)(?=$|[^가-힣])/u],
 ['particle-subject',/(?:^|[^가-힣])(?:이\s*[/·]\s*가|가\s*[/·]\s*이)(?=$|[^가-힣])/u],
 ['particle-object',/(?:^|[^가-힣])(?:을\s*[/·]\s*를|를\s*[/·]\s*을)(?=$|[^가-힣])/u],
 ['particle-location',/(?:^|[^가-힣])(?:에|에서)(?=$|[^가-힣])/u],
 ['from-to',/(?:에서|부터).*까지|까지.*(?:에서|부터)/u],
 ['particle-add',/(?:^|[^가-힣])도(?=$|[^가-힣])/u],
 ['particle-only',/(?:^|[^가-힣])만(?=$|[^가-힣])/u],
 ['particle-with',/(?:^|[^가-힣])(?:와\s*[/·]\s*과|과\s*[/·]\s*와)(?=$|[^가-힣])/u],
 ['particle-means',/(?:^|[^가-힣])(?:\(으\)로|으로\s*[/·]\s*로|로\s*[/·]\s*으로)(?=$|[^가-힣])/u],
 ['particle-recipient',/(?:^|[^가-힣])(?:에게|한테)(?=$|[^가-힣])/u],
 ['copula',/이에요|예요|입니다|입니까/u],['exist',/있어요|있습니다|없어요|없습니다|있다|없다/u],['contrast',/지만/u],['future',/거예요|거에요/u],['ability',/수\s*(?:있|없)/u],['past',/았|었|했/u],['request',/으세요|세요|주세요/u],['prohibition',/지\s*마세요/u],['desire',/고\s*싶/u],['progressive',/고\s*있/u],['negative',/지\s*않|아닙니다/u],['reason',/아서|어서|해서/u],['d-irregular',/ㄷ.*(?:불규칙|不規則)/u]
];
function noteTags(g){const title=canonicalTitle(g.title),family=str(g.groupId).replace(/^alias:/,'');return distinct(tagRules.filter(x=>x[1].test(title)).map(x=>x[0]).concat(family==='polite-request'?['request']:tagRules.some(x=>x[0]===family)?[family]:[]));}
function markedExample(g){
 const example=arr(g.raw?.examples).find(pair);if(!example)return null;
 const kr=example.kr,tag=noteTags(g);let family=null;
 for(const [name,rx] of [['particle-topic',/(?:^|\s)[가-힣]+([은는])(?=\s|[.!?]|$)/u],['particle-subject',/(?:^|\s)[가-힣]+([이가])(?=\s|[.!?]|$)/u],['particle-object',/(?:^|\s)[가-힣]+([을를])(?=\s|[.!?]|$)/u],['contrast',/(지만)(?=\s|[.!?]|$)/u],['future',/(거예요)(?=\s|[.!?]|$)/u],['request',/(으세요|세요|주세요)(?=\s|[.!?]|$)/u],['copula',/(이에요|예요|입니다|입니까)(?=\s|[.!?]|$)/u],['desire',/(고\s*싶[가-힣]*)(?=\s|[.!?]|$)/u],['progressive',/(고\s*있[가-힣]*)(?=\s|[.!?]|$)/u],['negative',/(지\s*않[가-힣]*|아닙니다)(?=\s|[.!?]|$)/u]]){
  if(!tag.includes(name))continue;const m=kr.match(rx);if(m){const a=m.index+m[0].lastIndexOf(m[1]);family=[kr.slice(0,a),m[1],kr.slice(a+m[1].length)];break;}
 }
 // Do not invent highlight spans for a grammar pattern that cannot be matched exactly.
 return {example:family||[kr,'',''],exampleZh:example.zh};
}
const gloss=s=>distinct(nfc(s).normalize('NFKC').split(/\s*[/、;；，,]\s*/u).filter(Boolean)).sort().join('|');
function chunk(kr){
 const w=nfc(kr).split(' ');if(w.length<3||w.length>8||w.some(x=>! /^[가-힣]+[.!?。！？]?$/u.test(x)))return null;
 if(distinct(w.map(lexicalPart)).length!==w.length)return null;
 return w;
}
const sourceMeaning=g=>[g.title,g.raw?.meaning,g.raw?.rule,g.raw?.note].map(str).join(' ');
const particleContexts={
 p7:/(?:目的地|方向|前往|到達|到某|去某|이동|목적지|장소|地點)/u,
 p8:/(?:動作|場所|地點|장소|행동)/u,
 p9:/(?:時間|鐘點|時刻|時間點|시각|시간)/u,
 p13:/(?:也|同樣|亦|還有|包含|포함)/u,
 p17:/(?:只|僅|限定|唯一|한정)/u,
 p18:/(?:아닙니다|아니에요|아니다|不是|否定判斷)/u
};
function particleProof(g,p){
 const tags=noteTags(g),want=arr(p.tags).find(t=>t.startsWith('particle-')||t==='from-to');
 if(!want||!tags.includes(want))return false;
 const title=canonicalTitle(g.title),correct=p.choices?.[p.answer];if(!str(correct))return false;
 if(want==='particle-location'||want==='particle-recipient'||want==='particle-add'||want==='particle-only'||want==='from-to'){
  // These are explicit tokens in the original source grammar title, not substring guesses.
  if(!new RegExp('(?:^|[^가-힣])'+correct+'(?=$|[^가-힣])','u').test(title))return false;
 }
 const cue=particleContexts[p.id];return !cue||cue.test(sourceMeaning(g));
}
function sourceIndex(values,filter){
 const candidates=arr(values).filter(x=>actual(x)&&filter(x)),byId=new Map(),dups=new Set();
 for(const x of candidates){if(byId.has(x.id))dups.add(x.id);else byId.set(x.id,x);}
 for(const id of dups)byId.delete(id);
 return [...byId.values()].sort((a,b)=>a.sourceLesson-b.sourceLesson||(a.id<b.id?-1:a.id>b.id?1:0));
}
function build(snapshot,D=root.BanaLanguageLabData1239,contextTags){
 const output={dialogues:[],blocks:[],verbs:[],particles:[],counts:{dialogue:0,blocks:0,verbs:0,particles:0},reasons:{dialogue:{},blocks:{},verbs:{},particles:{}},book:BOOK,available:false};
 const fail=(t,r)=>{const a=output.reasons[t];a[r]=(a[r]||0)+1;};
 const done=(reason=null)=>{output.items={dialogue:output.dialogues,blocks:output.blocks,verbs:output.verbs,particles:output.particles};output.diagnostics=output.reasons;output.reason=reason||(!output.available?'TEXTBOOK_SOURCE_NOT_FOUND':types.every(t=>output.counts[t]===0)?'NO_VERIFIABLE_EXERCISES':null);return output;};
 if(!snapshot||!D){for(const t of types)fail(t,'SOURCE_UNAVAILABLE');return done('SOURCE_UNAVAILABLE');}
 const grammar=sourceIndex(snapshot.grammar,g=>str(g.title)&&g.raw&&typeof g.raw==='object'),dialogues=sourceIndex(snapshot.dialogue,d=>str(d.title)&&d.raw),words=sourceIndex(snapshot.vocabulary,v=>str(v.bankId)&&str(v.term)&&str(v.definition)&&/[가-힣]/u.test(v.term)&&/[\u3400-\u9fff]/u.test(v.definition));
 const grammarById=new Map(grammar.map(g=>[g.id,g])),vocabById=new Map(words.map(v=>[v.id,v]));
 output.available=!!(grammar.length||dialogues.length||words.length);
 if(!output.available){for(const t of types)fail(t,'TEXTBOOK_SOURCE_NOT_FOUND');return done('TEXTBOOK_SOURCE_NOT_FOUND');}
 const bSeen=new Set();
 for(const d of dialogues){
  const lesson=d.sourceLesson,gs=distinct(arr(d.grammarIds)).map(id=>grammarById.get(id)).filter(g=>g&&g.sourceLesson===lesson),vs=distinct(arr(d.vocabIds)).map(id=>vocabById.get(id)).filter(v=>v&&v.sourceLesson===lesson);
  const safeLines=linesOf(d);
  // Never build a path from a silently omitted/malformed line or duplicate row ID.
  if(safeLines.length!==arr(d.raw?.lines).length||safeLines.length<3||distinct(safeLines.map(l=>l.id)).length!==safeLines.length){fail('dialogue','INVALID_OR_AMBIGUOUS_LINES');fail('blocks','INVALID_OR_AMBIGUOUS_LINES');continue;}
  const uniqueLines=safeLines.filter(l=>safeLines.filter(y=>nfc(l.kr)===nfc(y.kr)).length===1&&safeLines.filter(y=>nfc(l.zh)===nfc(y.zh)).length===1);
  const validVocab=vs.filter(v=>safeLines.some(l=>wordOccurs(v.term,l.kr))).filter(v=>vs.filter(x=>nfc(x.term)===nfc(v.term)&&gloss(x.definition)!==gloss(v.definition)).length===0);
  const matched=kr=>validVocab.filter(v=>wordOccurs(v.term,kr));
  const eligibleBlocks=uniqueLines.filter(l=>chunk(l.kr)&&matched(l.kr).length);
  for(const l of eligibleBlocks){
   const used=matched(l.kr),source=asSource(lesson,'dialogue-line',{dialogueId:d.id,dialogueTitle:d.title,lineIds:[l.id],grammarIds:gs.map(g=>g.id),vocabIds:used.map(v=>v.id),vocabulary:used.map(vocabMeta)});
   const rec={zh:l.zh,hint:'依原始對話句序排列',tags:distinct(gs.flatMap(noteTags)),words:chunk(l.kr),why:'依原始題庫句序：'+l.kr,source,sourceGrammar:gs.map(noteMeta)};
   const id=sid('b',rec);if(!bSeen.has(id)){output.blocks.push({id,...rec});bSeen.add(id);}
  }
  if(!eligibleBlocks.length)fail('blocks','NO_UNAMBIGUOUS_LINKED_WORD_LINE');
  const primary=gs.map(g=>[g,markedExample(g)]).find(([g,ex])=>ex&&str(g.raw?.meaning));
  if(!primary){fail('dialogue','NO_LINKED_TEXTBOOK_GRAMMAR_EXAMPLE');continue;}
  if(!validVocab.length){fail('dialogue','NO_LINKED_TEXTBOOK_VOCABULARY');continue;}
  if(uniqueLines.length<3||!eligibleBlocks.length){fail('dialogue','NO_UNAMBIGUOUS_ASSESSMENT');continue;}
  const [g,example]=primary,a=eligibleBlocks[0],p=uniqueLines[0],q=uniqueLines.find(x=>x.id!==p.id),choices1=[p,...uniqueLines.filter(x=>x.id!==p.id).slice(0,2)],choices2=[q,...uniqueLines.filter(x=>x.id!==q.id).slice(0,2)];
  const used=[];
  for(const v of validVocab)if(!used.some(x=>nfc(x.term)===nfc(v.term)))used.push(v);
  const selected=used.slice(0,6),notes=gs.map(noteMeta);
  const source=asSource(lesson,'dialogue',{dialogueId:d.id,dialogueTitle:d.title,lineIds:safeLines.map(x=>x.id),grammarIds:gs.map(x=>x.id),primaryGrammarId:g.id,vocabIds:selected.map(x=>x.id),vocabulary:selected.map(vocabMeta)});
  const rec={title:'第 '+lesson+' 課｜'+d.title,description:source.label,tags:distinct(gs.flatMap(noteTags)),lines:safeLines.map(x=>[x.role,x.kr,x.zh]),pattern:[g.title,g.raw.meaning,example.example.join('')+'｜'+example.exampleZh],...example,words:selected.map(v=>[v.term,str(v.pos)||'原始詞條',v.definition]),source,notes,sourceGrammar:noteMeta(g),
   qs:[{prompt:'依原對話，「'+p.kr+'」對應哪一句中文？',choices:choices1.map(x=>x.zh),answer:0,why:'原對話對照：'+p.kr+'｜'+p.zh},{prompt:'依原對話，「'+q.zh+'」對應哪一句韓文？',choices:choices2.map(x=>x.kr),answer:0,why:'原對話對照：'+q.kr+'｜'+q.zh}],
   arrange:{zh:a.zh,hint:'依原始對話句序排列',words:chunk(a.kr),why:'原對話：'+a.kr,tags:distinct(gs.flatMap(noteTags)),source:asSource(lesson,'dialogue-line',{dialogueId:d.id,lineIds:[a.id],grammarIds:gs.map(x=>x.id),vocabIds:matched(a.kr).map(x=>x.id),vocabulary:matched(a.kr).map(vocabMeta)})}};
  const id=sid('d',rec);output.dialogues.push({id,...rec,qs:rec.qs.map((x,i)=>({id:id+'-'+(i+1),...x})),arrange:{id:id+'-arrange',...rec.arrange}});
 }
 if(!dialogues.length){fail('dialogue','NO_TEXTBOOK_DIALOGUE');fail('blocks','NO_TEXTBOOK_DIALOGUE');}
 // Conjugation uses only the already-vetted templates for an exact source lemma and complete gloss.
 for(const x of arr(D.verbs)){
  if(!str(x.base)||!str(x.zh)||arr(x.forms).length!==3||arr(x.wrong).length!==3){fail('verbs','INVALID_TEMPLATE');continue;}
  const v=words.find(v=>nfc(v.term)===nfc(x.base)&&gloss(v.definition)===gloss(x.zh));
  if(!v){fail('verbs','SOURCE_LEMMA_MEANING_NOT_FOUND');continue;}
  const source=asSource(v.sourceLesson,'vocabulary',{vocabIds:[v.id],vocabulary:[vocabMeta(v)]});
  const rec={base:v.term,zh:v.definition,forms:copy(x.forms),wrong:copy(x.wrong),why:x.why,source,sourceGrammar:[]};
  output.verbs.push({id:sid('v',rec),...rec});
 }
 for(const x of arr(D.particles)){
  if(!str(x.prompt)||!arr(x.choices).length||distinct(x.choices).length!==x.choices.length||!Number.isInteger(x.answer)||x.answer<0||x.answer>=x.choices.length){fail('particles','INVALID_TEMPLATE');continue;}
  const g=grammar.find(g=>particleProof(g,x));
  if(!g){fail('particles','SOURCE_GRAMMAR_NOT_FOUND');continue;}
  // Require at least one exact source lexical token in this original authored example.
  const used=words.filter(v=>wordOccurs(v.term,x.prompt.replace(/__/gu,''))).slice(0,8);
  if(!used.length){fail('particles','SOURCE_LEXICAL_WORD_NOT_FOUND');continue;}
  const source=asSource(g.sourceLesson,'grammar',{grammarIds:[g.id],primaryGrammarId:g.id,vocabIds:used.map(v=>v.id),vocabulary:used.map(vocabMeta)});
  const rec={prompt:x.prompt,rule:x.rule,choices:copy(x.choices),answer:x.answer,why:x.why,tags:copy(x.tags),source,notes:[noteMeta(g)],sourceGrammar:[noteMeta(g)]};
  output.particles.push({id:sid('p',rec),...rec});
 }
 output.counts={dialogue:output.dialogues.length,blocks:output.blocks.length,verbs:output.verbs.length,particles:output.particles.length};
 return done();
}
function assessmentIds(model,t){const f=t==='dialogue'?'dialogues':t;return new Set(arr(model?.[f]).flatMap(x=>t==='dialogue'?[...x.qs.map(q=>q.id),x.arrange.id]:t==='verbs'?[0,1,2].map(i=>x.id+'-'+i):[x.id]));}
root.BanaLanguageLabSource1239=Object.freeze({build,sha256,validProgressId,assessmentIds});
if(typeof module!=='undefined'&&module.exports)module.exports=root.BanaLanguageLabSource1239;
})(globalThis);
