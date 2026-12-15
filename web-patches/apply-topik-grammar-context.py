from pathlib import Path
import json,re,sys
p=Path(sys.argv[1])
s=p.read_text()
tag="// BANA_TOPIK_DAILY_GRAMMAR_START"
end="// BANA_TOPIK_DAILY_GRAMMAR_END"
start=s.index(tag); stop=s.index(end,start)
a=s[start:stop]
marker="const tpdgContextBank="
if marker in a:
    # Always regenerate from the legacy implementation reapplied upstream, not stacked mutations.
    sys.exit(0)
bank=json.JSONDecoder().raw_decode(a.split("const tpdgBank=",1)[1])[0]
context={}
for line in Path(__file__).with_name("topik-grammar-context.tsv").read_text().splitlines():
    if not line or line.startswith("#"): continue
    id,prompt,raw,tip=line.split("|")
    options=raw.split(",")
    assert len(options)==len(set(options))==4 and prompt.count("___")==1 and tip, line
    context.setdefault(id,[]).append(dict(prompt=prompt,options=options,answer=options[0],tip=tip))
assert context.keys()==bank.keys() and all(len(rows)==4 for rows in context.values())
def replace(old,new,expected=1):
    global a
    n=a.count(old)
    assert n==expected,(old[:150],n)
    a=a.replace(old,new)
replace("const tpdgFive=tpdgKinds.length;", """const tpdgFive=tpdgKinds.length;
const tpdgTen=10;
const tpdgContextReleaseDay=Math.floor(Date.UTC(2026,11,15)/86400000);
const tpdgNewKinds=['暖身 · 用法','暖身 · 形式','易混用法 · 功能','易混用法 · 句意','易混用法 · 找句型','易混用法 · 選句意','語境 · 填空','語境 · 填空','語境 · 填空','語境 · 填空'];
const tpdgLimit=s=>s.version===2?tpdgTen:tpdgFive;
const tpdgKind=(s,slot)=>(s.version===2?tpdgNewKinds:tpdgKinds)[slot];
const tpdgContexts=(version,slot)=>version===2&&slot>=6?4:6;
const tpdgFormat=(s)=>s.version===2?'先考 10 題：2 題暖身、4 題易混用法、4 題語境':'沿用已開始的 5 題';
"""+marker+json.dumps(context,ensure_ascii=False,separators=(",",":"))+";")
replace("""  const records=Array.from({length:tpdgFive},(_,i)=>
    Array.isArray(saved.records?.[i])?saved.records[i].filter(x=>
      Number.isInteger(x?.context)&&x.context>=0&&x.context<6&&typeof x.ok==='boolean').slice(0,6):[]);
  const ledger=Array.isArray(saved.ledger)?saved.ledger.filter(x=>Number.isInteger(x?.skill)&&x.skill>=0&&x.skill<tpdgFive&&
    Number.isInteger(x.context)&&x.context>=0&&x.context<6&&typeof x.missed==='boolean').slice(0,30).map(x=>({...x})):[];
  return {read:Boolean(saved.read),records,ledger,
    usedBefore:Array.from({length:tpdgFive},(_,i)=>Number.isInteger(saved.usedBefore?.[i])?saved.usedBefore[i]:-1),""","""  // Already-started five-question sessions remain playable without reinterpreting old answers.
  const version=saved.version===2||saved.records?.length===tpdgTen?2:
    saved.version===1||saved.records?.some(rows=>Array.isArray(rows)&&rows.length)||muse17Day()<tpdgContextReleaseDay?1:2;
  const slots=version===2?tpdgTen:tpdgFive;
  const records=Array.from({length:slots},(_,i)=>
    Array.isArray(saved.records?.[i])?saved.records[i].filter(x=>
      Number.isInteger(x?.context)&&x.context>=0&&x.context<tpdgContexts(version,i)&&typeof x.ok==='boolean').slice(0,6):[]);
  const ledger=Array.isArray(saved.ledger)?saved.ledger.filter(x=>Number.isInteger(x?.skill)&&x.skill>=0&&x.skill<slots&&
    Number.isInteger(x.context)&&x.context>=0&&x.context<tpdgContexts(version,x.skill)&&typeof x.missed==='boolean').slice(0,60).map(x=>({...x})):[];
  return {version,read:Boolean(saved.read),records,ledger,
    usedBefore:Array.from({length:slots},(_,i)=>Number.isInteger(saved.usedBefore?.[i])?saved.usedBefore[i]:-1),""")
replace("const tpdgMastered=state=>tpdgCount(state)===tpdgFive;","const tpdgMastered=state=>tpdgCount(state)===tpdgLimit(state);")
replace("""  const indices=Array.from({length:tpdgFive},(_,i)=>i);
  const slot=indices.find(i=>!state.records[i].length)??indices
    .filter(i=>!tpdgLearned(state.records[i])&&state.records[i].length<6)
""","""  const span=i=>tpdgContexts(state.version,i);
  const indices=Array.from({length:tpdgLimit(state)},(_,i)=>i);
  const slot=indices.find(i=>!state.records[i].length)??indices
    .filter(i=>!tpdgLearned(state.records[i])&&state.records[i].length<span(i))
""")
replace("""  const all=new Set(state.records.flat().map(x=>x.context));
  const ordered=Array.from({length:6},(_,i)=>(slot+i+state.cycle)%6).filter(i=>!own.has(i));""","""  const isContext=state.version===2&&slot>=6;
  const all=new Set(state.records.flatMap((rows,i)=>(state.version!==2||(i>=6)===isContext)?rows.map(x=>x.context):[]));
  const size=span(slot);
  const ordered=Array.from({length:size},(_,i)=>((isContext?slot-6:slot)+i+state.cycle)%size).filter(i=>!own.has(i));""")
