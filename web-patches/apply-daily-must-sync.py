from pathlib import Path
import re
import sys

p=Path(sys.argv[1])
root=Path(__file__).parent
html=p.read_text(encoding='utf-8')
start='  // BANA_DAILY_MUST_SYNC_START\n'
end='  // BANA_DAILY_MUST_SYNC_END\n'
cloud_start='// BANA_DAILY_MUST_CLOUD_START\n'
cloud_end='// BANA_DAILY_MUST_CLOUD_END\n'
for a,b in ((start,end),(cloud_start,cloud_end)):
    html=re.sub(re.escape(a)+r'.*?'+re.escape(b),'',html,flags=re.S)

def swap(old,new):
    global html
    if html.count(new)==1: return
    assert html.count(old)==1,old
    html=html.replace(old,new,1)

anchor='// BANA_TOPIK_OFFICIAL_REVIEW_TRANSPORT_END\n'
swap(anchor,cloud_start+(root/'daily-must-sync-transport.js').read_text(encoding='utf-8').rstrip()+'\n'+cloud_end+anchor)
a=html.index('<script id="bwpScript">')
b=html.index('</script>',a)
daily=html[a:b]
old="""  function load() {
    try {
      if (!savedLocally && memory) return memory;
      const data = JSON.parse(localStorage.getItem(key) || 'null');
      if (data && typeof data.days === 'object' && data.days !== null) return data;
    } catch {}
    return memory || { days: {}, cursor: 0 };
  }
  function save(data) {
    memory = data;
    try {
      localStorage.setItem(key, JSON.stringify(data));
      savedLocally = true;
    } catch { savedLocally = false; }
  }
"""
new="""  function load() {return bwpLoad();}
  function save(data) {bwpSave(data);}
"""
if new not in daily:
    assert daily.count(old)==1
    daily=daily.replace(old,new,1)
tail=html[b:]
prefix=html[:a]
html=daily
anchor='  function poolFor(previous) {\n'
swap(anchor,start+(root/'daily-must-sync.js').read_text(encoding='utf-8').rstrip()+'\n'+end+anchor)
swap("  const details = (item, word) => byWord.get(word) || item.custom[word];",
     "  const details = (item, word) => byWord.get(word) || item.custom?.[word] || poolFor(null).get(word) || [word, '中文資料尚未同步', '', ''];")
swap("""    draw(true);
  }
  function restore()""","""    draw(true);bwpQueue(160);
  }
  function restore()""")
swap("""      currentView();
      draw(true);
    },
    leaveMini()""","""      currentView();
      draw(true);bwpQueue(160);
    },
    leaveMini()""")
swap("""    const correct = normalize(response) === word;
    queue.shift();""","""    const correct = normalize(response) === word;
    item.at=Date.now();
    queue.shift();""")
swap("button('先回去看單字', () => { view = 'study'; draw(true); }, 'bwp-review')",
     "button('先回去看單字', () => { view = 'study'; draw(true); bwpQueue(100); }, 'bwp-review')")
swap("""    host.replaceChildren(shell);
    summary();""","""    const sync=els('small','bwp-sync-status',bwpSyncText());
    sync.dataset.bwpSync='1';
    shell.querySelector('.bwp-head')?.append(sync);
    host.replaceChildren(shell);
    summary();""")
swap("""    BOTTOM_TAB_MAP[pageId] = 'home';
    summary();""","""    BOTTOM_TAB_MAP[pageId] = 'home';
    bwpConnect();
    summary();""")
swap("""    window.addEventListener('storage', event => { if (event.key === key) summary(); });""","""    window.addEventListener('storage', event => { if ([key,bwpSlot()].includes(event.key)) {summary();bwpQueue();} });""")
swap("""      if (document.hidden) return;
      summary();""","""      if (document.hidden) return;
      if (!bwpSynced) bwpQueue(120);
      summary();""")
html=prefix+html+tail
p.write_text(html,encoding='utf-8')
