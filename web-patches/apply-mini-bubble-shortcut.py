from pathlib import Path
import sys
p=Path(sys.argv[1])
s=p.read_text()
if 'const bwpMiniBubbleShortcut=' not in s:
    old='    enterMini(host, back) {'
    assert s.count(old)==1
    s=s.replace(old,"    enterMini(host, back, bubbleShortcut=false) {")
    old="      host.dataset.bwpMini = 'true';"
    assert s.count(old)==1
    s=s.replace(old,old+"\\n      const bwpMiniBubbleShortcut=Boolean(bubbleShortcut);\\n      bubbleView=bwpMiniBubbleShortcut;bubbleFeedback=null;".replace('\\n','\n'))
    old="},'bwp-review');\\n    stage.append(els('h2','','泡泡用語".replace('\\n','\n')
    assert s.count(old)==1
    s=s.replace(old,"},'bwp-review bwp-bubble-back');\\n    stage.append(els('h2','','泡泡用語".replace('\\n','\n'))
    old="    const item = restore(), done = isComplete(item);"
    assert s.count(old)==1
    s=s.replace(old,"    if(host.id==='banaMiniFoxBubbleHost')bubbleView=true;\n"+old)
p.write_text(s)
