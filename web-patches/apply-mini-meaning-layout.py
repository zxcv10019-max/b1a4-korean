from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text()
if 'BANA_MINI_MEANING_LAYOUT_V2' in s: raise SystemExit
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
css="""<style id="banaMiniMeaningCompact">
/* BANA_MINI_MEANING_LAYOUT_V2 */
html.bana-mini-study #tpMask:is([data-mini-view="recognition"],:has(#tpBody [data-bwp-meaning])) .bana-mini-head{display:none}
html.bana-mini-study #tpMask[data-mini-view="recognition"] .bana-mini-head{padding:6px 8px;background:#fbf7eb}
html.bana-mini-study #tpMask[data-mini-view="recognition"] .bana-mini-head>:is(small,.bana-mini-fox){display:none}
html.bana-mini-study #tpMask[data-mini-view="recognition"] .bana-mini-head>h1{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
html.bana-mini-study #tpMask[data-mini-view="recognition"] .bana-mini-head nav{gap:4px}
html.bana-mini-study #tpMask[data-mini-view="recognition"] .bana-mini-head nav button{padding:2px 8px;min-height:28px;font-size:12px}
html.bana-mini-study #tpMask[data-mini-view="recognition"] #tpBody{padding:5px 8px 8px}
html.bana-mini-study #tpMask[data-mini-view="recognition"] #tpBody>.tp17-sub{display:none}
html.bana-mini-study #tpMask[data-mini-view="recognition"] #tpBody>h3{font-size:14px;line-height:1.25;margin:4px 0}
html.bana-mini-study #tpMask[data-mini-view="recognition"] #tpBody>[data-mini-meaning-back]{min-height:27px;height:auto;margin:0;padding:2px 7px;font-size:12px}
html.bana-mini-study #tpMask[data-mini-view="recognition"] #tpBody>.tp17-box{padding:6px 7px;margin:4px 0;border:1px solid #e4d5bb;border-radius:12px;background:#fff8f3;box-shadow:none}
html.bana-mini-study #tpMask[data-mini-view="recognition"] #tpBody .tp17-box>p{font-size:12px;margin:0 0 4px;line-height:1.3}
html.bana-mini-study #tpMask[data-mini-view="recognition"] #tpBody .tp17-box>h3{margin:3px 0 5px;font-size:18px;line-height:1.22;overflow-wrap:anywhere}
html.bana-mini-study #tpMask[data-mini-view="recognition"] #tpBody .tp-options,
#tpBody[data-bwp-mini] [data-bwp-meaning]>.bwp-cover-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;gap:5px;width:100%;margin:0}
html.bana-mini-study #tpMask[data-mini-view="recognition"] #tpBody .tp-options button,
#tpBody[data-bwp-mini] [data-bwp-meaning]>.bwp-cover-actions button{
 min-width:0;min-height:32px;height:auto;box-sizing:border-box;margin:0;padding:4px 6px;
 font-size:12px;line-height:1.25;white-space:normal;overflow-wrap:anywhere;text-align:left;
 border:1px solid #e4d5bb;border-radius:10px;background:#fffaf0;color:#304936;box-shadow:none;
}
html.bana-mini-study #tpMask[data-mini-view="recognition"] #tpBody [data-tp="muse17-vocab-next"]{min-height:31px;padding:3px 8px;font-size:12px}
#tpBody[data-bwp-mini] [data-bwp-meaning]{justify-items:stretch;gap:4px}
#tpBody[data-bwp-mini] [data-bwp-meaning]>h2{font-size:14px}
#tpBody[data-bwp-mini] [data-bwp-meaning]>p{font-size:12px}
#tpBody[data-bwp-mini] [data-bwp-meaning]>.bwp-review{justify-self:start}
#tpBody[data-bwp-mini] .bwp-head>[data-bwp-meaning-entry]{min-height:27px;height:auto;white-space:nowrap}
</style>"""
rep('<script id="bwpScript">',css+'\n<script id="bwpScript">')
rep("""    return button('認讀意思 '+n+'/'+ids.length,()=>{""","""    const action=button('認讀意思 '+n+'/'+ids.length,()=>{""")
rep("""      draw(true);
    },'bwp-review');
  }
  function bwpMeaningRender""","""      draw(true);
    },'bwp-review');
    action.dataset.bwpMeaningEntry=bubble?'bubble':'core';
    return action;
  }
  function bwpMeaningRender""")
