from pathlib import Path
import sys,json
p=Path(sys.argv[1])
s=p.read_text(encoding='utf-8')
old=json.loads("\"function openStoryNote(word='',meaning=''){\\n const panel=$('bwsNotes');if(!panel)return;panel.open=true;\\n if(word){$('bwsNoteWord').value=word;$('bwsNoteMeaning').value=meaning;}\\n $('bwsNoteMeaning').focus();panel.scrollIntoView({block:'nearest',behavior:'smooth'});\\n}\\nfunction storyNotesPanel(article){\\n const panel=node('details','bws-story-notes');panel.id='bwsNotes';\\n const summary=node('summary'),list=node('div','bws-notes-list'),form=node('form','bws-note-form');\\n const word=node('input'),meaning=node('textarea'),status=node('p','bws-help');\\n word.id='bwsNoteWord';word.placeholder='單字（選填）';word.setAttribute('aria-label','筆記單字');\\n meaning.id='bwsNoteMeaning';meaning.placeholder='寫下意思、用法或想記住的內容…';meaning.rows=3;meaning.required=true;meaning.setAttribute('aria-label','筆記內容');\\n status.setAttribute('role','status');let editing=null;\\n const save=button('儲存筆記',()=>{});save.type='submit';\\n const cancel=button('取消編輯',reset);cancel.hidden=true;\\n function reset(){editing=null;word.value='';meaning.value='';save.textContent='儲存筆記';cancel.hidden=true;}\\n function commit(next,success){\\n  const previous=article.notes;article.notes=next;\\n  try{persist(currentPlan)}catch(error){article.notes=previous;status.textContent=error.message||'儲存失敗，請再試一次。';return false;}\\n  render();status.textContent=success;return true;\\n }\\n function render(){\\n  list.replaceChildren();const notes=Array.isArray(article.notes)?article.notes:[];\\n  summary.textContent='閱讀筆記 · '+notes.length;\\n  if(!notes.length)list.append(node('p','bws-help','可以記單字意思、用法或其他補充。'));\\n  notes.forEach((note,index)=>{\\n   const row=node('section','bws-note-row'),actions=node('div','bws-note-actions');\\n   if(note.word)row.append(node('b','',note.word));row.append(node('p','bws-note-text',note.content));\\n   actions.append(button('編輯',()=>{editing=index;word.value=note.word||'';meaning.value=note.content;save.textContent='儲存修改';status.textContent='';panel.showEditor();}),\\n    button('刪除',()=>{if(commit(notes.filter((_,i)=>i!==index),'筆記已刪除。'))reset();}));\\n   row.append(actions);list.append(row);\\n  });\\n }\\n form.onsubmit=event=>{\\n  event.preventDefault();const content=meaning.value.trim();if(!content){status.textContent='請先填寫筆記內容。';meaning.focus();return;}\\n  const notes=Array.isArray(article.notes)?article.notes:[],next=notes.slice(),note={word:word.value.trim(),content,updatedAt:new Date().toISOString()};\\n  if(editing===null)next.push(note);else next[editing]=note;\\n  if(commit(next,'筆記已儲存。'))closeEditor();\\n };\\n for(const field of [word,meaning])field.addEventListener('input',()=>{status.textContent='編輯中，按「儲存筆記」保留。'});\\n const actions=node('div','bws-note-actions');actions.append(save,cancel);form.append(word,meaning,actions,status);panel.append(summary,list,form);render();return panel;\\n}\\n\\n\"")
new = r"""function storyNoteKind(note){return ['word','grammar','other'].includes(note?.kind)?note.kind:'word';}
function openStoryNote(word='',meaning=''){
 const panel=$('bwsNotes');if(!panel)return;panel.open=true;
 if(word)panel.startWordNote(word,meaning);
 panel.showEditor();panel.scrollIntoView({block:'nearest',behavior:'smooth'});
}
function storyNotesPanel(article){
 const panel=node('details','bws-story-notes');panel.id='bwsNotes';
 const summary=node('summary'),list=node('div','bws-notes-list'),form=node('form','bws-note-form');
 const kinds=[['word','單字'],['grammar','文法'],['other','其他']];
 const count=node('span','bws-note-count');
 summary.append(node('span','','閱讀筆記'),count);
 const tabs=node('div','bws-note-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','筆記分類');
 const word=node('input'),meaning=node('textarea'),status=node('p','bws-help');
 word.id='bwsNoteWord';meaning.id='bwsNoteMeaning';meaning.rows=3;meaning.required=true;meaning.setAttribute('aria-label','筆記內容');
 status.setAttribute('role','status');let editing=null,kind='word';
 function setKind(value){
  kind=storyNoteKind({kind:value});tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
  const grammar=kind==='grammar';word.placeholder=grammar?'句型／文法名稱（選填）':kind==='word'?'單字（選填）':'小標題（選填）';
  word.setAttribute('aria-label',grammar?'文法句型':kind==='word'?'筆記單字':'筆記標題');
  meaning.placeholder=grammar?'例：-고 싶어요 → 想要做…\n接動詞語幹，也可以寫自己的例句。':'寫下意思、用法或想記住的內容…';
 }
 kinds.forEach(([value,label])=>{const b=button(label,()=>{setKind(value);status.textContent='編輯中，儲存後會保留分類。';},'bws-note-tab');b.dataset.kind=value;tabs.append(b);});
 const save=button('儲存筆記',()=>{});save.type='submit';save.classList.add('bws-note-save');
 const add=button('＋ 新增筆記',()=>panel.showEditor(),'bws-note-add');
 const cancel=button('取消',()=>{closeEditor();status.textContent='';});
 form.hidden=true;
 panel.showEditor=()=>{form.hidden=false;add.hidden=true;meaning.focus();};
 function closeEditor(){reset();form.hidden=true;add.hidden=false;add.focus({preventScroll:true});}
 function reset(){editing=null;word.value='';meaning.value='';save.textContent='儲存筆記';setKind('word');}
 panel.startWordNote=(term,definition)=>{reset();word.value=term;meaning.value=definition;status.textContent='補充內容後，按「儲存筆記」。';};
 function commit(next,success){
  const previous=article.notes;article.notes=next;
  try{persist(currentPlan)}catch(error){article.notes=previous;status.textContent=error.message||'儲存失敗，請再試一次。';return false;}
  render();status.textContent=success;return true;
 }
 function render(){
  list.replaceChildren();const notes=Array.isArray(article.notes)?article.notes:[];
  count.textContent=notes.length+' 則';
  if(!notes.length)list.append(node('p','bws-note-empty','這篇故事還沒有筆記。'));
  notes.forEach((note,index)=>{
   const row=node('section','bws-note-row'),heading=node('div','bws-note-heading');
   const title=node('div'),actions=node('div','bws-note-actions'),body=node('p','bws-note-text');
   const type=storyNoteKind(note);row.dataset.kind=type;
   if(note.word)title.append(node('b','',note.word));
   title.append(node('span','bws-note-kind',kinds.find(([value])=>value===type)[1]));
   for(const line of (note.content||'').split(/\r?\n/)){
    const example=/^\s*(?:例句?|例如)\s*[：:]/u.test(line);
    body.append(node('span',example?'bws-note-example':'',line));
   }
   actions.append(button('編輯',()=>{editing=index;setKind(storyNoteKind(note));word.value=note.word||'';meaning.value=note.content;save.textContent='儲存修改';status.textContent='';panel.showEditor();}),
    button('刪除',()=>{if(commit(notes.filter((_,i)=>i!==index),'筆記已刪除。'))reset();}));
   heading.append(title,actions);row.append(heading,body);list.append(row);
  });
 }
 form.onsubmit=event=>{
  event.preventDefault();const content=meaning.value.trim();if(!content){status.textContent='請先填寫筆記內容。';meaning.focus();return;}
  const notes=Array.isArray(article.notes)?article.notes:[],next=notes.slice(),note={kind,word:word.value.trim(),content,updatedAt:new Date().toISOString()};
  if(editing===null)next.push(note);else next[editing]=note;
  if(commit(next,'筆記已儲存。'))closeEditor();
 };
 for(const field of [word,meaning])field.addEventListener('input',()=>{status.textContent='編輯中，按「儲存筆記」保留。'});
 const actions=node('div','bws-note-actions');actions.append(save,cancel);form.append(tabs,word,meaning,actions);panel.append(summary,list,add,form,status);setKind('word');render();return panel;
}
"""
css = r"""<style id="bana-story-notebook-style">
#bwsMask .bws-story-notes{
  margin:12px 0 16px;padding:0 12px;border:1px solid #e2e7da;border-radius:14px;
  color:#364d3d;background:#f5f7ef;
}
#bwsMask .bws-story-notes summary{
  display:flex;align-items:center;gap:8px;min-height:44px;
  color:#385641;font-size:14px;font-weight:700;list-style:none
}
#bwsMask .bws-story-notes summary:focus-visible{outline-offset:-1px;border-radius:7px}
#bwsMask .bws-story-notes summary::-webkit-details-marker{display:none}
#bwsMask .bws-story-notes summary::after{
  content:"";width:6px;height:6px;margin-left:auto;margin-right:4px;
  border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(45deg);
}
#bwsMask .bws-story-notes[open] summary::after{transform:rotate(225deg)}
#bwsMask .bws-note-count{color:#596e58;font-size:12px;font-weight:500}
#bwsMask .bws-notes-list{display:grid;gap:8px}
#bwsMask .bws-note-empty{margin:2px 0 0;color:#596e58;font-size:13px}
#bwsMask .bws-note-row{
  --note-accent:#eaf0e2;min-width:0;padding:10px 12px;
  border:1px solid #e5e8dd;border-radius:10px;background:#fffdf7;
}
#bwsMask .bws-note-row[data-kind=grammar]{--note-accent:#f3ead7}
#bwsMask .bws-note-row[data-kind=other]{--note-accent:#f3eae9}
#bwsMask .bws-note-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
#bwsMask .bws-note-heading>div:first-child{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
#bwsMask .bws-note-heading b{margin:0;color:#294b37;font-size:16px;line-height:1.45;overflow-wrap:anywhere}
#bwsMask .bws-note-kind{
  display:inline-block;padding:2px 7px;border-radius:5px;background:var(--note-accent);
  color:#475b46;font-size:11px;font-weight:650;line-height:1.4;
}
#bwsMask .bws-note-text{display:grid;gap:4px;margin:6px 0 0;color:#38483b;font-size:14px;line-height:1.6}
#bwsMask .bws-note-text>span:empty{height:.4em}
#bwsMask .bws-note-example{padding:5px 8px;border-radius:6px;background:var(--note-accent);color:#385441}
#bwsMask .bws-note-heading .bws-note-actions{flex:0 0 auto;gap:1px}
#bwsMask .bws-note-heading button{min-height:30px;padding:2px 6px;border-color:transparent;background:transparent;color:#526951}
#bwsMask .bws-note-heading button:hover{background:#eaf0e4}
#bwsMask .bws-note-tabs{display:flex;gap:5px;flex-wrap:wrap}
#bwsMask .bws-note-tab{min-height:32px;padding:4px 11px;border-color:transparent;background:transparent;color:#526951}
#bwsMask .bws-note-tab[aria-pressed=true]{background:#e1eadb;border-color:#cedbc7;color:#36523b}
#bwsMask .bws-note-form{margin:8px 0 0;padding:10px 0 12px;border-top:1px solid #e2e7da;gap:7px}
#bwsMask .bws-note-form input,#bwsMask .bws-note-form textarea{font-size:14px;line-height:1.55}
#bwsMask .bws-note-form textarea{min-height:64px}
#bwsMask .bws-note-form[hidden],#bwsMask .bws-note-add[hidden]{display:none}
#bwsMask .bws-note-add{margin:8px 0 10px;min-height:32px;padding:4px 10px}
#bwsMask .bws-story-notes>p[role=status]{margin:0 0 10px;color:#526951}
#bwsMask .bws-story-notes>p[role=status]:empty{margin:0}
#bwsMask .bws-note-actions button.bws-note-save{
  min-height:32px;padding:4px 12px;border-color:#43664a;background:#43664a;color:#fffef8;font-size:12px;
}
@media(max-width:420px){
  #bwsMask .bws-story-notes{padding-inline:9px}
  #bwsMask .bws-note-row{padding-inline:9px}
}
</style>
"""
style_marker = '<style id="bana-story-notebook-style">'
if style_marker in s:
    style_start = s.index(style_marker)
    style_end = s.index('</style>\n', style_start) + len('</style>\n')
    s = s[:style_start] + css + s[style_end:]
    notes_start = s.index('function storyNoteKind(')
    notes_end = s.index('function appendKr(', notes_start)
    s = s[:notes_start] + new + s[notes_end:]
else:
    if old not in s:
        raise RuntimeError('Story notes anchor missing')
    s = s.replace(old, new, 1)
    script_marker = '<script id="bana-word-stories-script">'
    s = s.replace(script_marker, css + script_marker, 1)
p.write_text(s, encoding='utf-8')
