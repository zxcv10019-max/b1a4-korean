from pathlib import Path
import sys
for p in map(Path,sys.argv[1:]):
 s=p.read_text()
 def once(old,new):
  global s
  assert s.count(old)==1,(p,old[:130],s.count(old))
  s=s.replace(old,new,1)
 # The five sets are public Korean/Chinese vocabulary scenes already present in
 # the authored story catalogue. This restores a dated reading only, not a
 # vocabulary assignment or answer. No user identifier or score is embedded.
 anchor='async function historicalRead1241(id,source,d){'
 helper=r"""// BANA_HISTORICAL_CONFIRMED_BACKUP_1245 — exact owner-confirmed 30-word source, read-only supplement.
const historicalBackupDay1245=Date.UTC(2026,11,25)/86400000;
const historicalBackupPairs1245=[{"ko":"베개","zh":"枕頭"},{"ko":"담요","zh":"毯子"},{"ko":"쓰레기통","zh":"垃圾桶"},{"ko":"쓰레기봉투","zh":"垃圾袋"},{"ko":"상자","zh":"箱子"},{"ko":"봉투","zh":"信封；袋子"},{"ko":"비닐봉지","zh":"塑膠袋"},{"ko":"바구니","zh":"籃子"},{"ko":"테이프","zh":"膠帶"},{"ko":"풀","zh":"膠水；草"},{"ko":"건전지","zh":"乾電池"},{"ko":"전선","zh":"電線"},{"ko":"콘센트","zh":"插座"},{"ko":"스위치","zh":"開關"},{"ko":"성냥","zh":"火柴"},{"ko":"라이터","zh":"打火機"},{"ko":"양초","zh":"蠟燭"},{"ko":"바지","zh":"褲子"},{"ko":"원피스","zh":"洋裝"},{"ko":"셔츠","zh":"襯衫"},{"ko":"티셔츠","zh":"T恤"},{"ko":"블라우스","zh":"女用襯衫"},{"ko":"코트","zh":"大衣"},{"ko":"재킷","zh":"夾克"},{"ko":"점퍼","zh":"外套"},{"ko":"양복","zh":"西裝"},{"ko":"한복","zh":"韓服"},{"ko":"속옷","zh":"內衣褲"},{"ko":"잠옷","zh":"睡衣"},{"ko":"운동복","zh":"運動服"}];
function historicalBackup1245(id,source,d,records,archiveVerified){
 if(source!=='daily'||d!==historicalBackupDay1245||id==='device'||!archiveVerified||!historicalOwner1241(id)||!historicalDate1241(d))return null;
 const found=(Array.isArray(records)?records:[]).filter(r=>r?.day===d&&r.source===source&&r.scope==='daily');
 // Never guess through a real conflict, differing nonempty word list, or invalid receipt.
 for(const r of found){
  if(r.error&&!/(?:RECEIPT_MISSING|RECEIPT_UNAVAILABLE|ACCOUNT_PENDING)$/.test(r.error))return null;
  if(Array.isArray(r.rows)&&r.rows.length){
   const rows=historicalClean1241(r.rows);
   if(rows.length!==historicalBackupPairs1245.length||rows.some((w,i)=>w.ko!==historicalBackupPairs1245[i].ko||w.zh&&w.zh!=='中文資料尚未同步'&&historicalKey1241(w,'daily')!==historicalKey1241(historicalBackupPairs1245[i],'daily')))return null;
   if(rows.every(validAssigned))return null; // Original complete source wins.
  }
 }
 return {day:d,scope:'daily',source:'daily',rows:structuredClone(historicalBackupPairs1245)};
}
"""
 once(anchor,helper+anchor)
 once(" const records=[],warnings=[];const withTimeout=", " const records=[],warnings=[];let archiveVerified1245=false;const withTimeout=")
 once("  if(Array.isArray(rows))records.push(...rows);\n }catch{warnings.push('STORY_HISTORICAL_ARCHIVE_READ');}", "  if(Array.isArray(rows)){records.push(...rows);archiveVerified1245=true;}\n }catch{warnings.push('STORY_HISTORICAL_ARCHIVE_READ');}")
 once(" return {...historicalResolve1241(records,source,d),warnings};"," const recovered1245=historicalBackup1245(id,source,d,records,archiveVerified1245);\n if(recovered1245)records.push(recovered1245);\n return {...historicalResolve1241(records,source,d),warnings,userBackup1245:!!recovered1245};")
 once("  b.dataset.banaHistoricalMakeupDate=String(d);b.dataset.banaHistoricalMakeupSource=source;","  b.dataset.banaHistoricalMakeupDate=String(d);b.dataset.banaHistoricalMakeupSource=source;\n  if(data.userBackup1245)b.append(tag('p','依已確認的 12/25 原字表 30 字補故事；只補讀，不重派、不算新字。','bws-muted'));")
 once(" records=[...(Array.isArray(records)?records:[]),...archived];\n if(!sameAccount()){getDialog().close();return;}"," records=[...(Array.isArray(records)?records:[]),...archived];\n if(!sameAccount()){getDialog().close();return;}\n const backup1245=id!=='device'&&typeof historicalBackup1245==='function'&&!!archive?.active(id)&&!archiveFailed?historicalBackup1245(id,source,d,records,true):null;\n if(backup1245){records=records.filter(r=>!(r?.day===d&&r.source===source&&r.scope==='daily'&&(!Array.isArray(r.rows)||!r.rows.length||r.rows.some(w=>!w?.zh||w.zh==='中文資料尚未同步'))));records.push(backup1245);}")
 once(" if(archived.length)b.append(tag('p','雲端歷史字表已讀回。','bws-muted'));"," if(archived.length)b.append(tag('p','雲端歷史字表已讀回。','bws-muted'));\n if(backup1245)b.append(tag('p','依已確認的原字表顯示，僅補故事，不重派或修改原進度。','bws-muted'));")
 once(" const canResume=any&&!conflict&&!sourceFailed&&!archiveFailed", " const canResume=any&&!backup1245&&!conflict&&!sourceFailed&&!archiveFailed")
 p.write_text(s)
