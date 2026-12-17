from pathlib import Path
import sys
for name in sys.argv[1:]:
 f=Path(name)
 s=f.read_text(encoding='utf-8')
 def rep(a,b):
  global s
  assert s.count(a)==1,(a,s.count(a))
  s=s.replace(a,b,1)
 assert 'BANA_FOREST_BOTTOM_NAV_1168' in s
 rep('<meta name="bana-content-version" content="1168">','<meta name="bana-content-version" content="1169">')
 rep('      <section id="home" class="page active">','''      <section id="forest" class="page" aria-label="小狐狸的備考森林"></section>
      <section id="home" class="page active">''')
 rep('data-tab="forest" id="banaTopikBottomNav" aria-controls="banaCourseP1Home"','data-tab="forest" id="banaTopikBottomNav" aria-controls="forest"')
 rep('  home:"home",\n  libraryHub:', '  home:"home", forest:"forest",\n  libraryHub:')
 rep('// BANA_FOREST_BOTTOM_NAV_1168: one home section; no duplicated task or storage state.',
     '// BANA_FOREST_SEPARATE_TAB_1169: one independent page; same task and storage state.')
 start=s.index(" goBottomTab('home');",s.index("tpBottomNav?.addEventListener('click'"))
 end=s.index(" requestAnimationFrame",start)
 s=s[:start]+" goBottomTab('forest');\n"+s[end:]
 rep("const home=by('home'), station=by('topik17Plan');","const home=by('forest'), station=by('topik17Plan');")
 rep("""const home=by('home');
if(home)new MutationObserver(()=>{if(home.classList.contains('active')){inventory=null;render();}})
  .observe(home,{attributes:true,attributeFilter:['class']});""","""for(const host of [by('home'),by('forest')]){
  if(host)new MutationObserver(()=>{if(host.classList.contains('active')){inventory=null;render();}})
    .observe(host,{attributes:true,attributeFilter:['class']});
}""")
 # Scope the existing forest decorations to its new page, without altering size/type.
 s=s.replace('#home>#banaCourseP1Home:has(>.bfs-scene)', '#forest>#banaCourseP1Home:has(>.bfs-scene)')
 rep('#home:has(>#banaCourseP1Home .bfs-week)>#banaTopikToday{display:none!important}',
     '#home>#banaTopikToday{display:none!important}')
 rep('#banaCourseP1Home{scroll-margin-top:12px}', '#banaCourseP1Home{scroll-margin-top:12px}#forest{min-width:0;width:100%}body:has(#forest.active) .main>.hero{display:none!important}')
 f.write_text(s,encoding='utf-8')
