from pathlib import Path
from patch import patch as cross_patch
root=Path(__file__).parent/'story-ui'
markers={
 'model.js':'/* BANA_STORY_FLOW_MODEL_V1',
 'generator.js':"const clean=(s,max)=>{if(typeof s",
 'demo.js':"const rows=[['비','雨'],['우산','雨傘']",
 'sync.js':'/* Account story progress only.',
 'integration.js':'/* BANA story vocabulary',
}
def patch(s):
 s=cross_patch(s)
 for f,m in markers.items():
  assert s.count(m)==1,(f,s.count(m))
  at=s.index(m);a=s.rfind('<script>',0,at);b=s.index('</script>',at)
  assert a>0 and s[a:b].count('<script>')==1 and '</script' not in (root/f).read_text().lower(),f
  s=s[:a]+'<script>\n'+(root/f).read_text()+'\n'+s[b:]
 return s
if __name__=='__main__':
 import sys
 Path(sys.argv[2]).write_text(patch(Path(sys.argv[1]).read_text()))
