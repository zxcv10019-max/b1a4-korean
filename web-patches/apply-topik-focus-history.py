from pathlib import Path
import re
import sys

path=Path(sys.argv[1])
src=path.read_text(encoding='utf-8')
marker='// BANA_TOPIK_STATION_HISTORY_SYNC_V1'
core_start=src.index('<script id="bana-topik-auto-sync-core">')
core_end=src.index('</script>',core_start)
core=src[core_start:core_end]
if marker not in core:
    # Keep previous validators/whitelists, e.g. the official listening ranges.
    rule=r'(?m)^(const qKey=k=>)([^;\n]+)(;[^\n]*)$'
    core,n=re.subn(rule,lambda m:marker+'\n'+m[1]+'('+m[2]+')||/^readStation(?:0[1-9]|10)$/.test(k)'+m[3],core)
    if n!=1:
        raise SystemExit('TOPIK station history: question whitelist anchor not unique')
    # "readStation01" is 13 characters: it was also rejected before qKey().
    if core.count('qKey(str(id,12))')!=1:
        raise SystemExit('TOPIK station history: question length guard not unique')
    core=core.replace('qKey(str(id,12))','qKey(str(id,13))',1)
    src=src[:core_start]+core+src[core_end:]

marker='// BANA_TOPIK_KEEP_LOCAL_UNMERGEABLE_RESULTS_V1'
if marker not in src:
    old='''  const privateHistory=state.history.filter(r=>!otherIds.has(r.id)&&
    (current.resets[prepDay(r.started)]||!matches(r)));'''
    new='''  // BANA_TOPIK_KEEP_LOCAL_UNMERGEABLE_RESULTS_V1
  // Unsupported old/local schemas are not authoritative cloud payloads, but
  // keep their original answers rather than destroying them on reconciliation.
  // Do not reconstruct any row from daily ticks, split flags, or score totals.
  const privateHistory=state.history.filter(r=>!otherIds.has(r.id)&&
    (current.resets[prepDay(r.started)]||!matches(r)||tpAuto.join({history:[r]}).history.length===0));'''
    if src.count(old)!=1:
        raise SystemExit('TOPIK station history: local append anchor not unique')
    src=src.replace(old,new,1)
path.write_text(src,encoding='utf-8')
