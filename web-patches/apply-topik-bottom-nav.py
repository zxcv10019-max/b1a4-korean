from pathlib import Path
import sys

page = Path(sys.argv[1])
source = page.read_text(encoding='utf-8')
before = '<button data-tab="flash" data-fox-workbook-nav onclick="banaStartHomeWords()"><span class="bn-ico"><img class="bana-nav-icon-image" data-fox-handdrawn alt="" aria-hidden="true" /></span>單字練習本</button>'
after = '<button type="button" data-tab="topik" id="banaTopikBottomNav" aria-controls="tpMask" aria-haspopup="dialog" aria-expanded="false"><span class="bn-ico"><img class="bana-nav-icon-image" data-fox-handdrawn alt="" aria-hidden="true" /></span>TOPIK</button>'
if source.count(after) != 1:
    if source.count(before) != 1:
        raise RuntimeError('Expected the prior single Fox bottom-navigation shortcut')
    source = source.replace(before, after, 1)
source = source.replace("BOTTOM_TAB_MAP.flash = 'flash';", "BOTTOM_TAB_MAP.flash = 'home';")
head = source.index('<script id="bana-topik-script">')
tail = source.index('</script>',head)
script = source[head:tail]
begin, end = '// BANA_TOPIK_BOTTOM_NAV_START', '// BANA_TOPIK_BOTTOM_NAV_END'
if begin in script:
    a = script.index(begin)
    b = script.index(end,a) + len(end)
    script = script[:a].rstrip()+'\n'+script[b:].lstrip('\n')
closing = script.rfind('})();')
if closing < 0:
    raise RuntimeError('TOPIK script closure not found')
nav = """
const tpBottomNav = el('banaTopikBottomNav');
if (tpBottomNav) {
  let openedFromBottom = false;
  const closeBeforeBottomNav = close;
  close = function() {
    const result = closeBeforeBottomNav.apply(this, arguments);
    if (openedFromBottom && !el('tpMask')) {
      openedFromBottom = false;
      tpBottomNav.setAttribute('aria-expanded','false');
      tpBottomNav.focus({preventScroll:true});
    }
    return result;
  };
  window.banaTopik.close = close;
  tpBottomNav.addEventListener('click', () => {
    if (el('tpMask')) return;
    openedFromBottom = true;
    tpBottomNav.setAttribute('aria-expanded','true');
    open();
    const plan = el('topik17Plan');
    const title = (plan && !plan.hidden ? el('tpDailyForestTitle') || el('tp17Daily') : null) || el('tpSplitTitle');
    if (title) {
      title.tabIndex = -1;
      title.focus({preventScroll:true});
      el('tpMask').querySelector('.tp-dialog')?.scrollTo({top:0,left:0,behavior:'instant'});
    }
  });
}
"""
source = source[:head]+script[:closing].rstrip()+'\n'+begin+'\n'+nav.strip()+'\n'+end+'\n'+script[closing:]+source[tail:]
page.write_text(source, encoding='utf-8')
