
  const bubbleWords='바쁘다 기다리다 답장 소식 보고 싶다 응원하다 고마워요 반갑다 피곤하다 쉬다 오랜만 괜찮다 다행이다 귀엽다 장난 웃기다 농담 진심 궁금하다 근황 퇴근하다 출근하다 늦다 방금 아까 벌써 가끔 갑자기 나중에 다시 연락하다 걱정하다 설레다 기대하다 아쉽다 든든하다 행복하다 기분 서로 덕분 칭찬 기념 가사 목소리 무대 공연 영상 올리다 공개하다 알림 혹시 그냥 드디어 푹 주말'.split(' ').reduce((a,w,i,all)=>{if(w==='보고')a.push('보고 싶다');else if(i===0||all[i-1]!=='보고')a.push(w);return a;},[]).filter(w=>byWord.has(w));
  const bubbleSize=10;
  const dailyBubblePassed=()=>bubbleClean(load().bubbleDays?.[date()])?.passed.length||0;
  let bubbleView=false,bubbleFeedback=null,bubbleDate='';
  function bubbleClean(row){
    if(!row||!Array.isArray(row.ids))return null;
    const ids=[...new Set(row.ids.filter(w=>bubbleWords.includes(w)))];
    if(ids.length!==bubbleSize)return null;
    const only=a=>[...new Set((Array.isArray(a)?a:[]).filter(w=>ids.includes(w)))];
    const passed=only(row.passed),started=row.started===true||passed.length>0;
    return {ids,passed,started,queue:started?only([...only(row.queue),...ids]).filter(w=>!passed.includes(w)):[]};
  }
  function bubblePick(day,exclude=[]){
    const offset=((Math.floor(Date.parse(day+'T00:00:00Z')/86400000)*bubbleSize)%bubbleWords.length+bubbleWords.length)%bubbleWords.length;
    return [...bubbleWords.slice(offset),...bubbleWords.slice(0,offset)].filter(w=>!exclude.includes(w)).slice(0,bubbleSize);
  }
  function bubbleMerge(left,right){
    const out={};
    for(const day of [...new Set([...Object.keys(left||{}),...Object.keys(right||{})])].sort().filter(bwpValidDay)){
      const a=bubbleClean(left?.[day]),b=bubbleClean(right?.[day]);
      if(!a&&!b)continue;
      if(a&&b&&a.ids.join('|')===b.ids.join('|')){
        const best=a.passed.length>b.passed.length?a:b;
        out[day]=bubbleClean({...best,passed:[...a.passed,...b.passed],started:a.started||b.started});
      }else out[day]=[a,b].filter(Boolean).sort((x,y)=>y.passed.length-x.passed.length||Number(y.started)-Number(x.started)||x.ids.join('|').localeCompare(y.ids.join('|')))[0];
    }
    return out;
  }
  function bubbleRender(shell){
    const today=date(),[data,core]=model();
    if(bubbleDate!==today){bubbleDate=today;bubbleFeedback=null;}
    const saved=bubbleClean(data.bubbleDays?.[today]);
    const ids=saved?.ids||bubblePick(today,core.ids);
    if(ids.length<bubbleSize){shell.append(els('p','','泡泡字表未載入，請重新開啟。'));return;}
    const row=saved||{ids,passed:[],started:false,queue:[]};
    const stage=els('section','bwp-result bwp-check-card');
    stage.dataset.bwpBubble='true';
    const put=next=>{
      const current=load();
      if(date()!==today)return;
      current.bubbleDays={...current.bubbleDays,[today]:next};
      save(current);
    };
    const back=button('返回每日必背 30 字',()=>{bubbleView=false;bubbleFeedback=null;currentView();draw(true);bwpQueue(100);},'bwp-review');
    stage.append(els('h2','','泡泡用語・10 字'),els('p','','已背會 '+row.passed.length+'/10'),back);
    if(bubbleFeedback){
      const [word,ok]=bubbleFeedback;
      stage.append(els('p','',ok?'答對了！':'這個字等一下再考'),els('strong','',word),els('p','',byWord.get(word)[1]),
        button('繼續 ›',()=>{bubbleFeedback=null;draw(true);},'bwp-primary'));
    }else if(!row.started||row.passed.length===bubbleSize){
      const list=els('ol','bwp-list'),status=els('span','bwp-audio-status');
      status.setAttribute('role','status');
      for(const [word,zh,kr,translation] of ids.map(w=>byWord.get(w))){
        const item=els('li','bwp-word'),line=els('div','bwp-word-line');
        const heart=button('♡',e=>sound(word,e.currentTarget,status),'bwp-heart');
        heart.setAttribute('aria-label','播放 '+word);
        line.append(els('strong','',word),heart,els('span','bwp-meaning',zh));
        item.append(line,els('p','bwp-example',kr),els('p','bwp-example bwp-translation',translation));
        list.append(item);
      }
      stage.append(list,status);
      if(!row.started)stage.append(button('開始泡泡默寫',()=>{put({...row,started:true,queue:shuffled(ids)});draw(true);},'bwp-primary'));
    }else{
      const word=row.queue[0];
      const form=els('form','bwp-quiz bwp-check-quiz');
      const label=els('label','bwp-prompt',byWord.get(word)[1]);
      label.htmlFor='bwpBubbleAnswer';
      const input=els('input','bwp-input');input.id='bwpBubbleAnswer';input.autocomplete='off';input.lang='ko';input.required=true;
      let composing=false;
      input.addEventListener('compositionstart',()=>{composing=true;});
      input.addEventListener('compositionend',()=>{composing=false;});
      input.addEventListener('keydown',event=>{if(event.key==='Enter'&&(composing||event.isComposing||event.repeat||event.keyCode===229))event.preventDefault();});
      const submit=els('button','bwp-primary','送出答案');submit.type='submit';
      form.append(label,input,submit);
      form.addEventListener('submit',event=>{
        event.preventDefault();
        if(composing||!input.value.trim()||date()!==today)return;
        const latest=bubbleClean(load().bubbleDays?.[today]);
        if(latest?.queue[0]!==word){draw(true);return;}
        const ok=normalize(input.value)===word;
        const queue=latest.queue.slice(1);
        if(!ok)queue.push(word);
        put({...latest,queue,passed:ok?[...latest.passed,word]:latest.passed});
        bubbleFeedback=[word,ok];draw(true);
      });
      stage.append(form);
    }
    shell.append(stage);
  }
