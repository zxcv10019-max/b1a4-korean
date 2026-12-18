from pathlib import Path
import sys
for name in sys.argv[1:]:
 f=Path(name); s=f.read_text()
 a='data-tp="home">'; labels=['← 回備考頁','‹ 回備考頁']
 assert sum(s.count(a+l) for l in labels)==6
 for l in labels:s=s.replace(a+l,'data-tp="forest-return">‹ 回備考森林')
 a="if(prepRouteStart(act,btn)||courseAction(act,btn))return;if(act==='close')"
 assert s.count(a)==1
 s=s.replace(a,"if(act==='forest-return')return tpReturnToForest();\n "+a)
 a="tpBottomNav?.addEventListener('click',()=>{"
 assert s.count(a)==1
 s=s.replace(a,"""// BANA_RETURN_TO_FOREST_1171
function tpReturnToForest(){
  close(true);
  if(!el('tpMask'))tpBottomNav?.click();
}
"""+a)
 a="if(act==='tp-five-back'){el('tpFiveAudio')?.pause();tpFiveReleaseLocal();home();return true;}"
 assert s.count(a)==1
 s=s.replace(a,a.replace('home()','tpReturnToForest()'))
 assert s.count("muse17Button('tp-five-back','‹ 回備考頁')")==2
 s=s.replace("muse17Button('tp-five-back','‹ 回備考頁')","muse17Button('tp-five-back','‹ 回備考森林')")
 f.write_text(s)
