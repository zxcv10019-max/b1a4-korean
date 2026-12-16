"""Refresh the P1 checklist when native practice history arrives after P1's sidecar."""
from pathlib import Path
import sys

file = Path(sys.argv[1])
source = file.read_text()
needle = 'state=nextState;muse17Store=nextMuse;tpdgStore=nextGrammar;tpwgStore=nextWeekly;prepPlan=nextPrep;'
replacement = needle + '''
    // BANA_P1_AFTER_NATIVE_HISTORY_V1
    queueMicrotask(()=>window.banaCourseP1?.render());'''
if source.count(needle) != 1 or 'banaCourseP1Home' not in source:
    raise SystemExit('Expected exactly one native history assignment in a P1 candidate')
if 'BANA_P1_AFTER_NATIVE_HISTORY_V1' not in source:
    file.write_text(source.replace(needle, replacement, 1))