replace("function tpdgQuestion(id,position,cycle){", r"""function tpdgQuestion(id,position,cycle,version=1){
  if(version!==2)return tpdgLegacyQuestion(id,position,cycle);
  const {slot,context}=position, lesson=tpwgCourse.lessons[id], study=tpdgBank[id];
  const q=slot>=6?tpdgContextBank[id][context]:tpdgContext(id,context);
  const ko=text=>'<p class="tpdg-korean" lang="ko">'+e(text)+'</p>';
  const put=(clue,rows,answer,explanation,show,zhChoices=true)=>{
    const choices=tpdgScramble([...new Set(rows)],context+slot*19+cycle*71+id.length*17);
    return {slot,context,q,html:clue,choices,answer,tip:explanation,displayAnswer:show,zhChoices,typed:false};
  };
  if(slot<2){
    const legacy=tpdgLegacyQuestion(id,{slot:slot===0?0:2,context},cycle);
    return {...legacy,slot,zhChoices:slot===0,typed:false};
  }
  if(slot>=6){
    const stem='<p>讀完前後文，再選最適合填入空格的答案。</p>'+q.prompt.split(' / ').map(ko).join('');
    return put(stem,q.options,q.answer,q.tip+' '+lesson.tip,tpdgSentence(q).replaceAll(' / ',' ・ '),false);
  }
  if(slot===2){
    const rows=[id,...study.distractors];
    const parts=q.prompt.replace(/^[^→]*→\s*/u,'').split('___');
    const html='<p>加粗的文法在這句是什麼作用？</p><p class="tpdg-korean" lang="ko">'+e(parts[0])+'<strong>'+e(q.answer)+'</strong>'+e(parts[1])+'</p>';
    return put(html,rows.map(x=>tpdgBank[x].use),study.use,lesson.tip,study.use);
  }
  if(slot===3){
    const original=tpdgLegacyQuestion(id,{slot:3,context},cycle);
    return {...original,slot,html:'<p>不要只看某一個單字，選出整句最符合的意思。</p>'+ko(tpdgSentence(q)),zhChoices:true,typed:false};
  }
  if(slot===4){
    const ids=[id,...study.distractors];
    const rows=ids.map(x=>{
      const example=tpdgContext(x,context);
      return tpdgSentence(example);
    });
    return put('<p>哪一句使用正確的文法來表達這個意思？</p><p>'+e(study.use)+'</p>',rows,rows[0],lesson.tip,rows[0],false);
  }
  const altered=tpdgLegacyQuestion(id,{slot:1,context},cycle);
  return {...altered,slot,html:'<p>先讀懂整句意思，選出符合語意的韓文。</p><p>'+e(tpdgScene(q))+'</p>',zhChoices:false,typed:false};
}
function tpdgLegacyQuestion(id,position,cycle){""")
# Display and grade according to the saved session (v1 or v2).
replace("'每天 2 個，每個先考 5 題；沒答對的換題再考。已掌握 '","'每天 2 個，新練習每個先考 10 題。沒答對的換題再考。已掌握 '")
replace("'・每個先考 5 題，錯題會換題再考'","'・新練習先考 10 題，錯題換題再考'")
replace("tpdgCount(state)+'/5':state.read","tpdgCount(state)+'/'+tpdgLimit(state):state.read")
replace("+'<div class=\"tpdg-actions\">'+\n      (!state.read","+'<div class=\"tpdg-actions\">'+\n      (!state.read") if False else None
replace("e(lesson.exampleZh)+'</p><div class=", "e(lesson.exampleZh)+'</p><p>'+e(tpdgFormat(state))+'</p><div class=")
replace("attempted?'繼續這個小考':'開始 5 題'","attempted?'繼續這個小考':'開始 '+tpdgLimit(state)+' 題'")
replace("const {slot,context}=position,q=tpdgQuestion(id,position,state.cycle);","const {slot,context}=position,q=tpdgQuestion(id,position,state.cycle,state.version),limit=tpdgLimit(state),typed=state.version===1&&slot===4,zh=q.zhChoices??(slot===0||slot===3);")
replace("tpdgKinds[slot]","tpdgKind(state,slot)",4)
replace("(slot+1)+' / 5 題 · '","(slot+1)+' / '+limit+' 題 · '",2)
replace("const answerArea=slot===4","const answerArea=typed")
replace("(slot===0||slot===3?'':' lang=\"ko\"')","(zh?'':' lang=\"ko\"')",2)
replace("(slot===0||slot===3?'正解：':'完整句：')","(zh?'正解：':'完整句：')")
replace("+(slot===4?'<p>空格正解：", "+(typed?'<p>空格正解：")
replace("tpdgCount(state)+'/5</p><div", "tpdgCount(state)+'/'+limit+'</p><div")
replace("feedback?'#tpdgFeedback':slot===4?", "feedback?'#tpdgFeedback':typed?")
replace("if(!position||(position.slot===4)!==typed)return;", "if(!position||(state.version===1&&position.slot===4)!==typed)return;")
replace("const question=tpdgQuestion(id,position,state.cycle);","const question=tpdgQuestion(id,position,state.cycle,state.version);")
# Distinguish archived and new items in review without losing old ledger keys.
replace("'daily-grammar:'+id+':'+skill+':'+context","(version===2?'daily-grammar-v2:':'daily-grammar:')+id+':'+skill+':'+context")
replace("const tpdgPromptId=(id,skill,context)=>","const tpdgPromptId=(id,skill,context,version=1)=>")
replace("tpdgPromptId(id,row.skill,row.context)","tpdgPromptId(id,row.skill,row.context,state.version)",2)
replace("resolved:tpdgLearned(state.records[row.skill]),seenQuestionIds", "version:state.version,resolved:tpdgLearned(state.records[row.skill]),seenQuestionIds")
replace("function tpdgReviewQuestions(grammarId,{skill,excludeIds}={}){","function tpdgReviewQuestions(grammarId,{skill,excludeIds,version=1}={}){")
replace("  const skills=Number.isInteger(skill)&&skill>=0&&skill<tpdgFive?[skill]:[2,1,0,3,4];","  const limit=version===2?tpdgTen:tpdgFive;\n  const skills=Number.isInteger(skill)&&skill>=0&&skill<limit?[skill]:version===2?[6,7,8,9,2,3,4,5,1,0]:[2,1,0,3,4];")
replace("skills.flatMap(slot=>Array.from({length:6}","skills.flatMap(slot=>Array.from({length:tpdgContexts(version,slot)}")
replace("const id=tpdgPromptId(grammarId,slot,context);","const id=tpdgPromptId(grammarId,slot,context,version);")
replace("const entry=tpdgQuestion(grammarId,{slot,context},0), q=entry.q, lesson=tpwgCourse.lessons[grammarId];",r"""const entry=tpdgQuestion(grammarId,{slot,context},0,version), q=entry.q, lesson=tpwgCourse.lessons[grammarId];
    if(version===2){
      const clean=entry.html.replace(/<\/p>/g,' ').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').trim();
      return {id,grammarId,skill:slot,context,prompt:clean,promptZh:'',options:entry.choices.slice(),answerIndex:entry.choices.indexOf(entry.answer),explanation:entry.tip,form:lesson.form};
    }""")
