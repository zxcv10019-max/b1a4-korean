from pathlib import Path
ROOT=Path(__file__).resolve().parent
def patch(s):
 def once(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:100],s.count(a));s=s.replace(a,b,1)
 def swap(a,b,src):
  nonlocal s
  assert s.count(a)==1 and s.count(b)==1,(a,b)
  i=s.index(a);j=s.index(b,i)
  s=s[:i]+(ROOT/src).read_text()+'\n'+s[j:]
 core_start="(function(root){\n'use strict';\nconst DAY='2026-12-22'"
 assert s.count(core_start)==1
 i=s.index(core_start);j=s.index('// BANA_DAILY_DEDICATED_DATE_RECEIPT',i)
 # Pure lexical rules must initialize even when the external Firebase script is offline.
 s=s[:i]+s[j:]
 once('</head>','<script id="bana-fresh-core-1191">\n'+(ROOT/'daily-fresh-candidate.js').read_text()+'\n</script>\n</head>')
 swap('// BANA_DAILY_DEDICATED_DATE_RECEIPT','window.banaDailyMustCloud={','daily-fresh-cloud.js')
 once("const uid=bwpUid(),day=date(),live=()=>dnewScope()&&bwpAllowed(uid)&&uid===bwpUid()&&day===date()&&!!bwpHost()?.isConnected;", "const uid=bwpUid(),day=date(),live=()=>dnewScope()&&savedLocally&&bwpAllowed(uid)&&uid===bwpUid()&&day===date()&&!!bwpHost()?.isConnected;")
 once("     const accepted=await drelApi().run(uid,day,'prepare',null,\n      {stock:[...byWord].map(([ko,v])=>[ko,v[1]]),local:{days:snapshot.days,bubbleDays:raw.bubbleDays||{},wrong:snapshot.check60Wrong}},null,live);",
      """     const visibleTopik=(window.banaCourseP1Topik?.storyRows?.(Date.parse(day+'T00:00:00Z')/86400000)||[]).map(w=>[w.ko,w.zh]);
     const accepted=await drelApi().run(uid,day,'prepare',null,
      {stock:[...byWord].map(([ko,v])=>[ko,v[1]]),visibleTopik,local:{days:snapshot.days,bubbleDays:raw.bubbleDays||{},wrong:snapshot.check60Wrong}},null,live);""")
 once("   if(day===drelDay&&!dailyReleaseQuestion)view.append(button('查看原本的練習',()=>{dnewLegacy=true;draw();},'bwp-review'));",
      """   if(day===drelDay&&!dailyReleaseQuestion){
    view.append(button('查看原本的練習',()=>{dnewLegacy=true;draw();},'bwp-review'));
    if(Number.isSafeInteger(r.heldHistoryCount)){
      const caption=els('small','bwp-sync-status','已核對雲端新字 30 個。歷史詞義未能確認、未選入：'+r.heldHistoryCount+'。');
      if(Number.isSafeInteger(r.provenReviewSlots))caption.textContent+=' 原清單可確認的回訪題：'+r.provenReviewSlots+'。';
      head.append(caption);
    }
   }""")
 once("   host.replaceChildren(view);\n   if(dailyReleaseQuestion)window.banaDictationKeyboard?.focus(host.querySelector('#bwpDailyReleaseAnswer'));",
      """   host.replaceChildren(view);
   if(day===drelDay&&!dailyReleaseQuestion)window.BanaIntegratedStories?.mount(view,'daily',Date.parse(day+'T00:00:00Z')/86400000);
   if(dailyReleaseQuestion)window.banaDictationKeyboard?.focus(host.querySelector('#bwpDailyReleaseAnswer'));""")
 once("  body.querySelector('.tp-fox-nav')?.append(tpWhBtn());",
      """  body.querySelector('.tp-fox-nav')?.append(tpWhBtn());
  const storyDate=Date.parse('2026-12-22T00:00:00Z')/86400000;
  if(muse17WordDay===storyDate&&words.length===30)window.BanaIntegratedStories?.mount(body.querySelector('.tp-fox-notebook'),'topik',storyDate);""")
 once("  const get=()=>source==='daily'?by('banaDailyWordsPage')?.querySelector('.bwp-shell'):",
      """  const get=()=>source==='daily'?by('banaDailyWordsPage')?.querySelector(stamp(day)==='2026-12-22'?'[data-bwp-fixed-daily]':'.bwp-shell'):""")
 once("root.BanaStoryGenerator=Object.freeze({generate,validate,promptFor,formOK,shuffleChoices});\n})(globalThis);",
      "root.BanaStoryGenerator=Object.freeze({generate,validate,promptFor,formOK,shuffleChoices});\n})(globalThis);\n"+(ROOT/'local-story.js').read_text())
 once("   else story=await G.generate({targets:storyTargets(batch),phase,previous:phase==='D2'?(batch.stories.D1||batch.variants?.D1):phase==='D7'?(batch.stories.D2||batch.variants?.D2):null,request:typeof getOpenAiKey==='function'&&getOpenAiKey()?provider:undefined});",
      """   else {
    const targets=storyTargets(batch), previous=phase==='D2'?(batch.stories.D1||batch.variants?.D1):phase==='D7'?(batch.stories.D2||batch.variants?.D2):null;
    const canGenerate=typeof getOpenAiKey==='function'&&getOpenAiKey();
    // Local story opening and saving never wait for the independent cloud-write switch.
    if(targets.length===6&&['daily','topik'].includes(batch.source)){
     story=root.BanaOfflineLockedStory.generate({targets,phase,previous});
    }else story=await G.generate({targets,phase,previous,request:canGenerate?provider:undefined});
   }""")
 once('<meta name="bana-content-version" content="1190">','<meta name="bana-content-version" content="1191">')
 return s

if __name__=='__main__':
 import sys
 src,dst=map(Path,sys.argv[1:3]);dst.write_text(patch(src.read_text()))
