from pathlib import Path
import argparse,re
a=argparse.ArgumentParser()
a.add_argument('--source',required=True);a.add_argument('--target',choices=['web','windows','android'],required=True);a.add_argument('--output',required=True)
a=a.parse_args()
p=Path(a.source).read_text()
def load(n):return Path(n).read_text().rstrip()+"\n"
def swap(start,end,new):
 global p
 assert p.count(start)==1,(start,p.count(start))
 i=p.index(start);j=p.index(end,i)
 p=p[:i]+new+p[j:]
swap(";(function(root){\n'use strict';\nconst FIELD='_banaDailyReallocationV1'",'window.banaDailyMustCloud={',';'+load('daily-release-core.js')+load('daily-release-cloud.js'))
swap('/* Inserted within the daily-word closure alone.','  function draw(moveFocus = false) {',load('daily-release-ui.js'))
p,n=re.subn(r'(<meta name="bana-content-version" content=")1186(">)',r'\g<1>1187\2',p);assert n==1
assert p.count(f'<meta name="bana-content-target" content="{a.target}">')==1
Path(a.output).write_text(p)
