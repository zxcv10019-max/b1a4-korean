/* BANA daily original listening. Source inputs are immutable authored assets; never runs the official bank. */
'use strict';
(()=> {
  const modes=['practice','exam'], locale='ko-KR';
  const escape=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stable=/^[a-z0-9][a-z0-9-]{3,100}$/;
  const mediaPath=(value,kind)=>{
    const path=String(value??'');
    if (!/^[-/._a-zA-Z0-9]+$/.test(path)||path.includes('..')||path.startsWith('//')||path.startsWith('/'))return '';
    return new RegExp(kind==='audio'?'^.+\\.(mp3|ogg|wav)$':'^.+\\.(svg|png|webp)$','i').test(path)?path:'';
  };
  const isIndex=n=>Number.isInteger(n)&&n>=0&&n<4;
  function mount(host,config){
    const {questions,assets='',audioCredit='韓語錄音：AI 合成語音',weeklyMock,onDraft,onSubmit,onExit,beforePlay,guard,onSwitchToPractice}=config||{};
    const art=window.BanaOriginalListeningArt;
    if(!art||!(host instanceof HTMLElement)||!Array.isArray(questions)||questions.length!==5||
      !questions.every(q=>stable.test(q.id)&&q.audio?.verified===true&&mediaPath(q.audio?.src,'audio')&&q.options?.length===4&&
       isIndex(q.answerIndex)&&q.options.every(o=>q.type!=='images'||mediaPath(o.visual?.path||o.visual?.src,'image'))))throw Error('listening-assets-unverified');
    const ids=questions.map(q=>q.id);
    if(new Set(ids).size!==ids.length)throw Error('listening-items-repeat');
    if(typeof onSubmit!=='function')throw Error('listening-result-store-required');
    const wrapper=document.createElement('bana-original-listening');
    const shadow=wrapper.attachShadow({mode:'open'});
    const makeMedia=()=>{const a=document.createElement('audio');a.preload='metadata';return a;};
    let media=makeMedia();
    const warm=new Map();
    let at=0,busy=false,attempted=false,dead=false,didPlay=false,saving=false,done=null,serial=0,notice='',switchConfirm=false,pendingGrant=null;
    let mode=modes.includes(config.mode)?config.mode:'practice';
    const save=config.saved, same=save&&Array.isArray(save.questionIds)&&JSON.stringify(save.questionIds)===JSON.stringify(ids)&&modes.includes(save.mode);
    if(same)mode=save.mode;
    const answers=Object.fromEntries(ids.filter(id=>same&&isIndex(save.answers?.[id])).map(id=>[id,save.answers[id]]));
    const plays=Object.fromEntries(ids.map(id=>[id,same&&Number.isInteger(save.plays?.[id])?Math.max(0,Math.min(100,save.plays[id])):0]));
    const reserved=Object.fromEntries(ids.map(id=>[id,Boolean(same&&save.reserved?.[id])]));
    const claims=new Set();
    const heard=Object.fromEntries(ids.map(id=>[id,Boolean(same&&save.heard?.[id]===true&&plays[id]>0)]));
    if(same&&Number.isInteger(save.at)&&save.at>=0&&save.at<5)at=save.at;
    if(config.completed?.ok===true&&same&&ids.every(id=>heard[id]&&isIndex(answers[id])))done={...config.completed};
    let motion= !matchMedia('(prefers-reduced-motion: reduce)').matches;
    try{const st=localStorage.getItem('banaOriginalListeningMotionV1');if(st!==null)motion=st==='on';}catch{}
    shadow.innerHTML='<link rel="stylesheet" href="'+escape(assets+'player.css')+'"><main><header><div class=intro><small>BANA FOREST · TOPIK I</small><b>小狐狸的每日聽力</b></div><button class=motion data-act=motion>動畫：開</button></header><section class=sheet></section></main>';
    const root=shadow.querySelector('.sheet'), header=shadow.querySelector('header');
    header.insertAdjacentHTML('afterbegin',art.mascot);
    if(typeof onExit==='function')header.insertAdjacentHTML('beforeend','<button type="button" class="head-exit" data-act="exit" aria-label="返回今日清單">返回</button>');
    shadow.addEventListener('keydown',event=>{
      if(event.key!=='Tab'||typeof onExit!=='function'||!host.closest('#tpMask'))return;
      const controls=[...shadow.querySelectorAll('button,a,input,summary')].filter(n=>!n.disabled&&n.tabIndex>=0&&n.getClientRects().length);
      if(!controls.length)return;
      const first=controls[0],last=controls[controls.length-1];
      if((event.shiftKey&&shadow.activeElement===first)||(!event.shiftKey&&shadow.activeElement===last)){
        event.preventDefault();(event.shiftKey?last:first).focus();
      }
    });
    const fox=shadow.getElementById('mascot');
    fox.querySelector('.phones')?.remove();
    const putFace=state=>{fox.dataset.state=state;fox.querySelector('.feeling').textContent=state==='wrong'?'♡':'✦';};
    const noAnim=()=>{wrapper.dataset.motion=motion?'on':'off';const b=header.querySelector('[data-act=motion]');b.textContent=motion?'動畫：開':'動畫：關';b.setAttribute('aria-pressed',String(motion));};
    const proof=()=>({questionIds:[...ids],mode,at,answers:{...answers},plays:{...plays},heard:{...heard},reserved:{...reserved}});
    function owned(){
      const allowed=!dead&&(typeof guard!=='function'||guard()===true);
      if(!allowed){pendingGrant=null;claims.clear();}
      return allowed;
    }
    const noteDraft=()=>{if(!owned())return;try{Promise.resolve(onDraft?.(proof())).catch(()=>{});}catch{}};
    let stallWatch=null;
    function clearStall(){if(stallWatch!==null)clearInterval(stallWatch);stallWatch=null;}
    function cancelPracticePlayback(){
      if(mode!=='practice'||!busy||!owned())return;
      stop();notice='播放已停止，可以重播本題；已選的答案保留。';render();
    }
    const audioSrc=q=>assets+mediaPath(q.audio.src,'audio');
    function clearAudio(a){a.onplaying=a.onended=a.onerror=null;a.pause();a.removeAttribute('src');a.load();}
    function pruneWarm(keep=[]){for(const [id,a] of warm)if(!keep.includes(id)){clearAudio(a);warm.delete(id);}}
    function preparePractice(){
      const permitted=mode==='practice'&&!done&&owned();
      const current=questions[at], nextQuestion=questions[at+1];
      const targets=permitted?[current,...(nextQuestion&&isIndex(answers[current.id])?[nextQuestion]:[])]:[];
      pruneWarm(targets.map(q=>q.id));
      for(const q of targets){
        if(media.getAttribute('src')===audioSrc(q)||warm.has(q.id))continue;
        const a=makeMedia();a.preload='auto';warm.set(q.id,a);a.src=audioSrc(q);
      }
    }
    function stop(){clearStall();serial++;pendingGrant=null;claims.clear();clearAudio(media);busy=false;didPlay=false;attempted=false;putFace('idle');}
    function tree(q,i){return '<span class="tree '+(i===at&&!done?'current ':'')+(heard[q.id]&&isIndex(answers[q.id])?'answered':'')+'">'+art.tree+'</span>';}
    function options(q){
      return q.options.map((o,i)=>{
        const image=q.type==='images';
        const n='<span class=picNumber aria-hidden=true>'+art.blossom+(i+1)+'</span>';
        const input='<input type=radio name=choice value='+i+(answers[q.id]===i?' checked':'')+
          ' aria-label="'+escape(image?(o.visual?.altKo||o.ko):o.ko)+'">';
        return '<label class="'+(image?'pictureCard':'textSticker')+'">'+input+n+(image?
          '<img class=artwork alt="" src="'+escape(assets+mediaPath(o.visual?.path||o.visual?.src,'image'))+'"><span class=picAccent aria-hidden=true>✧</span>':
          '<span lang=ko>'+escape(o.ko)+'</span>')+art.paw+'</label>';
      }).join('');
    }
    function references(){return '<details><summary>官方歷屆題與原音（週模考用）</summary><p><a href="https://www.topik.go.kr/TWSTDY/TWSTDY0100.do" target="_blank" rel=noopener>前往 TOPIK 官方歷屆題</a></p>'+
      (weeklyMock?'<button type=button data-act=mock>回週模考</button>':'')+'</details>';}
    function resultMarkup(){
      const right=questions.reduce((n,q)=>n+Number(answers[q.id]===q.answerIndex),0), misses=5-right;
      const rows=questions.map((q,i)=>{
        const answer=q.options[q.answerIndex],picked=q.options[answers[q.id]],correct=answers[q.id]===q.answerIndex;
        const transcript=q.turns.map(t=>'<p lang=ko>'+escape(t.ko)+'</p><p>'+escape(t.zh)+'</p>').join('');
        return '<details class=result '+(i===0?'open':'')+' data-answer-result="'+(correct?'correct':'wrong')+'"><summary class="'+(correct?'right':'wrong')+'">第 '+(i+1)+' 題 · '+(correct?'答對':'答錯')+' · 播放 '+plays[q.id]+' 次</summary><p><b>正確答案：</b>'+escape(answer.ko)+' · '+escape(answer.zh)+'</p><p>你選了：'+escape(picked.ko)+' · '+escape(picked.zh)+'</p><p>'+escape(q.promptZh)+'</p>'+transcript+'<p class=noteBox><b>解題關鍵</b>｜'+escape(q.whyZh)+'</p></details>';
      }).join('');
      return '<div class=heading><strong>這回做完了！</strong><span class=tag>'+right+'/5 · '+right*20+'%</span></div>'+
        '<div class=dots aria-hidden=true>'+questions.map(tree).join('')+'</div><div class=celebrate><div id=pictureFoxSlot aria-hidden=true></div><div style="padding-left:66px"><b>今天做對 '+right+' 題</b><span>'+(misses?'本回錯 '+misses+' 題':'五題全對')+'</span></div><div class=petals aria-hidden=true>✿ ❋ ✦</div></div>'+
        '<p class=sub>'+escape(done?.retryDue?'錯題已排入明天重做。':done?.wrongSaved?'錯題已加入重做清單。':'')+'</p>'+rows+references()+
        '<div class=row><button type=button data-act=exit>回今日清單</button></div>';
    }
    function render(){
      if(dead)return;
      preparePractice();
      if(fox.parentElement!==header)header.prepend(fox);
      const q=questions[at], image=q.type==='images';
      root.dataset.stage=done?'results':'question';
      root.dataset.picture=String(image&&!done);
      if(done){root.innerHTML=resultMarkup();shadow.getElementById('pictureFoxSlot').append(fox);putFace('correct');return;}
      const modeLocked=ids.some(id=>plays[id]||reserved[id]||isIndex(answers[id]))||busy;
      const unavailable=mode==='exam'&&(plays[q.id]>0||reserved[q.id])&&!claims.has(q.id)&&!heard[q.id];
      const lock=mode==='exam'&&(heard[q.id]||unavailable),retrySame=mode==='exam'&&claims.has(q.id)&&!heard[q.id];
      const canAdvance=isIndex(answers[q.id])&&heard[q.id]&&!busy&&!saving;
      const label=busy?(didPlay?'播放中…':'準備音檔中…'):unavailable?'本題已開播':lock?'已播放':retrySame?'繼續本題':plays[q.id]?'重播本題':'播放本題';
      root.innerHTML='<div class=heading><strong>每日聽力 · 5 題</strong><span class=tag>第 '+(at+1)+' / 5 題</span></div><div class=switch>'+
        modes.map(m=>'<button type=button data-mode='+m+(m===mode?' class=on':'')+(modeLocked?' disabled':'')+' aria-pressed='+String(m===mode)+'>'+(m==='exam'?'正式模式':'練習模式')+'</button>').join('')+
        '</div><div class=dots aria-hidden=true>'+questions.map(tree).join('')+'</div><h2 class=prompt lang=ko><span id=pictureFoxSlot aria-hidden=true></span>'+escape(q.promptKo)+'</h2>'+
        '<div class=player><button type=button class=primary data-act=play'+(busy||lock?' disabled':'')+'>'+art.leaf+label+
        '</button><span><b>已播放 '+plays[q.id]+' 次</b><span class=sub>'+(mode==='exam'?'只播本題 · 本模式限一次':'只播本題 · 可重播')+'</span></span>'+(busy&&mode==='practice'?'<button type=button data-act=stop>停止播放</button>':'')+'</div>'+
        '<fieldset aria-label="本題選項"'+(image?' class=pictureGrid':'')+'>'+options(q)+'</fieldset><p class="hint stage-message" data-idle="'+String(!notice&&!unavailable)+'" role=status>'+escape(notice||(unavailable?'正式模式的這段播放在另一個畫面開始，不能重播。':'聽完並選好答案，就能繼續。'))+'</p>'+
        (unavailable&&typeof onSwitchToPractice==='function'?(switchConfirm?'<div class="result"><p>改用練習後，本回不再算正式模式。已選答案和已聽完的題目都會保留。</p><button type=button class=primary data-act=switch-confirm'+(saving?' disabled':'')+'>確認切換</button> <button type=button data-act=switch-cancel'+(saving?' disabled':'')+'>先不要</button></div>':'<button type=button data-act=switch>放棄正式模式・改用練習</button>'):'')+
        '<div class=row><button type=button data-act=previous'+(at===0||busy||saving?' disabled':'')+'>上一題</button><button type=button class=primary data-act=next'+(canAdvance?'':' disabled')+'>'+(saving?'儲存中…':at===4?'交卷批改':'下一題')+'</button></div>'+
        '<small class=audioHuman>'+escape(audioCredit)+'</small>'+references();
      shadow.getElementById('pictureFoxSlot').append(fox);
    }
    async function play(){
      const q=questions[at];
      if(busy||!owned()||mode==='exam'&&(heard[q.id]||(plays[q.id]>0||reserved[q.id])&&!claims.has(q.id)))return;
      const ticket=++serial,requestMode=mode,grantKey=requestMode+':'+q.id,resume=claims.has(q.id)&&requestMode==='exam',
        active=()=>ticket===serial&&owned()&&questions[at].id===q.id&&mode===requestMode;
      let counted=mode==='exam'&&plays[q.id]>0; didPlay=false;busy=true;notice='';putFace('listen');
      render();
      // WebView requires a direct gesture. A cloud reservation may outlive the first tap's activation.
      // A pending grant is scoped to this mount, owner, mode and item, and consumed only on real playing.
      try{
        if(beforePlay&&!resume&&pendingGrant!==grantKey){
          if(await beforePlay(q.id,requestMode,proof())!==true)throw Error('reservation');
          if(!active())return;
          pendingGrant=grantKey;
        }
      }
      catch{if(active()){busy=false;putFace('idle');notice='這題暫時無法開始播放，請確認登入和連線後再試。';render();}return;}
      if(!active())return;
      if(mode==='exam'&&!claims.has(q.id)){claims.add(q.id);reserved[q.id]=true;noteDraft();}
      const src=audioSrc(q);
      if(requestMode==='practice'){
        const prepared=warm.get(q.id);
        if(prepared){clearAudio(media);media=prepared;warm.delete(q.id);}
        if(media.getAttribute('src')!==src||media.error)media.src=src;
        else if(media.ended||media.currentTime>0)media.currentTime=0;
      }else if(!counted||!media.getAttribute('src'))media.src=src;
      media.onplaying=()=>{
        if(!active())return;
        if(pendingGrant===grantKey)pendingGrant=null;
        didPlay=true;attempted=true;
        if(!counted){plays[q.id]++;counted=true;noteDraft();}
        render();
      };
      media.onended=()=>{
        if(!active()||!didPlay)return;
        clearStall();heard[q.id]=true; putFace('idle');busy=false;attempted=false;noteDraft();render();
      };
      const fail=(error)=>{
        if(!active()||!busy)return;
        clearStall();busy=false;putFace('idle');
        notice=error?.name==='NotAllowedError'&&!didPlay?'已準備好，再點一下播放':'這一題暫時沒播完，請再試一次。沒有算作完成。';
        render();
      };
      media.onerror=fail;
      if(requestMode==='practice'){
        let position=media.currentTime,lastProgress=performance.now();
        stallWatch=setInterval(()=>{
          if(!active()||!busy){clearStall();return;}
          if(Math.abs(media.currentTime-position)>.02){position=media.currentTime;lastProgress=performance.now();return;}
          if(performance.now()-lastProgress<8000)return;
          stop();
          notice='音檔卡住了，可以重播這題；已選的答案保留。';
          render();
        },500);
      }
      // Cached grants and existing exam resumption must reach play() without another await.
      try{media.play().catch(fail);}catch(error){fail(error);}
      render();
    }
    async function next(){
      if(!owned()||busy||saving||done)return;
      if(!isIndex(answers[questions[at].id])||!heard[questions[at].id])return;
      if(at<4){stop();at++;notice='';noteDraft();render();return;}
      if(ids.some(id=>!heard[id]||!isIndex(answers[id])))return;
      saving=true;render();
      try{const result=await onSubmit(proof());if(!owned()||result?.ok!==true)throw Error('not-saved');done=result;}
      catch{notice='這回還沒儲存，答案仍保留，請再交卷一次。';}
      finally{saving=false;if(!dead)render();}
    }
    async function switchToPractice(){
      if(!owned()||!switchConfirm||saving||mode!=='exam'||typeof onSwitchToPractice!=='function')return;
      saving=true;render();
      try{
        const out=await onSwitchToPractice(proof());if(!owned()||out?.ok!==true)throw Error('not-switched');
        stop();mode='practice';switchConfirm=false;claims.clear();for(const id of ids)reserved[id]=false;
        notice='已切換成練習模式；同一回的答案都保留。';noteDraft();
      }catch{notice='切換未成功，原本的作答仍保留。';}
      finally{saving=false;if(!dead)render();}
    }
    shadow.addEventListener('click',event=>{
      const b=event.target.closest('button');if(!b||b.disabled||!owned())return;
      const a=b.dataset.act;
      if(a==='motion'){motion=!motion;try{localStorage.setItem('banaOriginalListeningMotionV1',motion?'on':'off');}catch{}noAnim();}
      if(a==='play')void play();
      if(a==='stop')cancelPracticePlayback();
      if(a==='switch'){switchConfirm=true;render();}
      if(a==='switch-cancel'){switchConfirm=false;render();}
      if(a==='switch-confirm')void switchToPractice();
      if(a==='previous'&&!busy&&!saving&&at>0){stop();at--;notice='';noteDraft();render();}
      if(a==='next')void next();
      if(a==='exit')onExit?.();
      if(a==='mock')weeklyMock?.();
      if(b.dataset.mode&&modes.includes(b.dataset.mode)&&!busy&&!ids.some(id=>plays[id]||reserved[id]||isIndex(answers[id]))){if(b.dataset.mode!==mode)stop();mode=b.dataset.mode;noteDraft();render();}
    });
    shadow.addEventListener('change',event=>{
      const input=event.target;if(!input.matches('input[name=choice]')||saving||done||!owned())return;
      const selected=Number(input.value);if(!isIndex(selected))return;
      answers[questions[at].id]=selected;noteDraft();preparePractice();
      const button=shadow.querySelector('[data-act=next]');button.disabled=!heard[questions[at].id]||busy;
      for(const b of shadow.querySelectorAll('[data-mode]'))b.disabled=true;
      if(heard[questions[at].id])shadow.querySelectorAll('.tree')[at]?.classList.add('answered','grown');
    });
    shadow.addEventListener('toggle',evt=>{const row=evt.target;if(done&&row.open&&row.dataset.answerResult)putFace(row.dataset.answerResult);},true);
    host.replaceChildren(wrapper);
    noAnim();render();
    return Object.freeze({destroy(){dead=true;stop();pruneWarm();wrapper.remove();},getDraft:proof});
  }
  window.BanaOriginalListeningView=Object.freeze({mount});
})();
