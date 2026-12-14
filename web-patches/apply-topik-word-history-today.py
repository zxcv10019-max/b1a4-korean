from pathlib import Path
import sys
p = Path(sys.argv[1])
s = p.read_bytes().decode('utf-8')
tag = '// BANA_TOPIK_WORD_HISTORY_TODAY_V1'
if tag in s:
    sys.exit(0)
def replace(a,b):
    global s
    assert s.count(a) == 1, a
    s = s.replace(a,b,1)

anchor = 'function tpWhRender(){'
replace(anchor, tag+"""
// Today is visible in the read-only viewer, not added to the older-day archive.
// Use the real saved answers; do not create a daily deck just by opening history.
function tpWhTodayRecords(today){
 const api=window.BanaTopikTodaySync,rows=[];
 const add=row=>{
   if(!row||!(row.recognition.length||row.dictation.length||row.seen.length||row.missed.length))return;
   const i=rows.findIndex(other=>api.same(other,row));
   if(i<0)rows.push(row);else rows[i]=api.merge(today,rows[i],row);
 };
 try{
   const local=tpAutoRead(muse17Key).wordDays?.[today];
   if(local?.keys?.length){
     const pool=muse17WordPool(today);
     for(const [ko,zh] of (local.topikSyncRowsV1||[]))pool.set(ko,{ko,zh});
     add(api.fromLocal(today,local,pool));
   }
 }catch{}
 const uid=window.banaTopikWordHistoryCloud?.uid();
 if(uid&&tpAutoEligible(uid)&&!tpWhBlocked()(today)){
   const snapshot=tpAutoSeen;
   if(snapshot?.uid===uid&&snapshot.ready)try{add(api.current(snapshot.words,today));}catch{}
 }
 return rows;
}
let tpWhTodayTimer;
function tpWhUpdateVisibleToday(){
 if(!el('banaWordHistory')?.open)return;
 clearTimeout(tpWhTodayTimer);
 tpWhTodayTimer=setTimeout(tpWhBubble,90);
}
const tpWhTodaySet=Storage.prototype.setItem;
Storage.prototype.setItem=function(key,value){
 tpWhTodaySet.apply(this,arguments);
 if(this===localStorage&&(key===muse17Key||key===tpAutoResetKey||key===tpAutoWordHoldKey))tpWhUpdateVisibleToday();
};
window.addEventListener('storage',ev=>{if(ev.key===muse17Key)tpWhUpdateVisibleToday();});
window.addEventListener('bana-topik-cloud-snapshot',tpWhUpdateVisibleToday);
window.addEventListener('bana-topik-cloud-auth',tpWhUpdateVisibleToday);
"""+anchor)
replace(' let records=tpWhModel.join(today,local,cloud);',
        ' let records=[...tpWhTodayRecords(today),...tpWhModel.join(today,local,cloud)];')
replace('>查看近 14 天的 TOPIK 單字。這裡只回看，不改動今天的練習。</p>',
        '>查看今天與前 14 天的 TOPIK 單字。這裡只回看，不改動原本的作答。</p>')
p.write_bytes(s.encode('utf-8'))
