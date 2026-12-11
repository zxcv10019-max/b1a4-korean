"""On Home only, replace the legacy 30-word card with the TOPIK entry."""
import re
import sys
from pathlib import Path

target=Path(sys.argv[1] if len(sys.argv)>1 else "index.html")
page=target.read_text(encoding="utf-8")
script='<script id="bana-topik-script">'
initialize="if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',prepDashboardInit"
extra="""
const museHomePreviousRefresh=prepRefreshDashboard;
prepRefreshDashboard=function(){
  museHomePreviousRefresh();
  const parent=el('home'),legacy=el('dailyChallengeCard'),topik=el('banaTopikToday');
  if(!parent||!legacy||!topik||!parent.contains(legacy))return;
  const previousSpot=legacy.parentElement;
  if(previousSpot?.classList.contains('bt-today')&&previousSpot.children.length===1){
    if(previousSpot.previousElementSibling!==topik)previousSpot.before(topik);
    previousSpot.dataset.replacedByTopik='true';
  }
  for(const shortcut of parent.querySelectorAll('.bt-shortcuts .bt-shortcut')){
    const label=shortcut.querySelector('span');
    if(label?.textContent==='今日挑戰'){
      label.textContent='今日 TOPIK';
      shortcut.onclick=()=>topik.scrollIntoView({block:'start',behavior:'smooth'});
    }
  }
};
"""
if "const museHomePreviousRefresh=" not in page:
    if page.count(initialize)!=1 or page.count(script)!=1:
        raise RuntimeError("Could not find the existing TOPIK Home initialization.")
    page=page.replace(initialize,extra+"\n"+initialize,1)
style='<style id="bana-topik-home-replacement-style">'
page=re.sub(re.escape(style)+r".*?</style>\s*","",page,flags=re.S)
css="""
#home #dailyChallengeCard,#home>.bt-today[data-replaced-by-topik="true"]{display:none!important}
@media(min-width:900px){#home.bt-home:has(>.bt-today[data-replaced-by-topik="true"])>.bt-practice{grid-column:1/-1}}
"""
page=page.replace(script,style+css+"</style>\n"+script,1)
target.write_text(page,encoding="utf-8")
