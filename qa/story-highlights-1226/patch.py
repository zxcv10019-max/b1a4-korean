from pathlib import Path
import sys
def one(s,a,b):
    assert s.count(a)==1,(a[:110],s.count(a))
    return s.replace(a,b,1)
def patch(s):
    # Rendering only: no saved source story, old answers, scheduling or sync field mutations.
    s=one(s,"if(v.stage!=='study')return;\n  if(v.glossary)", "if(v.stage!=='study'&&v.stage!=='history-reading')return;\n  if(v.glossary)")
    s=one(s,"function passages(body,v,{marked=false,zh=false}={}){",'''// Existing stories are immutable; recover display markers from their verified saved offsets or serialized markup.
function readableRows(rows,scope){
 return (Array.isArray(rows)?rows:[]).map(x=>{
  const ko=String(x?.ko??x?.term??x?.[0]??''),zh=String(x?.zh??x?.definition??x?.[1]??'');
  if(!ko||!zh)return null;
  const w={ko,zh};
  if(scope==='daily'||scope==='bubble'){const q=reviewCanonical(w);return {...w,ko:q.term,zh:q.definition};}
  return w;
 });
}
function readableParagraph(p,targets){
 const raw=typeof p.kr==='string'?p.kr:'';
 const parsed=[],parts=[];let from=0,pos=0;
 for(const m of raw.matchAll(/\\{\\{(\\d+)\\|([^{}\\n]+)\\}\\}/gu)){
  const prefix=raw.slice(from,m.index);parts.push(prefix,m[2]);pos+=prefix.length;
  parsed.push({id:Number(m[1]),form:m[2],start:pos,end:pos+m[2].length});pos+=m[2].length;from=m.index+m[0].length;
 }
 parts.push(raw.slice(from));const recovered=parts.join('');
 const plain=typeof p.plain==='string'?p.plain:recovered;
 const marks=[],occupied=(a,b)=>marks.some(m=>m.start<b&&m.end>a);
 const accept=m=>{if(!Number.isInteger(m?.id)||!targets[m.id]||!Number.isInteger(m.start)||!Number.isInteger(m.end)||m.start<0||m.end<=m.start||m.end>plain.length||plain.slice(m.start,m.end)!==m.form||occupied(m.start,m.end))return;marks.push(m);};
 for(const m of Array.isArray(p.marks)?p.marks:[])accept(m);
 if(recovered===plain)for(const m of parsed)accept(m);
 // Legacy plain-only stories: only exact word boundaries/known Korean particles, never guess a substring or a meaning.
 const particles=/^(?:에게서|한테서|에서는|에는|에도|으로는|로는|부터는|까지는|에게는|으로|에서|에게|한테|께서|께|까지|부터|처럼|보다|하고|이랑|이나|입니다|이다|이에요|예요|이었어요|였어요|이라고|라고|이라서|라서|이면|라면|인데요|인데|인가요|인가|인지|은|는|이|가|을|를|의|에|로|와|과|도|만)(?=$|[\\s\\p{P}])/u;
 targets.map((w,id)=>({w,id,term:w?displayKo(w):''})).sort((a,b)=>b.term.length-a.term.length).forEach(({w,id,term})=>{
  if(!w||!term||targets.filter(x=>x&&displayKo(x)===term).length!==1)return;
  for(let at=plain.indexOf(term);at>=0;at=plain.indexOf(term,at+term.length)){
   const end=at+term.length,tail=plain.slice(end);
   if(/[\\p{L}\\p{N}]/u.test(plain[at-1]||'')||(/^[\\p{L}\\p{N}]/u.test(tail)&&!particles.test(tail))||occupied(at,end))continue;
   accept({id,start:at,end,form:term});
  }
 });
 return {plain,marks:marks.sort((a,b)=>a.start-b.start)};
}
function renderReadableParagraph(p,v,targets,marked){
 const kr=tag('p','','bws-kr');kr.lang='ko';const {plain,marks}=readableParagraph(p,targets);
 if(!marked){kr.textContent=plain;return kr;}
 let at=0;for(const m of marks){kr.append(document.createTextNode(plain.slice(at,m.start)),glossaryButton(v,targets[m.id],m.form,'bsf-mark'));at=m.end;}
 kr.append(document.createTextNode(plain.slice(at)));return kr;
}
function readableChips(b,v,targets){
 const chips=tag('div','','bsf-chips');
 for(const w of targets)if(w)chips.append(glossaryButton(v,w,displayKo(w),'bsf-chip'));
 b.append(tag('p','點亮字或標籤，可看中文及聽發音。','bws-muted'),chips);
}
function passages(body,v,{marked=false,zh=false}={}){''')
    s=one(s,'''  const kr=tag('p','','bws-kr');kr.lang='ko';
  if(!marked)kr.textContent=p.plain;
  else{
   let at=0;
   for(const m of p.marks){kr.append(document.createTextNode(p.plain.slice(at,m.start)));const w=v.job.batch.targets[m.id];if(w)kr.append(glossaryButton(v,w,m.form,'bsf-mark'));else kr.append(tag('mark',m.form));at=m.end;}
   kr.append(document.createTextNode(p.plain.slice(at)));
  }''', '''  const kr=renderReadableParagraph(p,v,v.job.batch.targets,marked);''')
    s=one(s,"if(view===v&&owner()===id){syncButton.disabled=false;openStoryHistory(","if(view===v&&v.stage==='history'&&owner()===id){syncButton.disabled=false;openStoryHistory(")
    s=one(s,"const paper=tag('section','','bws-story bsf-paper'),translations=[];\n for(const p of row.story.paragraphs){\n  const kr=tag('p',p.plain||p.kr,'bws-kr');kr.lang='ko';paper.append(kr);",'''v.stage='history-reading';v.glossary=null;
 const targets=readableRows(row.rows,row.scope);readableChips(b,v,targets);
 const paper=tag('section','','bws-story bsf-paper'),translations=[];
 for(const p of row.story.paragraphs){
  const kr=renderReadableParagraph(p,v,targets,true);paper.append(kr);''')
    assert s.count("v.attempt=resume;v.responses={};drawReview(v);")==2
    s=s.replace("v.attempt=resume;v.responses={};drawReview(v);","v.attempt=resume;v.reviewStage='study';v.responses={};drawReview(v);")
    s=one(s,"v.attempt=attempt;v.responses={};drawReview(v);","v.attempt=attempt;v.reviewStage='study';v.responses={};drawReview(v);")
    s=one(s,''' const paper=tag('section','','bws-story bsf-paper');
 for(const p of story.paragraphs){const kr=tag('p',p.plain,'bws-kr');kr.lang='ko';paper.append(kr);if(answered)paper.append(tag('p',p.zh,'bws-zh'));}
 b.append(paper);
 if(answered){''',''' const targets=readableRows(r.rows,r.scope);
 const reading=!answered&&v.reviewStage!=='quiz';
 if(reading){v.stage='study';v.glossary=null;readableChips(b,v,targets);}
 else v.stage=answered?'practice':'quiz';
 const paper=tag('section','','bws-story bsf-paper');
 for(const p of story.paragraphs){const kr=renderReadableParagraph(p,v,targets,reading);paper.append(kr);if(answered)paper.append(tag('p',p.zh,'bws-zh'));}
 b.append(paper);
 if(reading){b.append(button('取消高亮，開始作答',()=>{root.BanaStoryAudio?.stopWithin?.(getDialog());v.glossary=null;v.reviewStage='quiz';drawReview(v);},'bws-btn primary'));return;}
 if(answered){''')
    s=one(s,"if(libraryCache&&['history','history-reading'].includes(view?.stage))getDialog().close();libraryCache=null;","if((libraryCache&&view?.stage==='history')||(view?.stage==='history-reading'&&view.id!==id))getDialog().close();libraryCache=null;")
    s=one(s,"if(v.stage!=='study'&&v.stage!=='history-reading')return;","if(v.stage!=='study'&&v.stage!=='history-reading')return;\\n  if(v.stage==='history-reading'&&owner()!==v.id){getDialog().close();return;}")
    return s
if __name__=='__main__':
 for f in sys.argv[1:]:
    p=Path(f);p.write_text(patch(p.read_text()))
