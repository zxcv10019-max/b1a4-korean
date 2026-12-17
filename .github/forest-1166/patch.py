from pathlib import Path
import sys
for f in map(Path,sys.argv[1:]):
 s=f.read_text(encoding='utf-8')
 def rep(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a),str(f))
  s=s.replace(a,b,1)
 assert 'BANA_LISTENING_ENTRY_VISIBLE_1165' in s
 rep('<meta name="bana-content-version" content="1165">','<meta name="bana-content-version" content="1166">')
 rep("""let olEntryText='';
function olEntryStatus(message){
  olEntryText=message;
  for(const el of document.querySelectorAll('[data-bana-ol-entry]')){
    el.hidden=!message;
    el.textContent=message;
  }
}""","""// BANA_LISTENING_HANDOFF_1166: user-authorized handoff of exactly the observed slot/lease.
let olEntryText='',olEntryHandoff=null;
function olPaintEntry(el){
  const handoff=olEntryHandoff;
  el.hidden=!olEntryText;
  el.replaceChildren(node('span',olEntryText));
  if(!handoff||handoff.uid!==owner()||handoff.day!==now())return;
  const take=btn('在這台繼續','listening-handoff',()=>{
    if(olEntryHandoff!==handoff||owner()!==handoff.uid||now()!==handoff.day||!ready())return;
    void olOpen(handoff.day,handoff);
  });
  el.append(document.createTextNode(' '),take);
}
function olEntryStatus(message,handoff=null){
  olEntryText=message;olEntryHandoff=handoff;
  for(const el of document.querySelectorAll('[data-bana-ol-entry]'))olPaintEntry(el);
}""")
 rep("""  if(tag==='ol-other-device')return '今天的聽力在另一台裝置開著。先在那台退出聽力，再點這張卡。';""","""  if(tag==='ol-other-device')return '剛才的聽力連線還在。可改在這台接續已同步的作答，舊畫面將不能再送出。';""")
 rep('async function olOpen(day){','async function olOpen(day,handoff=null){')
 rep("""    if(r?.[3]&&r[3][1]>=t&&r[3][0]!==id)throw Error('ol-other-device');""","""    if(r?.[3]&&r[3][1]>=t&&r[3][0]!==id){
      // A button can transfer only the particular connection it observed.
      // If the previous player saved an answer, the transaction uses that newer row.
      if(!handoff||handoff.day!==day||handoff.uid!==uid||handoff.token!==r[3][0])
        throw Object.assign(Error('ol-other-device'),{olLease:r[3][0]});
    }""")
 rep("""    if(owner()===uid)olEntryStatus(olEntryError(err));""","""    if(owner()===uid){
      const transfer=day===now()&&err?.message==='ol-other-device'&&
        typeof err?.olLease==='string'&&/^[a-f0-9]{32}$/.test(err.olLease)?{uid,day,token:err.olLease}:null;
      olEntryStatus(olEntryError(err),transfer);
    }""")
 rep("""  const listenMsg=node('p',olEntryText);listenMsg.dataset.banaOlEntry='1';
  listenMsg.hidden=!olEntryText;listenMsg.setAttribute('role','status');""","""  const listenMsg=node('div');listenMsg.dataset.banaOlEntry='1';
  listenMsg.setAttribute('role','status');olPaintEntry(listenMsg);""")
 f.write_text(s,encoding='utf-8')
