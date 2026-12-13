from pathlib import Path
import re
import sys

p = Path(sys.argv[1])
folder = Path(__file__).parent
s = p.read_text(encoding='utf-8')

def replace(old, new):
    global s
    if s.count(old) != 1:
        raise SystemExit(f'Auto-sync expected one anchor: {old[:100]} ({s.count(old)})')
    s = s.replace(old, new, 1)

# These sources are reapplied to the already-generated index on every release.
s = re.sub(r'<script id="bana-topik-auto-sync-core">.*?</script>', '', s, flags=re.S)
s = re.sub(r'// BANA_TOPIK_AUTO_TRANSPORT_START\n.*?// BANA_TOPIK_AUTO_TRANSPORT_END\n', '', s, flags=re.S)
s = re.sub(r'// BANA_TOPIK_AUTO_SYNC_V1\n.*?// BANA_TOPIK_AUTO_SYNC_END\n', '', s, flags=re.S)
undo_replacements = [
    ("snap=>{topikObservePractice(uid,snap);observeFox", "snap=>{observeFox"),
    ("window.dispatchEvent(new Event('bana-topik-cloud-auth'));engine.connect", "engine.connect"),
    ("'tp_'+Date.now()+'-'+Math.random().toString(36).slice(2,10),mode", "'tp_'+Date.now(),mode"),
    ("state.history.slice(0,60)", "state.history.slice(0,20)"),
    ("{attempt:a, millis:Math.max(0,a.deadline-Date.now()),parkedAt:Date.now()}", "{attempt:a, millis:Math.max(0,a.deadline-Date.now())}"),
    ("{done:{},paused:{},roundAt:Date.now()}; persist(); home();", "{done:{},paused:{}}; persist(); home();"),
    ("<h3>TOPIK 測驗紀錄</h3>", "<h3>此裝置的測驗紀錄</h3>"),
    ("tpAutoLocalReset(day,!option.hidden&&option.querySelector('input').checked);\n    tpResetLoad(changes,'after');", "tpResetLoad(changes,'after');"),
    ("const undoneDate=tpResetDayValue(backup.day),undoGrammar=backup.changes[tpdgKey];\n    tpAutoLocalReset(undoneDate,!!(undoneDate===muse17Period-1&&undoGrammar&&JSON.parse(undoGrammar.before)[muse17Period]&&!JSON.parse(undoGrammar.after)[muse17Period]),true);\n    tpResetLoad(backup.changes,'before');", "tpResetLoad(backup.changes,'before');"),
    ("tpTodaySyncEdit(day,next,extra);\n    tpAutoHoldWord(day,false);", "tpTodaySyncEdit(day,next,extra);"),
    ("null]]);tpAutoHoldWord(day,true);home();tpTodaySyncPaint", "null]]);home();tpTodaySyncPaint"),
    ("已以這台為主。另一台開啟後會自動接上。", "已以這台為主。平板或手機再按一次同步就會接上。"),
    ("另一台用同帳號開啟後會自動接上。", "另一支用同帳號也按一次就會接上。"),
]
for modified, old in undo_replacements:
    s = s.replace(modified, old, 1)
core = (folder/'topik-auto-sync-core.js').read_text(encoding='utf-8')
transport = (folder/'topik-auto-sync-transport.js').read_text(encoding='utf-8')
sync = (folder/'topik-auto-sync.js').read_text(encoding='utf-8')
anchor = '<script id="bana-topik-today-sync-core">'
replace(anchor, '<script id="bana-topik-auto-sync-core">' + core + '</script>' + anchor)
anchor = '/* Executed inside the existing Firebase connector only after Firebase initialized. */'
replace(anchor, '// BANA_TOPIK_AUTO_TRANSPORT_START\n' + transport + '// BANA_TOPIK_AUTO_TRANSPORT_END\n' + anchor)
anchor = '// BANA_TOPIK_SPACING_END\n'
replace(anchor, anchor + sync + '// BANA_TOPIK_AUTO_SYNC_END\n')
for modified, old in undo_replacements:
    replace(old, modified)
p.write_text(s, encoding='utf-8')
