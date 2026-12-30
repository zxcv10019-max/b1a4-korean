/* BANA_STORY_CONTEXT_PRACTICE_1240 — ephemeral, exact story-context practice; no persistence or changes to original grades. */
(function(root){'use strict';
const M=root.BanaStoryContext1240;if(!M)return;
const $=(t,c,text)=>{const n=document.createElement(t);if(c)n.className=c;if(text!==undefined)n.textContent=text;return n;};
const btn=(text,fn,c='bsc1240-btn')=>{const n=$('button',c,text);n.type='button';n.addEventListener('click',fn);return n;};
const names={block:'積木造句',particle:'助詞練習',verb:'動詞變化'};
const explain=(item)=>String(item?.why||item?.explanation||'依照這篇故事的原句。');
const lessonOf=(item)=>{const g=item?.source?.sourceGrammar||item?.source?.grammar;const v=item?.source?.vocabulary;const note=Array.isArray(g)?g[0]:g;const word=Array.isArray(v)?v[0]:v;const lesson=item?.source?.lesson||note?.lesson||note?.sourceLesson||word?.sourceLesson||word?.lesson;return lesson?'大家的韓國語・第 '+lesson+' 課原題庫：'+(note?.title||word?.term||'來源已核實'):'依本篇故事原句';};
const blankState=(key,model)=>({key,model,block:[],particle:null,verb:'',submitted:false,hide:false});
const makeKey=(story,phase)=>JSON.stringify([phase,story?.title,story?.paragraphs?.map(p=>[p.plain,p.kr,p.zh]),story?.questions?.length]);
function mount(body,view,{story,targets,phase='D1',snapshot=null,guard=()=>true}={}){
 if(phase!=='D1'||!story||!guard())return null;
 let state;
 try{
  const key=makeKey(story,phase);
  if(view.contextPractice1240?.key!==key)view.contextPractice1240=blankState(key,M.build(story,snapshot,{targets,templates:root.BanaLanguageLabData1239}));
  state=view.contextPractice1240;state.submitted=false;
 }catch{return null;}
 const model=state.model,section=$('section','bsc1240-shell');section.dataset.banaStoryContext1240='';
 section.append($('h3','','故事句型活用'),$('p','bsc1240-note','對話＝這篇故事本身。以下直接用原句練習，不另外增加今日任務；既有作答分數保持不變。'));
 const reference=$('div','bsc1240-ref'),refStatus=$('span','bsc1240-note');refStatus.setAttribute('role','status');
 const papers=()=>[...body.querySelectorAll('.bws-story')].filter(x=>!section.contains(x));
 const toggle=btn('收起本文，自己想',()=>{if(!guard())return;state.hide=!state.hide;paintReference();},'bsc1240-btn alt');
 function paintReference(){for(const p of papers())p.hidden=state.hide;toggle.textContent=state.hide?'重看本文':'收起本文，自己想';refStatus.textContent=state.hide?'本文已收起，先不看答案。':'作答時可收起本文。';}
 function begin(){if(!guard())return false;if(!state.hide){state.hide=true;paintReference();}return true;}
 reference.append(toggle,refStatus);section.append(reference);paintReference();
 const items=['block','particle','verb'];
 if(!items.some(t=>model[t])){
  section.append($('p','bsc1240-note','這篇暫無可核實的活用題，照常完成原故事題目。'));for(const t of items){const miss=$('p','bsc1240-skip',names[t]+'：沒有可核實的原句或題庫來源，本篇略過。');miss.dataset.reason=String(model.reasons?.[t]||'SOURCE_UNAVAILABLE');section.append(miss);}reference.hidden=true;return section;
 }
 for(const t of items){
  const item=model[t];if(!item){
   const miss=$('p','bsc1240-skip',names[t]+'：沒有可核實、可安全判定的原句或題庫來源，本篇略過。');miss.dataset.reason=String(model.reasons?.[t]||'SOURCE_UNAVAILABLE');section.append(miss);continue;
  }
  if(t==='block'){
   const card=$('section','bsc1240-card');card.dataset.contextType='block';card.append($('h4','','① 積木造句'),$('p','bsc1240-prompt',item.zh),$('small','bsc1240-note','依這篇原句字序重組；可拖拉或點字塊，其他自然語序不表示韓文錯誤。'));
   const answer=$('div','bsc1240-zone answer');answer.setAttribute('aria-label','故事積木作答區');const bank=$('div','bsc1240-zone supply');bank.setAttribute('aria-label','故事字塊');
   const live=$('p','bsc1240-note');live.setAttribute('aria-live','polite');let drag=null,suppress=false;
   const order=item.words.map((_,i)=>i).reverse(),shift=Array.from(item.sentence||item.words.join('')).reduce((n,c)=>n+c.codePointAt(0),0)%order.length;
   const shuffled=order.slice(shift).concat(order.slice(0,shift));if(shuffled.every((x,i)=>x===i))shuffled.reverse();
   const accept=(id,b)=>{
    if(!begin()||state.block.includes(id)||state.block.length>=item.words.length)return;
    const k=state.block.length;if(id!==k){b.dataset.wrong='1';b.setAttribute('aria-invalid','true');live.textContent='這一格不是這個字塊，再試別的。';setTimeout(()=>{if(b.isConnected){delete b.dataset.wrong;b.removeAttribute('aria-invalid');}},800);return;}
    state.block.push(id);live.textContent=state.block.length===item.words.length?'原句已排好，交卷後一起訂正。':'✓ 第 '+state.block.length+' 格正確';render();
   };
   function tile(id){
    const b=btn(item.words[id],()=>{if(suppress){suppress=false;return;}accept(id,b);},'bsc1240-tile');b.lang='ko';b.dataset.tile=String(id);b.disabled=state.block.includes(id);b.setAttribute('aria-label',item.words[id]+'，放入下一格');
    b.addEventListener('pointerdown',e=>{if(b.disabled||e.button!==0)return;drag={id,b,x:e.clientX,y:e.clientY,ptr:e.pointerId,ghost:null};b.setPointerCapture?.(e.pointerId);});
    b.addEventListener('pointermove',e=>{if(drag?.ptr!==e.pointerId)return;if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8){drag.ghost=$('div','bsc1240-ghost',item.words[id]);drag.ghost.lang='ko';b.closest('dialog')?.append(drag.ghost);}if(drag.ghost){drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';}});
    const finish=(e,ok)=>{if(drag?.ptr!==e.pointerId)return;const d=drag;drag=null;if(!d.ghost)return;d.ghost.remove();suppress=true;const target=document.elementFromPoint(e.clientX,e.clientY);if(ok&&target&&answer.contains(target))accept(id,b);setTimeout(()=>suppress=false,140);};
    b.addEventListener('pointerup',e=>finish(e,true));b.addEventListener('pointercancel',e=>finish(e,false));return b;
   }
   function render(){
    answer.replaceChildren();bank.replaceChildren();for(let i=0;i<item.words.length;i++){
     const slot=$('span','bsc1240-slot',state.block[i]===undefined?String(i+1):item.words[state.block[i]]);slot.dataset.slot=String(i);slot.setAttribute('aria-label','第 '+(i+1)+' 格');if(state.block[i]!==undefined){slot.dataset.filled='1';slot.lang='ko';}answer.append(slot);
    }for(const id of shuffled)bank.append(tile(id));
   }
   card.append($('b','','我的句子'),answer,$('b','','字塊'),bank,live,btn('重新排列',()=>{if(!guard())return;state.block=[];live.textContent='';render();},'bsc1240-btn alt'));render();section.append(card);
  }else if(t==='particle'){
   const card=$('section','bsc1240-card');card.dataset.contextType='particle';card.append($('h4','','② 助詞練習'),$('small','bsc1240-note',lessonOf(item)),$('p','bsc1240-prompt','選出符合原句詞尾的助詞。'));
   const line=$('p','bsc1240-ko');line.lang='ko';line.append(document.createTextNode(item.before||''),$('span','bsc1240-blank','＿＿'),document.createTextNode(item.after||''));card.append(line);
   const opts=$('div','bsc1240-opts');for(const [i,c] of item.choices.entries()){
    const b=btn(c,()=>{if(!begin())return;state.particle=i;for(const o of opts.children)o.setAttribute('aria-pressed',String(o===b));},'bsc1240-option');b.lang='ko';b.dataset.choice=String(i);b.setAttribute('aria-pressed',String(state.particle===i));opts.append(b);
   }card.append(opts);section.append(card);
  }else{
   const card=$('section','bsc1240-card');card.dataset.contextType='verb';card.append($('h4','','③ 動詞變化・自己寫'),$('small','bsc1240-note',lessonOf(item)),$('p','bsc1240-prompt','「'+item.base+'」（'+item.meaning+'）請寫出 '+item.tense));
   const line=$('p','bsc1240-ko');line.lang='ko';line.append(document.createTextNode(item.before||''),$('span','bsc1240-blank','＿＿'),document.createTextNode(item.after||''));card.append(line);
   const input=$('input','bsc1240-input');input.type='text';input.lang='ko';input.autocomplete='off';input.spellcheck=false;input.maxLength=100;input.placeholder='輸入韓文變化';input.setAttribute('aria-label','故事動詞默寫');input.value=state.verb;
   input.addEventListener('focus',begin);input.addEventListener('input',()=>{if(begin())state.verb=input.value;});card.append(input,$('p','bsc1240-note','交卷後才顯示正解。'));section.append(card);
  }
 }
 section.append($('p','bsc1240-note','本頁與原題一起交卷。這些活用題只作本次訂正、不覆寫原故事成績。'));
 return section;
}
function submitted(view){const s=view.contextPractice1240;if(s)s.submitted=true;}
function correction(view,guard=()=>true){
 const s=view.contextPractice1240;if(!s?.submitted||!guard())return null;
 const model=s.model,available=['block','particle','verb'].filter(k=>model[k]);if(!available.length)return null;
 const panel=$('section','bsc1240-shell bsc1240-correction');panel.append($('h3','','故事句型活用・訂正'),$('p','bsc1240-note','只顯示本次活用結果，不計入原故事分數，也不儲存額外紀錄。'));
 for(const k of available){
  const q=model[k],answer=k==='block'?s.block.map(i=>q.words[i]):k==='particle'?s.particle:s.verb;
  const filled=k==='block'?answer.length===q.words.length:k==='particle'?Number.isInteger(answer):Boolean(String(answer).trim());
  const correct=filled&&(k==='block'?M.checkBlock(q,answer):k==='particle'?M.checkParticle(q,answer):M.checkVerb(q,answer));
  const box=$('section','bsc1240-card');box.dataset.correct=filled?String(correct):'unanswered';box.append($('strong','',names[k]+'：'+(!filled?'未完成':correct?'✓ 正確':'需要再練習')));
  if(filled)box.append($('p','','你的答案：'+(k==='block'?answer.join(' '):k==='particle'?q.choices[answer]:answer)));
  const expected=k==='block'?q.words.join(' '):k==='particle'?q.choices[q.answer]:q.answer;
  box.append($('p','bsc1240-ko','原句：'+(q.sentence||expected)),$('p','','正解：'+expected),$('p','',explain(q)));panel.append(box);
 }
 return panel;
}
root.BanaStoryPractice1240=Object.freeze({mount,submitted,correction});
})(globalThis);
