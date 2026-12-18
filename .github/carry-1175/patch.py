from pathlib import Path
import sys
for name in sys.argv[1:]:
 p=Path(name); s=p.read_text()
 def rep(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a))
  s=s.replace(a,b)
 rep("      open('home',day);\n      if(this.courseP1Status(day).core)", "      // BANA_DAILY_RETURN_FOREST_1175\n      open('forest',day);\n      if(this.courseP1Status(day).core)")
 rep("    const back = button('‹ 返回', () => {\n      host.querySelector('#bwpCheckAnswer')?.blur();", "    const back = button(!miniHost&&origin==='forest'?'‹ 回備考森林':'‹ 返回', () => {\n      host.querySelector('#bwpCheckAnswer,#bwpCarryAnswer,#bwpChineseMeaningInput')?.blur();")
 p.write_text(s)
