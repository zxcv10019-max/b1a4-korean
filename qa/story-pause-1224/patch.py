from pathlib import Path
import sys
def one(s,a,b):
    if s.count(a)!=1: raise ValueError(f'anchor count {s.count(a)}: {a[:100]}')
    return s.replace(a,b,1)
def patch(s):
    s=one(s,'''    if(box)box.querySelector('[data-tp="word-history"]').onclick=ev=>{ev.stopPropagation();tpWhOpen(ev.currentTarget);};
    return false;
  }
  const season=window.Bana2027Season.current(day)''','''    if(box){box.querySelector('[data-tp="word-history"]').onclick=ev=>{ev.stopPropagation();tpWhOpen(ev.currentTarget);};
      window.BanaIntegratedStories?.mountReview(box.querySelector('[data-year-pause="topik"]'),'topik');
    }
    return false;
  }
  const season=window.Bana2027Season.current(day)''')
    s=one(s,'''        const review=button('舊字故事回訪',e=>window.BanaIntegratedStories?.openReviewPicker('daily',e.currentTarget),'bwp-review');
        waiting.append(review);host.replaceChildren(waiting);return;''','''        window.BanaIntegratedStories?.mountReview(waiting,'daily');
        host.replaceChildren(waiting);return;''')
    s=one(s,'''   line.dataset.season2027Track=track;host.append(line);
   if(!ready())''','''   line.dataset.season2027Track=track;host.append(line);
   // Old stories remain available independently of today's new-word plan or review readiness.
   root.BanaIntegratedStories?.mountReview(host,track);
   if(!ready())''')
    s=one(s,'''     host.append(button(p.review?'本回故事複習':'舊字故事回訪',e=>p.review?root.BanaIntegratedStories?.openSeasonReview(track,e.currentTarget,S.day(d),reviewRows(track,d)):root.BanaIntegratedStories?.openReviewPicker(track,e.currentTarget)));''','''     if(p.review)host.append(button('本回故事複習',e=>root.BanaIntegratedStories?.openSeasonReview(track,e.currentTarget,S.day(d),reviewRows(track,d))));''')
    return s
if __name__=='__main__':
    for f in sys.argv[1:]:
        p=Path(f);p.write_text(patch(p.read_text()))
