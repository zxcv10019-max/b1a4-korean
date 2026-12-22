from pathlib import Path
import sys
def patch(html):
 a=html.index('/* BANA story vocabulary – no writes to legacy decks, grades, or sync. */')
 z=html.index('</script>',a)
 s=html[a:z]
 def one(x,y):
  nonlocal s
  assert s.count(x)==1,x
  s=s.replace(x,y,1)
 one("const storage=id=>'bana_story_progress_account_preview_v2:'+encodeURIComponent(id);","""const storage=id=>'bana_story_progress_account_preview_v2:'+encodeURIComponent(id);
const pendingKey=id=>storage(id)+':pending';
const pending=id=>{try{return localStorage.getItem(pendingKey(id))==='1';}catch{return false;}};
const markPending=id=>{if(owner()===id)try{localStorage.setItem(pendingKey(id),'1');}catch{}};
const storyCode=(e,fallback='STORY_GENERATE')=>/^[A-Z][A-Z0-9_]{2,45}$/.test(e?.code||'')?e.code:fallback;""")
 one("if(push&&!await canWriteStories())throw Error('story-progress-writes-off');","if(push&&(!pending(id)||!await canWriteStories()))return false;")
 one("""const remote=await (push?t.submit(id,load(id)):t.read(id));
 const state=S.withLocal(load(id),remote);
 if(!write(id,state))throw Error('無法記下故事進度，其他學習紀錄沒變。');
 return true;""",""" const sent=load(id);
 const remote=await (push?t.submit(id,sent):t.read(id));
 const current=load(id),state=S.withLocal(current,remote);
 if(!write(id,state))throw Error('story-local-storage');
 if(push&&JSON.stringify(current)===JSON.stringify(sent))try{localStorage.removeItem(pendingKey(id));}catch{}
 return !pending(id);""")
 one("if(id!=='device')await syncProgress(id);","if(id!=='device')await syncProgress(id,{push:pending(id)});")
 one("""   if(!await canWriteStories())throw Error('story-progress-writes-off');
   await syncProgress(id);
   if(view!==pending)return;
   const p=prepare(source);
   if(p.jobs.length)await syncProgress(id,{push:true}); // freeze the shared assignment before drawing""","""   // Do not wait on cloud for local practice. Already queued answers flush separately.
   if(view!==pending||owner()!==id)return;
   prepare(source);""")
 one("""   frame('無法確認故事進度','沒有覆寫原本的學習紀錄。'+(e.message==='story-assignment-conflict'?'兩台裝置的故事題組不同，先保留各自進度。':e.message==='story-progress-writes-off'?'新故事同步目前已暫停；原本的單字練習照常。':'請確認帳號同步後再試。'))
    .append(button('重試',()=>void open(source,trigger)));""","""   frame('無法開啟這組故事','既有單字練習不受影響。錯誤代碼：'+storyCode(e,'STORY_LOCAL_OPEN'));""")
 one("""  if(e.code!=='NO_PROVIDER')b.append(button('重試',()=>void start(v)));""","""  b.append(tag('p','錯誤代碼：'+storyCode(e)));""")
 one(""" if(!v.demo){
   v.busy=true;
   frame('正在確認故事進度','只同步這組故事的作答和掌握，不更新其他學習紀錄。');
   try{v.synced=await syncProgress(v.id,{push:true});}
   catch{if(view===v)frame('故事進度尚未同步','本機作答已保留。原學習紀錄沒變；另一台暫時不能接續這組。').append(button('重試同步',()=>void finish(v)));return;}
   finally{v.busy=false;}
   if(view!==v)return;
 }
 v.stage='done';show(v);""",""" if(!v.demo)markPending(v.id);
 v.stage='done';show(v);
 if(!v.demo){
   try{v.synced=await syncProgress(v.id,{push:true});}
   catch(e){v.syncConflict=e?.message==='story-assignment-conflict';}
   if(view===v&&v.stage==='done')show(v);
 }""")
 one("'這個階段已記在本機。'","'這個階段已存本機，等待同步。'")
 one("""  if(!await canWriteStories())throw Error('writes-off');
  await syncProgress(id);
  if(view!==v)return;""","""  if(view!==v||id!==owner())return;""")
 one(""" return v.demo||write(v.id,s);""",""" if(v.demo)return true;
 if(!write(v.id,s))return false;
 markPending(v.id);return true;""")
 out=html[:a]+s+html[z:]
 def guarded(old,new):
  nonlocal out
  assert out.count(old)==1,old
  out=out.replace(old,new,1)
 guarded("""if(!literal||!meanings.includes(norm(choices[answer]))||choices.some((x,i)=>i!==answer&&meanings.includes(norm(x))))throw Error('認讀的原句、詞義或選項不一致');""","""if(!literal||!meanings.includes(norm(choices[answer]))||choices.some((x,i)=>i!==answer&&meanings.includes(norm(x)))) {
     const optionIndices=choices.flatMap((x,i)=>meanings.includes(norm(x))?[i]:[]);
     const code=!literal?'STORY_CONTEXT_SENTENCE':!optionIndices.includes(answer)?'STORY_CONTEXT_MEANING':'STORY_CONTEXT_AMBIGUOUS';
     const matchingSentenceIndices=paragraphs.flatMap((p,i)=>p.marks.some(m=>m.id===id)?[i]:[]);
     throw Object.assign(Error('認讀的原句、詞義或選項不一致'),{code,diagnostic:{targetIndex:id,matchingSentenceIndices,optionIndices,selectedAnswer:answer}});
   }""")
 guarded("""if(!row.answered[p]&&incoming.answered[p])row.answered[p]=incoming.answered[p];""","""if(row.answered[p]&&incoming.answered[p]&&!same(row.answered[p],incoming.answered[p]))throw Error('story-assignment-conflict');
       if(!row.answered[p]&&incoming.answered[p])row.answered[p]=incoming.answered[p];""")
 guarded('<style id="bana-daily-forest-layout-1188">','''<style id="bana-daily-forest-layout-1188">
 html body #banaDailyWordsPage .bwp-shell,html body #banaDailyWordsPage .bwp-shell *,
 html body #tpBody[data-bwp-mini] .bwp-shell,html body #tpBody[data-bwp-mini] .bwp-shell *,
 html body #banaStoryFlowDialog#banaStoryFlowDialog,html body #banaStoryFlowDialog#banaStoryFlowDialog *{
 font-family:"Noto Sans TC","Noto Sans KR","Microsoft JhengHei","Malgun Gothic",system-ui,sans-serif!important
 }
 ''')
 return out
if __name__=='__main__':
 src,dst=sys.argv[1:]
 Path(dst).write_text(patch(Path(src).read_text()))
