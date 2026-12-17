from pathlib import Path
import sys
for name in sys.argv[1:]:
 f=Path(name)
 s=f.read_text(encoding='utf-8')
 def rep(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a))
  s=s.replace(a,b,1)
 assert 'BANA_ONE_FOREST_1167' in s
 rep('<meta name="bana-content-version" content="1167">','<meta name="bana-content-version" content="1168">')
 rep('data-tab="topik" id="banaTopikBottomNav" aria-controls="tpMask" aria-haspopup="dialog" aria-expanded="false"','data-tab="forest" id="banaTopikBottomNav" aria-controls="banaCourseP1Home"')
 rep('data-fox-handdrawn alt="" aria-hidden="true" /></span>TOPIK</button>','data-fox-handdrawn alt="" aria-hidden="true" /></span>備考森林</button>')
 start=s.index('// BANA_TOPIK_BOTTOM_NAV_START')
 end=s.index('// BANA_TOPIK_BOTTOM_NAV_END',start)
 s=s[:start]+'''// BANA_TOPIK_BOTTOM_NAV_START
// BANA_FOREST_BOTTOM_NAV_1168: one home section; no duplicated task or storage state.
const tpBottomNav=el('banaTopikBottomNav');
let tpForestToolsReturn=null;
const closeBeforeForestTools=close;
close=function(){
 const result=closeBeforeForestTools.apply(this,arguments);
 if(tpForestToolsReturn&&!el('tpMask')){
  const control=tpForestToolsReturn;
  tpForestToolsReturn=null;
  const target=control.isConnected?control:document.querySelector('#banaCourseP1Home [data-course-p1-action="topik-tools"]');
  target?.focus({preventScroll:true});
 }
 return result;
};
window.banaTopik.close=close;
window.banaOpenForestTopikTools=function(control){
 if(el('tpMask'))return;
 tpForestToolsReturn=control;
 open();
 const title=el('tpTitle');
 if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
};
tpBottomNav?.addEventListener('click',()=>{
 if(el('tpMask'))return;
 goBottomTab('home');
 document.querySelectorAll('.bottom-nav button[aria-current]').forEach(b=>{
  b.removeAttribute('aria-current');b.classList.remove('active');
 });
 tpBottomNav.classList.add('active');tpBottomNav.setAttribute('aria-current','location');
 requestAnimationFrame(()=>{
  const panel=el('banaCourseP1Home'), head=panel?.querySelector('h3');
  if(head){head.tabIndex=-1;head.focus({preventScroll:true});}
  panel?.scrollIntoView({block:'start',behavior:'instant'});
 });
});
'''+s[end:]
 rep("    if(!el('tpMask'))el('banaTopikBottomNav')?.click();","    if(!el('tpMask'))open();")
 rep('function forestDecorateDetails(panel,p,list,check){','''function forestTopikTools(){
  const b=btn('TOPIK 工具','topik-tools',()=>window.banaOpenForestTopikTools?.(b));
  b.setAttribute('aria-haspopup','dialog');
  b.setAttribute('aria-label','TOPIK 工具：題庫、模考與紀錄');
  return b;
}
function forestDecorateDetails(panel,p,list,check){''')
 rep("  options.append(more);","  options.append(more,forestTopikTools());")
 rep("""    return;
  }
  if(p.carry.length){""","""    panel.append(forestTopikTools());
    return;
  }
  if(p.carry.length){""")
 rep("    const weekly=forestWeekFold(panel,p);if(weekly)panel.append(weekly);","    const weekly=forestWeekFold(panel,p);if(weekly)panel.append(weekly);\n    panel.append(forestTopikTools());")
 rep("""先不讀取或沿用上一個帳號的每日清單。'));}""","""先不讀取或沿用上一個帳號的每日清單。'),forestTopikTools());}""")
 rep('</head>','<style id="bana-forest-bottom-nav">#banaCourseP1Home{scroll-margin-top:12px}.bfs-options{display:flex;flex-wrap:wrap;gap:6px}</style></head>')
 f.write_text(s,encoding='utf-8')
