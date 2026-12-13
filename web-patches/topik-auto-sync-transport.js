// Reuse the registered user's existing document and its access rules.
// Only the two TOPIK records are packed; word banks and general backups
// keep their existing format, fields, and sync behavior.
const topikPracticeField='_banaTopikPracticeV1',topikPackedField='_banaTopikCompactV2';
const topikSoftSize=970000,topikMaxExpanded=520000,topikMaxPacked=700000;
const topikCanPack=()=>typeof CompressionStream==='function'&&typeof DecompressionStream==='function';
const topikEncodedSize=s=>window.BanaTopikPracticeMerge.bytes(s);
let topikDecodedMemo=null,topikObserveTicket=0;
function topikFirestoreSize(value){
  if(value==null||typeof value==='boolean')return 1;
  if(typeof value==='string')return topikEncodedSize(value)+1;
  if(typeof value==='number'||value instanceof Date||typeof value.toDate==='function')return 8;
  if(value instanceof Uint8Array)return value.length;
  if(typeof value.toUint8Array==='function')return value.toUint8Array().length;
  if(Array.isArray(value))return value.reduce((n,item)=>n+topikFirestoreSize(item),0);
  if(typeof value.latitude==='number'&&typeof value.longitude==='number')return 16;
  if(typeof value.path==='string'&&typeof value.firestore==='object')return value.path.split('/').reduce((n,k)=>n+topikEncodedSize(k)+1,16);
  return Object.entries(value).reduce((n,[k,item])=>n+topikEncodedSize(k)+1+topikFirestoreSize(item),32);
}
async function topikCodec(stream,limit){
  const reader=stream.getReader(),chunks=[];let total=0;
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      total+=value.byteLength;if(total>limit)throw Error('format');
      chunks.push(value);
    }
    return new Uint8Array(await new Blob(chunks).arrayBuffer());
  }finally{reader.cancel().catch(()=>{});}
}
async function topikPack(state){
  const raw=JSON.stringify({v:2,practice:state.practice??null,words:state.words??null});
  if(topikEncodedSize(raw)>topikMaxExpanded)throw Error('limit');
  const zip=await topikCodec(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip')),topikMaxExpanded);
  let binary='';for(let i=0;i<zip.length;i+=8192)binary+=String.fromCharCode(...zip.subarray(i,i+8192));
  return btoa(binary);
}
async function topikUnpack(raw){
  if(topikDecodedMemo?.raw===raw)return topikDecodedMemo.value;
  if(!topikCanPack()||typeof raw!=='string'||!raw.length||raw.length>topikMaxPacked)throw Error('format');
  const zip=Uint8Array.from(atob(raw),ch=>ch.charCodeAt(0));
  const data=await topikCodec(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip')),topikMaxExpanded);
  const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));
  if(value?.v!==2||![value.practice,value.words].every(x=>x===null||typeof x==='string'))throw Error('format');
  topikDecodedMemo={raw,value};
  return value;
}
async function topikReadState(doc){
  const raw={practice:doc?.[topikPracticeField]??null,words:doc?.[topikTodayField]??null};
  if(!doc?.[topikPackedField])return raw;
  const compact=await topikUnpack(doc[topikPackedField]),practiceApi=window.BanaTopikPracticeMerge,w=window.BanaTopikTodaySync;
  const wordsA=compact.words&&w.decodeStored(compact.words),wordsB=raw.words&&w.decodeStored(raw.words);
  let words=compact.words??raw.words;
  if(wordsA&&wordsB){
    if(wordsA.day<wordsB.day)words=raw.words;
    else if(wordsA.day===wordsB.day)words=w.encode(w.merge(wordsA.day,wordsA,wordsB));
  }
  const practice=compact.practice&&raw.practice?
    practiceApi.encode(practiceApi.join(practiceApi.decode(compact.practice),practiceApi.decode(raw.practice))):
    compact.practice??raw.practice;
  return {practice,words};
}
function topikStorageCapacityError(error){
  const message=String(error?.message||'');
  return /(?:too large|exceeds?|maximum).{0,160}(?:document|bytes|1[,.]048[,.]576)|(?:document|bytes).{0,160}(?:size limit|too large|larger than|exceeds?|maximum allowed)|maximum size of an index entry|index entry.*too large/i.test(message);
}
async function topikWriteState(tx,ref,doc,before,next,preferPacking,active,replaceLegacy=false){
  const patch={};
  if(next.practice!==null&&next.practice!==before.practice)patch[topikPracticeField]=next.practice;
  if(next.words!==null&&next.words!==before.words)patch[topikTodayField]=next.words;
  if(!Object.keys(patch).length)return;
  const pack=topikCanPack()&&(doc[topikPackedField]||preferPacking||topikFirestoreSize({...doc,...patch})>=topikSoftSize);
  if(!active())throw Error('auth');
  if(!pack){
    if(doc[topikPackedField])throw Error('format');
    tx.set(ref,patch,{merge:true});return;
  }
  const encoded=await topikPack(next);
  if(!active())throw Error('auth');
  // It is still the user's same authenticated document. Do not change or
  // prune existing notes, books, or earlier client-readable fields.
  const update={[topikPackedField]:encoded};
  if(replaceLegacy)for(const field of [topikPracticeField,topikTodayField]){
    if(doc[field]!=null)update[field]=firebase.firestore.FieldValue.delete();
  }
  tx.set(ref,update,{merge:true});
}
async function topikObservePractice(uid,snap){
  if(snap.metadata.fromCache||snap.metadata.hasPendingWrites||firebaseAuth.currentUser?.uid!==uid)return;
  const ticket=++topikObserveTicket,doc=snap.exists?snap.data():null;
  try{
    const record=await topikReadState(doc);
    if(ticket!==topikObserveTicket||firebaseAuth.currentUser?.uid!==uid)return;
    window.dispatchEvent(new CustomEvent('bana-topik-cloud-snapshot',{detail:{uid,ready:doc!==null,...record}}));
  }catch{
    if(ticket===topikObserveTicket&&firebaseAuth.currentUser?.uid===uid)
      window.dispatchEvent(new Event('bana-topik-cloud-invalid'));
  }
}
window.banaTopikPracticeCloud={
  uid:()=>firebaseAuth.currentUser?.uid||null,
  async run(uid,active,reduce){
    const authorized=()=>firebaseAuth.currentUser?.uid===uid&&active();
    let legacyPresent=false;
    const perform=(preferPacking,replaceLegacy=false)=>firebaseDb.runTransaction(async tx=>{
      if(!authorized())throw Error('auth');
      const ref=refs(uid),snap=await tx.get(ref);
      if(!authorized())throw Error('auth');
      if(!snap.exists)throw Error('unready');
      const doc=snap.data(),before=await topikReadState(doc);
      legacyPresent=doc[topikPracticeField]!=null||doc[topikTodayField]!=null;
      if(!authorized())throw Error('auth');
      const next=reduce(before);
      await topikWriteState(tx,ref,doc,before,next,preferPacking,authorized,replaceLegacy);
      return next;
    });
    try{return await perform(false);}catch(error){
      if(!topikStorageCapacityError(error))throw error;
      if(!topikCanPack()||!authorized())throw Error('limit');
      try{return await perform(true);}catch(retry){
        if(!topikStorageCapacityError(retry))throw retry;
        if(!legacyPresent||typeof firebase.firestore.FieldValue?.delete!=='function')throw Error('limit');
        // The compact packet already includes the resolved legacy TOPIK
        // records. A single transaction can replace those fields atomically,
        // never changing the main deck or notes.
        try{return await perform(true,true);}catch(last){
          if(topikStorageCapacityError(last))throw Error('limit');
          throw last;
        }
      }
    }
  },
  async refresh(uid){
    if(firebaseAuth.currentUser?.uid!==uid)return;
    const snap=await refs(uid).get({source:'server'});
    await topikObservePractice(uid,snap);
    return snap.exists;
  }
};
