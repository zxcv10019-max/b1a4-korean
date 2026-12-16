(()=>{'use strict';
const D=[{"id":"official83-q1-utterance","edition":"83 屆第 1 題","file":"83rd","from":150.8,"to":153.1,"sha":"4c7fb3826d0a619cd67e359da65e3e91e3fefd0d0b74208c88b21f02ff5e59df"},{"id":"official91-q2-utterance","edition":"91 屆第 2 題","file":"91st","from":188.36,"to":192.64,"sha":"35245c37ca4b0837113a31becb8927f6e0e7e280801ef2944d56d2368a74c51e"},{"id":"official96-q1-utterance","edition":"96 屆第 1 題","file":"96th","from":155.24,"to":158.5,"sha":"fda28c112ed799fc25d348f85a8006e4a7b3c4877419a46adb6b2ab6c1aff2c6"},{"id":"official102-q1-utterance","edition":"102 屆第 1 題","file":"102nd","from":152.77,"to":155.55,"sha":"372c1d7f522a422a1b7c1b7cd369c6b0d9eca71935a81619a134996ae76b00db"},{"id":"official83-q2-utterance","edition":"83 屆第 2 題","file":"83rd","from":178.5,"to":181.65,"sha":"2581600ebcc83ec723d06c7402107fb23fc721a39c8b7b53891fba900f81f078"},{"id":"official91-q3-utterance","edition":"91 屆第 3 題","file":"91st","from":221.45,"to":226.35,"sha":"5c47729c44a9f0e7d8a0a7dd29f0bb962f9926ee3f608032126e2ab953841a2c"},{"id":"official96-q2-utterance","edition":"96 屆第 2 題","file":"96th","from":188.6,"to":192.4,"sha":"200bbfcf0fcd19922500c0971a8cb98e243185ff9f9045eae22bd80e2ec25492"},{"id":"official102-q2-utterance","edition":"102 屆第 2 題","file":"102nd","from":184.75,"to":187.95,"sha":"9626ca6369b7f7df3cc3b86ab0db4b9cf0bad6c902754b5636058f903c332b69"},{"id":"official83-q3-utterance","edition":"83 屆第 3 題","file":"83rd","from":207.7,"to":212.65,"sha":"e5d41e4ef5082c7d309f6e68b230c8f6582c6eb9c788682ef2f99f6683c9381a"},{"id":"official91-q4-utterance","edition":"91 屆第 4 題","file":"91st","from":255.55,"to":260.9,"sha":"3e3c5e4f1724ae7b7e9da94cb939da539aa289269ccbf5ca11c4b0dd23365ae0"},{"id":"official96-q3-utterance","edition":"96 屆第 3 題","file":"96th","from":223.42,"to":227.45,"sha":"b6de73cc5bac5fa6fe5f5fac5916fe6d1e8af6aed0d82278b1847f333318f703"},{"id":"official102-q3-utterance","edition":"102 屆第 3 題","file":"102nd","from":217.7,"to":221.65,"sha":"266d44e120913711a33a94c7cccd95da0e4753d105fb21dd566192ee7478d7a3"},{"id":"official83-q4-utterance","edition":"83 屆第 4 題","file":"83rd","from":241.75,"to":246.6,"sha":"e6a65a3cf7fec1ad54423a598a70b37135858da68b6bb618186af5f102f8d38d"},{"id":"official91-q6-utterance","edition":"91 屆第 6 題","file":"91st","from":357.45,"to":365.95,"sha":"93501f908d9a4e680ef68a52c0188d04c765aed20be4473b8490d9fc3d8fc76b"},{"id":"official96-q4-utterance","edition":"96 屆第 4 題","file":"96th","from":258.47,"to":262.7,"sha":"2fb36a0e6e086a12f20e1e3ae5dac549f31ac383e16ba278b7d066958ecccac6"},{"id":"official102-q4-utterance","edition":"102 屆第 4 題","file":"102nd","from":251.93,"to":255.95,"sha":"656852be55df472b64b7efba0455ea68244928d4a600631c4ee1142aa6e2ca85"}];
const secondsPerQuestion=75;
const norm=s=>String(s).normalize('NFC').replace(/[\s\p{P}]/gu,'');
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(norm(value))))).map(x=>x.toString(16).padStart(2,'0')).join('');
const validRow=r=>r&&typeof r.id==='string'&&r.id.length<=140&&typeof r.question==='string'&&r.question.trim()&&Array.isArray(r.options)&&r.options.length>=2&&r.options.length<=5&&r.options.every(o=>typeof o==='string'&&o.trim())&&Number.isInteger(r.answerIndex)&&r.answerIndex>=0&&r.answerIndex<r.options.length;
const dedup=rows=>[...new Map((Array.isArray(rows)?rows:[]).filter(validRow).map(r=>[r.id,r])).values()];
const read=day=>{
 const bank=dedup(window.banaP1SprintReading);
 if(bank.length<5)return [];
 const i=Date.parse(day+'T00:00:00Z')/86400000;
 if(!Number.isFinite(i))return [];
 const start=((i*3)%bank.length+bank.length)%bank.length;
 return Array.from({length:Math.min(16,bank.length)},(_,j)=>bank[(start+j)%bank.length]);
};
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function status({day,eligible,weakRows,priorProof}){
 const p=priorProof?.day===day?priorProof:{}, r=read(day), w=dedup(weakRows), avail={dictation:Boolean(globalThis.crypto?.subtle&&document.createElement("audio").canPlayType("audio/mpeg")),reading:r.length>=5,weak:w.length>0};
 const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
 const valid=(proof,rows,min)=>Number.isSafeInteger(proof?.finishedAt)&&proof.finishedAt>0&&proof.finishedAt<=8640000000000000&&
   new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(proof.finishedAt))===day&&
   same(proof.ids,rows.map(q=>q.id))&&proof.total===rows.length&&Number.isInteger(proof.correct)&&proof.correct>=min&&proof.correct<=proof.total;
 const dictation=valid(p.dictation,D,D.length);
 const reading=avail.reading&&p.reading?.timed===true&&valid(p.reading,r,0);
 const weak=avail.weak&&valid(p.weak,w,w.length);
 return {eligible:Boolean(eligible),dictation,reading,weak,complete:Boolean(eligible&&dictation&&(!avail.reading||reading)&&(!avail.weak||weak)),available:avail};
}
const mounts=new WeakMap();
function render(host,cfg){
 if(!host?.replaceChildren)return;
 mounts.get(host)?.();
 let timer,lost=false;const urls=new Set();
 const stop=()=>{clearInterval(timer);host.querySelectorAll('audio').forEach(a=>a.pause());urls.forEach(u=>URL.revokeObjectURL(u));urls.clear();};
 const release=()=>{stop();lost=true;};mounts.set(host,release);
 const node=(tag,content)=>{const d=document.createElement(tag);if(content!==undefined)d.textContent=content;return d};
 const b=(label,fn)=>{const d=node('button',label);d.type='button';d.className='tpdgButton';d.onclick=fn;return d;};
 const note=(text)=>node('p',text);
 let proof=cfg.priorProof?.day===cfg.day?{...cfg.priorProof}:{day:cfg.day};
 const reading=read(cfg.day), weak=dedup(cfg.weakRows);
 const clean=()=>{stop();host.replaceChildren();};
 const head=title=>{clean();host.append(node('h3',title),b('‹ 衝刺總覽',home));};
 const save=(key,value)=>{
   if(lost||cfg.day!==today())return false;
   proof={...proof,[key]:value};
   cfg.onProof?.({...proof});
   return true;
 };
 function home(){
   clean();
   const s=status({...cfg,priorProof:proof});
   host.append(node('h3','🔥 衝刺挑戰'),b('‹ 回每日計畫',()=>{release();cfg.onBack?.();}));
   if(!s.eligible){host.append(note('完成今日六項核心任務後才開放。'));return;}
   const cards=[['dictation','聽寫 · 16 題',doDictate],['reading','閱讀限時 · '+(reading.length||5)+' 題',()=>doChoices('reading',reading)],['weak','弱點清零',()=>doChoices('weak',weak)]];
   for(const [id,label,open] of cards){
     const btn=b(label+(s[id]?' · 已完成':''),open);btn.disabled=!s.available[id];
     host.append(btn);
     if(!s.available[id])host.append(note(id==='weak'?'目前沒有具備可重考題目的弱點，不會補造題。':id==='dictation'?'此瀏覽器不支援 MP3 或無法安全批改聽寫。':'這版沒有可用的閱讀題庫。'));
   }
 }
 function doDictate(){
   head('聽寫 · 16 題');
   host.append(note('建議留 20 分鐘。聽寫 16 段原卷錄音，全部正確才完成。批改忽略空格和標點，不忽略錯字。'));
   const form=node('form'), message=node('p'), heard=new Set(), localFiles=new Map(), localLoaders=new Map();message.setAttribute('role','status');
   D.forEach((q,i)=>{
     const row=node('div'), input=node('input');input.required=true;input.lang='ko';input.maxLength=70;input.name='dict'+i;input.autocomplete='off';input.setAttribute('aria-label','第 '+(i+1)+' 題');
     const clip=(parts)=>parts+'#t='+q.from+','+q.to;
     const remote='https://topiknepal.com/storage/papers/topik-1-'+q.file+'-listening.mp3';
     const audio=node('audio');audio.controls=true;audio.preload='none';audio.src=clip(remote);audio.style.maxWidth='100%';
     audio.onloadedmetadata=audio.onplay=()=>{if(audio.currentTime<q.from-.15||audio.currentTime>=q.to)audio.currentTime=q.from;};
     audio.ontimeupdate=()=>{if(audio.currentTime>=q.to-.12)audio.pause();};
     const hint=node('small');hint.setAttribute('role','status');
     audio.onerror=()=>{hint.textContent='音檔目前無法播放，聽寫未完成';};
     const checkHeard=()=>{
       let heardSeconds=0;
       for(let j=0;j<audio.played.length;j++){
         heardSeconds+=Math.max(0,Math.min(q.to,audio.played.end(j))-Math.max(q.from,audio.played.start(j)));
       }
       if(heardSeconds>=(q.to-q.from)*.72){
         heard.add(q.id);
         hint.textContent='這一段已播放，可重聽。';
       }
     };
     audio.addEventListener('pause',checkHeard);
     audio.addEventListener('timeupdate',checkHeard);
     const tryAgain=b('重試原音檔',()=>{
       audio.pause();hint.textContent='正在重試原音檔…';audio.src=clip(remote);audio.load();
       audio.play().catch(e=>{if(e.name!=='AbortError')hint.textContent='音檔目前無法播放，聽寫未完成';});
     });
     const link=node('a','開原音檔');link.href='https://topiknepal.com/past-papers/topik-1-'+q.file+'/audio';link.target='_blank';link.rel='noopener noreferrer';
     const file=node('input');file.type='file';file.accept='.mp3,audio/mpeg';file.setAttribute('aria-label','選擇同屆本機音檔');
     const useLocal=url=>{
       audio.pause();audio.src=clip(url);
       hint.textContent='已為這一屆套用本機原卷。請點播放。';
       audio.load();
     };
     const group=localLoaders.get(q.file)||[];group.push(useLocal);localLoaders.set(q.file,group);
     file.onchange=()=>{
       if(!file.files?.[0])return;
       const older=localFiles.get(q.file);
       const url=URL.createObjectURL(file.files[0]);urls.add(url);localFiles.set(q.file,url);
       for(const setLocal of group)setLocal(url);
       if(older){URL.revokeObjectURL(older);urls.delete(older);}
     };
     audio.addEventListener('play',()=>host.querySelectorAll('audio').forEach(a=>{if(a!==audio)a.pause()}));
     row.append(note('第 '+(i+1)+' 題｜'+q.edition),audio,input,tryAgain,link,file,hint);form.append(row);
   });
   const submit=node('button','批改聽寫');submit.type='submit';form.append(submit,message);
   form.onsubmit=async ev=>{
     ev.preventDefault();if(submit.disabled)return;
     if(heard.size!==D.length){
       message.textContent='仍有 '+(D.length-heard.size)+' 段尚未聽完，聽寫未完成。可重試原音檔；每屆本機 MP3 只需要選一次。';
       return;
     }
     submit.disabled=true;const answers=new FormData(form);
     let checks;
     try{checks=await Promise.all(D.map(async(q,i)=>await hash(answers.get('dict'+i))===q.sha));}
     catch{message.textContent='此裝置無法批改。請以支援的瀏覽器開啟。';return;}
     finally{submit.disabled=false;}
     if(lost||!form.isConnected)return;
     const correct=checks.filter(Boolean).length;
     if(correct!==D.length){
       message.textContent=correct+'/'+D.length+'，請重聽第 '+checks.map((ok,i)=>ok?null:i+1).filter(Boolean).join('、')+' 題。';
       return;
     }
     if(save('dictation',{ids:D.map(q=>q.id),correct,total:D.length,finishedAt:Date.now()})){home();host.append(note('聽寫 '+correct+'/'+D.length+'。'));}
     else message.textContent='這份練習已跨日，請回今日計畫重新開始。';
   };
   host.append(form);
 }
 function doChoices(key, rows){
   if(!rows.length)return;
   const timed=key==='reading', full=rows.length===16, limit=rows.length*secondsPerQuestion;
   head(timed?'閱讀限時 · '+rows.length+' 題':'弱點清零');
   if(timed)host.append(note((full?'衝刺目標是 40 題／50 分鐘，本回 16 題／20 分鐘。':'題庫較少，本回為短版：'+rows.length+' 題／'+Math.floor(limit/60)+' 分 '+limit%60+' 秒。')+'這是站內 TOPIK 題型練習，不是官方成績。'));
   const start=b(timed?'開始計時':'開始重做',()=>{start.remove();run();});
   host.append(start);
   function run(){
     const deadline=Date.now()+limit*1000, badge=node('p');badge.setAttribute('role','timer');badge.setAttribute('aria-label','閱讀剩餘時間');badge.style.cssText='position:sticky;top:0;background:#fff7eb;color:#442f21;font-weight:bold;padding:6px 10px;border-radius:8px;z-index:1';
     const form=node('form'),message=node('p');message.setAttribute('role','status');
     rows.forEach((q,i)=>{
       const group=node('fieldset'), legend=node('legend','第 '+(i+1)+' 題');
       group.append(legend);
       if(q.stimulus){const stimulus=node('p',q.stimulus);stimulus.style.whiteSpace='pre-wrap';group.append(stimulus);}
       group.append(note(q.question));
       [...q.options].forEach((option,j)=>{
         const label=node('label'),input=node('input');input.type='radio';input.name='p1Choice'+i;input.value=String(j);input.required=true;
         label.style.display='block';label.append(input,document.createTextNode(' '+option));group.append(label);
       });
       form.append(group);
     });
     const check=node('button','交卷');check.type='submit';form.append(check);host.append(badge,form,message);
     const tick=()=>{
       if(lost||!host.isConnected||!form.isConnected){clearInterval(timer);return;}
       const remain=Math.max(0,Math.ceil((deadline-Date.now())/1000));
       badge.textContent=Math.floor(remain/60)+':'+String(remain%60).padStart(2,'0');
       if(!remain){clearInterval(timer);form.querySelectorAll('input,button').forEach(el=>el.disabled=true);message.textContent='時間到，這回未完成。可以重新開始。';host.append(b('再做一次',()=>doChoices(key,rows)));}
     };
     if(timed){tick();timer=setInterval(tick,250);}
     form.onsubmit=ev=>{
       ev.preventDefault();if(timed&&Date.now()>=deadline){tick();return;}
       const data=new FormData(form), values=rows.map((_,i)=>data.get('p1Choice'+i));
       if(values.some(v=>v===null))return;
       const misses=rows.flatMap((q,i)=>Number(values[i])===q.answerIndex?[]:[i+1]);
       const correct=rows.length-misses.length;
       if(!timed&&misses.length){message.textContent='還有 '+misses.length+' 題未清零：第 '+misses.join('、')+' 題。';return;}
       const stamp=Date.now();
       if(save(key,{ids:rows.map(q=>q.id),correct,total:rows.length,finishedAt:stamp,...(timed?{timed:true}:{})})){
         home();host.append(note((timed?'限時閱讀 ':'弱點清零 ')+correct+'/'+rows.length+(misses.length?'；錯在第 '+misses.join('、')+' 題。':'。')));
       }else message.textContent='這份練習已跨日，請回今日計畫重新開始。';
     };
   }
 }
 home();
}
window.banaP1Sprint=Object.freeze({render,getStatus:status});
})();