s=s[:start]+a+s[stop:]
# Keep the spaced-review caller on the version that actually produced each mistake.
old="api.getReviewQuestions(row.topic,{...filter,excludeIds:[...badIds]})"
assert s.count(old)==1
s=s.replace(old,"api.getReviewQuestions(row.topic,{...filter,version:base.version,excludeIds:[...badIds]})")
sync_start=s.index("function grammar(raw){")
sync_end=s.index("function priorGrammar(",sync_start)
sync=s[sync_start:sync_end]
sync=sync.replace("const s=obj(raw),records=Array.from({length:5},(_,i)=>arr(s.records?.[i]).filter(x=>","""const s=obj(raw),version=s.version===2||s.records?.length===10?2:1, length=version===2?10:5,
    span=i=>version===2&&i>=6?4:6,records=Array.from({length},(_,i)=>arr(s.records?.[i]).filter(x=>""")
sync=sync.replace("x.context<6&&typeof x.ok","x.context<span(i)&&typeof x.ok")
sync=sync.replace("x.skill<5","x.skill<length").replace("x.context<6&&typeof x.missed","x.context<span(x.skill)&&typeof x.missed").replace(".slice(0,30);",".slice(0,60);")
sync=sync.replace("return {read:s.read===true,records","return {...(version===2?{version}:{}),read:s.read===true,records")
sync=sync.replace("usedBefore:Array.from({length:5}","usedBefore:Array.from({length}")
sync=sync.replace("  const ledger=new Map();","""  if(a.records.length!==b.records.length){
    const modern=a.records.length===10?a:b,legacy=modern===a?b:a;
    const legacyMastered=legacy.records.every(rows=>rows.some(r=>r.ok));
    const modernStarted=modern.records.some(rows=>rows.length);
    const legacyStarted=legacy.records.some(rows=>rows.length);
    const preferred=legacyMastered||(!modernStarted&&legacyStarted)?legacy:modern;
    return {...preferred,read:a.read||b.read};
  }
  const ledger=new Map();""")
sync=sync.replace("return {read:a.read||b.read,records","return {...(a.version===2?{version:2}:{}),read:a.read||b.read,records")
assert "x.context<span(i)" in sync and "x.context<span(x.skill)" in sync and "modernStarted" in sync
s=s[:sync_start]+sync+s[sync_end:]
p.write_text(s)
