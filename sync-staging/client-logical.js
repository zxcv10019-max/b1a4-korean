/* Production candidate: UID-scoped logical document atop server-verified immutable lanes. */
(function(g){'use strict';
const DELETE=Symbol('V2 delete'), ID=/^[A-Za-z0-9_-]{1,128}$/;
const own=(o,k)=>Object.hasOwn(o||{},k),plain=x=>x&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
const error=code=>Object.assign(Error(code),{code});
const ok=(v,code)=>{if(!v)throw error(code);};
function encode(x){
 if(x===null)return {nullValue:null};
 if(typeof x==='string')return {stringValue:x};
 if(typeof x==='boolean')return {booleanValue:x};
 if(Number.isSafeInteger(x)&&!Object.is(x,-0))return {integerValue:String(x)};
 if(typeof x==='number'&&Number.isFinite(x))return {doubleValue:x};
 if(Array.isArray(x))return {arrayValue:{values:x.map(encode)}};
 if(plain(x))return {mapValue:{fields:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,encode(v)]))}};
 throw error('v2-unsupported-local-value');
}
function decodeField(v){
 ok(plain(v)&&Object.keys(v).length===1,'v2-invalid-typed-field');
 if(own(v,'nullValue'))return null;
 for(const k of ['stringValue','booleanValue','doubleValue'])if(own(v,k))return v[k];
 if(own(v,'integerValue')){const n=Number(v.integerValue);return Number.isSafeInteger(n)?n:v.integerValue;}
 if(own(v,'arrayValue'))return (v.arrayValue?.values||[]).map(decodeField);
 if(own(v,'mapValue'))return decode(v.mapValue?.fields||{});
 // Unknown opaque typed values stay exact in the transported map; native
 // consumers do not see a coerced representation. No writes to them.
 return undefined;
}
function opaque(v){
 if(!v||typeof v!=='object')return true;
 if(own(v,'arrayValue'))return (v.arrayValue?.values||[]).some(opaque);
 if(own(v,'mapValue'))return Object.values(v.mapValue?.fields||{}).some(opaque);
 return !['nullValue','stringValue','booleanValue','integerValue','doubleValue'].some(k=>own(v,k));
}
function decode(map){
 return Object.fromEntries(Object.entries(map).flatMap(([key,wire])=>{
  const value=decodeField(wire);return value===undefined?[]:[[key,value]];
 }));
}
function logical({uid,currentUid,store,canonical}){
 ok(ID.test(uid||'')&&typeof currentUid==='function'&&store,'v2-owner');
 let live=true,ready=false,tail=Promise.resolve();
 const closed=new Set();
 function check(requireReady=true){ok(live&&currentUid()===uid,'v2-owner-changed');if(requireReady)ok(ready,'v2-primary-not-ready');}
 const snap=p=>Object.freeze({exists:!!p,metadata:Object.freeze({fromCache:false,hasPendingWrites:false}),data:()=>p?decode(p.fields):undefined,revision:p?.revision||null});
 async function primary(){check(false);const p=await store.active();check(false);ok(p,'v2-pointer-not-active');return p;}
 async function initialize(apply){
  check(false);ok(!ready,'v2-already-ready');
  // If active changes during a local import, verify/apply the new generation
  // before enabling any pending writer.
  for(let i=0;i<4;i++){
   const first=await primary();
   await apply(snap(first),first.fields);check(false);
   const after=await primary();
   if(first.revision===after.revision){ready=true;return snap(after);}
  }
  throw error('v2-primary-keeps-changing');
 }
 function refs(target){
  ok(target===uid,'v2-owner-changed');
  return Object.freeze({uid:target,
   async get(){check();const p=await primary();check();return snap(p);},
   onSnapshot(opts,next,fail){
    if(typeof opts==='function'){fail=next;next=opts;}
    check();const close=store.watch(p=>{
     try{check();ok(p,'v2-pointer-not-active');next(snap(p));}catch(e){fail?.(e);}
    },fail);
    closed.add(close);return ()=>{closed.delete(close);close();};
   }
  });
 }
 function transaction(work){
  const run=async()=>{
   check();
   for(let i=0;i<5;i++){
    const p=await primary();check();
    const changes=new Map();let read=false;
    const checkRef=r=>ok(r?.uid===uid,'v2-owner-changed');
    const result=await work(Object.freeze({
     async get(ref){check();checkRef(ref);read=true;return snap(p);},
     set(ref,data,opts){
      check();checkRef(ref);ok(read&&plain(data)&&(opts?.merge===true||Array.isArray(opts?.mergeFields)),'v2-merge-required');
      for(const k of (opts.mergeFields||Object.keys(data))){ok(own(data,k)&&typeof k==='string'&&!k.includes('.'),'v2-patch-field-invalid');changes.set(k,data[k]);}
     }
    }));
    check();
    if(!changes.size)return result;
    const next=Object.fromEntries(Object.entries(p.fields));
    for(const [k,v] of changes){
     if(v===DELETE){delete next[k];continue;}
     // An app projection is returned as fresh plain values. Do not replace
     // unchanged original persisted types (e.g. integer versus double).
     const previous=own(next,k)?decodeField(next[k]):undefined;
     if(previous!==undefined&&canonical(previous)===canonical(v))continue;
     if(own(next,k)&&opaque(next[k]))throw error('v2-opaque-source-field-protected');
     Object.defineProperty(next,k,{value:encode(v),writable:true,enumerable:true,configurable:true});
    }
    if(canonical(next)===canonical(p.fields))return result;
    const saved=await store.save(p.revision,next);check();
    if(saved.kind==='saved'||saved.kind==='already-saved')return result;
    if(saved.kind!=='conflict-retained')throw error('v2-write-not-acknowledged');
   }
   throw error('v2-retry-budget');
  };
  const task=tail.then(run);tail=task.catch(()=>{});return task;
 }
 function close(){live=false;ready=false;for(const cb of closed)cb();closed.clear();}
 return Object.freeze({initialize,refs,transaction,close,ready:()=>live&&ready&&currentUid()===uid});
}
function firebaseAdapter(fb,uid,projectId){
 const P=g.BanaShardPlan,W=g.BanaLanePlan,S=g.BanaContentStore,D=g.BanaFirebaseShardDriver;
 ok(P&&W&&S&&D,'v2-components-missing');
 const driver=D.makeFirebaseDriver(fb,{uid,projectId});
 const store=S.buildStore({uid,driver,lanePlan:W,canonical:P.canonical});
 return logical({uid,currentUid:driver.uid,store,canonical:P.canonical});
}
g.BanaV2Logical=Object.freeze({firebaseAdapter,logical,encode,decode,DELETE});
if(typeof module==='object')module.exports=g.BanaV2Logical;
})(globalThis);
