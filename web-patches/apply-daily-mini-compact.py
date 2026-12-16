from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text()
if "BANA_DAILY_MINI_COMPACT_V1" in s: raise SystemExit
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
css="""<style id="bwpMiniCompact">
/* BANA_DAILY_MINI_COMPACT_V1 */
html.bana-mini-study #tpMask[data-mini-view="daily"] .bana-mini-head{padding:7px 10px;background:#fbf7eb;border-color:#e3e4d5}
html.bana-mini-study #tpMask[data-mini-view="daily"] .bana-mini-head > :is(small,.bana-mini-fox){display:none}
html.bana-mini-study #tpMask[data-mini-view="daily"] .bana-mini-head > h1{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
html.bana-mini-study #tpMask[data-mini-view="daily"] .bana-mini-head nav button{min-height:30px;padding:3px 11px;font-size:12px}
html.bana-mini-study #tpBody[data-bwp-mini]{padding:7px 8px 12px}
#tpBody[data-bwp-mini] .bwp-shell{margin:0;padding:6px;border-radius:12px;box-shadow:none}
#tpBody[data-bwp-mini] .bwp-head{gap:4px;padding-bottom:4px}
#tpBody[data-bwp-mini] .bwp-head-copy{flex:1 1 130px;min-width:0}
#tpBody[data-bwp-mini] .bwp-head-copy small{display:none}
#tpBody[data-bwp-mini] .bwp-head h1{font-size:15px}
#tpBody[data-bwp-mini] .bwp-sync-status{font-size:10px}
#tpBody[data-bwp-mini] .bwp-shell button{min-height:30px;height:auto;padding:3px 7px;font-size:12px}
#tpBody[data-bwp-mini] .bwp-tabs{margin:4px 0;gap:4px}
#tpBody[data-bwp-mini] .bwp-shell:has(> .bwp-quiz,> .bwp-result[role="status"],> [data-bwp-bubble][data-quiz="true"]) .bwp-tabs{display:none}
#tpBody[data-bwp-mini] .bwp-shell:has(> [data-bwp-bubble][data-quiz="true"]) > .bwp-required{display:none}
#tpBody[data-bwp-mini] :is(.bwp-intro,.bwp-required){padding:4px 6px;margin:4px 0;gap:5px}
#tpBody[data-bwp-mini] .bwp-intro .bwp-art{width:26px;height:26px}
#tpBody[data-bwp-mini] .bwp-intro p{display:none}
#tpBody[data-bwp-mini] .bwp-intro h2{font-size:13px}
#tpBody[data-bwp-mini] .bwp-list{gap:4px;margin:4px 0}
#tpBody[data-bwp-mini] .bwp-word{padding:0;min-height:38px;box-sizing:border-box;border-radius:12px;border-color:#e5ddcb;background:#f6efdf}
#tpBody[data-bwp-mini] .bwp-word:nth-child(even){background:#edf0e2;border-color:#e0e6d7}
#tpBody[data-bwp-mini] .bwp-word-line{display:grid;align-items:stretch;grid-template-columns:minmax(0,1fr) 30px minmax(0,1fr);gap:0;min-height:36px}
#tpBody[data-bwp-mini] .bwp-word-line[data-bwp-masked="ko"]{grid-template-columns:minmax(0,1fr)}
#tpBody[data-bwp-mini] .bwp-word-line[data-bwp-masked="zh"]{grid-template-columns:minmax(0,1fr) 30px}
#tpBody[data-bwp-mini] .bwp-word-line :is(strong,.bwp-meaning){display:grid;align-content:center;padding:3px 7px;min-width:0;font-size:13px;line-height:1.35;overflow-wrap:anywhere}
#tpBody[data-bwp-mini] .bwp-word-line .bwp-meaning{border-left:1px solid #dbe0ce}
#tpBody[data-bwp-mini] .bwp-word-line[data-bwp-masked="ko"] .bwp-meaning{border:0}
#tpBody[data-bwp-mini] .bwp-word-line .bwp-heart{width:28px;height:29px;min-height:29px;margin:auto 0;padding:0;font-size:17px;border:0}
#tpBody[data-bwp-mini] .bwp-word-line .bwp-redo{grid-column:1/-1;justify-self:start;margin:0 6px 3px}
#tpBody[data-bwp-mini][data-bwp-examples="false"] .bwp-example{display:none}
#tpBody[data-bwp-mini] .bwp-example{padding:0 7px 3px}
#tpBody[data-bwp-mini] .bwp-cover-actions{margin:3px 0;gap:4px}
#tpBody[data-bwp-mini] :is(.bwp-quiz,.bwp-result){margin:4px 0;padding:6px 8px;gap:4px}
#tpBody[data-bwp-mini] .bwp-prompt{font-size:16px;margin:4px 0}
#tpBody[data-bwp-mini] .bwp-quiz input{min-height:34px;margin-bottom:4px;padding:4px 7px}
</style>"""
rep('<script id="bwpScript">',css+'\n<script id="bwpScript">')
rep("  let dailyCover='';","""  let dailyCover='',miniExamples=false;
  function bwpMiniExamplesButton(host){
    const action=button(miniExamples?'收起例句':'看例句',()=>{
      miniExamples=!miniExamples;
      host.dataset.bwpExamples=String(miniExamples);
      action.textContent=miniExamples?'收起例句':'看例句';
      action.setAttribute('aria-pressed',String(miniExamples));
    },'bwp-review');
    action.dataset.bwpExampleToggle='1';
    action.setAttribute('aria-pressed',String(miniExamples));
    return action;
  }""")
