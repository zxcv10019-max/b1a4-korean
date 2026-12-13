from pathlib import Path
import sys
here=Path(__file__).parent
page=Path(sys.argv[1] if len(sys.argv)>1 else 'index.html')
s=page.read_text(encoding='utf-8')
def once(before,after):
    global s
    assert s.count(before)==1,before[:100]
    s=s.replace(before,after,1)
if '<script id="bana-topik-today-sync-core">' not in s:
    core='<script id="bana-topik-today-sync-core">\n'+(here/'topik-today-sync-core.js').read_text()+'</script>'
    once('<script id="bana-fox-completed-sync-core">',core+'<script id="bana-fox-completed-sync-core">')
    transport='const refs=uid=>firebaseDb.collection(CLOUD_COLLECTION).doc(uid);'
    once(transport,transport+'\n'+(here/'topik-today-sync-transport.js').read_text())
    once('function muse17WordPool(){','function muse17WordPool(day=muse17Day()){')
    once("  return pool;\n}\nfunction muse17WordCount",'''  for(const [ko,zh] of muse17Store.wordDays?.[day]?.topikSyncRowsV1||[]){
    pool.set(ko,{ko,zh,bank:'今日同步清單'});
  }
  return pool;
}
function muse17WordCount''')
    once('if(active.length<d.keys.length||active.length<muse17Goal){','if(!d.topikSyncRowsV1&&(active.length<d.keys.length||active.length<muse17Goal)){')
    once('const now=muse17Day(), start=muse17Period+(muse17Week(now)-1)*7, pool=muse17WordPool();','const now=muse17Day(), start=muse17Period+(muse17Week(now)-1)*7;')
    once('if(Number(day)<start||Number(day)>now)continue;\n    for(const key of d.passed', 'if(Number(day)<start||Number(day)>now)continue;\n    const pool=muse17WordPool(day);\n    for(const key of d.passed')
    once('// BANA_TOPIK_SPACING_END','// BANA_TOPIK_SPACING_END\n'+(here/'topik-today-sync.js').read_text())
    once('</body>','<style id="bana-topik-today-sync-css">\n'+(here/'topik-today-sync.css').read_text()+'</style>\n</body>')
else:
    def replace_region(start,end,replacement):
        global s
        assert s.count(start)==1,start
        i=s.index(start)
        j=s.index(end,i)
        s=s[:i]+replacement+'\n'+s[j:]
    core_tag='<script id="bana-topik-today-sync-core">'
    replace_region(core_tag,'</script>',core_tag+'\n'+(here/'topik-today-sync-core.js').read_text().rstrip())
    replace_region("// Shared with the app's existing authenticated, uid-scoped document.",
                   '/* Executed inside the existing Firebase connector only after Firebase initialized. */',
                   (here/'topik-today-sync-transport.js').read_text())
    replace_region("// Sync only today's TOPIK vocabulary.",
                   '// BANA_TOPIK_SPLIT_PRACTICE_START',
                   (here/'topik-today-sync.js').read_text().rstrip())
page.write_text(s,encoding='utf-8')
