// BANA_OFFICIAL_VOCAB_CARDS_V1. Keep the existing versioned note and style
// model. In old clients the serialized list is still readable as text.
// BANA_OFFICIAL_VOCAB_BATCH_V1
const reviewVocabHeader='【逐筆單字】';
const reviewVocabLimit=2400;
const reviewVocabEmpty=()=>({text:'',marks:[]});
const reviewWordEmpty=()=>({ko:reviewVocabEmpty(),zh:reviewVocabEmpty(),memo:reviewVocabEmpty()});
function cutReviewVocab(part,start,end,trim=true){
  const raw=part.text.slice(start,end);
  if(!trim)return {text:raw,marks:reviewNoteMarks(reviewNoteStyles(part.text.length,part.marks).slice(start,end))};
  const text=raw.trim(),left=start+raw.length-raw.trimStart().length;
  return {text,marks:reviewNoteMarks(reviewNoteStyles(part.text.length,part.marks).slice(left,left+text.length))};
}
function joinReviewVocabFields(parts,separator='\n'){
  let text='';const styles=[];
  parts.forEach((field,i)=>{
    if(i){text+=separator;for(let j=0;j<separator.length;j++)styles.push(plainStyle);}
    text+=field.text;styles.push(...reviewNoteStyles(field.text.length,field.marks));
  });
  return {text,marks:reviewNoteMarks(styles)};
}
function readReviewVocabCardList(note=reviewVocabEmpty()){
  const lines=note.text.split('\n'),positions=[];let pos=0;
  for(const line of lines){positions.push(pos);pos+=line.length+1;}
  const rows=[],leftover=[];
  if(lines[0]===reviewVocabHeader){
    let active=null, field=null, bad=false;
    lines.slice(1).forEach((line,i)=>{
      const p=positions[i+1],tag=line.slice(0,2),segment=()=>cutReviewVocab(note,p+2,p+line.length,false);
      if(tag==='韓｜'){active=reviewWordEmpty();active.ko=segment();rows.push(active);field='ko';}
      else if(tag==='中｜'&&active){active.zh=segment();field='zh';}
      else if(tag==='補｜'&&active){active.memo=segment();field='memo';}
      else if(tag==='源｜'&&active){active.source=segment().text.trim();field=null;}
      else if(tag==='舊｜'){active=null;field='legacy';leftover.push(segment());}
      else if(tag==='續｜'&&field==='legacy')leftover.push(segment());
      else if(tag==='續｜'&&active&&field)active[field]=joinReviewVocabFields([active[field],segment()]);
      else bad=true;
    });
    if(!bad)return {rows,legacy:joinReviewVocabFields(leftover)};
    return {rows:[],legacy:note};
  }
  // Existing user-written lists usually have "韓文：中文". Do not guess
  // at unlabelled lines: preserve them, including any bold/color.
  lines.forEach((line,i)=>{
    const p=positions[i];
    const bullet=/^\s*(?:[-•·・‧▪◦]\s*)?/.exec(line)[0].length;
    const sep=line.slice(bullet).search(/[＝=：:]/);
    const cut=bullet+sep;
    if(sep>=0&&/[가-힣]/u.test(line.slice(bullet,cut))&&line.slice(cut+1).trim()){
      rows.push({ko:cutReviewVocab(note,p+bullet,p+cut),zh:cutReviewVocab(note,p+cut+1,p+line.length),memo:reviewVocabEmpty()});
    }else if(line.trim()||leftover.length)leftover.push(cutReviewVocab(note,p,p+line.length,false));
  });
  return {rows,legacy:joinReviewVocabFields(leftover)};
}
function renderReviewVocabProjection(rows,legacy){
  if(!rows.length&&!legacy.text)return reviewVocabEmpty();
  const parts=[{text:reviewVocabHeader,marks:[]}];
  const field=(tag,value,allowEmpty=false)=>{
    if(!value.text&&!allowEmpty)return;
    let p=0;
    value.text.split('\n').forEach((line,index)=>{
      const styled=cutReviewVocab(value,p,p+line.length,false);
      p+=line.length+1;
      parts.push(joinReviewVocabFields([{text:index?'續｜':tag,marks:[]},styled],''));
    });
  };
  for(const row of rows){
    field('韓｜',row.ko,true);field('中｜',row.zh);field('補｜',row.memo);
    if(row.source)field('源｜',{text:row.source,marks:[]});
  }
  field('舊｜',legacy);
  return joinReviewVocabFields(parts);
}
function reviewVocabCard(row,key,pack,q,open=false){
  const editor=(name,label,placeholder,value)=>reviewNoteEditor('word-'+key+'-'+name,label,placeholder,value,pack,q);
  const ko=row.ko.text?reviewNoteHTML(row.ko.text,row.ko.marks):'新單字';
  const zh=reviewNoteHTML(row.zh.text,row.zh.marks);
  const official=row.official;
  const audio=official?'<button type="button" class="tp-fox-heart" data-om-action="speak" data-index="'+official.index+
    '" aria-label="播放單字：'+esc(official.ko)+'">'+tpFoxHeart+'</button>':
    '<button type="button" class="tp-fox-heart" data-om-note-word-audio aria-label="播放這筆單字">'+tpFoxHeart+'</button>';
  const source=official?((row.zh.text!==official.zh?'<p class="tp-miss-vocab-source">原解析：'+esc(official.zh)+'</p>':'')+
    (official.example?'<p class="tp-miss-vocab-source"><span lang="ko">'+esc(official.example)+'</span> '+esc(official.exampleZh||'')+'</p>':'') ):'';
  return '<details class="tp-miss-vocab-card" data-om-note-vocab-row data-word-key="'+key+'" data-word-source="'+esc(row.source||'')+'"'+
    (row.seeded&&official?' data-word-seeded="1" data-seed-ko="'+esc(official.ko)+'" data-seed-zh="'+esc(official.zh)+'"':'')+
    ' data-word-original-ko="'+esc(row.originalKo||'')+'"'+(open?' open':'')+'>'+
    '<summary><span class="tp-miss-vocab-ko" lang="ko" data-om-word-preview-ko>'+ko+'</span>'+
    '<span class="tp-miss-vocab-zh" data-om-word-preview-zh>'+zh+'</span>'+
    '<small data-om-word-badge>'+ (row.memo.text?'有補充':official?'本題':'')+'</small>'+audio+'</summary>'+
    '<div class="tp-miss-vocab-cardedit">'+editor('ko','韓文','可填原形 → 正式說法',row.ko)+
    editor('zh','中文','填這個字的意思',row.zh)+editor('memo','這個單字的補充','這個字的變化或容易搞混的用法',row.memo)+source+
    '</div><div class="tp-miss-vocab-card-actions">'+
    '<button type="button" data-om-action="review-word-save" data-pack="'+esc(pack)+'" data-q="'+q+'">儲存這個單字</button>'+
    (official?'':'<button type="button" data-om-note-word-remove>移除這筆</button>')+
    '<small role="status" data-om-note-word-status></small></div></details>';
}
function reviewVocabMatches(typed,word){
  const base=v=>v.normalize('NFC').replace(/\s+/gu,'').trim();
  return typed.split(/→|↔/).some(v=>base(v)===base(word));
}
function reviewMergedVocabRows(rows,original){
  const list=rows.map(row=>({...row,originalKo:row.ko.text}));
  original.forEach((word,index)=>{
    const match=list.find(row=>row.source===word.ko)||list.find(row=>!row.official&&reviewVocabMatches(row.ko.text,word.ko));
    const official={...word,index};
    if(match){
      match.official=official;
      match.source=word.ko;
      if(!match.zh.text)match.zh={text:word.zh,marks:[]};
    }else list.push({ko:{text:word.ko,marks:[]},zh:{text:word.zh,marks:[]},memo:reviewVocabEmpty(),official,seeded:true,source:word.ko});
  });
  return list;
}
function reviewVocabEditor(part,pack,q,original=[],heading='本題單字與我的補充'){
  const {rows,legacy}=readReviewVocabCardList(part);
  const merged=reviewMergedVocabRows(rows,original);
  const projected=renderReviewVocabProjection(rows,legacy);
  return '<div class="tp-miss-vocab-editor" data-om-note-wordlist data-word-pack="'+esc(pack)+'" data-word-q="'+q+
    '" data-word-next="'+merged.length+'" data-note-original="'+esc(reviewNoteSignature(projected))+'">'+
    '<div class="tp-miss-vocab-head"><b>'+esc(heading)+'</b><div class="tp-miss-vocab-actions">'+
    '<button type="button" class="tp-miss-vocab-plus" data-om-note-word-add aria-label="＋ 新增單字" title="新增一筆單字">＋</button>'+
    '<button type="button" data-om-note-word-batch aria-expanded="false">批次新增</button></div></div>'+
    '<div class="tp-miss-vocab-batch" data-om-note-word-batch-box hidden>'+
    '<label>每行一個：韓文＝中文｜補充（可省略）<textarea rows="4" maxlength="6000" data-om-note-word-paste '+
    'placeholder="무엇＝什麼&#10;보통＝通常｜也可指普通"></textarea></label>'+
    '<div class="tp-miss-vocab-actions"><button type="button" data-om-note-word-apply>加入這題</button>'+
    '<button type="button" data-om-note-word-cancel>取消</button></div>'+
    '<small role="status" data-om-note-word-batch-status></small></div>'+
    '<div data-om-note-word-rows>'+merged.map((row,i)=>reviewVocabCard(row,i,pack,q)).join('')+'</div>'+
    '<p class="tp-miss-vocab-empty">一個單字一筆，可各自寫補充。</p>'+
    (legacy.text?'<details class="tp-miss-vocab-legacy"><summary>原有單字筆記（未分項）</summary>'+
      reviewNoteEditor('word-legacy','原有單字筆記','保留先前未分項的文字',legacy,pack,q)+'</details>':'')+'</div>';
}
function reviewReadWord(row){
  const read=field=>reviewNoteFromEditor(row.querySelector('[data-om-note-content="word-'+row.dataset.wordKey+'-'+field+'"]'));
  return {ko:read('ko'),zh:read('zh'),memo:read('memo')};
}
function reviewWordField(a,b,sep){
  if(!a.text)return b;
  if(!b.text||a.text===b.text||a.text.split(sep).includes(b.text))return a;
  return joinReviewVocabFields([a,b],sep);
}
function reviewSameVocab(a,b){
  return a.normalize('NFC').replace(/\s+/gu,'')===b.normalize('NFC').replace(/\s+/gu,'');
}
function reviewVocabFit(note){
  if(note.text.length>reviewVocabLimit)throw Error('capacity');
  if(readReviewVocabCardList(note).rows.some(row=>[row.ko,row.zh,row.memo].some(part=>part.text.length>reviewNoteLimit)))throw Error('length');
}
function reviewStoreOneWord(projection,row,entry,source){
  const {rows,legacy}=readReviewVocabCardList(projection);
  const previous=row.dataset.wordOriginalKo||'';
  const index=rows.findIndex(x=>previous&&reviewSameVocab(x.ko.text,previous)||source&&x.source===source);
  // Don't replace a different saved entry if this card was renamed.
  if(rows.some((x,i)=>i!==index&&reviewSameVocab(x.ko.text,entry.ko.text)))throw Error('duplicate');
  if(index<0)rows.push({...entry,source});
  else rows[index]={...entry,source};
  return renderReviewVocabProjection(rows,legacy);
}
function reviewBatchError(error){
  return error?.message==='capacity'?'這題的單字筆記已達長度上限。請分批加入或縮短補充。':
    error?.message==='duplicate'?'這個單字已經有一筆，請展開原本的字卡編輯。':
    error?.message==='word'?'請先填好韓文單字。':
    error?.message==='length'?'每個欄位最多 600 字，請縮短後再試。':
    '沒有加入單字，原本的筆記未變更。';
}
function reviewBatchRows(text){
  const rows=[],invalid=[];
  text.replace(/\r\n?/g,'\n').split('\n').forEach((raw,index)=>{
    const line=raw.trim().replace(/^(?:[-*•·・‧▪◦]\s+|[①-⑳]\s*|\d+[.)、]\s+)/u,'').trim();
    if(!line)return;
    let cells;
    if(line.includes('\t'))cells=line.split('\t');
    else{
      const sep=line.search(/[＝=：:｜|]/u);
      cells=sep<0?[line]:[line.slice(0,sep),...line.slice(sep+1).split(/[｜|]/u)];
    }
    const ko=(cells.shift()||'').trim().replace(/^\*\*(.+)\*\*$/u,'$1').trim();
    const fields={ko,zh:(cells.shift()||'').trim(),memo:cells.join('｜').trim()};
    if(!/[가-힣ㄱ-ㅎㅏ-ㅣ]/u.test(ko)||
       !/^[\p{Script=Hangul}\p{Script=Common}\p{Script=Inherited}]+$/u.test(ko)||
       Object.values(fields).some(x=>x.length>reviewNoteLimit)){
      invalid.push(index+1);return;
    }
    rows.push(Object.fromEntries(Object.entries(fields).map(([key,value])=>[key,{text:value,marks:[]}])));
  });
  return {rows,invalid};
}
function reviewStageBatch(list,entries){
  const draft=list.cloneNode(true),box=draft.querySelector('[data-om-note-word-rows]');
  let n=Number(list.dataset.wordNext),added=0,merged=0;
  const q=Number(list.dataset.wordQ),pack=list.dataset.wordPack;
  for(const entry of entries){
    const matching=[...box.children].find(row=>{
      const {ko}=reviewReadWord(row),source=row.dataset.wordSource;
      return reviewVocabMatches(ko.text,entry.ko.text)||reviewVocabMatches(entry.ko.text,ko.text)||
        (source&&reviewVocabMatches(entry.ko.text,source));
    });
    if(!matching){
      box.insertAdjacentHTML('beforeend',reviewVocabCard(entry,n++,pack,q));
      added++;continue;
    }
    const fields=reviewReadWord(matching);
    // Fill details on the existing card, without clearing its formatting or original pronunciation.
    for(const [key,separator] of [['zh','；'],['memo','\n']]){
      const combined=reviewWordField(fields[key],entry[key],separator);
      if(combined===fields[key])continue;
      const editor=matching.querySelector('[data-om-note-content="word-'+matching.dataset.wordKey+'-'+key+'"]');
      editor.innerHTML=reviewNoteHTML(combined.text,combined.marks);
      editor.dataset.noteDirty='1';
      if(key==='zh')matching.querySelector('[data-om-word-preview-zh]').innerHTML=editor.innerHTML;
      else matching.querySelector('[data-om-word-badge]').textContent='有補充';
    }
    merged++;
  }
  reviewVocabFit(collectReviewVocabEditor(draft));
  list.querySelector('[data-om-note-word-rows]').replaceChildren(...box.children);
  list.dataset.wordNext=String(n);
  list.dataset.noteDirty='1';
  return {added,merged};
}
function reviewBatchPanel(list,open,{clear=false}={}){
  const box=list.querySelector('[data-om-note-word-batch-box]'),button=list.querySelector('[data-om-note-word-batch]');
  const field=box.querySelector('[data-om-note-word-paste]');
  if(clear){field.value='';delete field.dataset.noteDirty;box.querySelector('[data-om-note-word-batch-status]').textContent='';}
  box.hidden=!open;
  button.setAttribute('aria-expanded',String(open));
  (open?field:button).focus();
  return box;
}
const reviewPendingBatch=list=>list.querySelector('[data-om-note-word-paste]').value.trim();
function collectReviewVocabEditor(list){
  const read=(area,selector)=>{const node=area.querySelector(selector);return node?reviewNoteFromEditor(node):reviewVocabEmpty();};
  const rows=[];
  for(const row of list.querySelectorAll('[data-om-note-vocab-row]')){
    const entry=reviewReadWord(row);
    if(!entry.ko.text&&!entry.zh.text&&!entry.memo.text)continue;
    if(!entry.ko.text)throw Error('word');
    if(Object.values(entry).some(p=>p.text.length>reviewNoteLimit))throw Error('length');
    if(row.dataset.wordSeeded==='1'&&entry.ko.text===row.dataset.seedKo&&entry.zh.text===row.dataset.seedZh&&
      !entry.memo.text&&!entry.ko.marks.length&&!entry.zh.marks.length)continue;
    const source=row.dataset.wordSource||'';
    const same=rows.find(x=>source&&x.source===source||x.ko.text.normalize('NFC')===entry.ko.text.normalize('NFC'));
    if(same){
      same.source||=source;
      same.zh=reviewWordField(same.zh,entry.zh,'；');
      same.memo=reviewWordField(same.memo,entry.memo,'\n');
    }else rows.push({...entry,source});
  }
  return renderReviewVocabProjection(rows,read(list,'[data-om-note-content="word-legacy"]'));
}
document.addEventListener('click',event=>{
  const button=event.target.closest?.('[data-om-note-word-add],[data-om-note-word-remove],[data-om-note-word-audio],[data-om-note-word-batch],[data-om-note-word-apply],[data-om-note-word-cancel]');
  if(!button)return;
  if(button.hasAttribute('data-om-note-word-audio')){
    event.preventDefault();
    const row=button.closest('[data-om-note-vocab-row]'),key=row.dataset.wordKey;
    const input=row.querySelector('[data-om-note-content="word-'+key+'-ko"]');
    const word=reviewNoteFromEditor(input).text.split(/→|↔/)[0].trim();
    if(/[가-힣]/u.test(word))window.banaTopikPlayer?.play(word,button,{status:row.closest('[data-om-key]')?.querySelector('[data-om-item-status]')});
    return;
  }
  const list=button.closest('[data-om-note-wordlist]'),box=list.querySelector('[data-om-note-word-rows]');
  const note=list.closest('.tp-miss-pack-note');
  const scoped=list.closest('[data-om-scoped-words]');
  const status=scoped?.querySelector('[data-om-scoped-word-status]')||note?.querySelector('[data-om-note-status]');
  const saveHint=scoped?'儲存單字清單':'儲存這題筆記';
  if(button.hasAttribute('data-om-note-word-batch')){
    const panel=list.querySelector('[data-om-note-word-batch-box]');
    reviewBatchPanel(list,panel.hidden);return;
  }
  if(button.hasAttribute('data-om-note-word-cancel')){
    reviewBatchPanel(list,false,{clear:true});return;
  }
  if(button.hasAttribute('data-om-note-word-apply')){
    const feedback=list.querySelector('[data-om-note-word-batch-status]');
    const {rows,invalid}=reviewBatchRows(reviewPendingBatch(list));
    if(invalid.length){feedback.textContent='第 '+invalid.slice(0,6).join('、')+' 行讀不出來，請檢查「韓文＝中文｜補充」。';return;}
    if(!rows.length){feedback.textContent='先貼上要新增的單字。';return;}
    if(rows.length>60){feedback.textContent='一次最多加入 60 筆。';return;}
    try{
      const {added,merged}=reviewStageBatch(list,rows);
      reviewBatchPanel(list,false,{clear:true});
      if(status)status.textContent='已新增 '+added+' 筆'+(merged?'、合併 '+merged+' 筆':'')+'，記得按「'+saveHint+'」。';
    }catch(error){feedback.textContent=reviewBatchError(error);}
    return;
  }
  if(button.hasAttribute('data-om-note-word-add')){
    const n=Number(list.dataset.wordNext),q=Number(list.dataset.wordQ),pack=list.dataset.wordPack;
    if(!Number.isSafeInteger(n)||!packId(pack)||!Number.isInteger(q))return;
    box.insertAdjacentHTML('beforeend',reviewVocabCard(reviewWordEmpty(),n,pack,q,true));
    list.dataset.wordNext=String(n+1);
    box.lastElementChild.querySelector('[data-om-note-content]')?.focus();
  }else{
    button.closest('[data-om-note-vocab-row]')?.remove();
    list.querySelector('[data-om-note-word-add]')?.focus();
  }
  list.dataset.noteDirty='1';
  if(status)status.textContent='改好再按「'+saveHint+'」。';
});
document.addEventListener('input',event=>{
  if(event.target.matches?.('[data-om-note-word-paste]')){
    if(event.target.value.trim())event.target.dataset.noteDirty='1';
    else delete event.target.dataset.noteDirty;
    return;
  }
  const editor=event.target.closest?.('[data-om-note-content]');
  const row=editor?.closest('[data-om-note-vocab-row]');
  if(!row)return;
  const key=row.dataset.wordKey,name=editor.dataset.omNoteContent.slice(('word-'+key+'-').length);
  if(name==='ko')row.querySelector('[data-om-word-preview-ko]').textContent=reviewNoteFromEditor(editor).text||'新單字';
  if(name==='zh')row.querySelector('[data-om-word-preview-zh]').textContent=reviewNoteFromEditor(editor).text;
  if(name==='memo')row.querySelector('[data-om-word-badge]').textContent=reviewNoteFromEditor(editor).text?'有補充':'';
});
