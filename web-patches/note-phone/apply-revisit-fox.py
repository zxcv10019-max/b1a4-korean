from pathlib import Path
import sys
path=Path(sys.argv[1]);s=path.read_text()
old="msg.matches('.tp-space-feedback')?'wrong':'word';"
new="msg.matches('.tp-space-feedback')?'revisit-fox':'word';"
if old in s:
 assert s.count(old)==1
 s=s.replace(old,new,1)
else:
 assert s.count(new)==1
if 'id="BANA_TOPIK_REVISIT_FOX_V1"' not in s:
 i=s.lower().index('</head>')
 s=s[:i]+'''<style id="BANA_TOPIK_REVISIT_FOX_V1">
#tpMask .tp-space-feedback .bfv-icon.bfv-revisit-fox {
 background:var(--bana-friends) left center/400% 100% no-repeat;
}
</style>
'''+s[i:]
path.write_text(s)
