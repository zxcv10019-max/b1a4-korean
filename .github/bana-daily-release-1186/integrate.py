from pathlib import Path
import argparse
args=argparse.ArgumentParser()
args.add_argument("--source", default="index.html")
args.add_argument("--target", choices=["web","windows","android"], default="web")
args.add_argument("--output", default="candidate-index.html")
a=args.parse_args()
p=Path(a.source).read_text()
def add(mark,new):
 global p
 assert p.count(mark)==1, mark
 p=p.replace(mark,new,1)
def load(n): return Path(n).read_text().rstrip()+"\n"
add("window.banaDailyMustCloud={",";"+load("daily-release-core.js")+load("daily-release-cloud.js")+"window.banaDailyMustCloud={")
add("  function draw(moveFocus = false) {",load("daily-release-ui.js")+"  function draw(moveFocus = false) {")
x="    if(miniHost)host.dataset.bwpExamples=String(miniExamples);\n    const item=restore();"
add(x,"    if(drelEligible()){drelGet(false).catch(()=>{});if(drelAccepted()){drelMount(null,host);return;}}\n"+x)
x="    if(miniHost&&!bwpCarryDay&&!checks&&view==='study')shell.append(bwpRequiredPanel(host));"
add(x,x+"\n    if(!bwpCarryDay&&!bubbleView&&view==='study'&&!checks)drelMount(shell,host);")
add('<meta name="bana-content-version" content="1185">','<meta name="bana-content-version" content="1186">\n<meta name="bana-content-target" content="'+a.target+'">')
Path(a.output).write_text(p)
