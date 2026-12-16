from pathlib import Path
import sys
path=Path(sys.argv[1]);s=path.read_text()
if 'BANA_TOPIK_INLINE_NOTE_SCROLL_V1' in s:raise SystemExit(0)
assert 'BANA_TOPIK_PERSONAL_ORIGINAL_NOTE_V1' in s
assert s.lower().count('</head>')==1,'Unexpected head layout'
i=s.lower().index('</head>')
s=s[:i]+'''<style id="BANA_TOPIK_INLINE_NOTE_SCROLL_V1">
/* The saved reader is reused inline. Do not inherit the standalone
   reader's overflow and overscroll containment inside another dialog. */
#tpMask .tp-dialog:has(#tppgSavedNote > [data-tppg-original]) {
  overflow-x:hidden; overflow-y:auto; overscroll-behavior-y:contain;
  touch-action:pan-y; -webkit-overflow-scrolling:touch;
}
#tpMask #tppgSavedNote,
#tpMask #tppgSavedNote > #banaGrammarNoteMask[data-tppg-original],
#tpMask #tppgSavedNote > #banaGrammarNoteMask[data-tppg-original] > .bgn-reader {
  overflow:visible!important; overscroll-behavior:auto!important;
  height:auto!important; max-height:none!important;
}
</style>
'''+s[i:]
path.write_text(s)
