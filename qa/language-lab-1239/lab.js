/* BANA_LANGUAGE_LAB_1239 — additive optional practice, separate local progress. */
(function(root){'use strict';
const D=root.BanaLanguageLabData1239;if(!D)return;
const types=['dialogue','blocks','verbs','particles'];
const meta={dialogue:{title:'對話句型課',icon:'💬',sub:'一堂課・一個生活情境',label:'課'},blocks:{title:'積木造句',icon:'🧩',sub:'拖拉字塊・自己組句',label:'題'},verbs:{title:'動詞變化',icon:'🌱',sub:'現在・過去・未來',label:'個動詞'},particles:{title:'助詞練習',icon:'🍀',sub:'從句中判斷正確助詞',label:'題'}};
const Source=root.BanaLanguageLabSource1239;if(!Source)return;
const emptyItems=()=>({dialogue:[],blocks:[],verbs:[],particles:[]});
const phases=['現在禮貌式','過去禮貌式','未來計畫'];
const account=()=>{try{const uid=root.banaDailyMustCloud?.uid?.();return typeof uid==='string'&&uid?'uid:'+uid:'guest';}catch{return 'guest';}};
const Sync=root.BanaLanguageLabSync1239;if(!Sync)return;
function sourceSelection(a=account()){
 try{
  const id=a.startsWith('uid:')?a.slice(4):null;const storage=root.localStorage;
  // Existing read-only account ownership marker must match before reading private source data.
  if(!id||storage.getItem('banaSyncOwner')!==id||['banaDailyMustLegacyOwnerV1','banaTopikTodayOwnerV1','banaTopikPracticeOwnerV1'].some(k=>storage.getItem(k)&&storage.getItem(k)!==id))return {items:emptyItems(),ready:false,reason:'登入並讀回本人題庫後，才會顯示原課本練習。'};
  const raw=root.banaCourseP0?.snapshot?.();if(!raw)return {items:emptyItems(),ready:false,reason:'原題庫尚未讀回，不會拿示範題目替代。'};
  const built=Source.build(raw,D,contextTags);if(account()!==a||storage.getItem('banaSyncOwner')!==id)return {items:emptyItems(),ready:false,reason:'帳號已變更，請重新進入。'};
  const reason=built.reason==='TEXTBOOK_SOURCE_NOT_FOUND'?'尚未讀到《大家的韓國語》來源，請先同步題庫。':built.reason==='NO_VERIFIABLE_EXERCISES'?'已讀取原題庫，但目前沒有可核實的完整練習；不以示範題替代。':built.reason?'原題庫暫未讀回完整來源，不會以其他資料替代。':'使用本人《大家的韓國語》原題庫，無法核實的題目不列入。';return {items:built.items||emptyItems(),model:built,ready:built.available===true,reason,diagnostics:built.diagnostics||{}};
 }catch{return {items:emptyItems(),ready:false,reason:'原題庫格式暫無法核實，既有紀錄保留。'};}
}
function activeBank(a=account()){return active?.owner===a?active.bank:sourceSelection(a);}
function getItems(a=account()){return activeBank(a).items;}
function practiceIDs(t,x){return t==='dialogue'?[...x.qs.map(q=>q.id),x.arrange.id]:t==='verbs'?phases.map((_,i)=>x.id+'-'+i):[x.id];}
function sourceCaption(x){const s=x.source;return s?.lesson?'原始《大家的韓國語》第 '+s.lesson+' 課'+(s.bankName?'｜'+s.bankName:''):'原題庫來源未核實';}

let syncTimer=null,syncBusy=null,syncAgain=false,lastSync=null;
function read(a){
 try{return Sync.aggregate(Sync.localRead(a,root.localStorage));}
 catch{lastSync={account:a,error:'本機進度格式異常；原檔保留，不會覆寫。'};return Sync.aggregate(null);}
}
function syncStatus(){
 const a=account();
 if(a==='guest')return '訪客進度只存本機，登入後另外保存。';
 if(lastSync?.account!==a)return '本機進度獨立保存・雲端讀回待確認';
 if(lastSync.error)return lastSync.error;
 if(lastSync.pending)return '雲端寫入關閉或待同步・本機作答保留';
 return '獨立進度雲端讀回完成・原紀錄不變';
}
function paintSync(){
 if(active?.owner===account()){
  const n=active.dialog.querySelector('.bl1239-sync-status');if(n)n.textContent=syncStatus();
 }
}
function queueSync(){
 const a=account(),adapter=root.banaLanguageLabAccount1239,id=a.startsWith('uid:')?a.slice(4):null;
 if(!id||!adapter?.active(id))return;
 if(syncBusy){syncAgain=true;return;}
 clearTimeout(syncTimer);syncTimer=setTimeout(()=>void runSync(),900);
}
async function runSync(){
 const a=account(),adapter=root.banaLanguageLabAccount1239,id=a.startsWith('uid:')?a.slice(4):null;
 if(!id||!adapter?.active(id)||syncBusy||navigator.onLine===false)return;
 syncBusy=a;
 try{
  const local=Sync.localRead(a,root.localStorage),r=await adapter.sync(id,local);
  if(account()!==a||!adapter.active(id))return;
  const latest=Sync.localRead(a,root.localStorage),combined=Sync.combine(latest,r.fields);
  Sync.localWrite(a,combined,root.localStorage);lastSync={account:a,pending:r.pending,cloudWrite:r.cloudWrite};
  if(active?.owner===a&&!active.item&&JSON.stringify(Sync.aggregate(latest))!==JSON.stringify(Sync.aggregate(combined)))redraw();
 }catch(e){if(account()===a)lastSync={account:a,error:'獨立進度雲端讀回尚未確認・本機作答保留（'+String(e?.message||'pending').slice(0,80)+'）'};}
 finally{syncBusy=null;paintSync();if(syncAgain){syncAgain=false;queueSync();}}
}
function record(a,t,id,correct){
 if(a!==account()||active?.owner!==a||!Source.assessmentIds(active.bank.model,t).has(id))return false;
 try{Sync.localRecord(a,t,id,correct,root.localStorage);queueSync();return true;}catch{return false;}
}
function itemPassed(t,x,state){
 const bucket=state[t]||{};
 const ids=practiceIDs(t,x);
 return ids.every(id=>bucket[id]?.correct>0);
}
function summary(a=account()){
 const state=read(a),items=getItems(a);return Object.fromEntries(types.map(t=>{const keys=new Set(items[t].flatMap(x=>practiceIDs(t,x))),rows=Object.entries(state[t]).filter(([id])=>keys.has(id)).map(([,v])=>v);return [t,{passed:items[t].filter(x=>itemPassed(t,x,state)).length,total:items[t].length,attempts:rows.reduce((n,x)=>n+x.attempts,0),correct:rows.reduce((n,x)=>n+x.correct,0)}];}));
}
const trioArt='__BANA_IDOL_ART_1231__';
const $=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const btn=(txt,action,cls='bl1239-btn')=>{const b=$('button',cls,txt);b.type='button';b.addEventListener('click',action);return b;};
// Decorative art is the exact existing BANA pink fox and approved idol trio.
function foxArt(cls='bl1239-fox-art'){const n=$('span',cls);n.setAttribute('aria-hidden','true');return n;}
function trioArtNode(){const img=$('img','bl1239-trio-art');img.src=trioArt;img.alt='';img.setAttribute('aria-hidden','true');img.draggable=false;return img;}
const ko=txt=>{const n=$('span','bl1239-ko',txt);n.lang='ko';return n;};
function contextTags(g){
 const set=new Set();
 const title=String(g?.title||'');const families=(g?.rules||[]).map(x=>x.family).filter(Boolean);
 const alias=String(g?.groupId||'').replace(/^alias:/,'');
 const matches=[
 ['copula',/이에요|예요|입니다|입니까|아닙니다/u],['contrast',/지만/u],['future',/거예요|거에요|[을ㄹ]\\s*것/u],['ability',/수\\s*(?:있|없)/u],
 ['past',/았|었|했/u],['request',/으세요|세요|주세요/u],['prohibition',/지\\s*마세요/u],['desire',/고\\s*싶/u],['progressive',/고\\s*있/u],
 ['negative',/지\\s*않|아닙니다/u],['reason',/아서|어서|해서|아\\s*[/／·]\\s*어\\s*서/u],
 ['exist',/(?:이|가).*(?:있|없)/u],['from-to',/에서.*까지|부터|까지/u],
 ['particle-topic',/은\\s*[/／·]\\s*는|는\\s*[/／·]\\s*은/u],['particle-subject',/이\\s*[/／·]\\s*가|가\\s*[/／·]\\s*이/u],
 ['particle-object',/을\\s*[/／·]\\s*를|를\\s*[/／·]\\s*을/u],['particle-location',/에서|^에(?:\\s|$|[(/（])/u],
 ['particle-add',/^도(?:\\s|$|[(/（])/u],['particle-only',/^만(?:\\s|$|[(/（])/u],['particle-with',/와\\s*[/／·]\\s*과|과\\s*[/／·]\\s*와/u],
 ['particle-means',/으?로(?:\\s|$|[(/（])/u],['particle-recipient',/에게|한테/u]
 ];
 for(const [tag,rx] of matches)if(rx.test(title)||families.includes(tag)||alias===tag||(tag==='request'&&families.includes('polite-request')))set.add(tag);
 return [...set];
}
function tagsOf(t,x){return t==='verbs'?['past','future']:x.tags||[];}
function matching(t,ctx){
 const items=getItems();if(!ctx)return items[t];
 const id=String(ctx.g?.id||''),tags=contextTags(ctx.g);
 return items[t].filter(x=>id&&x.source?.grammarIds?.map(String).includes(id)||!id&&tagsOf(t,x).some(k=>tags.includes(k)));
}
function actualNotes(tags){
 try{
  const a=account();if(!activeBank(a).ready)return [];const gs=root.banaCourseP0?.snapshot?.()?.grammar;
  if(!Array.isArray(gs))return [];
  return gs.filter(g=>g.sourceBook==='大家的韓國語'&&g.sourceLesson&&g.title&&g.raw&&contextTags(g).some(k=>tags.includes(k))).slice(0,3)
   .map(g=>({id:g.id,lesson:g.sourceLesson,title:g.title,original:g.raw,groupId:g.groupId}));
 }catch{return [];}
}
function notebook(g){
 const d=$('details','bl1239-note');const heading=$('summary','', '第 '+g.lesson+' 課｜'+g.title+'・原文法筆記');d.append(heading);
 const raw=g.original,box=$('div','bl1239-note-inner');
 if(raw){
  if(raw.meaning)box.append($('p','',raw.meaning));
  if((raw.contentBlocksVersion===1||raw.notebookBlocks?.length)&&root.banaGrammarNotebook?.html){
   box.innerHTML+=root.banaGrammarNotebook.html(raw.notebookBlocks,raw.examples);
  }else{
   if(raw.patterns?.length){box.append($('strong','','句型'));for(const x of raw.patterns){if(x.heading)box.append($('strong','',x.heading));if(x.kr||x.zh)box.append($('p','',[x.kr,x.zh].filter(Boolean).join('｜')));for(const v of Array.isArray(x.items)?x.items:[])if(v.kr||v.zh||v.note)box.append($('p','',[v.kr,v.zh,v.note].filter(Boolean).join('｜')));}}
   for(const k of ['rule','explanation','note'])if(raw[k])box.append($('p','',raw[k]));
   if(raw.examples?.length){box.append($('strong','','例句'));for(const x of raw.examples)if(x.kr||x.zh)box.append($('p','',[x.kr,x.zh].filter(Boolean).join('｜')));}
  }
 }else if(g.explanation)box.append($('p','',g.explanation));
 d.append(box);return d;
}
const modeKey='banaLanguageLab1239:mode:v1';
const mode=()=>{try{return localStorage.getItem(modeKey)==='audio'?'audio':'silent';}catch{return 'silent';}};
function setMode(value){
 try{localStorage.setItem(modeKey,value);}catch{}
 if(active){root.BanaStoryAudio?.stopWithin?.(active.dialog);root.banaTopikPlayer?.stopWithin?.(active.dialog);active.mode=value;paintMode();}
}
function paintMode(){
 if(!active)return;
 const audio=active.mode==='audio';
 for(const b of active.dialog.querySelectorAll('[data-lab-mode]'))b.setAttribute('aria-pressed',String(b.dataset.labMode===active.mode));
 for(const n of active.dialog.querySelectorAll('[data-lab-audio]'))n.hidden=!audio;
 const msg=active.dialog.querySelector('.bl1239-mode-note');if(msg)msg.textContent=audio?'手動播放即可，不會自動發音，也不必開口。':'安靜閱讀、造句和作答，無須聽音或錄音。';
}
function play(text,control,status,rate=1){
 if(active?.mode!=='audio')return;
 status.textContent='正在準備韓文發音…';
 try{
  // Existing BANA speech API accepts an isolated rate argument. No global rate changes.
  const started=root.banaTopikPlayer?.play?.(text,control,{status,rate});
  if(started===false||!root.banaTopikPlayer?.play)status.textContent='這台裝置目前沒有可用的韓文語音；請先確認裝置的韓文語音設定。';
 }catch{status.textContent='目前無法播放韓文，請稍後再試。';}
}
let active=null;
function close(){
 if(!active)return;const a=active;active=null;
 root.BanaStoryAudio?.stopWithin?.(a.dialog);root.banaTopikPlayer?.stopWithin?.(a.dialog);
 if(a.dialog.open&&a.dialog.close)a.dialog.close();a.dialog.remove();
 if(a.trigger?.isConnected)a.trigger.focus({preventScroll:true});
}
function setup(trigger,ctx){
 close();const dialog=$('dialog','bl1239-shell');dialog.setAttribute('aria-label','小狐狸的句型遊樂園');
 const head=$('header','bl1239-top'),back=btn('‹ 返回 BANA',close,'bl1239-back');
 const brand=$('div','bl1239-brand');brand.append($('strong','','🌱 小狐狸的句型遊樂園'),$('small','','用學過的韓文，說自己的句子。'));
 const syncText=$('small','bl1239-sync-status',syncStatus());syncText.setAttribute('role','status');brand.append(syncText);head.append(back,brand,foxArt());const controls=$('div','bl1239-mode');controls.setAttribute('aria-label','練習方式');for(const [key,label] of [['silent','🔇 靜音練習'],['audio','🔊 聽讀練習']]){const b=btn(label,()=>setMode(key),'bl1239-mode-btn');b.dataset.labMode=key;controls.append(b);}controls.append($('small','bl1239-mode-note'));const main=$('main','bl1239-main');dialog.append(head,controls,main);document.body.append(dialog);
 const owner=account(),bank=sourceSelection(owner);active={dialog,main,trigger,ctx,owner,bank,screen:null,item:null,onlyRelated:!!ctx,mode:mode(),lessonStep:0,lessonTranslation:false,lessonRate:1};
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.addEventListener('close',()=>{if(active?.dialog===dialog)close();});
 if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');paintMode();return active;
}
function heading(title,sub){
 const h=$('div','bl1239-heading');const titleEl=$('h1','',title);titleEl.tabIndex=-1;
 h.append(titleEl,$('p','',sub));return h;
}
// All four inner modules share the same original illustration on the common upper border.
// Move rendered nodes into the decorative frame only: listeners, controls and data remain intact.
function innerFrame(main){
 const kids=[...main.children],headingIndex=kids.findIndex(n=>n.classList.contains('bl1239-heading'));
 if(headingIndex<0)return;
 let start=headingIndex+1;
 if(kids[start]?.classList.contains('bl1239-muted'))start++;
 const content=kids.slice(start);if(!content.length)return;
 const scene=$('section','bl1239-card-scene bl1239-inner-scene');
 scene.setAttribute('aria-label','森林練習區');scene.append(trioArtNode(),...content);main.append(scene);
}
function redraw(){
 if(!active)return;
 if(active.owner!==account()){active.main.replaceChildren(heading('帳號已切換','請關閉後重新進入，避免使用上一個帳號的進度。'),btn('返回',close));return;}
 root.BanaStoryAudio?.stopWithin?.(active.main);root.banaTopikPlayer?.stopWithin?.(active.main);
 active.main.replaceChildren();if(active.screen==='hub')hub();else{if(active.item)exercise(active.screen,active.item);else list(active.screen);innerFrame(active.main);}
 active.main.scrollTop=0;active.dialog.scrollTop=0;paintMode();
}
function show(t,x=null){if(!active)return;if(active.item!==x||active.screen!==t){active.lessonStep=0;active.lessonTranslation=false;}active.screen=t;active.item=x;redraw();}
function backToHub(){show('hub');}
function moduleNav(t){
 const bar=$('nav','bl1239-nav');bar.setAttribute('aria-label','練習模組');
 for(const key of types){const b=btn(meta[key].title,()=>show(key),'bl1239-tab');if(t===key)b.setAttribute('aria-current','page');bar.append(b);}return bar;
}
function sourceBox(){
 if(!active.ctx)return null;const {g,form}=active.ctx;
 const b=$('aside','bl1239-context');b.append($('small','','從故事文法延伸'),$('strong','','第 '+g.lesson+' 課｜'+g.title),ko(form||''),notebook(g));
 const toggle=btn(active.onlyRelated?'顯示全部原創練習':'只看此文法延伸練習',()=>{active.onlyRelated=!active.onlyRelated;redraw();},'bl1239-link');if(!active.item)b.append(toggle);return b;
}
const pool=t=>active.onlyRelated?matching(t,active.ctx):getItems(active.owner)[t];
function hub(){
 const a=active,main=a.main;
 main.append(heading('四區・韓文活用','本人原題庫自由練習；四區進度分開，不增加每日新字或 TOPIK 必做。'));if(!a.bank.ready||types.every(t=>!a.bank.items[t].length))main.append($('p','bl1239-tip',a.bank.reason));
 const ctx=sourceBox();if(ctx)main.append(ctx);
 const stats=summary(a.owner),grid=$('section','bl1239-grid');
 for(const t of types){
  const m=meta[t],s=stats[t],card=btn('',()=>show(t),'bl1239-card');
  const face=$('span','bl1239-icon bl1239-subject-art');face.dataset.subject=t;face.setAttribute('aria-hidden','true');
  const txt=$('div','bl1239-cardtxt');txt.append($('strong','',m.title),$('small','',m.sub));
  const meter=$('progress','bl1239-meter');meter.max=Math.max(1,s.total);meter.value=s.passed;meter.setAttribute('aria-label',m.title+'已通過');
  const count=$('span','bl1239-count',s.passed+' / '+s.total+' '+m.label+'・已通過');
  if(a.ctx&&a.onlyRelated)txt.append($('small','bl1239-related',pool(t).length+' 項符合原文法'));
  card.append(face,txt,meter,count,$('span','bl1239-arrow',s.total?'開始練習 ›':'查看來源 ›'));grid.append(card);
 }
 const scene=$('section','bl1239-card-scene');scene.setAttribute('aria-label','四區練習入口');scene.append(trioArtNode(),grid);main.append(scene,$('p','bl1239-local','四區作答分開記錄。雲端獨立寫入受額外開關控制，停寫時保留本機待同步；不修改題庫或既有作答。'));
}
function itemTitle(t,x,i){
 if(t==='dialogue')return x.title;
 if(t==='blocks')return '第 '+(getItems()[t].indexOf(x)+1)+' 題｜'+x.zh;
 if(t==='verbs')return x.base+'｜'+x.zh;
 return x.prompt;
}
function list(t){
 const a=active,main=a.main,m=meta[t],stats=summary(a.owner)[t],state=read(a.owner);
 main.append(btn('‹ 四區總覽',backToHub,'bl1239-link'),moduleNav(t),heading(m.title,m.sub+'・已通過 '+stats.passed+' / '+stats.total+' '+m.label));
 const ctx=sourceBox();if(ctx)main.append(ctx);
 if(t==='blocks')main.append($('p','bl1239-tip','把字塊拖到上方組句，也可以點字塊加入，或用鍵盤左右鍵調整。指定語序是本次練習目標，不是韓文唯一語序。'));
 if(t==='verbs')main.append($('p','bl1239-tip','先看三種時態和變化規則，再逐題作答。'));
 if(t==='particles')main.append($('p','bl1239-tip','按題目指定焦點選用助詞；某些自然韓文句子有其他說法，不代表其他說法一律錯誤。'));
 const wrap=$('section','bl1239-list');const filtered=pool(t);
 if(!filtered.length)wrap.append($('p','bl1239-empty',a.bank.ready?'找不到可核實的原題庫練習。未對上的教材不會假裝成原課本。':a.bank.reason));
 for(const [i,x] of filtered.entries()){
  const b=btn('',()=>show(t,x),'bl1239-row');
  const title=ko(itemTitle(t,x,i));if(t==='dialogue'||t==='blocks')title.lang='zh-Hant';
  const done=itemPassed(t,x,state);b.append(title,$('small',done?'bl1239-badge':'bl1239-badge fresh',done?'✓ 已通過':'開始 ›'));
  if(t==='dialogue')b.append($('p','',x.description));else if(t==='particles')b.append($('p','',x.rule));b.append($('p','',sourceCaption(x)));
  wrap.append(b);
 }
 main.append(wrap);
}
function showFeedback(box,t,id,correct,answer,why,retry){
 const saved=record(active.owner,t,id,correct);
 box.className='bl1239-feedback '+(correct?'ok':'bad');
 box.replaceChildren($('strong','',correct?'✓ 正確！':'再試一次吧'));
 if(!correct)box.append($('p','','參考答案：'+answer));
 box.append($('p','',why));
 if(!saved)box.append($('p','bl1239-error','進度未儲存（帳號可能已變更，或本機空間不足）。'));
 if(!correct&&retry)box.append(btn('重做這題',retry,'bl1239-btn alt'));
}
function choice(t,q){
 const section=$('section','bl1239-question'),prompt=$('h3','',q.prompt),wrap=$('div','bl1239-opts'),feedback=$('div','bl1239-feedback');feedback.setAttribute('aria-live','polite');
 if(q.rule)section.append($('small','bl1239-rule',q.rule));
 section.append(prompt,wrap,feedback);
 // Rotate by id and attempt count so a remembered option position does not count.
 const choices=q.choices.map((value,i)=>({value,i}));
 const salt=[...q.id].reduce((n,x)=>n+x.codePointAt(0),0)+(read(active.owner)[t][q.id]?.attempts||0);
 const shift=salt%choices.length;const order=choices.slice(shift).concat(choices.slice(0,shift));
 const render=()=>{
  wrap.replaceChildren();feedback.replaceChildren();
  for(const item of order){
   const b=btn('',()=>{
    for(const other of wrap.querySelectorAll('button'))other.disabled=true;
    const correct=item.i===q.answer;b.dataset.result=correct?'correct':'wrong';
    showFeedback(feedback,t,q.id,correct,q.choices[q.answer],q.why,render);
   },'bl1239-choice');b.dataset.option=String(item.i);const label=ko(item.value);if(!/[가-힣]/u.test(item.value))label.lang='zh-Hant';b.append(label);wrap.append(b);
  }
 };
 render();return section;
}
function audioRow(text,label='🔊 發音',course=false){
 const wrap=$('div','bl1239-audio');wrap.dataset.labAudio='1';
 const status=$('span','bl1239-audio-status');status.setAttribute('role','status');
 const b=btn(label,()=>play(text,b,status,course?active.lessonRate:1),'bl1239-audio-btn');b.setAttribute('aria-label','播放韓文：'+text);wrap.append(b,status);return wrap;
}
const lessonStages=['讀對話','新單字','句型文法','組句與確認'];
function lessonNav(step){
 const n=$('section','bl1239-stepnav');n.setAttribute('aria-label','對話課進度');
 n.append($('span','bl1239-stepcount','步驟 '+(step+1)+' / '+lessonStages.length));
 const progress=$('progress');progress.max=4;progress.value=step+1;progress.setAttribute('aria-label','本課步驟');n.append(progress);
 const labels=$('div','bl1239-step-labels');for(let i=0;i<4;i++){const x=$('span',i===step?'current':'',String(i+1)+'・'+lessonStages[i]);if(i===step)x.setAttribute('aria-current','step');labels.append(x);}n.append(labels);return n;
}
function lessonStep(x,main){
 const step=active.lessonStep;main.append(lessonNav(step));
 if(step===0){
  const story=$('section','bl1239-story bl1239-chat');story.append($('h2','','情境對話'),$('p','bl1239-muted','先讀韓文，想想兩人在說什麼。不必播放就能繼續。'));
  const controls=$('div','bl1239-lesson-controls');
  const translation=btn(active.lessonTranslation?'隱藏中文翻譯':'顯示中文翻譯',()=>{active.lessonTranslation=!active.lessonTranslation;redraw();},'bl1239-btn alt');
  translation.setAttribute('aria-expanded',String(active.lessonTranslation));controls.append(translation);
  const speech=$('div','bl1239-speech');speech.dataset.labAudio='1';
  const speed=$('select','bl1239-speed');speed.setAttribute('aria-label','播放速度');
  for(const [v,label] of [[.8,'慢速 0.8×'],[1,'正常 1×'],[1.15,'較快 1.15×']]){const o=$('option','',label);o.value=String(v);speed.append(o);}
  speed.value=String(active.lessonRate);speed.addEventListener('change',()=>{active.lessonRate=Number(speed.value);});
  speech.append(speed,audioRow(x.lines.map(line=>line[1]).join(' '),'▶ 播放整段對話',true));controls.append(speech);story.append(controls);
  for(const [i,[speaker,korean,chinese]] of x.lines.entries()){
   const line=$('article','bl1239-line '+(speaker==='B'?'right':'left'));line.append($('small','bl1239-speaker',speaker),ko(korean));
   if(active.lessonTranslation)line.append($('p','bl1239-translation',chinese));
   line.append(audioRow(korean,'🔊 發音',true));story.append(line);
  }
  main.append(story);
 }else if(step===1){
  const state=read(active.owner),prior=new Set(getItems(active.owner).dialogue.filter(d=>d!==x&&itemPassed('dialogue',d,state)).flatMap(d=>d.words.map(w=>w[0])));
  const learned=x.words.filter(w=>prior.has(w[0])),fresh=x.words.filter(w=>!prior.has(w[0]));
  const wrap=$('section','bl1239-story');wrap.append($('h2','','這堂課的單字'),$('p','bl1239-muted','這裡的「已出現」只表示曾在通過的對話課遇過，不代表已背熟，也不改動每日與 TOPIK 掌握紀錄。'));
  function wordCard(w){const card=$('article','bl1239-wordcard');card.append(ko(w[0]),$('span','bl1239-pos',w[1]),$('p','',w[2]),audioRow(w[0],'🔊 發音',true));return card;}
  const list=$('div','bl1239-wordgrid');for(const w of fresh)list.append(wordCard(w));wrap.append(list);
  if(!fresh.length)wrap.append($('p','','本課詞都曾在其他已通過的對話課出現。'));
  if(learned.length){const fold=$('details','bl1239-note');fold.append($('summary','','曾在通過課出現的單字（'+learned.length+'）'));const old=$('div','bl1239-wordgrid');for(const w of learned)old.append(wordCard(w));fold.append(old);wrap.append(fold);}
  main.append(wrap);
 }else if(step===2){
  const wrap=$('section','bl1239-pattern');wrap.append($('h2','','本課主要句型'),ko(x.pattern[0]),$('p','',x.pattern[1]));
  const sample=$('p','bl1239-example');sample.lang='ko';sample.append(document.createTextNode(x.example[0]));if(x.example[1])sample.append($('mark','',x.example[1]));sample.append(document.createTextNode(x.example[2]));
  wrap.append(sample,$('p','',x.exampleZh),audioRow(x.example.join(''),'🔊 例句發音',true));
  const ns=Array.isArray(x.notes)&&x.notes.length?x.notes:x.sourceGrammar?[x.sourceGrammar]:[];
  if(ns.length){const old=$('details','bl1239-note');old.append($('summary','','相關課本文法原筆記（'+ns.length+'）'));for(const n of ns)old.append(notebook(n));wrap.append(old);}
  main.append(wrap);
 }else{
  main.append($('h2','','先用剛學的句型組句'),$('p','bl1239-tip',x.arrange.zh+'｜'+x.arrange.hint),blockExercise(x.arrange,'dialogue'));
  main.append($('h2','','再確認情境意思'));for(const q of x.qs)main.append(choice('dialogue',q));
 }
 const nav=$('div','bl1239-lesson-footer');
 if(step>0)nav.append(btn('‹ 上一步',()=>{active.lessonStep--;redraw();},'bl1239-btn alt'));
 else nav.append(btn('回對話課清單',()=>show('dialogue'),'bl1239-btn alt'));
 if(step<3)nav.append(btn('下一步 ›',()=>{active.lessonStep++;redraw();}));
 else{
  const finishStatus=$('div','bl1239-finish-status');finishStatus.setAttribute('role','status');
  nav.append(btn('完成這堂課',()=>{
   if(itemPassed('dialogue',x,read(active.owner))){show('dialogue');}
   else finishStatus.textContent='請先正確完成本課組句及兩題情境確認，練習不必播放音訊。';
  }));main.append(finishStatus);
 }
 main.append(nav);
}
function exercise(t,x){
 const main=active.main;main.append(btn('‹ 返回 '+meta[t].title,()=>show(t),'bl1239-link'),moduleNav(t),heading(itemTitle(t,x,0),meta[t].sub),$('p','bl1239-muted',sourceCaption(x)));
 if(active.ctx){const ctx=sourceBox();if(ctx)main.append(ctx);}
 else if(t!=='dialogue'){const ns=Array.isArray(x.sourceGrammar)?x.sourceGrammar:x.sourceGrammar?[x.sourceGrammar]:[];if(ns.length){const box=$('aside','bl1239-notes');box.append($('h3','','連結你原有的課本文法'));for(const n of ns)box.append(notebook(n));main.append(box);}}
 if(t==='dialogue'){
  lessonStep(x,main);return;
 }else if(t==='blocks'){
  main.append($('p','bl1239-tip',x.hint),blockExercise(x));
 }else if(t==='verbs'){
  main.append(verbExercise(x));
 }else main.append(choice(t,x));
 const foot=$('div','bl1239-end');const next=pool(t),index=next.indexOf(x);
 foot.append(btn('返回清單',()=>show(t),'bl1239-btn alt'));
 if(index>=0&&index<next.length-1)foot.append(btn('下一個練習 ›',()=>show(t,next[index+1])));
 main.append(foot);
}
// Study first, then blind recall. Multiple choice is optional coaching, never mastery evidence.
const verbVariantForms={
 '보다':[['보아요'],['보았어요'],[]],
 '마시다':[['마시어요'],['마시었어요'],[]],
 '공부하다':[['공부하여요'],['공부하였어요'],[]],
 '기다리다':[['기다리어요'],['기다리었어요'],[]]
};
const verbNormalize=v=>String(v).normalize('NFC').trim().replace(/\s+/gu,' ').replace(/[.!?。！？]+$/u,'').trim();
const acceptsVerb=(x,i,value)=>[x.forms[i],...(verbVariantForms[x.base]?.[i]||[])].some(form=>verbNormalize(form)===verbNormalize(value));
function verbExercise(x){
 const host=$('section','bl1239-verb-session');let phase=0;
 const progressLine=()=>{const current=read(active.owner).verbs,passed=phases.filter((_,i)=>current[x.id+'-'+i]?.correct>0).length,n=$('p','bl1239-muted','已正確默寫 '+passed+' / 3 種時態（選項練習不計通過）');return n;};
 function study(){
  host.replaceChildren();
  const guide=$('section','bl1239-pattern');guide.append($('h2','','先看變化規則'),$('p','',x.why));
  const table=$('table','bl1239-forms');for(let i=0;i<phases.length;i++){const row=$('tr');const th=$('th','',phases[i]);th.scope='row';const td=$('td');td.append(ko(x.forms[i]),audioRow(x.forms[i]));row.append(th,td);table.append(row);}guide.append(table,progressLine());
  const tools=$('div','bl1239-actions');tools.append(btn('開始變化測驗 ›',()=>{const state=read(active.owner).verbs;const next=phases.findIndex((_,i)=>!state[x.id+'-'+i]?.correct);phase=next<0?0:next;test();}));guide.append(tools);host.append(guide);paintMode();
 }
 function test(){
  host.replaceChildren();
  const i=phase,id=x.id+'-'+i;
  const panel=$('section','bl1239-question bl1239-verb-test');
  panel.append($('h2','','變化默寫測驗'),progressLine(),$('p','bl1239-muted','第 '+(i+1)+' 種 / 3'),$('h3','','請寫出「'+x.base+'」（'+x.zh+'）的 '+phases[i]));
  const form=$('form','bl1239-typeform bl1239-verb-typeform'),input=$('input','bl1239-typeinput');input.type='text';input.lang='ko';input.placeholder='請輸入韓文變化';input.setAttribute('aria-label','輸入'+phases[i]);input.autocomplete='off';input.spellcheck=false;
  const confirm=$('button','bl1239-btn','確認默寫');confirm.type='submit';form.append(input,confirm);
  const feedback=$('div','bl1239-feedback');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
  const nav=$('div','bl1239-actions');
  const hint=btn('看選項（練習）',()=>choicePractice(),'bl1239-btn alt');
  const back=btn('返回變化表',study,'bl1239-btn alt');
  nav.append(hint,back);
  if(i>0)nav.append(btn('‹ 上一種變化',()=>{phase--;test();},'bl1239-btn alt'));
  if(i<phases.length-1)nav.append(btn('下一種變化 ›',()=>{phase++;test();},'bl1239-btn alt'));
  panel.append(form,feedback,nav);host.append(panel);
  form.addEventListener('submit',e=>{
   e.preventDefault();if(input.disabled||!input.value.trim())return;
   const correct=acceptsVerb(x,i,input.value);
   input.disabled=true;confirm.disabled=true;hint.disabled=true;
   showFeedback(feedback,'verbs',id,correct,x.forms[i],x.why+'｜'+phases[i]+'：'+x.forms[i],()=>test());
   feedback.append(audioRow(x.forms[i]));panel.querySelector('.bl1239-muted').replaceWith(progressLine());paintMode();
  });paintMode();
 }
 function choicePractice(){
  host.replaceChildren();const i=phase;
  const panel=$('section','bl1239-question bl1239-verb-practice');
  panel.append($('h2','','選項練習（不計通過）'),$('p','bl1239-muted','看選項認出變化；返回默寫後才計獨立作答。'),$('h3','','「'+x.base+'」（'+x.zh+'）的 '+phases[i]+' 是？'));
  const opts=$('div','bl1239-opts'),feedback=$('div','bl1239-feedback');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
  const candidates=[x.forms[i],x.wrong[i],x.forms[(i+1)%3]].map((value,k)=>({value,k}));
  const shift=(i+[...x.id].reduce((n,c)=>n+c.codePointAt(0),0))%candidates.length;
  for(const item of candidates.slice(shift).concat(candidates.slice(0,shift))){
   const b=btn('',()=>{for(const other of opts.querySelectorAll('button'))other.disabled=true;const correct=item.k===0;b.dataset.result=correct?'correct':'wrong';feedback.className='bl1239-feedback '+(correct?'ok':'bad');feedback.replaceChildren($('strong','',correct?'✓ 選對了！':'再看一次變化'),$('p','','正確變化：'+x.forms[i]),$('p','',x.why),$('p','','選項練習不計通過，請返回默寫獨立作答。'));},'bl1239-choice');b.dataset.option=String(item.k);b.append(ko(item.value));opts.append(b);
  }
  const nav=$('div','bl1239-actions');nav.append(btn('返回默寫測驗 ›',test));panel.append(opts,feedback,nav);host.append(panel);paintMode();
 }
 study();return host;
}
function blockExercise(x,t='blocks'){
 const base=x.words.map((word,i)=>({word,i}));
 const orders=(x.orders||[base.map(z=>z.i)]);
 let bank=base.map(z=>z.i).reverse();const shift=[...x.id].reduce((a,b)=>a+b.charCodeAt(0),0)%bank.length;
 bank=bank.slice(shift).concat(bank.slice(0,shift));if(orders.some(o=>bank.every((a,i)=>o[i]===a)))bank.reverse();
 let selected=[],locked=false,drag=null,suppress=false;
 const section=$('section','bl1239-builder'),line=$('p','bl1239-instruction','點擊或拖動字塊，按指定語序填入下一個空格。錯的字塊不會進格。');
 const answer=$('div','bl1239-zone answer');answer.dataset.zone='answer';answer.setAttribute('aria-label','作答區');
 const supply=$('div','bl1239-zone supply');supply.dataset.zone='supply';supply.setAttribute('aria-label','可用字塊');
 const feedback=$('div','bl1239-feedback');feedback.setAttribute('aria-live','polite');
 const live=$('div','bl1239-block-live');live.setAttribute('role','status');live.setAttribute('aria-live','polite');
 const typing=$('details','bl1239-typing');typing.append($('summary','','用打字練習同一個句型'));const form=$('form','bl1239-typeform'),input=$('input','bl1239-typeinput');input.type='text';input.lang='ko';input.placeholder='請輸入韓文句子';input.setAttribute('aria-label','輸入韓文句子');input.autocomplete='off';input.spellcheck=false;const typeCheck=$('button','bl1239-btn','確認輸入');typeCheck.type='submit';form.append($('p','','依照本課詞語及指定語序，句尾標點可省略。'),input,typeCheck);typing.append(form);
 const tools=$('div','bl1239-actions'),clear=btn('重新組句',()=>{selected=[];locked=false;input.value='';feedback.replaceChildren();feedback.className='bl1239-feedback';live.textContent='';render();},'bl1239-btn alt');
 function reject(id,b){
  if(locked)return;
  const saved=record(active.owner,t,x.id,false);
  b.dataset.blockWrong='1';b.setAttribute('aria-invalid','true');
  live.textContent='這一格還不是這個字塊，再試別的。'+(!saved?'（本機進度未儲存）':'');
  setTimeout(()=>{if(b.isConnected){delete b.dataset.blockWrong;b.removeAttribute('aria-invalid');}},900);
 }
 function complete(){
  locked=true;render();const result=selected.map(i=>base[i].word).join(' ');
  showFeedback(feedback,t,x.id,true,result,x.why);feedback.append(ko(result),audioRow(result));paintMode();
 }
 const normalizeText=value=>String(value).normalize('NFC').trim().replace(/\s+/gu,' ').replace(/[.!?。！？]+$/u,'').trim();
 form.addEventListener('submit',e=>{
  e.preventDefault();if(locked||!input.value.trim())return;
  const match=orders.find(o=>normalizeText(o.map(i=>base[i].word).join(' '))===normalizeText(input.value));
  if(!match){const saved=record(active.owner,t,x.id,false);input.setAttribute('aria-invalid','true');live.textContent='尚未符合本課句型，請檢查助詞、語序及空格；也可以使用字塊。'+(!saved?'（本機進度未儲存）':'');return;}
  input.removeAttribute('aria-invalid');selected=[...match];live.textContent='✓ 句子正確';complete();
 });
 input.addEventListener('input',()=>input.removeAttribute('aria-invalid'));
 function accept(id,slot,b,keyboard=false){
  if(locked||selected.includes(id))return;
  const next=selected.length;
  if(slot!==next||!orders.some(o=>selected.every((z,i)=>z===o[i])&&o[next]===id)){reject(id,b);return;}
  selected.push(id);live.textContent='✓ 第 '+selected.length+' 格正確';
  if(selected.length===base.length){complete();}else{
   render();
   if(keyboard)supply.querySelector('button:not(:disabled)')?.focus();
  }
 }
 function tile(id){
  const b=btn('',e=>{if(suppress){suppress=false;return;}accept(id,selected.length,b,e.detail===0);},'bl1239-tile');
  b.dataset.tile=String(id);b.dataset.in='supply';b.disabled=locked||selected.includes(id);
  b.append(ko(base[id].word));b.setAttribute('aria-label',base[id].word+(selected.includes(id)?'，已放入作答區':'，點擊或按 Enter 放入下一格'));
  b.addEventListener('pointerdown',e=>{
   if(b.disabled||e.button!==0)return;
   drag={id,x:e.clientX,y:e.clientY,ptr:e.pointerId,moved:false,ghost:null,button:b};b.setPointerCapture?.(e.pointerId);
  });
  b.addEventListener('pointermove',e=>{
   if(drag?.ptr!==e.pointerId)return;
   if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7){
    drag.moved=true;drag.ghost=$('div','bl1239-ghost',base[id].word);drag.ghost.lang='ko';active.dialog.append(drag.ghost);b.dataset.dragging='1';
   }
   if(drag.moved){drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';}
  });
  function finish(e,commit){
   if(drag?.ptr!==e.pointerId)return;const d=drag;drag=null;
   d.ghost?.remove();delete b.dataset.dragging;
   if(d.moved){
    suppress=true;
    if(commit){
     const point=document.elementFromPoint(e.clientX,e.clientY),slot=point?.closest('[data-slot]'),zoneEl=point?.closest('[data-zone]');
     if(zoneEl===answer)accept(id,slot?Number(slot.dataset.slot):selected.length,b);
    }
    setTimeout(()=>{suppress=false;},130);
   }
  }
  b.addEventListener('pointerup',e=>finish(e,true));b.addEventListener('pointercancel',e=>finish(e,false));return b;
 }
 function render(){
  answer.replaceChildren();supply.replaceChildren();input.disabled=locked;typeCheck.disabled=locked;
  for(let i=0;i<base.length;i++){
   const slot=$('div','bl1239-slot');slot.dataset.slot=String(i);slot.setAttribute('aria-label','第 '+(i+1)+' 格'+(selected[i]!==undefined?'：'+base[selected[i]].word:'，空白'));
   if(selected[i]!==undefined){slot.dataset.filled=String(selected[i]);slot.append(ko(base[selected[i]].word));}else slot.append($('span','bl1239-slot-placeholder',String(i+1)));
   answer.append(slot);
  }
  for(const id of bank)supply.append(tile(id));
 }
 tools.append(clear);section.append(line,$('label','bl1239-field','我的句子'),answer,$('label','bl1239-field','字塊'),supply,typing,live,tools,feedback);render();return section;
}
function open(t='hub',trigger=null,ctx=null){
 setup(trigger||document.activeElement,ctx);show(types.includes(t)?t:'hub');queueSync();
}
function storyEntry(g,form){
 const ctx={g,form};const b=btn('🌱 練習這個文法',e=>{e.stopPropagation();open('hub',b,ctx);},'bl1239-story-link');
 b.title='自由練習・不影響故事作答與每日進度';return b;
}
function mountEntry(panel,p){
 if(!panel||p?.vocabularyWeekend||panel.querySelector('[data-bana-language-lab-1239]'))return;
 if(panel.querySelector('[data-season2027-weekend]'))return;
 const div=$('section','bl1239-entry');div.dataset.banaLanguageLab1239='1';
 const entry=btn('',()=>open('hub',entry),'bl1239-entry-btn');entry.append(foxArt('bl1239-entry-icon bl1239-fox-art'),$('span','bl1239-entry-title','句型遊樂園'),$('small','','對話・積木・動詞・助詞'),$('span','bl1239-entry-arrow','自由練習 ›'));
 div.append(entry);panel.append(div);
}
root.BanaLanguageLab1239=Object.freeze({open,storyEntry,mountEntry,summary:()=>summary(),status:()=>({sourceReady:activeBank().ready,storage:'local',cloudWrite:lastSync?.account===account()&&lastSync?.cloudWrite===true,pending:lastSync?.account===account()&&lastSync?.pending===true}),contextTags});
for(const ev of ['bana-topik-cloud-auth','online'])root.addEventListener(ev,()=>{if(active)queueSync();});
const mountInitial=()=>{for(const id of ['banaCourseP1Home','banaCourseP1Station']){const panel=document.getElementById(id);if(panel)mountEntry(panel);}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountInitial,{once:true});else mountInitial();
})(globalThis);