rep("      delete miniHost.dataset.bwpMini;","      delete miniHost.dataset.bwpMini;delete miniHost.dataset.bwpExamples;")
rep("    const item = restore(), done = isComplete(item);","""    if(miniHost)host.dataset.bwpExamples=String(miniExamples);
    const item = restore(), done = isComplete(item);""")
rep("      shell.append(list, audioStatus);\n      const start", "      const start")
rep("      shell.append(start);\n    } else if (feedback)", """      if(miniHost){
        const actions=shell.querySelector('.bwp-cover-actions');
        actions?.append(bwpMiniExamplesButton(host),start);
        shell.append(list,audioStatus);
      }else shell.append(list,audioStatus,start);
    } else if (feedback)""")
# Put the quiz and example controls ahead of the ten rows, keeping full-size ordering intact.
rep("""      if(start&&bwpCarryDay&&miniHost)stage.append(start);
      stage.append(list,status);
      if(start&&!(bwpCarryDay&&miniHost))stage.append(start);""","""      if(miniHost){
        const controls=els('div','bwp-cover-actions');
        controls.append(bwpMiniExamplesButton(miniHost));
        if(start)controls.append(start);
        stage.firstElementChild.after(controls);
      }
      stage.append(list,status);
      if(start&&!miniHost)stage.append(start);""")
rep("      shell.append(tabs);if(!bwpCarryDay)shell.append(bwpRequiredPanel(host));\n      bubbleRender(shell);",
    "      shell.append(tabs);if(!bwpCarryDay&&!miniHost)shell.append(bwpRequiredPanel(host));\n      bubbleRender(shell);\n      if(!bwpCarryDay&&miniHost)shell.append(bwpRequiredPanel(host));")
rep("      if(!bwpCarryDay)shell.append(bwpRequiredPanel(host));\n    }\n    if(checks){",
    "      if(!bwpCarryDay&&!miniHost)shell.append(bwpRequiredPanel(host));\n    }\n    if(checks){")
rep("""    if (!savedLocally) shell.append(els('p', 'bwp-hint', '這個裝置目前無法儲存，重開後可能不會保留進度。'));""","""    if(miniHost&&!bwpCarryDay&&!checks&&view==='study')shell.append(bwpRequiredPanel(host));
    if (!savedLocally) shell.append(els('p', 'bwp-hint', '這個裝置目前無法儲存，重開後可能不會保留進度。'));""")
rep("    stage.dataset.bwpBubble='true';","    stage.dataset.bwpBubble='true';stage.dataset.quiz=String(Boolean(bubbleFeedback||row.started&&row.passed.length<bubbleSize));")
p.write_text(s)
