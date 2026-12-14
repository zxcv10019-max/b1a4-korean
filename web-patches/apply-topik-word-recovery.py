from pathlib import Path
import re,sys
p=Path(sys.argv[1]); s=p.read_text(encoding="utf-8")
here=Path(__file__).parent
def replace(old,new):
 global s
 if s.count(old)!=1: raise SystemExit(f"Expected one word recovery anchor: {old[:100]!r} ({s.count(old)})")
 s=s.replace(old,new,1)
s=re.sub(r"// BANA_TOPIK_WORD_RECOVERY_START\n.*?// BANA_TOPIK_WORD_RECOVERY_END\n","",s,flags=re.S)
pairs=[
  ("""  return out;
}
function tpWhBubble(){""","""  for(const saved of tpWhSavedVariants(today)){
    const i=out.findIndex(row=>api.same(row,saved));
    if(i<0)out.push(saved);else out[i]=api.merge(saved.day,out[i],saved);
  }
  return out;
}
function tpWhBubble(){"""),
  ("""  }else if(key==='banaSyncOwner'||key===tpAutoOwnerKey||key===tpTodaySyncOwnerKey||key===tpAutoWordHoldKey||key===tpAutoResetKey)tpWhQueue();""","""  }else if(key==='banaSyncOwner'||key===tpAutoOwnerKey||key===tpTodaySyncOwnerKey||key===tpAutoWordHoldKey||key===tpAutoResetKey
    ||key.startsWith('banaTopikTodayBackupV1:')||key.startsWith('banaTopikPriorCloudV1:'))tpWhQueue();"""),
  ("""(dated.length>1?'<p>不同裝置的作答各自保留，沒有蓋掉原清單。</p>':'')+""","""(dated.length>1?'<p>不同清單的作答分開保留，包含可找回的同步前備份。</p>':'')+"""),
]
for old,new in pairs:
 s=s.replace(new,old,1)
word_anchor="    for(const term of window.banaTopik17AlreadyLearned?.()||[])seen.add(muse17WordKey(term));"
guard="    for(const term of window.banaTopikVerifiedOldWords?.(day)||[])seen.add(term);"
s=s.replace(guard+"\n","")
if s.count(word_anchor)!=2:raise SystemExit("Both new word pools must skip known dated words.")
s=s.replace(word_anchor,word_anchor+"\n"+guard)
anchor="// BANA_TOPIK_WORD_HISTORY_END\n"
replace(anchor,anchor+(here/"topik-word-recovery.js").read_text(encoding="utf-8").rstrip()+"\n")
for old,new in pairs:replace(old,new)
p.write_text(s,encoding="utf-8")
