// BANA_OFFICIAL_RICH_NOTE_V1: note text never includes HTML. Each mark is an
// interval with just a bold flag and a fixed palette key.
const reviewNoteColors={rose:'莓紅',sage:'森林綠',amber:'蜜糖棕',plum:'薰衣紫'};
const reviewNoteColor=color=>typeof color==='string'&&Object.hasOwn(reviewNoteColors,color)?color:'';
const reviewPlainNote=(text,limit=reviewNoteLimit)=>typeof text==='string'?text.replace(/\u0000/g,'').trim().slice(0,limit):'';
const plainStyle=Object.freeze({bold:false,color:''});
function reviewNoteStyles(size,marks){
  const styles=Array(size).fill(plainStyle);
  if(!Array.isArray(marks))return styles;
  for(const value of marks.slice(0,Math.min(size,2400))){
    if(!Array.isArray(value))continue;
    const [start,end,bold,col]=value;
    if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<=start||start>=size)continue;
    const style={bold:bold===1,color:reviewNoteColor(col)};
    for(let i=start;i<Math.min(end,size);i++)styles[i]=style;
  }
  return styles;
}
function reviewNoteMarks(styles){
  const marks=[];
  for(let i=0;i<styles.length;){
    const {bold,color}=styles[i];let j=i+1;
    while(j<styles.length&&styles[j].bold===bold&&styles[j].color===color)j++;
    if(bold||color)marks.push([i,j,bold?1:0,color]);
    i=j;
  }
  return marks;
}
function reviewNoteHTML(text,marks){
  let html='',start=0;
  for(const [a,b,bold,color] of reviewNoteMarks(reviewNoteStyles(text.length,marks))){
    html+=esc(text.slice(start,a));
    let marked=esc(text.slice(a,b));
    if(bold)marked='<strong>'+marked+'</strong>';
    if(color)marked='<span data-note-color="'+color+'">'+marked+'</span>';
    html+=marked;start=b;
  }
  return html+esc(text.slice(start));
}
const reviewNoteSignature=note=>reviewJSON({text:note?.text||'',marks:note?.marks||[]});
function reviewNoteEditor(field,label,hint,part,pack,q){
  const id='note-'+pack+'-'+q+'-'+field;
  const text=part?.text||'',marks=part?.marks||[];
  const action=(key,value,label,body)=>'<button type="button" data-om-note-mark="'+key+'" data-om-note-value="'+value+
    '" aria-label="'+label+'" title="'+label+'"'+(key==='color'&&value?' data-note-color="'+value+'"':'')+'>'+body+'</button>';
  const palette=Object.entries(reviewNoteColors).map(([key,name])=>action('color',key,'文字顏色：'+name,'●')).join('');
  return '<div class="tp-miss-note-key"><label id="'+id+'">'+label+'</label><div class="tp-miss-note-tools" role="group" aria-label="'+label+'格式">'+
    action('bold','','粗體','<strong>B</strong>')+palette+action('color','','預設文字顏色','預設')+'</div>'+
    '<div role="textbox" aria-labelledby="'+id+'" aria-multiline="true" contenteditable="true" spellcheck="false" tabindex="0" class="tp-miss-note-edit"'+
    ' data-om-note-content="'+field+'" data-note-hint="'+esc(hint)+'" data-note-original="'+esc(reviewNoteSignature(part))+'">'+reviewNoteHTML(text,marks)+'</div></div>';
}
function readReviewNoteEditor(editor,points=[]){
  let text='';const styles=[],offsets=[];
  const anchor=(node,index,position)=>points.forEach((point,i)=>{
    if(point.node===node&&point.offset===index)offsets[i]=position;
  });
  function append(value,style){
    const take=value.replace(/\u0000/g,'').slice(0,8000-text.length);
    text+=take;for(let i=0;i<take.length;i++)styles.push(style);
  }
  function walk(node,style){
    if(node.nodeType===Node.TEXT_NODE){
      const value=node.nodeValue||'',start=text.length;
      points.forEach((point,i)=>{
        if(point.node===node)offsets[i]=start+value.slice(0,point.offset).replace(/\u0000/g,'').length;
      });
      append(value,style);return;
    }
    if(node.nodeType!==Node.ELEMENT_NODE)return;
    if(node.tagName==='BR'){anchor(node,0,text.length);append('\n',style);return;}
    const block=node!==editor&&(node.tagName==='DIV'||node.tagName==='P');
    if(block&&text&&!text.endsWith('\n'))append('\n',style);
    const inherited={bold:style.bold||node.tagName==='STRONG'||node.tagName==='B',color:reviewNoteColor(node.dataset.noteColor)||style.color};
    const children=[...node.childNodes];
    for(let i=0;i<children.length;i++){
      anchor(node,i,text.length);
      if(text.length<8000)walk(children[i],inherited);
    }
    anchor(node,children.length,text.length);
  }
  walk(editor,plainStyle);
  return {text,styles,offsets};
}
function reviewNoteFromEditor(editor){
  const {text,styles}=readReviewNoteEditor(editor);
  const trim=text.trim(),start=text.length-text.trimStart().length;
  return {text:trim,marks:reviewNoteMarks(styles.slice(start,start+trim.length))};
}
function reviewNoteSelection(editor){
  const selection=window.getSelection();
  if(!selection?.rangeCount)return null;
  const r=selection.getRangeAt(0);
  if(!editor.contains(r.startContainer)||!editor.contains(r.endContainer))return null;
  const [a,b]=readReviewNoteEditor(editor,[{node:r.startContainer,offset:r.startOffset},{node:r.endContainer,offset:r.endOffset}]).offsets;
  return Number.isInteger(a)&&Number.isInteger(b)?{a,b,range:r}:null;
}
function restoreReviewNoteSelection(editor,start,end){
  const offset=index=>{
    const walk=document.createTreeWalker(editor,NodeFilter.SHOW_TEXT);
    let last=null;
    while(walk.nextNode()){
      last=walk.currentNode;
      if(index<=last.length)return [last,index];
      index-=last.length;
    }
    return last?[last,last.length]:[editor,0];
  };
  editor.focus({preventScroll:true});
  const range=document.createRange();range.setStart(...offset(start));range.setEnd(...offset(end));
  const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
}
function pasteReviewNote(editor,text){
  const s=reviewNoteSelection(editor);
  if(!s)return;
  const value=String(text||'').replace(/\r\n?/g,'\n').replace(/\u0000/g,'').slice(0,4000);
  s.range.deleteContents();
  const node=document.createTextNode(value);s.range.insertNode(node);
  const end=document.createRange();end.setStartAfter(node);end.collapse(true);
  const sel=window.getSelection();sel.removeAllRanges();sel.addRange(end);
  editor.dataset.noteDirty='1';
}
document.addEventListener('mousedown',event=>{
  if(event.target.closest?.('[data-om-note-mark]'))event.preventDefault();
});
document.addEventListener('selectionchange',()=>{
  const sel=window.getSelection();
  const root=(sel?.anchorNode?.nodeType===Node.ELEMENT_NODE?sel.anchorNode:sel?.anchorNode?.parentElement)?.closest('[data-om-note-content]');
  if(root){const s=reviewNoteSelection(root);if(s&&s.a!==s.b)root.banaNoteSelection={a:s.a,b:s.b,text:root.textContent};}
});
document.addEventListener('click',event=>{
  const button=event.target.closest?.('[data-om-note-mark]');
  if(!button)return;
  const field=button.closest('.tp-miss-note-key'),editor=field.querySelector('[data-om-note-content]');
  const status=field.closest('.tp-miss-pack-note,.tp-miss-annotation')?.querySelector('[data-om-note-status]');
  const snap=readReviewNoteEditor(editor),cur=reviewNoteSelection(editor);
  const prior=editor.banaNoteSelection;
  const active=cur?(cur.a!==cur.b?cur:null):prior?.text===editor.textContent?prior:null;
  const a=Math.max(0,active?.a??0),b=Math.min(active?.b??0,snap.text.length);
  if(a>=b){if(status)status.textContent='先選取想標記的字。';return;}
  if(snap.text.length>reviewNoteLimit){if(status)status.textContent='每欄最多 600 字，請縮短再標記。';return;}
  const bold=button.dataset.omNoteMark==='bold', makeBold=bold&&!snap.styles.slice(a,b).every(x=>x.bold);
  const color=reviewNoteColor(button.dataset.omNoteValue);
  for(let i=a;i<b;i++)snap.styles[i]=bold?{...snap.styles[i],bold:makeBold}:{...snap.styles[i],color};
  editor.innerHTML=reviewNoteHTML(snap.text,reviewNoteMarks(snap.styles));
  editor.dataset.noteDirty='1';
  restoreReviewNoteSelection(editor,a,b);
  if(status)status.textContent='格式已變更，記得儲存。';
});
document.addEventListener('paste',event=>{
  const editor=event.target.closest?.('[data-om-note-content]');
  if(editor){event.preventDefault();pasteReviewNote(editor,event.clipboardData?.getData('text/plain'));}
});
document.addEventListener('drop',event=>{if(event.target.closest?.('[data-om-note-content]'))event.preventDefault();});
document.addEventListener('beforeinput',event=>{
  const editor=event.target.closest?.('[data-om-note-content]');
  if(!editor||event.isComposing)return;
  if(event.inputType==='insertParagraph'||event.inputType==='insertLineBreak'){
    event.preventDefault();pasteReviewNote(editor,'\n');
  }else if(/^(insertFromDrop|format)/.test(event.inputType))event.preventDefault();
});
document.addEventListener('input',event=>{
  const editor=event.target.closest?.('[data-om-note-content]');
  if(editor){editor.dataset.noteDirty='1';editor.banaNoteSelection=null;}
});
