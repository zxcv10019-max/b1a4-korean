// BANA_OFFICIAL_QUESTION_OPTION_NOTES_V1. Don't add these fields to the
// existing notes schema: older builds normalize that schema on every sync.
const annotationStorage='bana_topik_official_annotations_v1';
const annotationParts=['prompt','choice1','choice2','choice3','choice4'];
const annotationKey=k=>typeof k==='string'&&(
  /^pack:[a-z0-9][a-z0-9-]{5,79}:[1-9][0-9]?$/.test(k)||
  /^[0-9]{2,3}:(?:read|listen):[1-9][0-9]?$/.test(k));
function normalizeAnnotations(raw){
  const safe={};
  for(const key of Object.keys(yes(raw)?raw:{}).sort()){
    if(!annotationKey(key)||!yes(raw[key]))continue;
    const fields={};
    for(const part of annotationParts){
      const field=reviewNoteField(raw[key][part]);
      if(field?.at)fields[part]=field;
    }
    if(Object.keys(fields).length)safe[key]=fields;
  }
  return safe;
}
function combineAnnotations(a,b){
  const x=normalizeAnnotations(a),y=normalizeAnnotations(b),out={};
  for(const key of [...new Set([...Object.keys(x),...Object.keys(y)])].sort()){
    out[key]={};
    for(const part of annotationParts){
      const left=x[key]?.[part],right=y[key]?.[part];
      const picked=left&&right?newer(left,right):left||right;
      if(picked)out[key][part]=picked;
    }
  }
  return out;
}
function annotationMap(){
  try{const x=JSON.parse(localStorage.getItem(annotationStorage)||'{}');return yes(x)?x:{};}
  catch{return {};}
}
function getAnnotations(uid=reviewUid()){
  return normalizeAnnotations(annotationMap()[reviewBucket(uid)]);
}
function writeAnnotations(uid,next){
  const map=annotationMap(),bucket=reviewBucket(uid);
  if(reviewJSON(map[bucket]||{})===reviewJSON(next))return true;
  try{localStorage.setItem(annotationStorage,reviewJSON({...map,[bucket]:next}));window.banaFlushLocalState?.();return true;}
  catch{return false;}
}
function renderReviewAnnotation(row,key,part){
  const n=part==='prompt'?0:Number(part.slice(6));
  const name=n?'選項 '+answerText(n)+' 筆記':'題目筆記';
  const hint=n?'記這個選項的中文、看不懂的詞，或你為什麼會選它。':'記題目在問什麼、哪個字看不懂，或最容易看漏的地方。';
  const saved=row.annotations?.[part]||reviewEmptyNote();
  const id='annotation-'+key.replace(/[^-a-z0-9]/gi,'-');
  return '<details class="tp-miss-annotation" data-om-annotation="'+part+'" data-annotation-key="'+esc(key)+'">'+
    '<summary><span aria-hidden="true">✎</span> '+name+'<small data-om-annotation-saved'+(saved.text?'':' hidden')+'>已記</small></summary>'+
    '<div class="tp-miss-annotation-body">'+reviewNoteEditor(part,name,hint,saved,id,row.q)+
    '<button type="button" data-om-action="review-annotation">儲存這個筆記</button>'+
    '<small role="status" data-om-note-status></small></div></details>';
}
function saveReviewAnnotation(btn){
  const section=btn.closest('[data-om-annotation]'),key=section?.dataset.annotationKey,part=section?.dataset.omAnnotation;
  if(!annotationKey(key)||!annotationParts.includes(part))return;
  const editor=section.querySelector('[data-om-note-content]'),status=section.querySelector('[data-om-note-status]');
  const value=reviewNoteFromEditor(editor);
  if(value.text.length>reviewNoteLimit){status.textContent='最多 600 字，請縮短後再儲存。';return;}
  const uid=reviewUid(),next=getAnnotations(uid),current=next[key]?.[part];
  if(!current&&!value.text){
    delete editor.dataset.noteDirty;status.textContent='這個筆記還沒寫內容。';return;
  }
  // Each location gets its own clock. A note for option ① never displaces
  // simultaneous edits to option ② or to the question on another device.
  const at=Math.max(Date.now(),(current?.at||0)+1);
  next[key]={...(next[key]||{}),[part]:{at,...value}};
  if(!writeAnnotations(uid,normalizeAnnotations(next))){status.textContent='儲存空間不足，原筆記沒改。';return;}
  editor.innerHTML=reviewNoteHTML(value.text,value.marks);
  editor.dataset.noteOriginal=reviewNoteSignature(value);
  delete editor.dataset.noteDirty;editor.banaNoteSelection=null;
  section.querySelector('[data-om-annotation-saved]').hidden=!value.text;
  status.textContent='這個筆記已儲存。';
  if(uid){reviewSyncState='已儲存在這台，等候同步';reviewPaint();queueReviewSync(100);}
}
