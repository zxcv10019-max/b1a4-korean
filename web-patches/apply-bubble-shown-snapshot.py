from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text()
if 'BANA_BUBBLE_SHOWN_SNAPSHOT_V1' in s: raise SystemExit
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
rep("""    const recognition=only(row.recognition).sort();
    return {ids,passed,started,queue:started?only([...only(row.queue),...ids]).filter(w=>!passed.includes(w)):[],
      ...(recognition.length?{recognition}:{})};""","""    const recognition=only(row.recognition).sort();
    const shownAt=Number.isSafeInteger(row.shownAt)&&row.shownAt>0&&row.shownAt<=Date.now()+300000?row.shownAt:0;
    return {ids,passed,started,queue:started?only([...only(row.queue),...ids]).filter(w=>!passed.includes(w)):[],
      ...(recognition.length?{recognition}:{}),...(shownAt?{shownAt}:{})};""")
rep("""          recognition:[...bwpList(a.recognition),...bwpList(b.recognition)]});
      }else out[day]=[a,b].filter(Boolean).sort((x,y)=>y.passed.length-x.passed.length||Number(y.started)-Number(x.started)||x.ids.join('|').localeCompare(y.ids.join('|')))[0];""","""          recognition:[...bwpList(a.recognition),...bwpList(b.recognition)],
          shownAt:Math.min(a.shownAt||Infinity,b.shownAt||Infinity)});
      }else out[day]=[a,b].filter(Boolean).sort((x,y)=>y.passed.length-x.passed.length||
        bwpList(y.recognition).length-bwpList(x.recognition).length||Number(y.started)-Number(x.started)||
        Number(Boolean(y.shownAt))-Number(Boolean(x.shownAt))||
        (x.shownAt||0)-(y.shownAt||0)||x.ids.join('|').localeCompare(y.ids.join('|')))[0];""")
rep("""    const ids=saved?.ids||bwpDailyBubbleIds(data,day,item.ids);
    if(!saved?.started&&ids.length===bubbleSize){""","""    const ids=saved?.ids||[];
    if(saved&&!saved.started&&ids.length===bubbleSize){""")
rep("""    const saved=bubbleClean(data.bubbleDays?.[today]);
    const ids=saved?.ids||bwpDailyBubbleIds(data,today,core.ids);
    if(ids.length<bubbleSize){shell.append(els('p','','泡泡字表未載入，請重新開啟。'));return;}
    const row=saved||{ids,passed:[],started:false,queue:[]};""","""    // BANA_BUBBLE_SHOWN_SNAPSHOT_V1: keep the list the first time it is shown, not when the test starts.
    let saved=bubbleClean(data.bubbleDays?.[today]);
    if(!saved&&today!==date()){
      const note=els('section','bwp-result');
      note.dataset.bwpMissingBubble='1';
      note.append(els('h2','','找不到 '+today.slice(5).replace('-','/')+' 已保存的泡泡字表'),
        els('p','','不會用新單字代替舊字表。若原裝置有作答紀錄，登入同一帳號後等同步。'));
      shell.append(note);return;
    }
    const ids=saved?.ids||bwpDailyBubbleIds(data,today,core.ids);
    if(ids.length<bubbleSize){shell.append(els('p','','泡泡字表未載入，請重新開啟。'));return;}
    if(!saved){
      saved={ids,passed:[],started:false,queue:[],shownAt:Date.now()};
      data.bubbleDays={...data.bubbleDays,[today]:saved};
      save(data);bwpQueue(100);
    }
    const row=saved;""")
rep("""          const start=button((day===date(-1)?'補昨天':'補 '+day.slice(5).replace('-','/'))+'的泡泡默寫・剩 '+(bubbleSize-bubble)+' 字',""","""          const hasOriginal=Boolean(bubbleClean(load().bubbleDays?.[day]));
          const start=button(hasOriginal?((day===date(-1)?'補昨天':'補 '+day.slice(5).replace('-','/'))+'的泡泡默寫・剩 '+(bubbleSize-bubble)+' 字'):'查看 '+day.slice(5).replace('-','/')+' 的泡泡字表',""")