rep("""        controls.append(bwpMiniExamplesButton(miniHost),bwpMeaningButton(true,ids));""","""        controls.append(bwpMiniExamplesButton(miniHost));""")
rep("""      if(miniHost)stage.append(bwpMeaningButton(true,ids));
""","")
rep("""        actions?.append(bwpMiniExamplesButton(host),bwpMeaningButton(false,groupWords(item)),start);""","""        actions?.append(bwpMiniExamplesButton(host),start);""")
rep("""      if(miniHost)shell.append(bwpMeaningButton(false,groupWords(item)));
""","")
rep("""    if(miniHost&&bwpMeaningState){
      bwpMeaningRender(shell,item);host.replaceChildren(shell);summary();return;
    }
    if(bwpCarryDay){""","""    if(miniHost&&bwpMeaningState){
      shell.replaceChildren();bwpMeaningRender(shell,item);host.replaceChildren(shell);
      const scroller=host.closest('.tp-dialog');if(scroller)scroller.scrollTop=0;
      summary();return;
    }
    if(miniHost&&(bubbleView||view!=='check15'&&view!=='check45')){
      const dateKey=bwpLessonDay(),data=load(),cached=bubbleClean(data.bubbleDays?.[dateKey]);
      const ids=bubbleView?(cached?.ids||(dateKey===date()?bwpDailyBubbleIds(data,dateKey,item.ids):[])):groupWords(item);
      if(ids.length)head.append(bwpMeaningButton(bubbleView,ids));
    }
    if(bwpCarryDay){""")
rep("""    back.dataset.miniMeaningBack='1';
    body?.prepend(back);
  }
  return result;""","""    back.dataset.miniMeaningBack='1';
    body?.prepend(back);
  }
  const scroller=body?.closest('.tp-dialog');if(scroller)scroller.scrollTop=0;
  return result;""")
rep("""      if(bubble&&!selected){
        data.bubbleDays={...data.bubbleDays,[today]:{ids,passed:[],started:false,queue:[]}};
        save(data);
      }""","""      if(bubble){
        const current=load();
        if(!bubbleClean(current.bubbleDays?.[today])){
          current.bubbleDays={...current.bubbleDays,[today]:{ids,passed:[],started:false,queue:[],shownAt:Date.now()}};
          save(current);
        }
      }""")
rep("""    const item = restore(), done = isComplete(item);
    const shell = els('article', 'bwp-shell');""","""    const item = restore(), done = isComplete(item);
    // BANA_MINI_COMPLETED_WORDS_V1: the finished core groups keep their word list like Bubble.
    if(miniHost&&!bubbleView&&!feedback&&view==='quiz'&&groupDone(item))view='study';
    const shell = els('article', 'bwp-shell');""")
rep("""        actions?.append(bwpMiniExamplesButton(host),start);""","""        actions?.append(bwpMiniExamplesButton(host));
        if(groupDone(item)){
          const stamp=els('span','bwp-tag','本組默寫 10/10 ✓');
          stamp.dataset.finished='true';actions?.append(stamp);
        }else actions?.append(start);""")
rep("""      const next = button(done ? '看今日結果' : groupDone(item) ? '看本組結果' : '下一題 ›', () => {""","""      const next = button(miniHost&&groupDone(item) ? '回這組單字 ›' : done ? '看今日結果' : groupDone(item) ? '看本組結果' : '下一題 ›', () => {""")
p.write_text(s)
