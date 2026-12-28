from pathlib import Path
import sys
ROOT=Path(__file__).parent
BULK=(ROOT/'bulk.js').read_text()
def once(s,a,b):
 assert s.count(a)==1, f'expected one {a[:150]} got {s.count(a)}'
 return s.replace(a,b,1)
def patch(s):
 # Read the already published 12/22 receipt, never current TOPIK rows.
 anchor=""" async function read(uid,day){
  guard(uid,day);const s=await refs(uid).get({source:'server'}),doc=server(s,uid,day);
  if(doc[F]==null)return null;
  const state=await topikState(doc);server(s,uid,day);
  return C.validate(doc[F],uid,day,state.topik);
 }"""
 s=once(s,anchor,anchor+"""
 async function readStoryAssigned(uid,day){
  guard(uid,day);const snap=await refs(uid).get({source:'server'}),doc=server(snap,uid,day);
  if(doc[F]==null)return null;
  const r=C.validate(doc[F],uid,day,doc[F].topik);server(snap,uid,day);
  return r.words.map(([ko,zh])=>({ko,zh}));
 }""")
 s=once(s,' return Object.freeze({read,run,watch});\n})();\n// Targeted source correction only.', ' return Object.freeze({read,run,watch,readStoryAssigned});\n})();\n// Targeted source correction only.')
 anchor='  storyReviewDays(){\n    const out=[],cutoff=muse17Day();'
 s=once(s,anchor,'''  storyAssignedDays(){
    const out=[],cutoff=muse17Day(),auth=tpWordsAccount(),uid=auth.uid,blocked=tpWhBlocked(),candidates=new Map();
    const code='STORY_TOPIK_ACCOUNT_PENDING';
    if(!auth.resolved||uid&&(!tpWordsBound(uid,cutoff)||!tpAutoEligible(uid))||!uid&&localStorage.getItem('banaSyncOwner'))
      return [{day:cutoff,scope:'topik',source:'topik',rows:[],error:code}];
    const add=(day,list)=>{
      if(!Number.isInteger(day)||day>cutoff||blocked(day)||!Array.isArray(list)||!list.length)return;
      const rows=list.map(w=>Array.isArray(w)?{ko:w[0],zh:w[1]}:w),key=JSON.stringify(rows.map(w=>[String(w?.ko||'').normalize('NFC').trim(),String(w?.zh||'').normalize('NFC').trim()]));
      const variants=candidates.get(day)||new Map();variants.set(key,rows);candidates.set(day,variants);
    };
    for(const [d,r] of Object.entries(muse17Store.wordDays||{})){
      const day=Number(d);if(!r?.keys?.length||!Number.isInteger(day)||day>cutoff||blocked(day))continue;
      const pool=muse17WordPool(day),saved=new Map((r.topikSyncRowsV1||[]).filter(x=>Array.isArray(x)));
      add(day,r.keys.map(ko=>({ko,zh:saved.get(ko)||pool.get(ko)?.zh||''})));
    }
    if(uid&&tpAutoEligible(uid)){
      for(const r of [...tpWhCloudRows,...(tpWordsVerified?.uid===uid&&tpWordsVerified?.today===cutoff?tpWordsVerified.history||[]:[])])add(r.day,r.rows);
      if(tpWordsVerified?.uid===uid&&tpWordsVerified?.today===cutoff&&tpWordsVerified?.winner)add(cutoff,tpWordsVerified.winner.rows);
    }
    for(const [day,variants] of candidates){
      if(variants.size!==1)out.push({day,scope:'topik',source:'topik',rows:[],error:'STORY_TOPIK_ASSIGNED_CONFLICT'});
      else out.push({day,scope:'topik',source:'topik',rows:variants.values().next().value});
    }
    return out;
  },
'''+anchor)
 anchor='    async storyReviewDays(){\n      const uid=bwpUid(),cutoff=date(),data=load(),out=[];'
 s=once(s,anchor,r'''    async storyAssignedDays(){
      const uid=bwpUid(),cutoff=date(),data=load(),out=[];
      const stamp=day=>Date.parse(day+'T00:00:00Z')/86400000;
      const push=(day,scope,rows)=>{if(/^\d{4}-\d{2}-\d{2}$/.test(day)&&day<=cutoff&&Array.isArray(rows)&&rows.length)out.push({day:stamp(day),scope,source:'daily',rows});};
      if(uid&&!bwpAllowed(uid)||!uid&&localStorage.getItem('banaSyncOwner'))
        return [{day:stamp(cutoff),scope:'daily',source:'daily',rows:[],error:'STORY_DAILY_ACCOUNT_PENDING'}];
      for(const [day,r] of Object.entries(data.days||{})){
        if(day===drelDay||!r?.ids?.length||day>cutoff)continue;
        push(day,'daily',r.ids.map(ko=>({ko,zh:details(r,ko)?.[1]})));
      }
      for(const [day,raw] of Object.entries(data.bubbleDays||{})){
        const r=bubbleClean(raw);if(!r||day>cutoff)continue;
        push(day,'bubble',r.ids.map(ko=>({ko,zh:byWord.get(ko)?.[1]})));
      }
      if(drelDay<=cutoff){
        const saved=dnewSaved(drelDay);
        if(saved?.words?.length===30)push(drelDay,'daily',saved.words.map(([ko,zh])=>({ko,zh})));
        else if(uid&&bwpAllowed(uid)&&window.banaDailyFreshCloud?.readStoryAssigned)try{
          const rows=await window.banaDailyFreshCloud.readStoryAssigned(uid,drelDay);
          if(uid!==bwpUid())return [];
          if(rows?.length)push(drelDay,'daily',rows);
          else if(data.days?.[drelDay]?.ids?.length)out.push({day:stamp(drelDay),scope:'daily',source:'daily',rows:[],error:'STORY_DAILY_RECEIPT_MISSING'});
        }catch{out.push({day:stamp(drelDay),scope:'daily',source:'daily',rows:[],error:'STORY_DAILY_RECEIPT_UNAVAILABLE'});}
        else if(data.days?.[drelDay]?.ids?.length)out.push({day:stamp(drelDay),scope:'daily',source:'daily',rows:[],error:'STORY_DAILY_RECEIPT_UNAVAILABLE'});
      }
      return out;
    },
'''+anchor)
 s=once(s,'function ensureStory(id,job){','function ensureStory(id,job,{onlyMissing=false,localOnly=false}={}){')
 s=once(s,' const cached=job.batch.stories[job.phase];',' const cached=job.batch.stories[job.phase];\n if(onlyMissing&&cached)return Promise.resolve(cached);')
 s=once(s,"const canGenerate=typeof getOpenAiKey==='function'&&getOpenAiKey();\n    // Local story opening", "const canGenerate=!localOnly&&typeof getOpenAiKey==='function'&&getOpenAiKey();\n    // Local story opening")
 a='''     if(canGenerate){try{story=await G.generate({targets,phase,previous,request:provider,timeoutMs:12000,choiceCount:wide?4:0});}catch{story=root.BanaOfflineLockedStory.generate({targets,phase,previous,choiceCount:wide?4:3});}}else story=root.BanaOfflineLockedStory.generate({targets,phase,previous,choiceCount:wide?4:3});'''
 b='''     if(canGenerate){try{story=await G.generate({targets,phase,previous,request:provider,timeoutMs:12000,choiceCount:wide?4:0});}catch{story=root.BanaOfflineLockedStory.generate({targets,phase,previous,choiceCount:wide?4:3});}}
     else try{story=root.BanaOfflineLockedStory.generate({targets,phase,previous,choiceCount:wide?4:3});}
     catch(e){if(!localOnly||phase==='D3'||batch.source==='reading')throw e;story=dailyReviewFallback({source:batch.source,scope:batch.source,day:batch.first},batch.targets,targets,phase,previous,wide,1);}'''
 if a not in s:
  a=a.replace(',choiceCount:wide?4:0','').replace(',choiceCount:wide?4:3','')
  b=b.replace(',choiceCount:wide?4:0','').replace(',choiceCount:wide?4:3','').replace('phase,previous,wide,1);','phase,previous,false,1);')
 s=once(s,a,b)
 s=once(s,'    const current=row.stories[phase];\n    if(current&&JSON.stringify(current)!==JSON.stringify(story)){', '    const current=row.stories[phase];\n    if(onlyMissing&&(current||row.complete?.[phase]||Object.keys(row.answered?.[phase]||{}).length)){if(current)return current;throw Object.assign(Error(\'已作答但原篇不存在，不覆寫\'),{code:\'STORY_ANSWER_WITHOUT_ORIGINAL\'});}\n    if(current&&JSON.stringify(current)!==JSON.stringify(story)){')
 s=once(s,'async function createReview(id,record,rows){','async function createReview(id,record,rows,{onlyMissing=false,localOnly=false,initial=false}={}){')
 s=once(s," const previous=prior.at(-1)?.story||reviewOriginal(id,rows);"," if(onlyMissing&&prior.some(x=>x.story))return prior.find(x=>x.story);\n const previous=initial?null:prior.at(-1)?.story||reviewOriginal(id,rows);")
 s=once(s," const phase=previous?.phase==='D2'?'D7':'D2',reviewVariant=prior.length+1;"," const phase=initial?'D1':previous?.phase==='D2'?'D7':'D2',reviewVariant=prior.length+1;")
 s=once(s," const hasProvider=typeof getOpenAiKey==='function'&&getOpenAiKey();"," const hasProvider=!localOnly&&typeof getOpenAiKey==='function'&&getOpenAiKey();")
 s=once(s," if(previous&&story.paragraphs.map(p=>p.plain).join('|')===previous.paragraphs.map(p=>p.plain).join('|'))"," if(onlyMissing){const already=reviewLoad(id).find(x=>x.key===key&&x.story);if(already)return already;}\n if(previous&&story.paragraphs.map(p=>p.plain).join('|')===previous.paragraphs.map(p=>p.plain).join('|'))")
 s=once(s,"story,createdAt:today(),answers:null};","story,createdAt:today(),answers:null,...(initial?{bulk:true}:{} )};")
 s=once(s,"add({scope:r.scope,day:r.day,kind:'回訪故事',reviewId:r.id,number,createdAt:r.createdAt,rows:r.rows||[],story:r.story,completed:Array.isArray(r.answers),","add({scope:r.scope,day:r.day,kind:r.bulk?'補產故事':'回訪故事',phase:r.bulk?'D1':undefined,reviewId:r.id,number,createdAt:r.createdAt,rows:r.rows||[],story:r.story,completed:Array.isArray(r.answers),")
 s=once(s," if(clean.length)section.append(button('讀這天的單字故事',e=>void openMakeup(source,e.currentTarget,d,clean,scope)));"," if(clean.length)section.append(button('讀這天的單字故事',e=>void openMakeup(source,e.currentTarget,d,clean,scope)));\n section.append(button('一鍵產生全部故事',e=>openBulk(e.currentTarget),'bws-btn'));")
 s=once(s," const b=frame('2027 週期故事複習','只用這一軌當日複習字，每篇最多 6 個，不會改寫舊作答。');"," const b=frame('2027 週期故事複習','只用這一軌當日複習字，每篇最多 6 個，不會改寫舊作答。');\n b.append(button('一鍵產生全部故事',e=>openBulk(e.currentTarget),'bws-btn primary'));")
 s=once(s,"return G.shuffleChoices(G.validate({title:'舊字回訪・'+title,scene,paragraphs,questions}","return G.shuffleChoices(G.validate({title:(phase==='D1'?'單字故事・':'舊字回訪・')+title,scene,paragraphs,questions}")
 s=once(s,"function openStoryHistory(source,trigger,selectedDay=null){",BULK+"\nfunction openStoryHistory(source,trigger,selectedDay=null){")
 s=once(s," const rows=historyEntries(id,source);\n if(!rows.length)"," b.append(button('一鍵產生全部故事',e=>openBulk(e.currentTarget),'bws-btn primary'));\n const rows=historyEntries(id,source);\n if(!rows.length)")
 s=once(s," b.append(button('歷史故事',()=>openStoryHistory(source,trigger),'bws-btn'));\n if(!clean.length)"," b.append(button('歷史故事',()=>openStoryHistory(source,trigger),'bws-btn'),button('一鍵產生全部故事',e=>openBulk(e.currentTarget),'bws-btn primary'));\n if(!clean.length)")
 s=once(s," section.append(button('接著讀單字故事',e=>void open(source,e.currentTarget)));"," section.append(button('接著讀單字故事',e=>void open(source,e.currentTarget)),button('一鍵產生全部故事',e=>openBulk(e.currentTarget),'bws-btn'));")
 s=once(s,"openReviewPicker,open,launchDemo,prepare,receipt,","openReviewPicker,openBulk,open,launchDemo,prepare,receipt,")
 return s
if __name__=='__main__':
 for name in sys.argv[1:]:
  p=Path(name);p.write_text(patch(p.read_text()))
