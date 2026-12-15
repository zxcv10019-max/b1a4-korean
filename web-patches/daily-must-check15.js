  // BANA_DAILY_MUST_CHECK15_V1
  const bwpShortSize=15,bwpCycleSize=45,bwpRetryAbove=5,bwpCycleStart='2026-12-13';
  let bwpCycleActiveDay='';
  function bwpCheckAnswers(ids,answers){
    const byId=new Map();
    for(const row of bwpList(answers)){
      if(!Array.isArray(row)||!ids.includes(row[0])||typeof row[1]!=='boolean'||
         !Number.isSafeInteger(row[2])||row[2]<1||row[2]>Date.now()+300000)continue;
      const prior=byId.get(row[0]);
      if(!prior||row[2]<prior[2]||row[2]===prior[2]&&!row[1])byId.set(row[0],row.slice(0,3));
    }
    return ids.filter(word=>byId.has(word)).map(word=>byId.get(word));
  }
  function bwpCheckRun(raw,source,size) {
    if(!bwpObj(raw)||!Number.isSafeInteger(raw.round)||raw.round<1)return null;
    const ids=bwpUnique(bwpList(raw.ids).filter(word=>source.includes(word)));
    if(ids.length!==size)return null;
    return {round:raw.round,ids,answers:bwpCheckAnswers(ids,raw.answers)};
  }
  function bwpCheckCycle(raw,day){
    if(!bwpObj(raw))return null;
    const days=bwpUnique(bwpList(raw.days).filter(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x))).sort();
    if(days.length!==3||days[0]<bwpCycleStart||day&&days[2]!==day)return null;
    const keys=new Set(),meanings=new Set(),rows=[];
    for(const row of bwpList(raw.rows).slice(0,90)){
      if(!Array.isArray(row)||!bwpWord(row[0])||typeof row[1]!=='string'||!row[1].trim()||
         keys.has(row[0])||meanings.has(row[1]))continue;
      keys.add(row[0]);meanings.add(row[1]);rows.push([row[0],row[1].slice(0,100)]);
    }
    if(rows.length<bwpCycleSize)return null;
    const run=bwpCheckRun(raw.run,[...keys],bwpCycleSize);
    return run?{days,rows,run}:null;
  }
  function bwpCheckMerge(a,b){
    if(!a||!b)return a||b;
    if(a.round!==b.round)return a.round>b.round?a:b;
    if(a.ids.join('|')!==b.ids.join('|'))return a.ids.join('|')<b.ids.join('|')?a:b;
    return {...a,answers:bwpCheckAnswers(a.ids,[...a.answers,...b.answers])};
  }
  function bwpCheckMergeCycle(a,b){
    if(!a||!b)return a||b;
    const signature=x=>JSON.stringify([x.days,x.rows]);
    if(signature(a)!==signature(b))return signature(a)<signature(b)?a:b;
    return {...a,run:bwpCheckMerge(a.run,b.run)};
  }
  function bwpCheckShuffle(list,key) {
    const items=[...list];
    let seed=2166136261;
    for(const ch of key)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
    if(!seed)seed=1;
    for(let i=items.length-1;i>0;i--){
      seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
      const j=(seed>>>0)%(i+1);
      [items[i],items[j]]=[items[j],items[i]];
    }
    return items;
  }
  function bwpCheckSample(keys,day,size,old,weak=[]){
    const round=(old?.round||0)+1;
    const key='daily-check/v1:'+day+':'+round+':'+keys.join('|');
    const weakSet=new Set(weak);
    const order=bwpCheckShuffle(keys,key);
    if(!old)order.sort((a,b)=>Number(weakSet.has(b))-Number(weakSet.has(a)));
    if(old&&order.length>size&&order.slice(0,size).every(w=>old.ids.includes(w))){
      [order[size-1],order[size]]=[order[size],order[size-1]];
    }
    const ids=bwpCheckShuffle(order.slice(0,size),key+':order');
    // If the pool has exactly the exam size, at least change the order.
    if(old&&ids.every((w,i)=>w===old.ids[i]))ids.push(ids.shift());
    return {round,ids,answers:[]};
  }
  const bwpCheckBad=run=>run?.answers.filter(x=>!x[1]).length||0;
  const bwpCheckFinished=run=>!!run&&run.answers.length===run.ids.length;
  const bwpCheckPassed=run=>bwpCheckFinished(run)&&bwpCheckBad(run)<=bwpRetryAbove;
  function bwpCyclePlan(data){
    const studied=Object.keys(data.days).filter(d=>bwpValidDay(d)&&d>=bwpCycleStart&&isComplete(data.days[d])&&data.days[d].ids.length===limit).sort();
    const endpoint=studied.findLast(d=>!!bwpCheckCycle(data.days[d].check45,d));
    const last=endpoint&&bwpCheckCycle(data.days[endpoint].check45,endpoint);
    if(last&&!bwpCheckPassed(last.run))return {day:endpoint,cycle:last,row:data.days[endpoint]};
    const next=studied.filter(d=>!endpoint||d>endpoint).slice(0,3);
    if(next.length<3)return last?{day:endpoint,cycle:last,row:data.days[endpoint],waiting:next.length}:{waiting:next.length};
    return {day:next[2],days:next,row:data.days[next[2]]};
  }
  function bwpCycleRows(data,days){
    const cached=poolFor(null),snap=new Map(),meanings=new Set(),weak=new Set();
    for(const day of days){
      const row=data.days[day];
      for(const ko of row.ids){
        const card=byWord.get(ko)||row.custom?.[ko]||cached.get(ko);
        if(!card)continue;
        if(!snap.has(ko)&&!meanings.has(card[1])){snap.set(ko,[ko,card[1]]);meanings.add(card[1]);}
        if(row.missed.includes(ko))weak.add(ko);
      }
    }
    return {rows:[...snap.values()],weak:[...weak]};
  }
  function bwpRequiredTasks(data=load()){
    const next=bwpCyclePlan(data),run=next.cycle?.run;
    const size=next.days?bwpCycleRows(data,next.days).rows.length:0;
    const cycle=(next.days&&size>=bwpCycleSize||run&&!bwpCheckPassed(run))
      ?{state:'due',label:bwpCheckFinished(run)?'必做・待重抽':run?'必做・'+run.answers.length+'/45':'必做・待測驗'}
      :run&&bwpCheckPassed(run)?{state:'complete',label:'已通過 ✓'}
        :{state:'waiting',label:next.days?'可考單字未滿 45 個':(next.waiting??0)+'/3 天'};
    const weekly=window.banaWeeklyDictation?.required('daily',dailyWeeklyRows)??{state:'waiting'};
    return {cycle,weekly,pending:cycle.state==='due'||weekly.state==='due'};
  }
  // The Android shell reads the same requirements as the study screen.
  window.banaDailyMustRequiredFocus=()=>{
    const state=bwpRequiredTasks();
    return Number(state.cycle.state==='due')+(state.weekly.state==='due'?2:0);
  };
  function bwpRequiredPanel(host){
    const {cycle,weekly}=bwpRequiredTasks();
    const panel=els('section','bwp-required');
    panel.setAttribute('aria-label','定期必做測驗');
    panel.append(els('h2','','定期必做測驗'));
    const first=button('三天 45 字抽考',()=>{bubbleView=false;bubbleFeedback=null;bwpCheckOpen('check45');},'bwp-review');
    first.dataset.bwpCheckCycle='true';
    const second=dailyWeeklyButton(host);
    for(const [key,control,state,label] of [
      ['cycle',first,cycle.state,cycle.label],
      ['weekly',second,weekly.state,window.banaWeeklyDictation?.requiredLabel(weekly)||'尚未開考']
    ]){
      const row=els('div','bwp-required-row');row.dataset.bwpRequired=key;row.dataset.state=state;
      const status=els('small','',label);status.id='bwp-required-'+key;
      control.setAttribute('aria-describedby',status.id);row.append(control,status);panel.append(row);
    }
    return panel;
  }
  function bwpRefreshRequired(){
    summary();
    const host=bwpHost(),panel=host?.querySelector('.bwp-required'),label=host?.querySelector('.bwp-head .bwp-tag');
    if(panel)panel.replaceWith(bwpRequiredPanel(host));
    if(label)label.replaceWith(progress(model()[1]?.passed.length||0));
  }
  window.addEventListener('bana-weekly-dictation-updated',bwpRefreshRequired);
  window.addEventListener('bana-topik-cloud-auth',bwpRefreshRequired);
  function bwpCheckContext(data){
    if(view==='check45'){
      const stored=bwpCycleActiveDay&&bwpCheckCycle(data.days[bwpCycleActiveDay]?.check45,bwpCycleActiveDay);
      const plan=stored?{day:bwpCycleActiveDay,cycle:stored,row:data.days[bwpCycleActiveDay],
        waiting:bwpCyclePlan(data).waiting}:bwpCyclePlan(data);
      const run=plan.cycle?.run;
      const pool=plan.cycle?.rows??(plan.days?bwpCycleRows(data,plan.days).rows:[]);
      return {...plan,run,pool,size:bwpCycleSize,kind:view};
    }
    const day=date(),row=data.days[day];
    const ready=isComplete(row)&&row.ids.length===limit;
    return {day,row,run:ready?bwpCheckRun(row.check15,row.ids,bwpShortSize):null,
      pool:ready?row.ids.map(ko=>[ko,details(row,ko)[1]]):[],size:bwpShortSize,kind:'check15'};
  }
  function bwpCheckOpen(kind){
    restore();feedback=null;bwpCycleActiveDay='';view=kind;draw(true);
  }
  function bwpCheckBegin(expected){
    const [data]=model(),now=bwpCheckContext(data);
    if(expected.kind!==now.kind||expected.day!==now.day||
       expected.run?.round!==now.run?.round||now.pool.length<now.size||!now.row||
       now.run&&(!bwpCheckFinished(now.run)||bwpCheckPassed(now.run))){draw(true);return;}
    const weak=now.kind==='check45'&&!now.run?bwpCycleRows(data,now.days).weak:[];
    const run=bwpCheckSample(now.pool.map(x=>x[0]),now.day,now.size,now.run,weak);
    if(now.kind==='check45'){bwpCycleActiveDay=now.day;now.row.check45={days:now.days||now.cycle.days,rows:now.pool,run};}
    else now.row.check15=run;
    save(data);draw(true);
  }
  function bwpCheckDraw(data,shell){
    const context=bwpCheckContext(data),{run,pool,size,kind}=context;
    const stage=els('section','bwp-result bwp-check-card');
    const name=kind==='check15'?'今日 15 字抽考':'三天 45 字抽考';
    stage.dataset.bwpCheckCard=kind;
    stage.setAttribute('aria-label',name);
    stage.append(art(),els('h2','',name));
    const meanings=new Map(pool);
    const close=button('返回今日單字',()=>{currentView();draw(true);bwpQueue(100);},'bwp-review');
    if(!run){
      if(context.days)stage.append(els('p','',context.days.map(d=>d.slice(5).replace('-','/')).join('、')+'：以這三天背過的字出題。'));
      if(pool.length>=size)stage.append(button('開始抽考 '+size+' 字',()=>bwpCheckBegin(context),'bwp-primary'));
      else stage.append(els('p','',context.waiting!=null?'已累積 '+context.waiting+'/3 個完成日，滿 3 天開考。':'這三天有 '+pool.length+' 個可考的不同單字，未滿 '+size+' 個。'));
    }else if(bwpCheckFinished(run)){
      const misses=run.ids.filter(ko=>run.answers.some(x=>x[0]===ko&&!x[1]));
      const status=els('p','bwp-check-score','答對 '+(size-misses.length)+' / '+size+' 字');
      status.setAttribute('role','status');
      stage.append(status);
      if(misses.length>bwpRetryAbove){
        stage.append(els('p','', '錯 '+misses.length+' 字，超過 5 題。重抽會出一整回，不只考錯的字。'),
          button('隨機重抽 '+size+' 字',()=>bwpCheckBegin(context),'bwp-primary'));
      }
      if(misses.length){
        stage.append(els('p','','這些字再看一下：'));
        const list=els('ul','bwp-list');
        const live=els('span','bwp-audio-status');live.setAttribute('role','status');
        for(const word of misses){
          const li=els('li','bwp-word bwp-word-line');
          const ko=els('strong','',word);ko.lang='ko';
          const play=button('♡',e=>sound(word,e.currentTarget,live),'bwp-heart');
          play.setAttribute('aria-label','播放 '+word);
          li.append(ko,play,els('span','bwp-meaning',meanings.get(word)));
          list.append(li);
        }
        stage.append(list,live);
      }else stage.append(els('p','','全部寫對了！給你一枚小狐狸印章。'));
      if(context.waiting!=null)stage.append(els('p','bwp-hint','下一回：已累積 '+context.waiting+'/3 天。'));
    }else{
      const current=run.ids.find(ko=>!run.answers.some(x=>x[0]===ko));
      const step=els('p','bwp-check-step','第 '+(run.answers.length+1)+' / '+size+' 題・看中文寫韓文');
      step.setAttribute('aria-live','polite');
      const form=els('form','bwp-quiz bwp-check-quiz');
      const prompt=els('label','bwp-prompt',meanings.get(current)||'中文資料尚未同步');
      prompt.htmlFor='bwpCheckAnswer';
      const input=els('input');
      Object.assign(input,{type:'text',id:'bwpCheckAnswer',autocomplete:'off',autocapitalize:'off',
        spellcheck:false,maxLength:120,placeholder:'輸入這張卡的韓文'});
      const submit=els('button','bwp-primary',run.answers.length+1===size?'交卷':'下一題 ›');
      submit.type='submit';
      const skip=button('想不起來',()=>bwpCheckAnswer(context,current,''),'bwp-skip');
      const hint=els('p','bwp-hint',size+' 字都答完再看分數與錯字。');
      hint.setAttribute('aria-live','polite');
      form.append(prompt,input,submit,skip,hint);
      window.banaDictationKeyboard.bind(form);
      form.addEventListener('submit',e=>{
        e.preventDefault();
        if(input.value.trim())bwpCheckAnswer(context,current,input.value);
        else{hint.textContent='先輸入答案，或按「想不起來」。';input.focus();}
      });
      stage.append(step,form);
    }
    stage.append(close);shell.append(stage);
  }
  function bwpCheckAnswer(shown,word,response){
    const [data]=model(),context=bwpCheckContext(data),{run}=context;
    if(!run||shown.day!==context.day||shown.kind!==context.kind||shown.run.round!==run.round||
       run.ids.join('|')!==shown.run.ids.join('|')||
       run.ids.find(ko=>!run.answers.some(x=>x[0]===ko))!==word){draw(true);return;}
    const correct=normalize(response)===word;
    run.answers=bwpCheckAnswers(run.ids,[...run.answers,[word,correct,Date.now()]]);
    if(context.kind==='check45')context.row.check45={...context.cycle,run};
    else {
      context.row.check15=run;
      if(!correct&&!context.row.missed.includes(word))context.row.missed.push(word);
    }
    save(data);draw(true);
  }