rep("""    const shownAt=Number.isSafeInteger(row.shownAt)&&row.shownAt>0&&row.shownAt<=Date.now()+300000?row.shownAt:0;
    return {ids,passed,started,queue:started?only([...only(row.queue),...ids]).filter(w=>!passed.includes(w)):[],
      ...(recognition.length?{recognition}:{}),...(shownAt?{shownAt}:{})};""","""    const stamp=x=>Number.isSafeInteger(x)&&x>0&&x<=Date.now()+300000?x:0;
    const shownAt=stamp(row.shownAt),restoredAt=stamp(row.restoredAt);
    return {ids,passed,started,queue:started?only([...only(row.queue),...ids]).filter(w=>!passed.includes(w)):[],
      ...(recognition.length?{recognition}:{}),...(shownAt?{shownAt}:{}),...(restoredAt?{restoredAt}:{})};""")
rep("""          shownAt:Math.min(a.shownAt||Infinity,b.shownAt||Infinity)});
      }else out[day]=[a,b].filter(Boolean).sort((x,y)=>y.passed.length-x.passed.length||""","""          shownAt:Math.min(a.shownAt||Infinity,b.shownAt||Infinity),
          restoredAt:Math.max(a.restoredAt||0,b.restoredAt||0)});
      }else out[day]=[a,b].filter(Boolean).sort((x,y)=>(y.restoredAt||0)-(x.restoredAt||0)||y.passed.length-x.passed.length||""")
