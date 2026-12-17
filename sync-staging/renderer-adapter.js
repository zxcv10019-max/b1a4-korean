/* Candidate for the shared 1156 renderer. Staging only; no flag or production config. */
(function(g){'use strict';
const bad=code=>Object.assign(Error(code),{code});
const need=(x,c)=>{if(!x)throw bad(c);};
const plain=o=>o&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const clone=x=>JSON.parse(JSON.stringify(x));
const own=(o,k)=>Object.hasOwn(o,k);
const record=entries=>Object.assign(Object.create(null),Object.fromEntries(entries));
function unmarshal(v,fb,db){
 const [[k,x]]=Object.entries(v);
 switch(k){
  case 'nullValue': return null;
  case 'stringValue':case 'booleanValue':return x;
  // As in Firestore JS the exposed integers are JS Numbers. Untouched wire fields never round-trip through this projection.
  case 'integerValue':case 'doubleValue':return Number(x);
  case 'arrayValue':return (x.values||[]).map(v=>unmarshal(v,fb,db));
  case 'mapValue':return record(Object.entries(x.fields||{}).map(([k,val])=>[k,unmarshal(val,fb,db)]));
  case 'bytesValue':return fb.firestore.Blob.fromBase64String(x);
  case 'timestampValue':{
   const m=/^(.*?)(?:\.(\d+))?Z$/.exec(x);need(m,'timestamp-format');
   return new fb.firestore.Timestamp(Date.parse(m[1]+'Z')/1000,Number((m[2]||'').padEnd(9,'0')));
  }
  case 'geoPointValue':return new fb.firestore.GeoPoint(x.latitude||0,x.longitude||0);
  case 'referenceValue':{
   const pre='projects/'+fb.app().options.projectId+'/databases/(default)/documents/';
   need(x.startsWith(pre),'external-reference-not-projected');return db.doc(x.slice(pre.length));
  }
  default:throw bad('unsupported-typed-value');
 }
}
function marshal(v,fb){
 if(v===null)return {nullValue:null};
 if(typeof v==='string')return {stringValue:v};
 if(typeof v==='boolean')return {booleanValue:v};
 if(typeof v==='number'){
  if(!Number.isFinite(v))return {doubleValue:String(v)};
  if(Number.isSafeInteger(v)&&!Object.is(v,-0))return {integerValue:String(v)};
  return {doubleValue:v};
 }
 if(Array.isArray(v))return {arrayValue:{values:v.map(x=>marshal(x,fb))}};
 if(v instanceof fb.firestore.Blob)return {bytesValue:v.toBase64()};
 if(v instanceof fb.firestore.Timestamp){
  const date=new Date(v.seconds*1000).toISOString().replace('.000Z','');
  return {timestampValue:date+'.'+String(v.nanoseconds).padStart(9,'0')+'Z'};
 }
 if(v instanceof Date)return marshal(fb.firestore.Timestamp.fromDate(v),fb);
 if(v instanceof fb.firestore.GeoPoint)return {geoPointValue:{latitude:v.latitude,longitude:v.longitude}};
 if(v instanceof fb.firestore.DocumentReference){
  return {referenceValue:'projects/'+fb.app().options.projectId+'/databases/(default)/documents/'+v.path};
 }
 if(plain(v))return {mapValue:{fields:record(Object.entries(v).map(([k,x])=>[k,marshal(x,fb)]))}};
 throw bad('unsupported-write-value');
}
function patchTyped(base,patch,opts,fb){
 need(plain(patch),'patch-shape');
 const remove=fb.firestore.FieldValue.delete();
 const del=v=>typeof remove?.isEqual==='function'&&remove.isEqual(v);
 function apply(raw,model,nested){
  const out=record(Object.entries(raw||{}));
  for(const [k,v] of Object.entries(model)){
   if(del(v))throw bad('legacy-delete-blocked');
   if(nested&&plain(v)&&Object.keys(v).length)out[k]={mapValue:{fields:apply(out[k]?.mapValue?.fields,v,true)}};
   else out[k]=marshal(v,fb);
  }
  return out;
 }
 if(opts?.mergeFields){
  need(Array.isArray(opts.mergeFields)&&opts.mergeFields.every(k=>typeof k==='string'&&!k.includes('.')&&own(patch,k)),'unsupported-merge-path');
  return apply(base,record(opts.mergeFields.map(k=>[k,patch[k]])),false);
 }
 if(opts?.merge===true)return apply(base,patch,true);
 throw bad('full-overwrite-blocked');
}
function create(fb,store){
 need(location.hostname==='127.0.0.1'&&fb.app().options.projectId==='demo-bana-gate-local'&&store.driver.stagingOnly,'staging-only');
 const auth=fb.auth(),db=fb.firestore(),uid=store.uid,refs=new Map();
 function snap(v){
  return {exists:!!v,metadata:{fromCache:false,hasPendingWrites:false},
   data:()=>v?record(Object.entries(v.fields).map(([k,val])=>[k,unmarshal(val,fb,db)])):undefined};
 }
 function active(){need(auth.currentUser?.uid===uid,'auth-changed');}
 function doc(actor){
  need(actor===uid,'scope');
  if(!refs.has(actor))refs.set(actor,{
   async get(){active();return snap(await store.active());},
   onSnapshot(a,b,c){active();const callback=typeof a==='function'?a:b,err=(typeof a==='function'?b:c)||(()=>{});
    return store.watch(v=>callback(snap(v)),err);
   }
  });return refs.get(actor);
 }
 async function runTransaction(callback){
  // Match Firestore transaction semantics: retry the app reducer against a freshly
  // verified snapshot. Explicit app-level expected-base checks still reject conflicts.
  for(let attempt=0;attempt<3;attempt++){
   active();
   const expected=await store.active();need(expected,'not-active');
   let draft=expected.fields,wrote=false,read=false;
   const txn={
    async get(ref){need(ref===doc(uid)&&!wrote,'transaction-scope-or-order');read=true;return snap({...expected,fields:draft});},
    set(ref,value,opts){need(ref===doc(uid)&&read,'transaction-scope-or-order');draft=patchTyped(draft,value,opts,fb);wrote=true;return txn;}
   };
   const result=await callback(txn);active();
   if(!wrote)return result;
   const verified=await store.save(expected.revision,draft);active();
   if(verified.kind!=='conflict-retained')return result;
  }
  throw bad('concurrent-change-held');
 }
 return {doc,runTransaction};
}
g.BanaV2RendererDraft=Object.freeze({create,patchTyped,unmarshal});
})(globalThis);
