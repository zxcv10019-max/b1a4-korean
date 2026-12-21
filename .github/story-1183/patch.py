from pathlib import Path
import sys
root=Path(__file__).parent

def patch(s):
 def rep(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:130],s.count(a))
  s=s.replace(a,b)
 rep('  window.banaDailyWords = {',"""  window.banaDailyWords = {
    storyRows(day){
      if(!bwpValidDay(day))return [];
      const data=load(), item=data.days[day];
      if(!item?.ids?.length)return [];
      const core=item.ids.map(ko=>{const [,zh]=details(item,ko);return {ko,zh};});
      const bubble=bubbleClean(data.bubbleDays?.[day]);
      return core.concat((bubble?.ids||[]).map(ko=>({ko,zh:byWord.get(ko)?.[1]})));
    },
    storyLearned(day){
      const d=load(),out=new Set();
      for(const [k,row] of Object.entries(d.days||{}))if(k<=day)for(const x of row.passed||[])out.add(x);
      for(const [k,row] of Object.entries(d.bubbleDays||{}))if(k<=day)for(const x of bubbleClean(row)?.passed||[])out.add(x);
      return [...out];
    },""")
 anchor='  wordStatus(day){'
 rep(anchor,"""  storyRows(day){
    const r=muse17Store.wordDays?.[day];return tdWords(r,muse17WordPool(day)).map(w=>({ko:w.ko,zh:w.zh}));
  },
  storyFrequency(){
    const count=Object.create(null),key=window.BANAStoryModel?.key;
    if(!key)return count;
    for(const q of Object.values(tpReviewGuide)){
      const keys=new Set((Array.isArray(q?.vocab)?q.vocab:[]).flatMap(v=>Array.isArray(v)&&typeof v[0]==='string'?[key(v[0])]:[]));
      for(const k of keys)if(k)count[k]=(count[k]||0)+1;
    }
    return count;
  },
  storyReadingErrors(day){
    const learned=new Set((window.banaDailyWords?.storyLearned?.(muse17ISOStory(day))||[]).map(k=>window.BANAStoryModel?.key(k)||k));
    for(const [when,r] of Object.entries(muse17Store.wordDays||{}))if(Number(when)<=day)for(const w of [...(r.passed||[]),...(r.passesByMode?.recognition||[]),...(r.passesByMode?.dictation||[])])learned.add(window.BANAStoryModel?.key(w)||w);
    const out=[];
    for(const r of state.history){
      if(!courseP1GenuineResult(r,'read'))continue;
      const when=courseP1ResultDay(r,'read');if(when===null||when>day||when<day-14)continue;
      for(const id of r.ids){
        const q=question(id);if(!q||r.answers?.[id]===q.answer||!Number.isInteger(r.answers?.[id]))continue;
        for(const v of tpReviewGuide[id]?.vocab||[]){
          const [ko,zh]=v;if(!ko||!zh)continue;
          out.push({ko,zh,day:when,learned:learned.has(window.BANAStoryModel?.key(ko)||ko),sentence:q.stimulus||q.prompt,ref:r.id+':'+id});
        }
      }
    }
    for(const item of window.banaOfficialStoryReadingErrors?.(day)||[])
      out.push({...item,learned:learned.has(window.BANAStoryModel?.key(item.ko)||item.ko)});
    return out;
  },
  wordStatus(day){""")
 s=s.replace('?.(muse17ISOStory(day))','?.(banaDistinctDailyDate(day))')
 # Reuse the installed account and logical field-only transaction. Older readers
 # already preserve unknown typed fields in legacy-extra; routing and Rules stay exact.
 rep("window.banaCourseP1Cloud={","""Object.defineProperty(window,'banaStoryAccountProgress',{configurable:true,get(){
  return window.BanaStorySync?.transport({uidNow:v2Uid,refFor:refs,transaction:v2Transaction,storage:localStorage,writeAllowed:()=>window.BanaIntegratedStories?.canWriteStories?.()});
}});
window.banaCourseP1Cloud={""")
 # No historical course evidence or old proof is recalculated. Gate
 # replacement is dormant unless the independently verified switch is enabled.
 rep("  const otherCore=e.dw.done&&e.tw.done;",
     "  const storyToday=window.BanaIntegratedStories?.todayGate?.(day);\n  const otherCore=storyToday==null?e.dw.done&&e.tw.done:storyToday;")
 # The old renderer remains in place. Attach only to successfully opened word views.
 rep('function showNotes(detail,kind,p){',"""function storyAfterOpen(task,day){
  if(day!==now()||!['daily-word-study','topik-word'].includes(task))return;
  const source=task==='daily-word-study'?'daily':'topik';
  const get=()=>source==='daily'?by('banaDailyWordsPage')?.querySelector('.bwp-shell'):
    by('tpBody')?.querySelector('.tp-fox-notebook');
  const attach=()=>{const host=get();if(!host)return false;window.BanaIntegratedStories?.mount(host,source,day);return true;};
  if(attach())return;
  const observer=new MutationObserver(()=>{if(attach())observer.disconnect();});
  observer.observe(document.body,{childList:true,subtree:true});setTimeout(()=>observer.disconnect(),15000);
}
function showNotes(detail,kind,p){""")
 rep("  if(!ok){issue='先繼續先前未交卷的 TOPIK 測驗，這一項不會覆蓋原本作答。';render();}",
     "  if(ok)storyAfterOpen(task,day);\n  if(!ok){issue='先繼續先前未交卷的 TOPIK 測驗，這一項不會覆蓋原本作答。';render();}")
 rep("    const weekly=forestWeekFold(panel,p);if(weekly)panel.append(weekly);\n    panel.append(forestTopikTools());\n    return;",
 """    const weekly=forestWeekFold(panel,p);if(weekly)panel.append(weekly);
    const stories=node('div');
    stories.append(btn('到期故事・每日單字','story-daily',()=>window.BanaIntegratedStories?.open('daily',stories)),
      btn('到期故事・TOPIK 單字','story-topik',()=>window.BanaIntegratedStories?.open('topik',stories)));
    panel.append(stories,forestTopikTools());
    return;""")

 rep("  if(r?.mode!==tpStationReadMode)return result;",
 """  if(r?.mode!==tpStationReadMode)return result;
  queueMicrotask(()=>{try{window.BanaIntegratedStories?.captureReading();}catch{}});""")
 rep("if(article.story.newWords?.length){const extra=node('details','bws-vocab bws-extra');extra.append(node('summary','','閱讀補充 · '+article.story.newWords.length+' 個詞（不列入測驗）'));for(const w of article.story.newWords){",
 """const targetsForGloss=article.targets.flatMap(w=>banaSplitWordVariants(w.term).map(v=>v.text));
const storyExtras=(article.story.newWords||[]).filter(x=>!targetsForGloss.some(t=>norm(t)===norm(x.kr)||window.BanaStoryGenerator?.formOK(x.kr,t)===true));
if(storyExtras.length){const extra=node('details','bws-vocab bws-extra');extra.append(node('summary','','閱讀補充 · '+storyExtras.length+' 個詞（不列入測驗）'));for(const w of storyExtras){""")
 rep('function reviewSave(){',"""window.banaOfficialStoryReadingErrors=(day)=>{
  const out=[];
  for(const p of Object.values(getReview())){
    if(p.side!=='read')continue;
    const when=Date.parse(p.date+'T00:00:00Z')/86400000;
    if(!Number.isInteger(when)||when>day||when<day-14)continue;
    for(const item of p.items){
      if(!Number.isInteger(item.mine)||item.mine===item.right)continue;
      const spans=[item.context,item.prompt,...Object.values(item.option||{})].filter(Boolean);
      for(const v of (item.parsed?.vocab||[])){
        if(!v.ko||!v.zh)continue;
        const sentence=spans.find(t=>t.normalize('NFC').includes(v.ko.normalize('NFC')));
        if(sentence)out.push({ko:v.ko,zh:v.zh,day:when,sentence,ref:'official:'+p.id+':'+item.q});
      }
    }
  }
  return out;
};
function reviewSave(){""")
 rep("  message('已匯入，可以直接展開題目閱讀，不必開官網。',true);",
     "  message('已匯入，可以直接展開題目閱讀，不必開官網。',true);\n  queueMicrotask(()=>{try{window.BanaIntegratedStories?.captureReading();}catch{}});")
 # Narrowly correct existing marked stories without changing their stored versions/scores.
 rep('function tokens(text,targets){text=',"""function originalStoryTokens(text,targets){text=""")
 insert='function passedArticle(article){'
 rep(insert,"""function tokens(text,targets){
 const raw=String(text||'').normalize('NFC'), parts=[], marked=[];
 let plain='',at=0;
 for(const m of raw.matchAll(/\\{\\{(\\d+)\\|([^{}\\n]+)\\}\\}/g)){
  const id=Number(m[1]),form=m[2].trim();plain+=raw.slice(at,m.index);
  marked.push({id,form,at:plain.length});plain+=form;at=m.index+m[0].length;
 }
 plain+=raw.slice(at);
 const valid=marked.filter(x=>{
  const w=targets[x.id];if(!w)return false;
  return banaSplitWordVariants(w.term).some(v=>{
   if(v.text===x.form)return literalHit(plain,x.form,x.at);
   return !/[\\p{L}\\p{N}_]/u.test(plain[x.at-1]||'')&&
     !/[\\p{L}\\p{N}_]/u.test(plain[x.at+x.form.length]||'')&&
     window.BanaStoryGenerator?.formOK(x.form,v.text)===true;
  });
 });
 let from=0;
 for(const x of valid){
  if(x.at<from)continue;
  if(x.at>from)parts.push(...inferTokens(plain.slice(from,x.at),targets));
  parts.push({text:x.form,id:x.id});from=x.at+x.form.length;
 }
 if(from<plain.length)parts.push(...inferTokens(plain.slice(from),targets));
 return {parts,used:new Set(parts.filter(p=>p.id!==undefined).map(p=>p.id))};
}
function legacyArticleCoverage(article){
 const ids=new Set();for(const p of article.story?.paragraphs||[])for(const id of originalStoryTokens(p.kr,article.targets).used)ids.add(id);return ids;
}
function passedArticle(article){""")
 rep('q.correct*100>=q.total*80&&coverage(article).size===n)', 'q.correct*100>=q.total*80&&legacyArticleCoverage(article).size===n)')
 out='\n<style id="bana-story-flow-style">'+(root/'preview.css').read_text()+'</style>\n'
 for name in ['model.js','generator.js','demo.js','sync.js','integration.js']:
  js=(root/name).read_text();assert '</script' not in js.lower()
  out+='<script>\n'+js+'</script>\n'
 # Scripts must be loaded before user actions; existing script closures remain unchanged until then.
 rep('</body>',out+'</body>')
 return s
if __name__=='__main__':Path(sys.argv[2]).write_text(patch(Path(sys.argv[1]).read_text()))
