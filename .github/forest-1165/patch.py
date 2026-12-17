from pathlib import Path
import sys
for f in map(Path,sys.argv[1:]):
 s=f.read_text(encoding='utf-8')
 def rep(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a),str(f))
  s=s.replace(a,b,1)
 assert 'BANA_FOREST_DIRECT_TASKS_1164' in s
 rep('<meta name="bana-content-version" content="1164">','<meta name="bana-content-version" content="1165">')
 rep("""  originalBlocked:()=>Boolean(state.attempt),
  originalMount(config){
    if(state.attempt)return null;
    if(!el('tpMask'))open();
    const host=el('tpBody');
    if(!host||!window.BanaOriginalListeningView)return null;""","""  originalBlocked:()=>Boolean(state.attempt),
  originalMount(config){
    // Independent daily listening does not replace the original attempt or its deadline.
    if(!window.BanaOriginalListeningView)return null;
    if(!el('tpMask'))shell();
    const host=el('tpBody');
    if(!host)return null;
    clearInterval(timer);
    timer=null;""")
 rep("const olLeaseMillis=15*60*1000, olAssets='bana-original-listening/';","""const olLeaseMillis=15*60*1000, olAssets='bana-original-listening/';
// BANA_LISTENING_ENTRY_VISIBLE_1165: no silent return when opening from a role card.
let olEntryText='';
function olEntryStatus(message){
  olEntryText=message;
  for(const el of document.querySelectorAll('[data-bana-ol-entry]')){
    el.hidden=!message;
    el.textContent=message;
  }
}
function olEntryError(err){
  const code=String(err?.code||''), tag=String(err?.message||'');
  if(tag==='ol-other-device')return '今天的聽力在另一台裝置開著。先在那台退出聽力，再點這張卡。';
  if(tag==='ol-assignment-conflict')return '這一天有不同的聽力作答版本，沒有覆蓋任何一份。';
  if(tag==='ol-content-unavailable')return '找不到這一天可用的 5 題，原有作答保留。';
  if(tag==='ol-offline'||code.endsWith('unavailable'))return '目前連不上同步。請確認網路後再點聽力卡，原有作答保留。';
  if(tag==='ol-owner'||tag==='p1-auth'||tag==='p1-unready'||tag==='v2-primary-not-ready'||tag==='v2-owner-changed')
    return '還沒讀到目前帳號的同步資料。等同步完成後再點聽力卡，原有作答保留。';
  if(code.endsWith('permission-denied'))return '雲端沒有允許載入這組題。原有作答仍保留。';
  if(tag==='p1-limit'||err?.banaCode==='SHARD_CAP')return '同步資料達容量上限，這次沒有覆蓋任何作答。';
  return '聽力暫時開不了。再點一次可重試，原有作答保留。';
}""")
 rep("""  if(!ready()||!olDailyConfigured()||olMounting||olPlayer)return false;
  const bank=olEngine(),d=load(),slot=bank.plan(d.start,day),initial=olDayRow(d,day);
  if(!slot||!olNewDay(d,day)||day>now()||day<now()&&!initial)return false;""","""  if(olMounting)return false;
  if(olPlayer&&!topik.originalVisible())olClose();
  if(olPlayer){document.querySelector('#tpBody bana-original-listening')?.scrollIntoView({block:'start'});return true;}
  if(!ready()){olEntryStatus(olEntryError(Error('ol-owner')));return false;}
  if(!olDailyConfigured()){olEntryStatus('聽力題庫尚未載入，請重新開啟 App 後再試。');return false;}
  const bank=olEngine(),d=load(),slot=bank.plan(d.start,day),initial=olDayRow(d,day);
  if(!slot||!olNewDay(d,day)||day>now()||day<now()&&!initial){
    olEntryStatus('這一天沒有可開啟的站內聽力。原有紀錄保留。');return false;
  }
  olEntryStatus('正在開啟聽力…');
  const slow=setTimeout(()=>olEntryStatus('還在確認雲端的聽力進度，請稍等。'),8000);""")
 rep("""    session.observer.observe(document.body,{childList:true,subtree:true});
    return true;
  }catch(err){
    if(olPlayer?.id===id)olClose();
    else if(alive())void release();
    issue=err?.message==='ol-other-device'?'這組正在另一台裝置作答。先在那台退出，或稍後再繼續。':
      err?.message==='ol-offline'?'連線後才能繼續原創聽力；原有紀錄不變。':
      '原創聽力目前無法開啟，沒有覆寫原有進度。';
    render();return true;
  }finally{olMounting=false;}""","""    session.observer.observe(document.body,{childList:true,subtree:true});
    olEntryStatus('');
    return true;
  }catch(err){
    if(olPlayer?.id===id)olClose();
    else if(alive())void release();
    if(owner()===uid)olEntryStatus(olEntryError(err));
    return false;
  }finally{olMounting=false;clearTimeout(slow);}""")
 rep("""  if(task==='listen'){
    if(!olNewDay(load(),day)){issue='這天的站內聽力尚未載入。請重新開啟本頁，舊作答不變。';render();return;}
    if(topik.originalBlocked()){issue='先繼續手邊未交卷的 TOPIK 測驗，不會覆蓋原本的作答。';render();return;}
    if(!olEngine()?.plan(load().start,day)){issue='這天沒有排原創聽力。';render();return;}
    void olOpen(day);return;
  }""","""  if(task==='listen'){
    void olOpen(day);return;
  }""")
 rep("  day.append(trail,grid);scene.append(day);","""  const listenMsg=node('p',olEntryText);listenMsg.dataset.banaOlEntry='1';
  listenMsg.hidden=!olEntryText;listenMsg.setAttribute('role','status');
  day.append(trail,grid,listenMsg);scene.append(day);""")
 rep("if(p1Account!==owner())olClose();","if(p1Account!==owner()){olClose();olEntryStatus('');}")
 f.write_text(s,encoding='utf-8')
