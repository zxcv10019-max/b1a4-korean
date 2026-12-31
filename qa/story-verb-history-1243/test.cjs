const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const html=fs.readFileSync(process.argv[2]||0,'utf8');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p));}
class Elem{
 constructor(tag,text=''){this.tagName=tag;this.textContent=text;this.children=[];this.hidden=false;this.dataset={};this.style={};this.attributes={};this.handlers={};this.parent=null;this.value='';}
 append(...x){for(const c of x){if(typeof c!=='string')c.parent=this;this.children.push(c);}}
 replaceChildren(...x){this.children=[];this.textContent='';this.append(...x);}
 setAttribute(k,v){this.attributes[k]=v;}
 addEventListener(k,f){(this.handlers[k]??=[]).push(f);}
 fire(k,e={}){for(const f of this.handlers[k]||[])f(e);}
 contains(x){return this===x||this.children.some(c=>c.contains?.(x));}
 querySelectorAll(s){const out=[];function walk(e){for(const c of e.children){if(typeof c==='string')continue;if(s==='.bws-story'&&String(c.className).split(' ').includes('bws-story'))out.push(c);else if(s==='input'&&c.tagName==='input')out.push(c);walk(c);}}walk(this);return out;}
 get innerText(){return this.textContent+this.children.map(c=>typeof c==='string'?c:c.innerText).join('');}
}
const document={createElement:t=>new Elem(t),createTextNode:t=>new Elem('#text',t)};
const ctx=vm.createContext({console,document,structuredClone,setTimeout,clearTimeout,URL,AbortController,localStorage:{getItem:()=>null,setItem(){throw Error('unexpected storage write')},removeItem(){throw Error('unexpected storage removal')}},banaDailyMustCloud:{uid:()=> 'qa'},getOpenAiKey:()=>null,BanaDesktopWide:{active:()=>true}});
ctx.globalThis=ctx;ctx.window=ctx;ctx.addEventListener=()=>{};ctx.document.addEventListener=()=>{};
for(const m of ['root.BANAStoryModel=Object.freeze','root.BanaOfflineLockedStory=Object.freeze','root.Bana2027Season=Object.freeze'])vm.runInContext(scriptFor(html,m),ctx);
vm.runInContext(scriptFor(html,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={idolBridge1231,authoredStory1228,naturalPack1228,drawStoryHistory,readableRows};root.BanaIntegratedStories=Object.freeze'),ctx);
for(const m of ['root.BanaStoryVerb1242=Object.freeze','root.BanaLanguageLabData1239=Object.freeze','root.BanaStoryPractice1240=Object.freeze'])vm.runInContext(scriptFor(html,m),ctx);
const day=Date.UTC(2026,11,22)/86400000,API=ctx.BanaStoryPractice1240;
const find=(node,test)=>test(node)?node:node.children.map(n=>typeof n==='string'?null:find(n,test)).find(Boolean);
const makeBody=()=>{const b=new Elem('main'),paper=new Elem('section','saved text');paper.className='bws-story';b.append(paper);return {b,paper};};
let checked=0;
for(const [i,p] of ctx.qa.naturalPack1228.entries()){
 const words=p.words.map(w=>w.ko),scope=words.join('|')==='시계|은행원|의사|간호사|회계사|비서'?'daily':words.join('|')==='입|배|배탈|상처|콧물|약'?'topik':null;
 if(!scope)continue;
 const targetPairs=p.words.map(w=>({ko:w.ko,zh:w.zh[0]})),targets=targetPairs.map(w=>({term:w.ko,definition:w.zh}));
 const base=ctx.qa.authoredStory1228({source:scope,scope,day},targetPairs,targets,'D7',null,true,1);assert(base);
 const story=ctx.qa.idolBridge1231(base,targets,{episode:i%5+1,seed:String(i),review:true});
 const before=JSON.stringify(story),model=API.verifiedModel1243(story,targetPairs,null),q=model.verb;
 assert(q);assert(!targetPairs.some(x=>x.ko===q.base));assert(API.verbLabel1243(q).includes('不是本組單字'));
 const {b,paper}=makeBody();let guard=true;
 const wrap=API.mountHistoricalVerb1243(b,{story,targets:targetPairs,guard:()=>guard});b.append(wrap);
 const button=wrap.children[0],card=wrap.children[1];assert(card.hidden);assert(!paper.hidden);
 button.fire('click');assert(!card.hidden);assert(paper.hidden);
 const input=find(wrap,e=>e.attributes['aria-label']==='故事動詞默寫');assert(input);
 const check=find(wrap,e=>e.tagName==='button'&&e.textContent==='核對答案');assert(check);input.value='틀렸어요';check.fire('click');
 assert(find(wrap,e=>e.dataset.correct==='false'));
 input.value=q.answer;check.fire('click');assert(find(wrap,e=>e.dataset.correct==='true'));assert(wrap.innerText.includes('不是本組單字'));
 button.fire('click');assert(card.hidden);assert(!paper.hidden);
 guard=false;button.fire('click');assert(card.hidden);
 assert.equal(JSON.stringify(story),before);
 // Real quiz entry uses the same verifiedModel function. No answer/grade is
 // saved by the optional module and no fictional targets entered the group.
 const quizBody=makeBody().b,view={};const section=API.mount(quizBody,view,{story,targets:targetPairs,guard:()=>true});assert(section);assert(!!find(section,e=>e.attributes['aria-label']==='故事動詞默寫'));assert(section.innerText.includes('不是本組單字'));
 console.log(scope,'actual known noun group replay (NOT live account)',q.base,'=>',q.answer,'PASS historical and quiz optional UI');checked++;
}
assert.equal(checked,2);
// Target precedence: the earlier Chinese/Korean-aligned non-target is not used.
const example={title:'Synthetic priority',paragraphs:[{kr:'사과를 먹었어요.',zh:'吃了蘋果。'},{kr:'친구에게 연락하고 공연장에 도착했어요.',zh:'聯絡朋友後抵達演出場地。'}],questions:[]};
const vocab=[{id:'verb-1',bankId:'sample',term:'먹다',definition:'吃',sourceLesson:1,sourceBook:'大家的韓國語'}];const snap={vocabulary:vocab,grammar:[]};
const target=[{ko:'연락하다',zh:'聯絡'}];
let model=API.verifiedModel1243(example,target,snap);
assert.equal(model.verb.base,'연락하다');assert.equal(model.verb.answer,'연락하고');assert.equal(API.verbLabel1243(model.verb),'本組目標動詞');
// Legacy records can have Korean text without a Chinese paragraph. A known
// target and its original exact gloss can independently verify a real form;
// a narrative verb without contextual meaning must still be skipped.
const legacy={title:'Legacy Korean-only',paragraphs:[{kr:'친구는 사과를 {{0|먹었어요}}.',plain:'친구는 사과를 먹었어요.'}],questions:[]};
assert.equal(API.verifiedModel1243(legacy,[{ko:'먹다',zh:'吃'}],null).verb.answer,'먹었어요');
assert.equal(API.verifiedModel1243(legacy,[{ko:'사과',zh:'蘋果'}],null).verb,null);
assert.equal(API.verifiedModel1243(legacy,[{ko:'먹다',zh:'喝'}],null).verb,null);
// A stored story with no validated verb stays no-question; the button opens a
// diagnostic instead and leaves the original paper visible.
const noVerb={title:'No verifiable verb',paragraphs:[{kr:'손수건.',zh:'手帕。'}],questions:[]};
let {b,paper}=makeBody(),wrap=API.mountHistoricalVerb1243(b,{story:noVerb,targets:[{ko:'손수건',zh:'手帕'}],guard:()=>true});b.append(wrap);
wrap.children[0].fire('click');assert(!paper.hidden);assert(!find(wrap,e=>e.attributes['aria-label']==='故事動詞默寫'));assert(wrap.innerText.includes('STORY_SENTENCE_VERB_NOT_VERIFIED'));
assert.equal(API.mountHistoricalVerb1243(b,{story:example,targets:target,guard:()=>false}),null);
console.log('target-priority, no-verifiable-verb diagnostic, account guard and unchanged original content PASS');
// Confirm actual saved-history entry appends only optional practice and does
// not route history to a new attempt before user explicitly clicks regeneration.
const draw=ctx.qa.drawStoryHistory.toString();
assert(draw.includes('mountHistoricalVerb1243')&&draw.includes("純閱讀，不更新進度"));
assert(!draw.includes('reviewSave(')&&!draw.includes('remember('));
console.log('actual drawStoryHistory function hooks same-story optional practice (entrypoint static assertion) PASS');
