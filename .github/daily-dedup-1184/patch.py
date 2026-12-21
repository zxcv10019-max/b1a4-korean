def patch(s):
 def put(old,new):
  nonlocal s
  assert s.count(old)==1,(old[:100],s.count(old))
  s=s.replace(old,new)
 start=s.index('<script id="bana-sync-v2-shards-client">')
 stop=s.index('</script>',start)
 shard_before=s[start:stop]
 old_model=s[s.index('  function model(make = false) {'):s.index('  // BANA_DAILY_WORD_WEEKLY_START')]
 put('  function bwpDraftDailyPool(data,day) {',"""  // BANA_DAILY_PRACTICE_DEDUP_1184: collect actual evidence, not merely assigned words.
  function bwpPriorPracticed(data,day){
    if(!bwpValidDay(day))return [];
    const found=new Set();
    const add=(item,w)=>{if(typeof w==='string'&&item?.ids?.includes(w))found.add(w);};
    for(const d of new Set([...Object.keys(data.days||{}),...Object.keys(data.dailyMustAlternates||{})])){
      if(!bwpValidDay(d)||d>=day)continue;
      const variants=Array.isArray(data.dailyMustAlternates?.[d])?data.dailyMustAlternates[d]:[];
      for(const item of [data.days?.[d],...variants]){
        for(const w of [...bwpList(item?.passed),...bwpList(item?.recognition),...bwpList(item?.missed)])add(item,w);
        for(const hit of (Array.isArray(item?.check15?.answers)?item.check15.answers:[]))
          if(Array.isArray(hit))add(item,hit[0]);
      }
    }
    for(const [d,raw] of Object.entries(data.bubbleDays||{})){
      if(!bwpValidDay(d)||d>=day)continue;
      const item=bubbleClean(raw);
      for(const w of [...bwpList(item?.passed),...bwpList(item?.recognition)])add(item,w);
    }
    return [...found];
  }
  function bwpDraftDailyPool(data,day) {""")
 put("      const own = [...pool.textbook.keys()].filter(allowed);","""      const practiced=new Set(bwpPriorPracticed(data,day).map(bwpDailyDistinctKey));
      const seenKeys=new Set([...seen].map(bwpDailyDistinctKey));
      const unpracticed=w=>!practiced.has(bwpDailyDistinctKey(w));
      const fresh=w=>unpracticed(w)&&!seenKeys.has(bwpDailyDistinctKey(w));
      const own = [...pool.textbook.keys()].filter(allowed);""")
 put("      for (const word of own) if (!seen.has(word)) add(word);",
     "      for (const word of own) if (fresh(word)) add(word);")
 put("      for (const word of ordered) if (!seen.has(word)) add(word);","""      for (const word of ordered) if (fresh(word)) add(word);
      // An old assignment without answer evidence is still eligible before optional review.
      for (const word of ordered) if (unpracticed(word)) add(word);""")
 put("""      audioStatus.setAttribute('role', 'status');
      for (const word of groupWords(item)) {""","""      audioStatus.setAttribute('role', 'status');
      const listPriorPractice=new Set(bwpPriorPracticed(load(),bwpLessonDay()).map(bwpDailyDistinctKey));
      for (const word of groupWords(item)) {""")
 put("        if (item.redo.includes(word)) row.append(els('span', 'bwp-redo', '再遇一次'));","""        if (item.redo.includes(word)) row.append(els('span', 'bwp-redo', '再遇一次'));
        else if (listPriorPractice.has(bwpDailyDistinctKey(word))) row.append(els('span', 'bwp-redo', '已練過・回訪'));""")
 assert old_model in s and shard_before in s
 return s
