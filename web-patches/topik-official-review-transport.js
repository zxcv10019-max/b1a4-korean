// The same authenticated backup document, but an independent field so older
// clients do not drop these private review packets when updating ordinary TOPIK.
const topikReviewField='_banaTopikOfficialReviewV1';
const topikAnnotationField='_banaTopikOfficialAnnotationsV1';
const topikReviewBound=2400000;
async function topikReviewUnpack(raw){
  if(raw==null)return {};
  if(typeof raw!=='string'||!raw.length||raw.length>920000||!topikCanPack())throw Error('format');
  const compressed=Uint8Array.from(atob(raw),ch=>ch.charCodeAt(0));
  const plain=await topikCodec(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip')),topikReviewBound);
  const map=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plain));
  if(!map||Object.getPrototypeOf(map)!==Object.prototype)throw Error('format');
  return map;
}
async function topikReviewPack(map){
  const s=JSON.stringify(map);
  if(topikEncodedSize(s)>topikReviewBound||!topikCanPack())throw Error('limit');
  const zip=await topikCodec(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip')),topikReviewBound);
  let binary='';
  for(let i=0;i<zip.length;i+=8192)binary+=String.fromCharCode(...zip.subarray(i,i+8192));
  return btoa(binary);
}
window.banaTopikOfficialReviewCloud={
  uid:()=>firebaseAuth.currentUser?.uid||null,
  async run(uid,active,merge,mergeAnnotations){
    const authorized=()=>firebaseAuth.currentUser?.uid===uid&&active();
    let legacyPresent=false;
    const perform=compactLegacy=>firebaseDb.runTransaction(async tx=>{
        if(!authorized())throw Error('auth');
        const ref=refs(uid),snap=await tx.get(ref);
        if(!authorized())throw Error('auth');
        if(!snap.exists)throw Error('unready');
        const doc=snap.data();
        const before=await topikReviewUnpack(doc?.[topikReviewField]);
        legacyPresent=doc[topikPracticeField]!=null||doc[topikTodayField]!=null;
        const next=merge(before),patch={};
        const oldAnnotations=mergeAnnotations?await topikReviewUnpack(doc?.[topikAnnotationField]):null;
        const annotations=mergeAnnotations?mergeAnnotations(oldAnnotations):null;
        if(JSON.stringify(before)!==JSON.stringify(next))patch[topikReviewField]=await topikReviewPack(next);
        if(mergeAnnotations&&JSON.stringify(oldAnnotations)!==JSON.stringify(annotations))
          patch[topikAnnotationField]=await topikReviewPack(annotations);
        if(Object.values(patch).some(encoded=>encoded.length>920000))throw Error('limit');
        if(Object.keys(patch).length){
          if(!authorized())throw Error('auth');
          if(compactLegacy){
            // Only already-supported TOPIK encodings may be replaced.
            // The account's other backup data is never touched.
            patch[topikPackedField]=await topikPack(await topikReadState(doc));
            for(const field of [topikPracticeField,topikTodayField]){
              if(doc[field]!=null)patch[field]=firebase.firestore.FieldValue.delete();
            }
          }
          if(!authorized())throw Error('auth');
          tx.set(ref,patch,{merge:true});
        }
        if(!authorized())throw Error('auth');
        return mergeAnnotations?{packs:next,annotations}:next;
    });
    try{return await perform(false);}catch(error){
      if(!topikStorageCapacityError(error))throw error;
      if(!legacyPresent||!authorized()||typeof firebase.firestore.FieldValue?.delete!=='function')throw Error('limit');
      try{return await perform(true);}catch(retry){
        if(topikStorageCapacityError(retry))throw Error('limit');
        throw retry;
      }
    }
  }
};
