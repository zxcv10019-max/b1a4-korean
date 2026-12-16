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
// BANA_OFFICIAL_SCOPED_NOTE_WORDS_V1
// Use an independent, legacy-compatible record. Older clients preserve its
// scope fields as ordinary annotation fields without surfacing them as notes.
function annotationWordKey(key){
  let hash=0x6c62272e07bb014262b821756295c58dn;
  for(const ch of key)hash=BigInt.asUintN(128,(hash^BigInt(ch.codePointAt(0)))*0x1000000000000000000013bn);
  return 'pack:scoped-vocab-v1-'+hash.toString(16).padStart(32,'0')+':1';
}
function renderAnnotationWords(value,key,q,part){
  const pack=annotationWordKey(key).split(':')[1]+'-'+part;
  return '<div data-om-scoped-words>'+reviewVocabEditor(value,pack,q,[],'這裡的單字')+
    '<button type="button" data-om-action="review-annotation-words">儲存單字清單</button>'+
    '<small role="status" data-om-scoped-word-status></small></div>';
}
function saveAnnotationWords(btn,one){
  const section=btn.closest('[data-om-annotation]'),key=section?.dataset.annotationKey,part=section?.dataset.omAnnotation;
  if(!annotationKey(key)||!annotationParts.includes(part))return;
  const list=section.querySelector('[data-om-note-wordlist]'),row=one?btn.closest('[data-om-note-vocab-row]'):null;
  const feedback=row?row.querySelector('[data-om-note-word-status]'):section.querySelector('[data-om-scoped-word-status]');
  const uid=reviewUid(),all=getAnnotations(uid),wordKey=annotationWordKey(key),before=all[wordKey]?.[part];
  let next,entry,baseline;
  try{
    if(row){
      entry=reviewReadWord(row);
      if(!entry.ko.text)throw Error('word');
      next=reviewStoreOneWord(before||reviewVocabEmpty(),row,entry,'');
      baseline=reviewStoreOneWord(JSON.parse(list.dataset.noteOriginal),row,entry,'');
    }else{
      if(reviewPendingBatch(list)){feedback.textContent='請先加入貼上的單字或取消。';return;}
      next=collectReviewVocabEditor(list);
    }
    reviewVocabFit(next);
    if(next.text.length>reviewNoteLimit){feedback.textContent='這一區的單字與補充最多 600 字，原紀錄沒有改。';return;}
  }catch(error){feedback.textContent=reviewBatchError(error);return;}
  if(before||next.text){
    all[wordKey]={...(all[wordKey]||{}),[part]:{at:Math.max(Date.now(),(before?.at||0)+1),...next}};
    if(!writeAnnotations(uid,normalizeAnnotations(all))){feedback.textContent='儲存空間不足，原單字沒改。';return;}
  }
  if(row){
    const template=document.createElement('template');
    template.innerHTML=reviewVocabCard({...entry,originalKo:entry.ko.text},row.dataset.wordKey,list.dataset.wordPack,Number(list.dataset.wordQ),true);
    const saved=template.content.firstElementChild;
    row.replaceWith(saved);
    list.dataset.noteOriginal=reviewNoteSignature(baseline);
    try{if(reviewNoteSignature(collectReviewVocabEditor(list))===list.dataset.noteOriginal)delete list.dataset.noteDirty;}catch(_){}
    saved.querySelector('[data-om-note-word-status]').textContent='這個單字已儲存。';
    saved.querySelector('[data-om-action="review-word-save"]').focus({preventScroll:true});
  }else{
    list.outerHTML=reviewVocabEditor(next,list.dataset.wordPack,Number(list.dataset.wordQ),[],'這裡的單字');
    feedback.textContent='這裡的單字已儲存。';
  }
  section.querySelector('[data-om-annotation-saved]').hidden=!(next.text||all[key]?.[part]?.text);
  if(uid){reviewSyncState='已儲存在這台，等候同步';reviewPaint();queueReviewSync(100);}
}
function renderReviewAnnotation(row,key,part){
  const n=part==='prompt'?0:Number(part.slice(6));
  const name=n?'選項 '+answerText(n)+' 筆記':'題目筆記';
  const hint=n?'記這個選項的中文、看不懂的詞，或你為什麼會選它。':'記題目在問什麼、哪個字看不懂，或最容易看漏的地方。';
  const saved=row.annotations?.[part]||reviewEmptyNote();
  const words=row.annotationWords?.[part]||reviewVocabEmpty();
  const id='annotation-'+key.replace(/[^-a-z0-9]/gi,'-');
  return '<details class="tp-miss-annotation" data-om-annotation="'+part+'" data-annotation-key="'+esc(key)+'">'+
    '<summary aria-label="'+esc(name)+'"><span aria-hidden="true">✎</span> '+(n?'筆記':name)+'<small data-om-annotation-saved'+(saved.text||words.text?'':' hidden')+'>已記</small></summary>'+
    '<div class="tp-miss-annotation-body">'+reviewNoteEditor(part,name,hint,saved,id,row.q)+
    '<button type="button" data-om-action="review-annotation">儲存這個筆記</button>'+
    '<small role="status" data-om-note-status></small>'+renderAnnotationWords(words,key,row.q,part)+'</div></details>';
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
  section.querySelector('[data-om-annotation-saved]').hidden=!(value.text||next[annotationWordKey(key)]?.[part]?.text);
  status.textContent='這個筆記已儲存。';
  if(uid){reviewSyncState='已儲存在這台，等候同步';reviewPaint();queueReviewSync(100);}
}
