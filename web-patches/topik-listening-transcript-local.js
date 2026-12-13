// Source URLs and private/device-only import. No exam PDF or text ships with BANA.
const tpTranscript83Pdf='https://www.topik.go.kr/topik/cm/comm/download.do?atchFileId=wnaCPybimjWguS%2FmLMAHqQx%2FPvl3sGl3lzTt0MSw25w%3D&fileSn=4&filePath=%2FNAS1%2Fnasdata%2Fwebnas%2Fbbs%2FBBSMSTR00078%2F2023%2F02%2F16&fileName=4f2feb56-b9f6-4bbe-87c9-c2d9ce5ded34.pdf&orgFileName=83%ED%9A%8C_%EB%AC%B8%EC%A0%9C%EC%A7%80_TOPIK1_%EB%93%A3%EA%B8%B0+%ED%86%B5%ED%95%A9.pdf';
const tpTranscriptArchive='https://www.topik.go.kr/TWSTDY/TWSTDY0100.do';
const tpTranscriptPosts=Object.freeze({41:[60352,3],47:[60357,3],52:[60359,3],60:[60374,2],64:[60381,2],83:[115756,2],91:[124195,1],96:[129779,1],102:[135648,1]});
const tpTranscriptEditions=[35,36,37,41,47,52,60,64,83,91,96,102];
let tpTranscriptPackDone=()=>false, tpTranscriptNavigate=()=>{};
function tpTranscriptEvidence(edition){
  if(!tpTranscriptEditions.includes(edition))return false;
  const score=n=>Number.isInteger(n)&&n>=0&&n<=100;
  try{
    const weekly=JSON.parse(localStorage.getItem('bana_topik_weekly_past_v1')||'{}');
    if(Object.values(weekly).some(r=>r?.edition===edition&&score(r.listen)))return true;
    const legacy=prepPlan.records?.['1:'+edition];
    // Prior builds sometimes wrote a placeholder zero into the older score form.
    // A zero explicitly saved in the modern weekly form or verified pack still counts.
    if(score(legacy?.listen)&&(legacy.listen>0||legacy.scoreTimes?.listen>0&&legacy.read===null))return true;
  }catch{}
  return tpTranscriptPackDone(edition);
}
function tpTranscriptSource(edition){
  const row=tpTranscriptPosts[edition];
  if(!row)return tpTranscriptArchive;
  return 'https://www.topik.go.kr/TWSTDY/TWSTDY0101.do?bbsId=BBSMSTR00078&nttId='+row[0]+'&nttClCode1=ALL&pageIndex='+row[1]+'&searchType=&searchWord=';
}
function tpTranscriptButton(edition){
  return '<span class="tp-transcript-ticket" data-tptr-ticket="'+edition+'">'+tpTranscriptButtonInner(edition)+'</span>';
}
function tpTranscriptButtonInner(edition){
  return tpTranscriptEvidence(edition)?
    '<button type="button" data-tptr-open="'+edition+'">第 '+edition+' 屆逐字稿</button>':
    '<small>🔒 聽力交卷記分後顯示逐字稿</small>';
}
const tpLocalTranscriptState=new Map();
let tpLocalTranscriptDb, tpLocalTranscriptPdf, tpLocalTranscriptBusy=false;
const tpTranscriptOwner=()=>window.banaTopikOfficialReviewCloud?.uid()||'guest';
const tpTranscriptId=edition=>'TOPIK-I:'+tpTranscriptOwner()+':'+edition;
function tpOpenTranscriptDb(){
  if(!tpLocalTranscriptDb)tpLocalTranscriptDb=new Promise((resolve,reject)=>{
    const open=indexedDB.open('bana-topik-private-listening-v1',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('files');
    open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error);
  }).catch(e=>{tpLocalTranscriptDb=null;throw e;});
  return tpLocalTranscriptDb;
}
async function tpTranscriptDb(what,key,value){
  const db=await tpOpenTranscriptDb();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('files',what==='get'?'readonly':'readwrite'),store=tx.objectStore('files');
    const request=what==='get'?store.get(key):what==='put'?store.put(value,key):store.delete(key);
    tx.oncomplete=()=>resolve(request.result);
    tx.onerror=tx.onabort=()=>reject(tx.error||Error('storage'));
  });
}
const tpPdfBase='https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/';
async function tpLoadPdf(){
  if(!tpLocalTranscriptPdf)tpLocalTranscriptPdf=(async()=>{
    const src=[
      ['pdf.min.mjs','522ad2c83bc8a0010e7f0cc60d0892b77c8d2bf2c9702dc12288311d94270f42'],
      ['pdf.worker.min.mjs','b4c8353ded0d88d2e2009574a29eb4e0c3ff7e942ecdf51ef5f71566a9667f31']
    ];
    const urls=await Promise.all(src.map(async([part,expected])=>{
      const res=await fetch(tpPdfBase+'legacy/build/'+part,{credentials:'omit',referrerPolicy:'no-referrer',
        signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(25000):undefined});
      if(!res.ok)throw Error('reader');
      const b=await res.arrayBuffer();
      if(b.byteLength>2300000)throw Error('reader');
      const proof=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
      if(proof!==expected)throw Error('reader');
      return URL.createObjectURL(new Blob([b],{type:'text/javascript'}));
    }));
    const lib=await import(urls[0]);
    URL.revokeObjectURL(urls[0]);
    lib.GlobalWorkerOptions.workerSrc=urls[1];
    return lib;
  })().catch(error=>{tpLocalTranscriptPdf=null;throw error;});
  return tpLocalTranscriptPdf;
}
function tpPdfPageText(items){
  let text='',lastY=null;
  for(const v of items){
    if(typeof v.str!=='string')continue;
    const y=v.transform?.[5];
    if(lastY!==null&&Number.isFinite(y)&&Math.abs(lastY-y)>4&&!text.endsWith('\n'))text+='\n';
    text+=v.str+(v.hasEOL?'\n':' ');
    lastY=Number.isFinite(y)?y:lastY;
  }
  return text.replace(/ +\n/g,'\n').replace(/[ \t]{2,}/g,' ').normalize('NFC').trim().slice(0,24000);
}
async function tpConvertTranscript(file,progress){
  // After loading the verified parser, the bytes below stay on this device.
  const data=new Uint8Array(await file.arrayBuffer());
  if(!new TextDecoder().decode(data.subarray(0,12)).includes('%PDF-'))throw Error('pdf');
  const library=await tpLoadPdf();
  const task=library.getDocument({data,enableXfa:false,isEvalSupported:false,
    useSystemFonts:true,useWorkerFetch:false,disableAutoFetch:true,disableRange:true,disableStream:true,
    cMapUrl:tpPdfBase+'cmaps/',cMapPacked:true,standardFontDataUrl:tpPdfBase+'standard_fonts/',wasmUrl:tpPdfBase+'wasm/'});
  const canvas=document.createElement('canvas');
  try{
    const pdf=await task.promise;
    if(pdf.numPages<1||pdf.numPages>80)throw Error('pages');
    const pages=[];
    let storedBytes=0;
    for(let n=1;n<=pdf.numPages;n++){
      progress(n,pdf.numPages);
      const p=await pdf.getPage(n);
      const original=p.getViewport({scale:1});
      const scale=Math.min(1.6,900/Math.max(original.width,original.height*.72));
      const viewport=p.getViewport({scale});
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      const text=tpPdfPageText((await p.getTextContent()).items);
      await p.render({canvas,canvasContext:canvas.getContext('2d',{alpha:false}),viewport}).promise;
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.81));
      if(!blob||(storedBytes+=blob.size)>20000000)throw Error('pages');
      pages.push({n,text,photo:blob});
      p.cleanup();
    }
    return {filename:file.name.slice(0,150),pages};
  }finally{canvas.width=0;canvas.height=0;await task.destroy();}
}
let tpTranscriptSerial=0;
const tpTranscriptObjectUrls=new Set();
function tpReleaseTranscriptPictures(){
  const now=new Set([...document.querySelectorAll('.tp-transcript-local img')].map(n=>n.src));
  for(const url of tpTranscriptObjectUrls)if(!now.has(url)){URL.revokeObjectURL(url);tpTranscriptObjectUrls.delete(url);}
}
function tpTranscriptShelf(edition){
  return '<section class="tp-transcript-local" data-tptr-shelf="'+edition+'">'+tpTranscriptShelfInner(edition)+'</section>';
}
function tpTranscriptShelfInner(edition){
  const name='小狐狸的聽力稿 · 第 '+edition+' 屆';
  if(!tpTranscriptEvidence(edition))return '<strong>'+name+'</strong><p>🔒 該屆聽力交卷並記分後才顯示。只做閱讀不會提早打開。</p>';
  return '<strong>'+name+'</strong><p>存一次，之後在這台 APP 直接看。逐字稿只留在這台，不上傳或同步。</p>'+
    '<label>選這屆的官方逐字稿 PDF<input type="file" accept="application/pdf,.pdf" data-tptr-file="'+edition+'"></label>'+
    '<p>'+(edition===83?muse17Link(tpTranscript83Pdf,'下載第 83 屆官方逐字稿 PDF ↗')+' · ':'')+
    muse17Link(tpTranscriptSource(edition),edition===83?'官網原公告 ↗':'到 TOPIK 官網取得 PDF ↗')+'</p>'+
    '<p class="tp-note">在資料室找「듣기 통합／듣기 대본」；不要選只有作答題目的那一份。</p>'+
    '<p role="status" data-tptr-status></p><div data-tptr-view></div>';
}
function tpTranscriptShelfDom(edition){return document.querySelector('[data-tptr-shelf="'+edition+'"]');}
function tpTranscriptStatus(edition,notice){
  const n=tpTranscriptShelfDom(edition)?.querySelector('[data-tptr-status]');
  if(n)n.textContent=notice;
}
async function tpTranscriptRefresh(edition){
  const shelf=tpTranscriptShelfDom(edition),key=tpTranscriptId(edition);
  if(!shelf||!shelf.querySelector('[data-tptr-view]')||!tpTranscriptEvidence(edition))return;
  try{
    let state=tpLocalTranscriptState.get(key);
    if(!state){
      const data=await tpTranscriptDb('get',key);
      state={data,page:1,query:'',showText:false};
      if(tpTranscriptId(edition)!==key)return;
      tpLocalTranscriptState.set(key,state);
    }
    if(tpTranscriptId(edition)===key&&tpTranscriptEvidence(edition))tpTranscriptPaint(edition,state);
  }catch{tpTranscriptStatus(edition,'這台無法讀取本機檔，原有筆記和成績不變。');}
}
function tpTranscriptPaint(edition,state){
  const shelf=tpTranscriptShelfDom(edition);
  const view=shelf?.querySelector('[data-tptr-view]');
  if(!view||!tpTranscriptEvidence(edition))return;
  if(!state.data||!state.data.pages.length){view.replaceChildren();tpReleaseTranscriptPictures();return;}
  const {data}=state,p=data.pages[state.page-1];
  if(!p)return;
  const matches=state.query.trim()?data.pages.filter(page=>page.text.replace(/\s+/gu,'').includes(state.query.trim().replace(/\s+/gu,''))):[];
  const pic=URL.createObjectURL(p.photo);tpTranscriptObjectUrls.add(pic);
  view.innerHTML='<b></b><div class="tp-transcript-tools"><button type="button" data-tptr-page="'+(state.page-1)+'"'+(state.page===1?' disabled':'')+'>上一頁</button>'+
    '<label>第 <select data-tptr-page-select>'+data.pages.map(q=>'<option value="'+q.n+'"'+(q.n===p.n?' selected':'')+'>'+q.n+'</option>').join('')+'</select>／'+data.pages.length+' 頁</label>'+
    '<button type="button" data-tptr-page="'+(state.page+1)+'"'+(state.page===data.pages.length?' disabled':'')+'>下一頁</button></div>'+
    '<form data-tptr-search><label>搜尋已辨識的韓文<input type="search" maxlength="120" name="word" placeholder="例如：학교" lang="ko"></label><button>搜尋</button></form>'+
    (state.query?'<div class="tp-transcript-tools"><small>'+(matches.length?'找到 '+matches.length+' 頁':'沒找到可搜尋的文字，掃描頁仍可直接看。')+'</small>'+
      matches.map(q=>'<button type="button" data-tptr-page="'+q.n+'">第 '+q.n+' 頁</button>').join('')+'</div>':'')+
    '<details '+(state.showText?'open':'')+' data-tptr-show-text><summary>可搜尋韓文文字</summary><p lang="ko" class="tp-transcript-text"></p></details>'+
    '<img alt="逐字稿 PDF 第 '+p.n+' 頁" loading="lazy"><details><summary>管理本機檔案</summary><p>移除只會刪這台的 PDF，成績和筆記不變。</p><button type="button" data-tptr-remove>移除這台的 PDF</button></details>';
  view.querySelector('b').textContent=data.filename;
  view.querySelector('[name=word]').value=state.query;
  view.querySelector('img').src=pic;
  view.querySelector('.tp-transcript-text').textContent=p.text||'這是掃描頁，沒有可擷取的文字。請看下方原頁。';
  view.querySelector('[data-tptr-show-text]').addEventListener('toggle',e=>{state.showText=e.currentTarget.open;});
  tpReleaseTranscriptPictures();
}
function tpTranscriptRefreshControls(){
  const edition=Number(document.querySelector('[data-tptr-shelf]')?.dataset.tptrShelf);
  for(const n of document.querySelectorAll('[data-tptr-ticket]'))n.innerHTML=tpTranscriptButtonInner(Number(n.dataset.tptrTicket));
  const shelf=tpTranscriptShelfDom(edition);
  if(shelf&&Boolean(shelf.querySelector('[data-tptr-file]'))!==tpTranscriptEvidence(edition)){
    shelf.innerHTML=tpTranscriptShelfInner(edition);tpTranscriptRefresh(edition);
  }
  tpReleaseTranscriptPictures();
}
document.addEventListener('click',ev=>{
  const btn=ev.target.closest?.('[data-tptr-open],[data-tptr-page],[data-tptr-remove]');
  if(!btn)return;
  const target=Number(btn.dataset.tptrOpen);
  if(tpTranscriptEditions.includes(target)){if(tpTranscriptEvidence(target))tpTranscriptNavigate(target);return;}
  const edition=Number(btn.closest('[data-tptr-shelf]')?.dataset.tptrShelf),key=tpTranscriptId(edition);
  if(!tpTranscriptEvidence(edition))return;
  if(btn.matches('[data-tptr-remove]')){
    tpTranscriptDb('delete',key).then(()=>{
      if(tpTranscriptId(edition)!==key)return;
      tpLocalTranscriptState.delete(key);tpTranscriptRefresh(edition);
      tpTranscriptStatus(edition,'已移除這台的 PDF，筆記和成績仍在。');
    }).catch(()=>tpTranscriptStatus(edition,'無法移除；原檔保留。'));
  }else{
    const state=tpLocalTranscriptState.get(key),page=Number(btn.dataset.tptrPage);
    if(state?.data&&page>=1&&page<=state.data.pages.length){state.page=page;tpTranscriptPaint(edition,state);}
  }
});
document.addEventListener('submit',ev=>{
  if(!ev.target.matches?.('[data-tptr-search]'))return;
  ev.preventDefault();
  const edition=Number(ev.target.closest('[data-tptr-shelf]')?.dataset.tptrShelf),key=tpTranscriptId(edition);
  if(!tpTranscriptEvidence(edition))return;
  const state=tpLocalTranscriptState.get(key);
  if(state?.data){state.query=String(new FormData(ev.target).get('word')||'').slice(0,120).normalize('NFC');tpTranscriptPaint(edition,state);}
});
document.addEventListener('change',async ev=>{
  const node=ev.target;
  if(!node.matches?.('[data-tptr-file],[data-tptr-page-select]'))return;
  const edition=Number(node.closest('[data-tptr-shelf]')?.dataset.tptrShelf),key=tpTranscriptId(edition);
  if(!tpTranscriptEvidence(edition))return;
  if(node.matches('[data-tptr-page-select]')){
    const state=tpLocalTranscriptState.get(key),page=Number(node.value);
    if(state?.data&&page>=1&&page<=state.data.pages.length){state.page=page;tpTranscriptPaint(edition,state);}
    return;
  }
  const f=node.files?.[0];
  if(!f)return;
  if(tpLocalTranscriptBusy){tpTranscriptStatus(edition,'另一份 PDF 正在匯入，請稍候。');return;}
  const num=f.name.match(/(?:^|[^0-9])([1-9]\d{1,2})\s*(?:st|nd|rd|th|회|屆)/iu);
  if(num&&Number(num[1])!==edition||/TOPIK[ _-]*(?:II(?!I)|2)(?=[ _.(-]|$)/i.test(f.name)){
    tpTranscriptStatus(edition,'檔名不是第 '+edition+' 屆 TOPIK I，請重新選這一屆的 PDF。');node.value='';return;
  }
  if(f.size>18000000){tpTranscriptStatus(edition,'請選 18 MB 以內的 PDF。');return;}
  tpLocalTranscriptBusy=true;
  const serial=++tpTranscriptSerial;
  const active=()=>serial===tpTranscriptSerial&&tpTranscriptId(edition)===key&&tpTranscriptEvidence(edition);
  tpTranscriptStatus(edition,'正在開啟本機 PDF…');
  try{
    const data=await tpConvertTranscript(f,(n,total)=>{if(!active())throw Error('changed');tpTranscriptStatus(edition,'整理第 '+n+'／'+total+' 頁…');});
    if(!active())return;
    const title=data.pages.slice(0,2).map(p=>p.text).join(' ');
    const numbered=title.match(/제\s*([1-9]\d{1,2})\s*회|The\s*([1-9]\d{1,2})(?:st|nd|rd|th)\s+Test\s+of\s+Proficiency/iu);
    if(numbered&&Number(numbered[1]||numbered[2])!==edition){
      tpTranscriptStatus(edition,'PDF 原稿標示的是另一屆，沒有覆蓋原檔。');return;
    }
    await tpTranscriptDb('put',key,data);
    if(!active())return;
    tpLocalTranscriptState.delete(key);await tpTranscriptRefresh(edition);
    tpTranscriptStatus(edition,'已存這台。掃描頁可看原頁，不會把看不到的文字猜出來。');
  }catch(error){
    if(active())tpTranscriptStatus(edition,error?.message==='reader'?'暫時載不到 PDF 閱讀元件；首次匯入要上網，原有檔案沒變。':'這份 PDF 暫時不能匯入（可能是加密、過大或本機空間不足）；原有檔案沒變。');
  }finally{tpLocalTranscriptBusy=false;node.value='';}
});
window.addEventListener('bana-transcript-evidence',tpTranscriptRefreshControls);
window.addEventListener('bana-topik-cloud-auth',()=>{
  tpTranscriptSerial++;tpLocalTranscriptState.clear();
  const n=document.querySelector('[data-tptr-shelf]');if(n){const edition=Number(n.dataset.tptrShelf);n.innerHTML=tpTranscriptShelfInner(edition);tpTranscriptRefresh(edition);}
  tpTranscriptRefreshControls();
});
