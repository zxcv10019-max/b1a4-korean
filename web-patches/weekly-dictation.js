// BANA_WEEKLY_SEPARATE_100_DICTATION_V1
(()=>{
'use strict';
const key='bana_weekly_dictation_v1',amount=100,dayMs=86400000;
const kinds={daily:'每日必背',topik:'TOPIK'};
let active=null,syncTimer=0,syncing=false,syncAgain=false;
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const uid=()=>window.banaWeeklyDictationCloud?.uid()||null;
const bucket=owner=>owner?'account:'+owner:'guest';
const today=()=>Math.floor((Date.now()+8*3600000)/dayMs);
const sunday=()=>today()-((today()+4)%7);
const firstRequiredSunday=Date.UTC(2026,11,20)/dayMs;
const date=d=>new Date(d*dayMs).toISOString().slice(0,10);
const norm=v=>String(v??'').normalize('NFC').replace(/\s+/gu,'');
const timestamp=v=>Number.isSafeInteger(v)&&v>=1700000000000&&v<4102444800000;
const kindOkay=k=>Object.hasOwn(kinds,k);
const idOkay=x=>typeof x==='string'&&/^\d{13}-[a-f0-9]{12}$/.test(x);
function cleanWord(x){
  if(!Array.isArray(x)||typeof x[0]!=='string'||typeof x[1]!=='string')return null;
  const ko=x[0].trim(),zh=x[1].trim();
  return ko.length<=120&&zh.length<=240&&/[가-힣]/u.test(ko)&&zh?[ko,zh]:null;
}
function cleanMap(raw){
  const valid={};
  for(const id of Object.keys(obj(raw)?raw:{}).sort()){
    const r=raw[id];
    if(!idOkay(id)||!obj(r)||!kindOkay(r.kind)||!Number.isInteger(r.sunday)||r.sunday<19500||r.sunday>48000||
       !timestamp(r.started)||!Array.isArray(r.rows)||r.rows.length!==amount)continue;
    const rows=r.rows.map(cleanWord);
    if(rows.includes(null)||new Set(rows.map(x=>norm(x[0]))).size!==amount||new Set(rows.map(x=>norm(x[1]))).size!==amount)continue;
    const answers={};
    for(let i=0;i<amount;i++){
      const a=r.answers?.[i];
      if(obj(a)&&timestamp(a.at)&&typeof a.value==='string'&&a.value.length<=120)answers[i]={at:a.at,value:a.value};
    }
    valid[id]={id,kind:r.kind,sunday:r.sunday,started:r.started,rows,answers,
      submitted:timestamp(r.submitted)&&Object.keys(answers).length===amount?r.submitted:0};
  }
  return Object.fromEntries(Object.values(valid).sort((a,b)=>b.started-a.started||a.id.localeCompare(b.id)).slice(0,60).map(r=>[r.id,r]));
}
function mapOf(owner=uid()){
  try{const v=JSON.parse(localStorage.getItem(key)||'{}');return cleanMap(v?.[bucket(owner)]);}
  catch{return {};}
}
const stable=x=>JSON.stringify(x);
function mergeMaps(a,b){
  const out={...cleanMap(a)};
  for(const [id,r] of Object.entries(cleanMap(b))){
    const old=out[id];
    if(!old){out[id]=r;continue;}
    if(old.kind!==r.kind||old.sunday!==r.sunday||stable(old.rows)!==stable(r.rows))continue;
    const answers={...old.answers};
    for(const [i,x] of Object.entries(r.answers)){
      const y=answers[i];
      if(!y||x.at>y.at||x.at===y.at&&x.value.localeCompare(y.value)<0)answers[i]=x;
    }
    out[id]={...old,answers,submitted:Math.max(old.submitted,r.submitted)};
  }
  return cleanMap(out);
}
function saveMap(owner,value){
  try{
    const all=JSON.parse(localStorage.getItem(key)||'{}'),next=cleanMap(value);
    if(stable(all?.[bucket(owner)]||{})===stable(next))return true;
    localStorage.setItem(key,JSON.stringify({...(obj(all)?all:{}),[bucket(owner)]:next}));
    window.banaFlushLocalState?.();
    window.dispatchEvent(new Event('bana-weekly-dictation-updated'));return true;
  }catch{return false;}
}
function queue(delay=550){
  clearTimeout(syncTimer);syncTimer=setTimeout(sync,delay);
}
async function sync(){
  const owner=uid(),cloud=window.banaWeeklyDictationCloud;
  if(!owner||!cloud||navigator.onLine===false)return;
  if(syncing){syncAgain=true;return;}
  syncing=true;
  try {
    const merged=await cloud.run(owner,()=>uid()===owner,remote=>mergeMaps(mapOf(owner),remote));
    if(uid()!==owner)return;
    const view=active?.host.isConnected&&active.owner===owner?active:null;
    const previous=view?current(view):null;
    const newer=mergeMaps(mapOf(owner),merged);
    if(!saveMap(owner,newer))return;
    // A device that just opened an empty view can pick up the synced session.
    // Never repaint a response field while the learner is typing.
    if(view&&!previous&&current(view)&&view.host.querySelector('.bana-weekly-dictation'))render(view,false);
    if(stable(newer)!==stable(cleanMap(merged)))syncAgain=true;
  }catch{}finally{
    syncing=false;if(syncAgain){syncAgain=false;queue(900);}
  }
}
for(const event of ['online','bana-topik-cloud-snapshot'])window.addEventListener(event,()=>queue(700));
window.addEventListener('bana-topik-cloud-auth',()=>{
  if(active&&active.host.isConnected&&active.owner!==uid()){
    const view=active;
    // Do not display a signed-out account's weekly answers after changing user.
    if(view.host.querySelector('.bana-weekly-dictation')){
      view.owner=uid();
      const task=required(view.kind,view.readRows,view.owner);
      view.sunday=task.state==='due'?task.anchor:sunday();
      view.id=slot(view.kind,view.sunday,view.owner)?.id;
      render(view,false);
    }else active=null;
  }
  queue(400);
});
function candidates(source,anchor,readRows,owner,random=true){
  const tested=new Set(Object.values(mapOf(owner)).filter(r=>r.kind===source&&r.submitted).flatMap(r=>r.rows.map(x=>norm(x[0]))));
  const rows=new Map();
  for(const r of readRows()){
    if(!obj(r)||!Number.isInteger(r.day)||r.day>anchor)continue;
    const pair=cleanWord([r.ko,r.zh]);if(!pair)continue;
    const k=norm(pair[0]),found=rows.get(k);
    const current=r.day>=anchor-6,weak=r.weak===true;
    if(!found)rows.set(k,{pair,day:r.day,current,weak});
    else {
      found.current||=current;found.weak||=weak;
      if(r.day>found.day){found.day=r.day;found.pair=pair;}
    }
  }
  const meanings=new Set();
  return (random?shuffle([...rows.values()]):[...rows.values()]).sort((a,b)=>Number(b.current)-Number(a.current)||Number(b.weak)-Number(a.weak)||Number(tested.has(norm(a.pair[0])))-Number(tested.has(norm(b.pair[0]))))
    .filter(x=>{const m=norm(x.pair[1]);if(meanings.has(m))return false;meanings.add(m);return true;}).map(x=>x.pair);
}
function shuffle(rows){
  const arr=[...rows];
  for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
  return arr;
}
function slot(kind,anchor,owner){
  const rounds=Object.values(mapOf(owner)).filter(x=>x.kind===kind&&x.sunday===anchor);
  return rounds.find(x=>x.submitted)||rounds[0];
}
function required(kind,readRows,owner=uid()){
  const latest=sunday(),sessions=Object.values(mapOf(owner)).filter(r=>r.kind===kind);
  const completed=new Set(sessions.filter(r=>r.submitted).map(r=>r.sunday));
  const pending=sessions.filter(r=>!r.submitted&&!completed.has(r.sunday)&&r.sunday<=latest).sort((a,b)=>a.sunday-b.sunday);
  const rows=readRows(),getCount=anchor=>candidates(kind,anchor,()=>rows,owner,false).length;
  // Start with the first Sunday after this policy was requested. Old scores
  // stay readable; old started rounds can also be finished.
  const earliest=Math.max(firstRequiredSunday,latest-7*59);
  for(let anchor=Math.min(earliest,pending[0]?.sunday??earliest);anchor<=latest;anchor+=7){
    if(completed.has(anchor))continue;
    const started=pending.find(r=>r.sunday===anchor);
    if(started)return {state:'due',anchor,answered:Object.keys(started.answers).length};
    if(anchor>=earliest&&getCount(anchor)>=amount)return {state:'due',anchor,answered:0};
  }
  return completed.has(latest)?{state:'complete',anchor:latest}:{state:'waiting',anchor:latest+7};
}
function requiredLabel(task){
  if(task.state==='due')return (task.anchor<sunday()?'待補考':'必做')+(task.answered?' '+task.answered+'/100':'');
  if(task.state==='complete')return '已交卷 ✓';
  return '尚未開考';
}
function node(tag,text,cls){
  const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;
}
function btn(text,fn,cls){
  const e=node('button',text,cls);e.type='button';e.addEventListener('click',fn);return e;
}
function current(view){
  return (view.id&&mapOf(view.owner)[view.id])||slot(view.kind,view.sunday,view.owner);
}
function transact(view,f,notice){
  if(active!==view||uid()!==view.owner)return;
  const map=mapOf(view.owner),r=current(view);
  const changed=f(r);
  if(!changed)return;
  if(!saveMap(view.owner,{...map,[changed.id]:changed})){
    notice.textContent='無法儲存。原本的作答沒有改動，請再試一次。';return;
  }
  view.id=changed.id;queue();render(view,true);
}
function render(view,focus=false){
  if(active!==view||uid()!==view.owner||!view.host.isConnected)return;
  const r=current(view);
  const page=node('section',null,'bana-weekly-dictation');
  const heading=node('h3',kinds[view.kind]+'｜週日 100 字默寫');heading.tabIndex=-1;
  const note=node('p',date(view.sunday)+' 週日回合 · 100 字一次考，不分組');
  const requiredTask=required(view.kind,view.readRows,view.owner);
  if(requiredTask.state==='due'&&requiredTask.anchor===view.sunday)note.textContent+=' · '+requiredLabel(requiredTask);
  const back=btn('‹ 返回',()=>{if(active!==view)return;active=null;view.back();});
  const res=node('article',null,'bana-weekly-paper');
  const status=node('p');status.setAttribute('role','status');
  page.append(back,heading,note,res);
  if(!r){
    const list=candidates(view.kind,view.sunday,view.readRows,view.owner);
    res.append(node('p','優先用這一週練過的字和錯字；不足時補以前練過的字，不混用另一個詞庫。'));
    if(list.length<amount)res.append(node('p','目前累積 '+list.length+' 個可考單字；滿 100 個才開考。'));
    else res.append(btn('開始這回 100 字',()=>transact(view,old=>{
      if(old)return old;
      const at=Date.now(),id=String(at)+'-'+[...crypto.getRandomValues(new Uint8Array(6))].map(x=>x.toString(16).padStart(2,'0')).join('');
      return {id,kind:view.kind,sunday:view.sunday,rows:shuffle(candidates(view.kind,view.sunday,view.readRows,view.owner).slice(0,amount)),started:at,answers:{},submitted:0};
    },status),'primary'));
    const old=Object.values(mapOf(view.owner)).find(x=>x.kind===view.kind&&x.sunday<view.sunday);
    if(old)res.append(btn(old.submitted?'看上回成績':'繼續上回未交卷',()=>{view.id=old.id;view.sunday=old.sunday;render(view,true);}));
  }else if(r.submitted){
    const bad=r.rows.map(([ko,zh],i)=>({ko,zh,i,value:r.answers[i]?.value||''})).filter(x=>norm(x.ko)!==norm(x.value));
    res.append(node('h4','本回成績：'+(amount-bad.length)+'／100'),node('p',bad.length?'答錯或沒寫出來：'+bad.length+' 字。':'這回全部答對。'));
    if(bad.length){
      const list=node('ol');
      for(const word of bad)list.append(node('li',(word.i+1)+'. '+word.zh+'｜正解 '+word.ko+'｜你的答案：'+(word.value||'未寫出')));
      res.append(list);
    }
  }else{
    const pos=r.rows.findIndex((_,i)=>!r.answers[i]);
    if(pos<0){
      res.append(node('h4','100 字已作答'),btn('交卷看成績',()=>transact(view,old=>
        old?.id===r.id&&Object.keys(old.answers).length===amount?{...old,submitted:Date.now()}:null,status),'primary'));
    }else{
      res.append(node('p','第 '+(pos+1)+'／100 題 · 交卷後才顯示正解'),node('h4',r.rows[pos][1]));
      const form=node('form');form.noValidate=true;
      const label=node('label','看中文，寫出韓文');label.htmlFor='banaWeeklyWordAnswer';
      const input=node('input');input.id='banaWeeklyWordAnswer';input.lang='ko';input.maxLength=120;input.spellcheck=false;input.autocomplete='off';
      const submit=node('button','下一題','primary');submit.type='submit';
      let composing=false;
      input.addEventListener('compositionstart',()=>{composing=true;});
      input.addEventListener('compositionend',()=>{composing=false;});
      input.addEventListener('keydown',e=>{if(e.key==='Enter'&&(composing||e.isComposing||e.keyCode===229))e.preventDefault();});
      const answer=value=>transact(view,old=>{
        if(!old||old.id!==r.id||old.submitted)return null;
        if(old.answers[pos]){render(view,true);return null;}
        return {...old,answers:{...old.answers,[pos]:{value:value.trim().slice(0,120),at:Date.now()}}};
      },status);
      form.addEventListener('submit',e=>{e.preventDefault();if(composing)return;if(input.value.trim())answer(input.value);else status.textContent='先輸入韓文，或按「想不起來」。';});
      form.append(label,input,submit);res.append(form,btn('想不起來',()=>answer('')));
    }
  }
  res.append(status);view.host.replaceChildren(page);
  if(focus)(page.querySelector('input')||heading).focus({preventScroll:true});
}
window.banaWeeklyDictation={required,requiredLabel,
  open(kind,host,readRows,back){
    if(!kindOkay(kind)||!host?.isConnected||typeof readRows!=='function'||typeof back!=='function')return;
    const owner=uid(),task=required(kind,readRows,owner);
    const anchor=task.state==='due'?task.anchor:sunday();
    active={kind,owner,sunday:anchor,host,readRows,back,id:slot(kind,anchor,owner)?.id};
    render(active,true);queue(150);
  }
};
})();
