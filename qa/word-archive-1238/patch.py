from pathlib import Path
import sys
here=Path(__file__).parent
def patch(s):
 def rep(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:120],s.count(a))
  s=s.replace(a,b)
 model=(here/'model.js').read_text()
 transport=(here/'transport.js').read_text()
 daily=(here/'daily.js').read_text()
 topik=(here/'topik.js').read_text()
 runtime=(here/'runtime.js').read_text()
 rep("Object.defineProperty(window,'banaStoryLibraryAccount'",transport+"\nObject.defineProperty(window,'banaStoryLibraryAccount'")
 rep("   observeFox(uid,primary);\n   window.dispatchEvent", "   observeFox(uid,primary);\n   void window.BanaWordArchiveRuntime1238?.capture(uid,primary.data());\n   window.dispatchEvent")
 rep("    async storyAssignedDays(){\n      const selectedDay",daily+"    async storyAssignedDays(){\n      const selectedDay")
 rep("  storyAssignedDays(){\n    const out=[],cutoff=muse17Day()",topik+"  storyAssignedDays(){\n    const out=[],cutoff=muse17Day()")
 rep("      bwpSynced=!!incoming&&fullySaved&&!packet.bwp60WrongPending;", "      bwpSynced=!!incoming&&fullySaved&&!packet.bwp60WrongPending;\n      window.dispatchEvent(new Event('bana-word-archive-source-1238'));")
 rep("    tpWhPaint('近 14 天的單字紀錄已同步。');", "    tpWhPaint('近 14 天練習進度已同步；歷史字表另行封存。');\n    window.dispatchEvent(new Event('bana-word-archive-source-1238'));")
 # Acknowledged current rows can change even without rollover; queue on a server-verified pull.
 rep("    tpWordsVerified=fresh;", "    tpWordsVerified=fresh;\n    window.dispatchEvent(new Event('bana-word-archive-source-1238'));")
 rep(" let records=[];\n try{\n  if(root.Bana2027Season?.current?.(d)){",
 """ let records=[],archived=[],archiveFailed=false,sourceFailed=false;
 const archive=root.banaWordArchiveAccount1238;
 if(id!=='device'&&archive?.active(id))try{
  let timer;try{archived=await Promise.race([archive.readDay(id,d,source),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('WORD_ARCHIVE_TIMEOUT')),10000);})]);}finally{clearTimeout(timer);}
 }catch{archiveFailed=true;}
 if(!valid()||!sameAccount())return;
 try{
  if(root.Bana2027Season?.current?.(d)){""")
 rep(" }catch{if(valid())b.replaceChildren(tag('p','這一天的原單字暫時無法讀回；不會跳到今天或重新派字。'));return;}\n if(!valid())return;",
 """ }catch{sourceFailed=true;}
 if(!valid())return;
 records=[...(Array.isArray(records)?records:[]),...archived];""")
 rep(" if(!any)b.append(tag('p',conflict?",
 """ if(archived.length)b.append(tag('p','雲端歷史字表已讀回。','bws-muted'));
 if(sourceFailed||archiveFailed)b.append(tag('p','部分來源尚未讀回，原紀錄保留。','bws-muted'));
 if(!any)b.append(tag('p',conflict?""")
 rep(" const canResume=any&&!conflict&&d<today()", " const canResume=any&&!conflict&&!sourceFailed&&!archiveFailed&&d<today()")
 # Existing 1237 return modal uses confirmed cloud date only. Do not start
 # practice from archived rows if no current local record.
 rep("</body>","<script id=\"bana-word-archive-1238\">\n"+model+"\n</script>\n<script id=\"bana-word-archive-runtime-1238\">\n"+runtime+"\n</script>\n</body>")
 return s
for f in sys.argv[1:]:
 p=Path(f);p.write_text(patch(p.read_text()));print(p,'word archive patch applied')
