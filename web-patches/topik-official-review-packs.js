// This file is inserted inside the existing mistake notebook closure.
// A packet is a local, user-chosen JSON file, not a URL, executable or upload.
const reviewStorage='bana_topik_official_packs_v1';
const reviewFormat='bana-topik-official-review-v1';
const packMax=350000;
const packId=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{5,79}$/.test(v);
const validChoice=v=>Number.isInteger(v)&&v>=1&&v<=4;
const validDate=s=>typeof s==='string'&&/^20\d\d-\d\d-\d\d$/.test(s);
const figureOK=x=>typeof x==='string'&&x.length<=32000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(x);
const reviewClock=v=>Number.isSafeInteger(v)&&v>=1700000000000&&v<4102444800000;
const reviewJSON=x=>JSON.stringify(x);
const scoreOkay=x=>x===null||Number.isInteger(x)&&x>=0&&x<=100;
const effectiveMeta=p=>p.metadata||{date:p.date,score:p.score,at:p.updated};
const newer=(a,b)=>!b||a&&(a.at>b.at||a.at===b.at&&reviewJSON(a)<=reviewJSON(b))?a:b;
const fmtScore=x=>x===null?'尚未記分':x+'／100';
const packLabel=p=>'第 '+p.edition+' 屆 '+sides[p.side]+' · '+effectiveMeta(p).date+' · '+fmtScore(effectiveMeta(p).score);
const packSort=(a,b)=>effectiveMeta(b).date.localeCompare(effectiveMeta(a).date)||b.updated-a.updated;
// BANA_OFFICIAL_SPLIT_NOTES_V1
const reviewNoteLimit=600;
/* BANA_OFFICIAL_NOTE_FORMAT */
/* BANA_OFFICIAL_VOCAB_CARDS */
/* BANA_OFFICIAL_ANNOTATIONS */
const reviewEmptyNote=()=>({at:0,text:'',marks:[]});
function reviewNoteField(raw,limit=reviewNoteLimit){
  if(!yes(raw)||!(raw.at===0||reviewClock(raw.at)))return null;
  const text=reviewPlainNote(raw.text,limit);
  if(raw.at===0&&text)return null;
  return {at:raw.at,text,marks:reviewNoteMarks(reviewNoteStyles(text.length,raw.marks))};
}
function makeReviewNote(vocabulary,extra){
  const text=vocabulary.text?'【單字】\n'+vocabulary.text+'\n\n【補充】\n'+extra.text:extra.text;
  return {at:Math.max(vocabulary.at,extra.at),text:clean(text,reviewNoteLimit),fields:{vocabulary,extra}};
}
function normalizeReviewNote(raw){
  if(!yes(raw)||!reviewClock(raw.at))return null;
  const vocabulary=reviewNoteField(raw.fields?.vocabulary,reviewVocabLimit),extra=reviewNoteField(raw.fields?.extra);
  if(vocabulary&&extra&&Math.max(vocabulary.at,extra.at)===raw.at)return makeReviewNote(vocabulary,extra);
  return {at:raw.at,text:clean(raw.text,reviewNoteLimit)};
}
function reviewNoteFields(note){
  if(note?.fields)return note.fields;
  const text=note?.text||'',at=note?.at||0;
  const split=/^【單字】\n([\s\S]+?)\n\n【補充】(?:\n([\s\S]*))?$/.exec(text);
  return split?{vocabulary:{text:split[1],at,marks:[]},extra:{text:split[2]||'',at,marks:[]}}:
    {vocabulary:reviewEmptyNote(),extra:{text,at,marks:[]}};
}
function combineReviewNote(a,b){
  if(!a||!b||!a.fields&&!b.fields)return newer(a,b);
  // Older clients can display the plain-text copy. If they simply return it,
  // retain the complete structured note and both field clocks.
  if(a.fields&&!b.fields&&a.text===b.text&&a.at>=b.at)return a;
  if(b.fields&&!a.fields&&b.text===a.text&&b.at>=a.at)return b;
  const x=reviewNoteFields(a),y=reviewNoteFields(b);
  const newestField=(left,right)=>left.at===right.at&&left.text===right.text&&left.marks.length!==right.marks.length?
    (left.marks.length>right.marks.length?left:right):newer(left,right);
  const v1=x.vocabulary,v2=y.vocabulary;
  const legacyPrefix=v1.at===v2.at&&v1.text!==v2.text?(v1.text.startsWith(v2.text)?v1:v2.text.startsWith(v1.text)?v2:null):null;
  return makeReviewNote(legacyPrefix||newestField(v1,v2),newestField(x.extra,y.extra));
}
function normalizePack(raw){
  if(!yes(raw)||raw.format!==reviewFormat||!packId(raw.id)||!editions.includes(raw.edition)||
    !Object.hasOwn(sides,raw.side)||!validDate(raw.date)||!reviewClock(raw.updated)||
    !Array.isArray(raw.items)||!raw.items.length||raw.items.length>(raw.side==='read'?40:30)||
    !scoreOkay(raw.score))throw Error('format');
  const seen=new Set(),{edition,side}=raw;
  const items=raw.items.map(x=>{
    if(!yes(x)||!numberFits(side,x.q)||seen.has(x.q)||!validChoice(x.right)||
      !(x.mine===null||validChoice(x.mine)))throw Error('format');
    seen.add(x.q);
    const context=clean(x.context,4800),prompt=clean(x.prompt,200);
    const option=Object.fromEntries([1,2,3,4].map(n=>[n,clean(x.option?.[n],280)]));
    if(!prompt||Object.values(option).some(v=>!v))throw Error('format');
    const analysis=explanation(x.parsed,true,context,option);
    if(!analysis.meaning||!analysis.why||analysis.options.length!==4)throw Error('format');
    return {q:x.q,mine:x.mine,right:x.right,prompt,context,option,parsed:analysis,
      figure:figureOK(x.figure)?x.figure:'',figureAlt:clean(x.figureAlt,180)};
  }).sort((a,b)=>a.q-b.q);
  const figures={};
  // Keep each shared figure only once in the packet. Cards can reuse it by question number.
  if(yes(raw.figures))for(const [n,img] of Object.entries(raw.figures)){
    if(seen.has(Number(n))&&figureOK(img))figures[n]=img;
  }
  const refs={};
  if(yes(raw.figureRefs))for(const [n,ref] of Object.entries(raw.figureRefs)){
    if(seen.has(Number(n))&&typeof ref==='number'&&Object.hasOwn(figures,String(ref)))refs[n]=ref;
  }
  const notes={};
  if(yes(raw.notes))for(const [n,v] of Object.entries(raw.notes)){
    if(seen.has(Number(n))){
      const note=normalizeReviewNote(v);
      if(note)notes[n]=note;
    }
  }
  const metadata=yes(raw.metadata)&&reviewClock(raw.metadata.at)&&validDate(raw.metadata.date)&&scoreOkay(raw.metadata.score)?
    {date:raw.metadata.date,score:raw.metadata.score,at:raw.metadata.at}:null;
  return {format:reviewFormat,id:raw.id,edition,side,date:raw.date,updated:raw.updated,score:raw.score,notes,metadata,
    complete:raw.complete===true&&items.length===(side==='read'?40:30),items,figures,figureRefs:refs};
}
function normalizePacks(value){
  const safe={};
  for(const key of Object.keys(yes(value)?value:{}).sort()){
    if(!packId(key))continue;
    try{
      const p=normalizePack(value[key]);
      if(p.id===key)safe[key]=p;
    }catch{}
  }
  return safe;
}
function combinePacks(a,b){
  const x=normalizePacks(a),y=normalizePacks(b);
  return Object.fromEntries([...new Set([...Object.keys(x),...Object.keys(y)])].sort().map(key=>{
    const p=x[key],q=y[key];
    if(!p||!q)return [key,p||q];
    const separate=v=>{const {notes,metadata,...body}=v;return body;};
    const body=p.updated>q.updated||p.updated===q.updated&&reviewJSON(separate(p))<=reviewJSON(separate(q))?p:q;
    const notes={};
    for(const n of [...new Set([...Object.keys(p.notes),...Object.keys(q.notes)])].sort()){
      if(body.items.some(i=>String(i.q)===n))notes[n]=combineReviewNote(p.notes[n],q.notes[n]);
    }
    return [key,{...body,notes,metadata:newer(p.metadata,q.metadata)}];
  }));
}
function reviewMap(){
  try{const x=JSON.parse(localStorage.getItem(reviewStorage)||'{}');return yes(x)?x:{};}
  catch{return {};}
}
const reviewUid=()=>window.banaTopikOfficialReviewCloud?.uid()||null;
const reviewBucket=uid=>uid?'account:'+uid:'guest';
function getReview(uid=reviewUid()){
  return normalizePacks(reviewMap()[reviewBucket(uid)]);
}
function writeReview(uid,next){
  const map=reviewMap(),bucket=reviewBucket(uid);
  if(reviewJSON(map[bucket]||{})===reviewJSON(next))return true;
  try{localStorage.setItem(reviewStorage,reviewJSON({...map,[bucket]:next}));window.banaFlushLocalState?.();return true;}
  catch{return false;}
}
let packet=null,selectedPack='',reviewFilter='needs',reviewSyncTimer=0,reviewSyncState='';
let reviewSyncBusy=false,reviewSyncAgain=false,reviewPickerSerial=0;
function reviewStateLabel(){
  return !reviewUid()?'未登入：只保留在這台':reviewSyncState||'登入後會自動同步';
}
function reviewPaint(){
  const n=el('tpOfficialReviewSync');
  if(n)n.textContent=reviewStateLabel();
}
function queueReviewSync(delay=450){
  window.clearTimeout(reviewSyncTimer);
  reviewSyncTimer=window.setTimeout(syncReview,delay);
}
async function syncReview(){
  const uid=reviewUid(), cloud=window.banaTopikOfficialReviewCloud;
  if(!uid||!cloud){reviewSyncState='';reviewPaint();return;}
  if(navigator.onLine===false){reviewSyncState='離線：錯題包保留在這台，連線後補同步';reviewPaint();return;}
  if(reviewSyncBusy){reviewSyncAgain=true;return;}
  reviewSyncBusy=true;reviewSyncState='正在同步錯題包…';reviewPaint();
  try{
    const before=getReview(uid),beforeAnnotations=getAnnotations(uid);
    const merged=await cloud.run(uid,()=>reviewUid()===uid,remote=>{
      if(Object.keys(normalizePacks(remote)).length!==Object.keys(remote).length)throw Error('format');
      return combinePacks(getReview(uid),remote);
    },remote=>{
      if(Object.keys(normalizeAnnotations(remote)).length!==Object.keys(remote).length)throw Error('format');
      return combineAnnotations(getAnnotations(uid),remote);
    });
    if(reviewUid()!==uid)return;
    const next=combinePacks(getReview(uid),merged.packs);
    const nextAnnotations=combineAnnotations(getAnnotations(uid),merged.annotations);
    if(!writeReview(uid,next)||!writeAnnotations(uid,nextAnnotations))throw Error('local');
    // A save can land while this network transaction is on its way back.
    // The merged local copy has it, but do not mark the cloud up to date yet.
    const pendingEdits=reviewJSON(next)!==reviewJSON(normalizePacks(merged.packs))||
      reviewJSON(nextAnnotations)!==reviewJSON(normalizeAnnotations(merged.annotations));
    if(pendingEdits)reviewSyncAgain=true;
    reviewSyncState=pendingEdits?'已儲存在這台，等候同步':'錯題包已同步';
    window.dispatchEvent(new Event('bana-transcript-evidence'));
    // Do not interrupt someone writing in a notebook field.
    if((reviewJSON(before)!==reviewJSON(next)||reviewJSON(beforeAnnotations)!==reviewJSON(nextAnnotations))&&
      !document.activeElement?.closest('#tpOfficialMistakes :is(textarea,input,select,[data-om-note-content])')&&
      !document.querySelector('#tpOfficialMistakes [data-note-dirty="1"]'))mount(true);
  }catch(error){
    if(reviewUid()===uid){
      reviewSyncState=error?.message==='limit'?'雲端空間不足：錯題包仍保留在這台':
        error?.message==='local'?'這台儲存空間不足，原有資料未改動':'目前未同步，這台的紀錄還在；連線後會再試';
    }
  }finally{
    reviewSyncBusy=false;reviewPaint();
    if(reviewSyncAgain){reviewSyncAgain=false;queueReviewSync(900);}
  }
}
window.addEventListener('online',()=>queueReviewSync(100));
window.addEventListener('bana-topik-cloud-snapshot',()=>queueReviewSync(950));
window.addEventListener('bana-topik-cloud-auth',()=>{
  packet=null;selectedPack='';reviewSyncState='';reviewFilter='needs';mount(true);queueReviewSync(700);
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueReviewSync(600);});
function reviewFileSelected(file){
  const order=++reviewPickerSerial;
  packet=null;
  if(!file||file.size>packMax){message('檔案太大或未選擇檔案，請選小狐狸錯題包（JSON）。',true);return;}
  const owner=reviewUid();
  Promise.resolve().then(()=>file.text()).then(raw=>{
    if(order!==reviewPickerSerial||owner!==reviewUid())return;
    const p=normalizePack(JSON.parse(raw.replace(/^\uFEFF/,'')));
    packet=p;draft.edition=p.edition;draft.side=p.side;draft.rows=[];
    message('請核對下面的屆別、科目和題數，再匯入。',true);
  }).catch(()=>{if(order===reviewPickerSerial){packet=null;message('這不是可讀的小狐狸錯題包，原本紀錄沒有改動。',true);}});
}
function reviewSave(){
  if(!packet)return;
  const uid=reviewUid(),p=packet;
  if(!writeReview(uid,combinePacks(getReview(uid),{[p.id]:p}))){
    message('這台的儲存空間不足；舊紀錄沒有變更。',true);return;
  }
  reviewTakenPinned=true;draft.edition=p.edition;draft.side=p.side;selectedPack=p.id;packet=null;reviewFilter='needs';
  if(uid)reviewSyncState='已儲存在這台，等候同步';
  message('已匯入，可以直接展開題目閱讀，不必開官網。',true);
  window.dispatchEvent(new Event('bana-transcript-evidence'));
  queueReviewSync(0);
}
function reviewList(){
  return Object.values(getReview()).filter(p=>p.edition===draft.edition&&(!draft.side||p.side===draft.side))
    .sort(packSort);
}
function reviewGetPack(){
  const list=reviewList();return list.find(p=>p.id===selectedPack)||list[0];
}
function reviewUi(annotations){
  const list=reviewList(),p=reviewGetPack(),uid=reviewUid();
  const all=Object.values(getReview()).sort(packSort);
  const switcher=all.length?'<label>已匯入的試卷<select data-om-review-jump>'+
    choiceOptions([['','選一份練習紀錄…'],...all.map(x=>[x.id,packLabel(x)])],p?.id||'')+'</select></label>':'';
  const stats=x=>[x.items.filter(i=>i.mine!==null&&i.mine!==i.right).length,
    x.items.filter(i=>i.mine===null).length,x.items.filter(i=>i.mine===i.right).length];
  const preview=packet?(()=>{
    const [wrong,blank,right]=stats(packet);
    return '<div class="tp-miss-pack-preview"><b>第 '+packet.edition+' 屆 '+sides[packet.side]+' · '+packet.items.length+' 題</b>'+
      '<p>答錯 '+wrong+' · 未作答 '+blank+' · 答對 '+right+'</p>'+
      '<button type="button" data-om-action="review-save">匯入整份解析</button>'+
      '<button type="button" data-om-action="review-cancel">取消</button></div>';
  })():'';
  const guest=uid&&Object.keys(getReview(null)).length?
    '<button type="button" data-om-action="review-claim">把這台未登入的錯題包同步到目前帳號</button>':'';
  let results='';
  if(p){
    const [wrong,blank,right]=stats(p);
    const f={needs:'待複習 '+(wrong+blank),wrong:'答錯 '+wrong,blank:'未作答 '+blank,right:'答對 '+right,all:'全部 '+p.items.length};
    const filtered=p.items.filter(x=>reviewFilter==='all'||(reviewFilter==='right'?x.mine===x.right:reviewFilter==='blank'?x.mine===null:
      reviewFilter==='wrong'?x.mine!==null&&x.mine!==x.right:x.mine!==x.right));
    const meta=effectiveMeta(p);
    results='<div class="tp-miss-pack-result"><b>第 '+p.edition+' 屆 '+sides[p.side]+'複習手帳</b>'+
      '<p>'+esc(meta.date)+' · '+sides[p.side]+' '+fmtScore(meta.score)+' · '+p.items.length+' 題</p>'+
      '<details class="tp-miss-pack-meta"><summary>編輯測驗日期與分數</summary><label>測驗日期<input type="date" data-om-review-date value="'+esc(meta.date)+'"></label>'+
      '<label>分數（滿分 100）<input type="number" data-om-review-score min="0" max="100" inputmode="numeric" placeholder="未測留白" value="'+(meta.score??'')+'"></label>'+
      '<button type="button" data-om-action="review-meta" data-pack="'+esc(p.id)+'">儲存日期和分數</button><small role="status" data-om-review-meta-status></small></details>'+
      (list.length>1?'<label>選練習紀錄<select data-om-review-select>'+choiceOptions(list.map(x=>[x.id,packLabel(x)]),p.id)+'</select></label>':'')+
      '<div class="tp-miss-pack-filters">'+Object.entries(f).map(([k,v])=>'<button type="button" data-om-action="review-filter" data-om-filter="'+k+
        '" aria-pressed="'+(reviewFilter===k)+'">'+v+'</button>').join('')+'</div>'+
      filtered.map(x=>renderItem({...x,edition:p.edition,side:p.side,attachedPrompt:x.prompt,packed:true,verifiedMark:true,
        figure:p.figures[String(p.figureRefs[String(x.q)]||x.q)]||x.figure,packId:p.id,note:reviewNoteFields(p.notes[String(x.q)]),
        prior:list.filter(old=>old.id!==p.id&&old.side===p.side&&packSort(p,old)<0).map(old=>{
          const row=old.items.find(q=>q.q===x.q);return row?{date:effectiveMeta(old).date,mine:row.mine,right:row.right}:null;
        }).filter(Boolean).slice(0,5)},'pack:'+p.id+':'+x.q,annotations)).join('')+
      (filtered.length?'':'<p class="tp-note">這個篩選沒有題目。</p>')+'</div>';
  }
  const fox=document.querySelector('#home [onclick="banaStartHomeWords()"] .bana-learning-icon img')?.getAttribute('src');
  return '<section class="tp-miss-packs" aria-label="歷屆試題錯題"><header id="tpOfficialReviewHeading" tabindex="-1">'+
    (fox?'<img src="'+esc(fox)+'" alt="">':'')+'<div><b>歷屆試題錯題</b><small>小狐狸的考卷手帳</small></div></header>'+
    '<label class="tp-miss-file">匯入錯題包 JSON<input type="file" accept=".json,application/json" data-om-review-file></label>'+
    '<small>選一次檔案，就能在手帳看原題與中文解析。登入同一帳號後會同步。</small>'+
    '<p id="tpOfficialReviewSync" role="status">'+esc(reviewStateLabel())+'</p>'+preview+guest+switcher+results+'</section>';
}
function handleReview(what,btn){
  if(what==='review-annotation'){saveReviewAnnotation(btn);return true;}
  if(what==='review-annotation-words'||(what==='review-word-save'&&btn.closest('[data-om-scoped-words]'))){
    saveAnnotationWords(btn,what==='review-word-save');return true;
  }
  if(what==='review-meta'||what==='review-note'||what==='review-word-save'){
    const uid=reviewUid(),packs=getReview(uid),p=packs[btn.dataset.pack];
    if(!p)return true;
    if(what==='review-meta'){
      const area=btn.closest('.tp-miss-pack-meta'),date=area.querySelector('[data-om-review-date]').value;
      const raw=area.querySelector('[data-om-review-score]').value.trim(),score=raw===''?null:Number(raw);
      const status=area.querySelector('[data-om-review-meta-status]');
      if(!validDate(date)||!scoreOkay(score)){status.textContent='請選正確日期，分數填 0–100 或留白。';return true;}
      p.metadata={date,score,at:Date.now()};
      if(!writeReview(uid,packs)){status.textContent='儲存空間不足，原紀錄沒改。';return true;}
      if(uid)reviewSyncState='已儲存在這台，等候同步';
      message('測驗日期和分數已更新。',true);
    }else{
      const q=Number(btn.dataset.q);
      if(!p.items.some(x=>x.q===q))return true;
      const area=btn.closest('.tp-miss-pack-note'),status=area.querySelector('[data-om-note-status]');
      const current=p.notes[String(q)],before=reviewNoteFields(current);
      const at=Math.max(Date.now(),(current?.at||0)+1);
      const vocabulary=area.querySelector('[data-om-note-wordlist]'),extra=area.querySelector('[data-om-note-content="extra"]');
      const original=p.items.find(item=>item.q===q)?.parsed?.vocab||[];
      if(what==='review-word-save'){
        const row=btn.closest('[data-om-note-vocab-row]'),feedback=row.querySelector('[data-om-note-word-status]');
        const entry=reviewReadWord(row);
        const source=row.dataset.wordSource||'';
        const official=source?original.map((word,index)=>({...word,index})).find(word=>word.ko===source):null;
        let changed,baseline;
        try{
          if(!entry.ko.text)throw Error('word');
          if([entry.ko,entry.zh,entry.memo].some(part=>part.text.length>reviewNoteLimit))throw Error('length');
          if([...vocabulary.querySelectorAll('[data-om-note-vocab-row]')].some(other=>other!==row&&(
             reviewSameVocab(reviewReadWord(other).ko.text,entry.ko.text)||
             (other.dataset.wordSource&&reviewVocabMatches(entry.ko.text,other.dataset.wordSource)))))throw Error('duplicate');
          changed=reviewStoreOneWord(before.vocabulary,row,entry,source);
          reviewVocabFit(changed);
          // Advance only this card's baseline. Still-unsaved edits on other
          // cards, the batch box, and the question memo stay on the screen.
          baseline=reviewStoreOneWord(JSON.parse(vocabulary.dataset.noteOriginal),row,entry,source);
        }catch(error){feedback.textContent=reviewBatchError(error);return true;}
        p.notes[String(q)]=makeReviewNote({at,...changed},before.extra);
        if(!writeReview(uid,packs)){feedback.textContent='儲存空間不足，原筆記沒改。';return true;}
        const t=document.createElement('template');
        t.innerHTML=reviewVocabCard({...entry,source,official,originalKo:entry.ko.text},row.dataset.wordKey,p.id,q,true);
        const saved=t.content.firstElementChild;
        row.replaceWith(saved);
        vocabulary.dataset.noteOriginal=reviewNoteSignature(baseline);
        try{
          if(reviewNoteSignature(collectReviewVocabEditor(vocabulary))===vocabulary.dataset.noteOriginal)delete vocabulary.dataset.noteDirty;
        }catch(_){}
        saved.querySelector('[data-om-note-word-status]').textContent='這個單字已儲存。';
        saved.querySelector('[data-om-action="review-word-save"]').focus({preventScroll:true});
        if(uid){reviewSyncState='已儲存在這台，等候同步';reviewPaint();}
        queueReviewSync(100);return true;
      }
      if(vocabulary&&reviewPendingBatch(vocabulary)){
        const batch=reviewBatchPanel(vocabulary,true);
        batch.querySelector('[data-om-note-word-batch-status]').textContent='還有貼上的單字未加入，請先加入或取消。';
        return true;
      }
      let vocabDraft;
      try{vocabDraft=vocabulary?collectReviewVocabEditor(vocabulary):before.vocabulary;}
      catch(error){
        status.textContent=error?.message==='word'?'每筆先填韓文單字，再儲存。':'每個欄位最多 600 字，請縮短再儲存。';return true;
      }
      const extraDraft=reviewNoteFromEditor(extra);
      if(vocabDraft.text.length>reviewVocabLimit||extraDraft.text.length>reviewNoteLimit){
        status.textContent='已超過這題的筆記長度，請縮短再儲存。';return true;
      }
      const savedValue=(field,input,snapshot)=>reviewNoteSignature(snapshot)===input.dataset.noteOriginal?
        before[field]:{at,...snapshot};
      const next=makeReviewNote(vocabulary?savedValue('vocabulary',vocabulary,vocabDraft):before.vocabulary,savedValue('extra',extra,extraDraft));
      if(current||next.fields.vocabulary.text||next.fields.extra.text)p.notes[String(q)]=next;
      if(!writeReview(uid,packs)){status.textContent='儲存空間不足，原筆記沒改。';return true;}
      if(vocabulary){
      const openWords=new Set([...vocabulary.querySelectorAll('[data-om-note-vocab-row][open]')]
        .map(row=>reviewNoteFromEditor(row.querySelector('[data-om-note-content="word-'+row.dataset.wordKey+'-ko"]')).text));
      vocabulary.outerHTML=reviewVocabEditor(next.fields.vocabulary,p.id,q,original,'已存單字');
      for(const row of area.querySelectorAll('[data-om-note-vocab-row]')){
        const word=reviewNoteFromEditor(row.querySelector('[data-om-note-content="word-'+row.dataset.wordKey+'-ko"]')).text;
        if(openWords.has(word))row.open=true;
      }
      }
      extra.innerHTML=reviewNoteHTML(next.fields.extra.text,next.fields.extra.marks);
      extra.dataset.noteOriginal=reviewNoteSignature(next.fields.extra);
      delete extra.dataset.noteDirty;
      extra.banaNoteSelection=null;
      status.textContent='小筆記已存。';
      if(uid){reviewSyncState='已儲存在這台，等候同步';reviewPaint();}
    }
    queueReviewSync(100);return true;
  }
  if(what==='review-save'){reviewSave();return true;}
  if(what==='review-cancel'){packet=null;message('',true);return true;}
  if(what==='review-filter'){reviewFilter=btn.dataset.omFilter;mount(true);return true;}
  if(what==='review-claim'){
    const uid=reviewUid();
    if(uid&&writeReview(uid,combinePacks(getReview(uid),getReview(null)))&&
      writeAnnotations(uid,combineAnnotations(getAnnotations(uid),getAnnotations(null)))){
      // Guests remain a device-local backup; never move them to a different account without this explicit click.
      message('已加入目前帳號，正在同步。',true);queueReviewSync(0);
    }else message('無法加入；這台未登入的錯題包還在。',true);
    return true;
  }
  return false;
}
function reviewPackedRow(key){
  const match=/^pack:([a-z0-9-]+):(\d{1,2})$/.exec(key||'');
  if(!match)return null;
  return getReview()[match[1]]?.items?.find(row=>row.q===Number(match[2]))||null;
}
