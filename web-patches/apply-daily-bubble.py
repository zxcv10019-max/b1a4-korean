from pathlib import Path
import sys

p=Path(sys.argv[1])
out=p.read_text(encoding='utf-8')
root=Path(__file__).parent

def swap(old,new):
    global out
    assert out.count(old)==1,old
    out=out.replace(old,new,1)

swap('  function poolFor(previous) {\n',(root/'daily-bubble.js').read_text(encoding='utf-8').rstrip()+'\n  function poolFor(previous) {\n')
swap('      if(byWord.has(ko))continue;\n','')
swap('const details = (item, word) => byWord.get(word) || item.custom?.[word]', 'const details = (item, word) => item.custom?.[word] || byWord.get(word)')
swap("const tab = button('', () => selectGroup(group), 'bwp-tab');", """const tab = button('', () => {
        if (!bubbleView) return selectGroup(group);
        bubbleView=false;bubbleFeedback=null;feedback=null;
        if (group!==item.group) return selectGroup(group);
        currentView();draw(true);
      }, 'bwp-tab');""")
swap("String(group === item.group)", "String(!bubbleView && group === item.group)")
swap('      tabs.append(tab);\n    }',"""      tabs.append(tab);
    }
    const bubbleCount=dailyBubblePassed();
    const bubbleTab=button('',()=>{
      if(bubbleView)return;
      bubbleView=true;bubbleFeedback=null;feedback=null;
      draw(true);
    },'bwp-tab');
    bubbleTab.dataset.bwpBubbleTab='true';
    bubbleTab.setAttribute('aria-pressed',String(bubbleView));
    bubbleTab.setAttribute('aria-label','泡泡 10 字・'+bubbleCount+'/10');
    bubbleTab.append(els('b','','泡泡'),els('small','',bubbleCount+'/10'));
    tabs.append(bubbleTab);
    if(bubbleView){
      shell.append(tabs,bwpRequiredPanel(host));
      bubbleRender(shell);
      const sync=els('small','bwp-sync-status',bwpSyncText());sync.dataset.bwpSync='1';head.append(sync);
      host.replaceChildren(shell);
      summary();
      if(moveFocus)host.querySelector('#bwpBubbleAnswer')?.focus({preventScroll:true});
      return;
    }""")
swap("    origin = where;\n    const [, item] = model(true);","    origin = where;\n    bubbleView=false;bubbleFeedback=null;\n    const [, item] = model(true);")
swap("view='study';bwpCycleActiveDay='';","view='study';bwpCycleActiveDay='';bubbleView=false;bubbleFeedback=null;")
swap('    return {days,seen,seenDay:newDay>oldDay?newDay:oldDay};','    return {days,seen,seenDay:newDay>oldDay?newDay:oldDay,bubbleDays:bubbleMerge(remote?.bubbleDays,local.bubbleDays)};')
swap('    return {...local,days,seen:m.seen,dailyMustAlternates};','    return {...local,days,seen:m.seen,dailyMustAlternates,bubbleDays:{...local.bubbleDays,...m.bubbleDays}};')
swap("      const changed=JSON.stringify(current)!==JSON.stringify(incoming)||view==='check45'", "      const bubbleChanged=JSON.stringify(local.bubbleDays?.[date()])!==JSON.stringify(next.bubbleDays?.[date()]);\n      const changed=bubbleChanged||JSON.stringify(current)!==JSON.stringify(incoming)||view==='check45'")
swap("||host.querySelector('#bwpCheckAnswer')?.value)", "||host.querySelector('#bwpCheckAnswer')?.value||bubbleView&&(bubbleFeedback||host.querySelector('#bwpBubbleAnswer')?.value))")
swap("""        if(current)data.days[date()]=current;
        if(JSON.stringify(local)!==JSON.stringify(data))""","""        if(current)data.days[date()]=current;
        if(bubbleView&&bubbleChanged&&local.bubbleDays?.[date()])data.bubbleDays={...data.bubbleDays,[date()]:local.bubbleDays[date()]};
        if(JSON.stringify(local)!==JSON.stringify(data))""")
swap("const dailyMustCheck15Field='_banaDailyMustCheck15V1';","const dailyMustCheck15Field='_banaDailyMustCheck15V1';\nconst dailyMustBubbleField='_banaDailyMustBubbleV1';")
swap('      const value=JSON.stringify([doc?.[dailyMustCloudField],doc?.[dailyMustCheck15Field]]);','      const value=JSON.stringify([doc?.[dailyMustCloudField],doc?.[dailyMustCheck15Field],doc?.[dailyMustBubbleField]]);')
swap('      const [prev,prevCheck]=await Promise.all([topikReviewUnpack(raw),topikReviewUnpack(checkRaw)]);','      const [prev,prevCheck,prevBubble]=await Promise.all([topikReviewUnpack(raw),topikReviewUnpack(checkRaw),topikReviewUnpack(doc?.[dailyMustBubbleField])]);')
swap('      const next=merge(bwpCloudCheckAttach(prev,prevCheck));','      const next=merge({...bwpCloudCheckAttach(prev,prevCheck),bubbleDays:prevBubble});')
swap('      const [progress,check]=bwpCloudCheckSplit(next),write={};','''      const {bubbleDays={},...ordinary}=next;
      const [progress,check]=bwpCloudCheckSplit(ordinary),write={};
      if(JSON.stringify(prevBubble)!==JSON.stringify(bubbleDays)){
        write[dailyMustBubbleField]=await topikReviewPack(bubbleDays);
        if(write[dailyMustBubbleField].length>96000)throw Error('limit');
      }''')
p.write_text(out,encoding='utf-8')
