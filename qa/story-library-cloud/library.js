/* Story library only: content-addressed immutable stories and submitted receipts.
 * No legacy study field changes, no account bootstrap, no cross-account imports.
 * Keep this field in the existing legacy-extra lane for compatibility with older builds. */
(function(root){'use strict';
const FIELD='_banaStoryLibraryV1',SCHEMA=1,MAX_RECORD_BYTES=64000,MAX_LIBRARY_BYTES=12*1024*1024;
const own=(o,k)=>Object.hasOwn(o||{},k),obj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const assert=(ok,code='story-library-format')=>{if(!ok)throw Error(code);};
const str=(x,n)=>typeof x==='string'&&x.length>0&&x.length<=n;
const day=x=>Number.isInteger(x)&&x>0&&x<100000;
const hashOK=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const phaseOK=x=>['D1','D2','D3','D7'].includes(x);
const scopeOK=x=>['daily','topik','bubble'].includes(x);
const kindOK=x=>['原始故事','補做原篇','回訪故事','補產故事'].includes(x);
const canonical=x=>x===null||typeof x==='string'||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x)?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':(assert(obj(x)), '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}');
const clone=x=>JSON.parse(canonical(x));
const bytes=x=>new TextEncoder().encode(canonical(x));
const hash=async x=>Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',bytes(x))),x=>x.toString(16).padStart(2,'0')).join('');
const same=(a,b)=>canonical(a)===canonical(b);
function cleanRow(r){
 assert(obj(r)&&scopeOK(r.scope)&&day(r.day)&&kindOK(r.kind)&&Array.isArray(r.rows)&&r.rows.length>0&&r.rows.length<=6);
 const review=r.kind==='回訪故事'||r.kind==='補產故事';
 const story=r.story;
 assert(obj(story)&&str(story.title,160)&&Array.isArray(story.paragraphs)&&story.paragraphs.length>=1&&story.paragraphs.length<=5);
 if(own(story,'scene'))assert(str(story.scene,160));
 if(own(story,'phase'))assert(phaseOK(story.phase));
 if(own(story,'order'))assert(Array.isArray(story.order)&&story.order.length===r.rows.length&&new Set(story.order).size===r.rows.length&&story.order.every(i=>Number.isInteger(i)&&i>=0&&i<r.rows.length));
 const rows=r.rows.map(w=>{const ko=w.ko||w.term,zh=w.zh||w.definition;assert(str(ko,200)&&str(zh,500));return {ko,zh};});
 const paragraphs=story.paragraphs.map(p=>{
  assert(obj(p)&&(str(p.kr,2000)||str(p.plain,2000)));
  const out={};
  for(const k of ['kr','plain','zh'])if(own(p,k)){assert(typeof p[k]==='string'&&p[k].length<=2000);out[k]=p[k];}
  if(own(p,'marks')){
   assert(Array.isArray(p.marks)&&p.marks.length<40&&str(p.plain,2000));
   out.marks=p.marks.map(m=>{assert(obj(m)&&Number.isInteger(m.id)&&m.id>=0&&m.id<rows.length&&str(m.form,200)&&Number.isInteger(m.start)&&Number.isInteger(m.end)&&m.start>=0&&m.end>m.start&&m.end<=p.plain.length&&p.plain.slice(m.start,m.end)===m.form);return {id:m.id,form:m.form,start:m.start,end:m.end};});
  }
  return out;
 });
 const questions=story.questions??[];
 assert(Array.isArray(questions)&&questions.length<=14);
 const cleanQuestions=questions.map(q=>{
  assert(obj(q)&&Array.isArray(q.choices)&&q.choices.length>=2&&q.choices.length<=4&&q.choices.every(c=>str(c,400))&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.choices.length);
  const out={choices:q.choices.slice(),answer:q.answer};
  if(own(q,'kind')){assert(['comprehension','context','blank'].includes(q.kind));out.kind=q.kind;}
  if(own(q,'id')){assert(q.id===null||Number.isInteger(q.id)&&q.id>=0&&q.id<rows.length);out.id=q.id;}
  for(const k of ['prompt','explanation'])if(own(q,k)){assert(typeof q[k]==='string'&&q[k].length<=1000);out[k]=q[k];}
  return out;
 });
 // Earlier story versions may contain only plain text and choices. Preserve
 // those exact saved fields without inventing a new story or question.
 const out={scope:r.scope,day:r.day,kind:r.kind,phase:r.phase??story.phase,rows,story:{title:story.title,paragraphs,questions:cleanQuestions}};
 for(const k of ['scene','phase','order'])if(own(story,k))out.story[k]=clone(story[k]);
 assert(phaseOK(out.phase));
 if(review){assert(str(r.reviewId,260));out.reviewId=r.reviewId;if(day(r.createdAt))out.createdAt=r.createdAt;}
 else{assert(str(r.batchId,260));out.batchId=r.batchId;}
 assert(bytes(out).length<=MAX_RECORD_BYTES,'story-library-record-size');return out;
}
function cleanReceipt(r,storyRow){
 // One immutable receipt per distinct submitted answer. A new attempt with the
 // same content is not a replacement, and contradictory answers remain separate.
 assert(obj(r)&&hashOK(r.storyId)&&Array.isArray(r.responses)&&r.responses.length>0&&r.responses.length===storyRow.story.questions.length&&r.responses.every((x,i)=>Number.isInteger(x)&&x>=0&&x<storyRow.story.questions[i].choices.length));
 const out={storyId:r.storyId,responses:r.responses.slice()};
 if(day(r.completedDay))out.completedDay=r.completedDay;
 for(const [key,valid] of [['practice',x=>x===true],['errors',x=>['zh','listen','ko','mix'].includes(x)]]){
  if(r[key]===undefined)continue;
  assert(obj(r[key])&&Object.keys(r[key]).length<=32);
  const entries=Object.entries(r[key]);
  assert(entries.every(([k,x])=>str(k,300)&&!['__proto__','constructor','prototype'].includes(k)&&valid(x)));
  out[key]=Object.fromEntries(entries);
 }
 assert(bytes(out).length<=MAX_RECORD_BYTES,'story-library-record-size');return out;
}
const empty=()=>({schema:SCHEMA,stories:{},receipts:{}});
async function collect(rows){
 const result=empty(),skipped=[];
 for(const row of rows){
  if(row?.demo===true)continue;
  try{
   const story=cleanRow(row),id=await hash(story);
   result.stories[id]=story;
   for(const receipt of row.answerReceipts||[]){
    try{const r=cleanReceipt({...receipt,storyId:id},story);result.receipts[await hash(r)]=r;}
    catch{skipped.push('receipt');}
   }
  }catch{skipped.push('story');}
 }
 return {archive:result,skipped:skipped.length};
}
async function validate(x){
 if(x==null)return empty();
 assert(obj(x)&&x.schema===SCHEMA&&obj(x.stories)&&obj(x.receipts)&&Object.keys(x).length===3);
 assert(bytes(x).length<=MAX_LIBRARY_BYTES,'story-library-capacity');
 const out=empty();
 for(const [id,r] of Object.entries(x.stories)){
  assert(hashOK(id));const s=cleanRow(r);
  assert(same(r,s)&&await hash(s)===id);out.stories[id]=s;
 }
 for(const [id,r] of Object.entries(x.receipts)){
  assert(hashOK(id)&&obj(r)&&own(out.stories,r.storyId));
  const v=cleanReceipt(r,out.stories[r.storyId]);
  assert(same(r,v)&&await hash(v)===id);out.receipts[id]=v;
 }
 return out;
}
function merge(a,b){
 const out=empty();
 for(const k of ['stories','receipts']){
  for(const src of [a,b])for(const [id,r] of Object.entries(src[k])){
   assert(!own(out[k],id)||same(out[k][id],r),'story-library-immutable-conflict');out[k][id]=r;
  }
 }
 assert(bytes(out).length<=MAX_LIBRARY_BYTES,'story-library-capacity');
 return out;
}
const contains=(large,small)=>['stories','receipts'].every(k=>Object.entries(small[k]).every(([id,r])=>own(large[k],id)&&same(large[k][id],r)));
function identity(r){
 try{return canonical(cleanRow(r));}catch{return null;}
}
function historyRows(archive,local,source){
 const accepts=r=>source==='topik'?r.scope==='topik':['daily','bubble'].includes(r.scope);
 const out=local.slice(),byKey=new Map();
 for(let i=0;i<out.length;i++){const key=identity(out[i]);if(key!==null)byKey.set(key,i);}
 const receipts=Object.values(archive.receipts);
 for(const [id,row] of Object.entries(archive.stories)){
  if(!accepts(row))continue;
  const key=identity(row),i=byKey.get(key),existing=i===undefined?null:out[i];
  const all=[...(existing?.answerReceipts||[]),...receipts.filter(x=>x.storyId===id).map(({storyId,...r})=>r)];
  const uniq=new Map();
  for(const r of all){try{const cleaned=cleanReceipt({...r,storyId:id},row);const {storyId,...v}=cleaned;uniq.set(canonical(v),v);}catch{}}
  const answerReceipts=[...uniq.values()],found={...row,...existing,cloudVerified:true,answerReceipts,completed:!!existing?.completed||answerReceipts.length>0};
  if(i===undefined){byKey.set(key,out.length);out.push(found);}else out[i]=found;
 }
 return out;
}
function transport({uidNow,refFor,transaction,storage,writeAllowed=async()=>false}){
 const active=id=>typeof id==='string'&&id!=='device'&&uidNow()===id&&storage.getItem('banaSyncOwner')===id;
 const check=id=>assert(active(id),'story-library-owner');
 const checkWrite=async id=>{check(id);assert(await writeAllowed()===true,'story-library-writes-off');check(id);};
 async function read(id){
  check(id);const snap=await refFor(id).get({source:'server'});check(id);
  assert(snap.exists&&!snap.metadata?.fromCache&&!snap.metadata?.hasPendingWrites&&snap.isCurrent?.()!==false,'story-library-unverified');
  const result=await validate(snap.data()?.[FIELD]);check(id);return result;
 }
 async function sync(id,rows){
  check(id);const local=await collect(rows);check(id);
  const before=await read(id);let saved=before,enabled=await writeAllowed()===true;check(id);
  if(enabled&&!contains(before,local.archive)){
   const expected=await transaction(async tx=>{
    check(id);const ref=refFor(id),snap=await tx.get(ref);check(id);
    assert(snap.exists&&!snap.metadata?.fromCache&&!snap.metadata?.hasPendingWrites&&snap.isCurrent?.()!==false,'story-library-unverified');
    const prior=await validate(snap.data()?.[FIELD]),next=merge(prior,local.archive);
    if(!contains(prior,local.archive)){await checkWrite(id);tx.set(ref,{[FIELD]:next},{mergeFields:[FIELD]});}
    return next;
   },()=>checkWrite(id));
   saved=await read(id);
   assert(contains(saved,expected)&&contains(saved,local.archive),'story-library-readback');
  }
  return {archive:saved,enabled,skipped:local.skipped,pending:!contains(saved,local.archive)};
 }
 return Object.freeze({active,uid:uidNow,read,sync});
}
root.BanaStoryLibrary=Object.freeze({FIELD,canonical,empty,collect,validate,merge,contains,historyRows,identity,transport});
})(globalThis);
