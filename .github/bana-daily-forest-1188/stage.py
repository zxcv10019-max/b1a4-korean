from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import re,sys,json,hashlib
p=Path(__file__).resolve().parent
b=Path(sys.argv[1]); out=b/'stage-1188';out.mkdir(exist_ok=True)
def transform(s,target):
 def swap(start,end,replace):
  nonlocal s
  assert s.count(start)==1, (target,start,s.count(start))
  i=s.index(start);j=s.index(end,i);s=s[:i]+replace+s[j:]
 def one(old,new):
  nonlocal s
  assert s.count(old)==1, (target,old,s.count(old))
  s=s.replace(old,new)
 def read(k):return (p/f'{k}-1188.js').read_text().strip()+'\n'
 swap(";(function(root){\n'use strict';\nconst FIELD='_banaDailyReallocationV1'",'window.banaDailyMustCloud={',';'+read('core')+read('cloud'))
 swap('/* Inserted within the daily-word closure alone.','  function draw(moveFocus = false) {',read('ui'))
 one("    if(!bwpCarryDay&&!bubbleView&&view==='study'&&!checks)drelMount(shell,host);\n",'')
 one('  if(p.e.lesson.conflict)panel.append(node(\'p\',\'這天在兩台裝置安排了不同教材；保留原紀錄，先不把兩份內容算在一起。\'));\n','')
 one("        caption.append(arrow);entry.append(caption,meter);choices.append(entry);",'''        caption.append(arrow);entry.append(caption,meter);choices.append(entry);
        if(task==='daily-word-study')window.BanaFixedDaily?.progress(stamp(p.day)).then(r=>{
          if(!r||!entry.isConnected)return;
          tally.firstChild.nodeValue=r.passed+'/'+r.total;
          meter.max=r.total;meter.value=r.passed;
        }).catch(()=>{});''')
 # Keep existing mascot, card size, two rows and direct navigation; scope typography to these views.
 css='''<style id="bana-daily-forest-layout-1188">
html body #banaDailyWordsPage .bwp-shell,html body #banaDailyWordsPage .bwp-shell *,
html body #tpBody[data-bwp-mini] .bwp-shell,html body #tpBody[data-bwp-mini] .bwp-shell *,
html body #banaCourseP1Home .bfs-word-pair,html body #banaCourseP1Home .bfs-word-pair *{
font-family:system-ui,"Noto Sans TC","Noto Sans KR","Microsoft JhengHei","Malgun Gothic",sans-serif!important
}
[data-bwp-fixed-daily] .bwp-tabs{margin-block:9px}
[data-bwp-fixed-daily] .bwp-cover-actions{margin-block:7px}
</style>
'''
 one('</head>',css+'</head>')
 one('<meta name="bana-content-version" content="1187">','<meta name="bana-content-version" content="1188">')
 assert s.count(f'<meta name="bana-content-target" content="{target}">')==1
 assert '恢復同一份已核對候選清單' not in s
 return s
for fname,target in [('index','web'),('desktop','windows')]:
 (out/(fname+'.html')).write_text(transform((b/(fname+'.html')).read_text(),target))
m=json.loads((b/'updates/latest.json').read_text())
assert m['versionCode']==1187
origin=b/'updates'/m['bundleUrl']
assert origin.stat().st_size==m['bytes'] and hashlib.sha256(origin.read_bytes()).hexdigest()==m['sha256']
dst=out/'bana-web-1188-2026.12.21.1188.zip'
with ZipFile(origin) as old:
 assert old.testzip() is None and len(old.namelist())==len(set(old.namelist()))
 a=transform(old.read('index.html').decode(),'android').encode()
 (out/'android.html').write_bytes(a)
 with ZipFile(dst,'w',ZIP_DEFLATED,compresslevel=6) as new:
  for n in old.namelist():new.writestr(n,a if n=='index.html' else old.read(n))
 with ZipFile(dst) as new:
  assert new.testzip() is None and {n for n in old.namelist() if old.getinfo(n).CRC!=new.getinfo(n).CRC}=={'index.html'}
assert dst.stat().st_size<64*1024*1024
m.update(versionCode=1188,version='2026.12.21.1188',bundleUrl=dst.name,bytes=dst.stat().st_size,sha256=hashlib.sha256(dst.read_bytes()).hexdigest(),notes='恢復小狐狸的每日單字版面；扣除已通過回訪，TOPIK 與原有作答保留。')
(out/'latest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