rep("""    return bubblePick(day,[...core,...bwpOtherTopikKeys(day),...bwpAlreadyMastered(data,day)]);""","""    return bubblePick(day,[...core,...bwpOtherTopikKeys(day),...bwpAlreadyMastered(data,day),...bwpPriorBubble(data,day)]);""")
rep("""  function bwpDailyBubbleIds(data,day,core=[]){""","""  // BANA_BUBBLE_RESTORE_TEXT_V1
  function bwpPriorBubble(data,day){
    const previous=new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10);
    return bubbleClean(data.bubbleDays?.[previous])?.ids||[];
  }
  function bwpBubbleBackup(data,day,row){
    if(!row)return;
    const keep={...data.bubbleRecoveryBackups};
    if(!keep[day])keep[day]=row;
    data.bubbleRecoveryBackups=Object.fromEntries(Object.entries(keep).filter(([d])=>bwpValidDay(d)).sort().slice(-7));
  }
  function bwpBubbleOverlap(data,day,row){
    const excludes=[...bwpPriorBubble(data,day),...bwpOtherTopikKeys(day),...(data.days[day]?.ids||[])];
    const exclude=new Set(excludes.map(bwpDailyDistinctKey));
    const credits=new Set([...row.passed,...bwpList(row.recognition)]);
    return {excludes,replaceable:row.ids.filter(w=>exclude.has(bwpDailyDistinctKey(w))&&!credits.has(w))};
  }
  function bwpBubbleDedupToday(data){
    const day=date(),row=bubbleClean(data.bubbleDays?.[day]);
    if(!row)return 0;
    const {excludes,replaceable}=bwpBubbleOverlap(data,day,row);
    if(!replaceable.length)return 0;
    const keep=row.ids.filter(w=>!replaceable.includes(w));
    const replacements=bubblePick(day,[...excludes,...keep,...bwpAlreadyMastered(data,day)]).slice(0,replaceable.length);
    if(replacements.length!==replaceable.length)return 0;
    const ids=row.ids.map(w=>replaceable.includes(w)?replacements.shift():w);
    bwpBubbleBackup(data,day,row);
    data.bubbleDays[day]=bubbleClean({...row,ids,restoredAt:Date.now()});
    return replaceable.length;
  }
  function bwpRestoreBubblePanel(day){
    const panel=els('details','bwp-check-card');
    panel.dataset.bwpRestoreBubble='1';
    const title=els('summary','','還原 '+day.slice(5).replace('-','/')+' 的原字表');
    const label=els('label','','貼上原來的 10 個韓文（每行一個，包含詞組裡的空格）');
    const input=els('textarea');input.rows=5;input.setAttribute('aria-label','原本的十個泡泡單字');input.autocomplete='off';
    const status=els('p');status.setAttribute('role','status');
    const compare=els('ol');
    const apply=button('確認還原這 10 字',()=>{
      if(day!==bwpLessonDay()||day>=date())return;
      const ids=parse();if(!ids)return;
      const data=load(),old=bubbleClean(data.bubbleDays?.[day]);
      const previous=bubbleClean(data.bubbleDays?.[date()]);
      bwpBubbleBackup(data,day,old);
      data.bubbleDays={...data.bubbleDays,[day]:bubbleClean({...old,ids,
        passed:old?.passed||[],started:old?.started||false,queue:old?.queue||[],
        shownAt:old?.shownAt||Date.now(),restoredAt:Date.now()})};
      const changed=previous&&day===date(-1)?bwpBubbleDedupToday(data):0;
      bwpBubbleRestoreNotice={day,text:'已還原原本 10 字。'+(changed?' 今天只替換了 '+changed+' 個還沒通過的重複字。':'')};
      save(data);bubbleFeedback=null;draw(true);bwpQueue(100);
    },'bwp-primary');apply.disabled=true;
    function parse(){
      const ids=input.value.split(/[\\r\\n、,，;；]+/u).map(normalize).filter(Boolean);
      if(ids.length!==bubbleSize||new Set(ids).size!==bubbleSize)return null;
      if(ids.some(w=>!bubbleAllowed.has(w)))return null;
      return ids;
    }
    input.addEventListener('input',()=>{
      const ids=parse();apply.disabled=!ids;
      compare.replaceChildren(...(ids||[]).map(w=>els('li','',''+w+' ＝ '+byWord.get(w)[1])));
      status.textContent=ids?'請核對這 10 個字，再確認還原。':'需要原字表 10 個不重複的泡泡字。';
    });
    label.append(input);panel.append(title,label,status,compare,apply);return panel;
  }
  let bwpBubbleRestoreNotice=null;
  function bwpDailyBubbleIds(data,day,core=[]){""")
rep("""      note.append(els('h2','','找不到 '+today.slice(5).replace('-','/')+' 已保存的泡泡字表'),
        els('p','','不會用新單字代替舊字表。若原裝置有作答紀錄，登入同一帳號後等同步。'));""","""      note.append(els('h2','','找不到 '+today.slice(5).replace('-','/')+' 已保存的泡泡字表'),
        els('p','','不會用新單字代替舊字表。若保有當時的文字清單，可以還原。'),bwpRestoreBubblePanel(today));""")
rep("""    stage.append(els('h2','',bubbleTitle),els('p','','已背會 '+row.passed.length+'/10'),back);""","""    stage.append(els('h2','',bubbleTitle),els('p','','已背會 '+row.passed.length+'/10'),back);
    if(today!==date()){
      if(bwpBubbleRestoreNotice?.day===today)stage.append(els('p','',bwpBubbleRestoreNotice.text));
      stage.append(bwpRestoreBubblePanel(today));
    }else if(bwpBubbleOverlap(data,today,row).replaceable.length){
      stage.append(button('換掉尚未通過的重複字',()=>{
        const current=load();
        if(bwpLessonDay()!==date()||!bwpBubbleDedupToday(current))return;
        save(current);bubbleFeedback=null;draw(true);bwpQueue(100);
      },'bwp-review'));
    }""")
p.write_text(s)
