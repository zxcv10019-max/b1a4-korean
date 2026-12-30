from pathlib import Path
import sys
base=Path(__file__).resolve().parent
source=(base/'source.js').read_text()
ui=(base/'ui.js').read_text()
css=(base/'style.css').read_text()
helper=r"""
// BANA_STORY_CONTEXT_1240: only in this view; does not change story model, receipts, or sync.
function storyContextOwner1240(v){
 try{
  if(v.demo)return true;
  const uid=root.banaDailyMustCloud?.uid?.(),id=owner();
  if(!uid)return id==='device'&&v.id==='device';
  return uid===id&&isStoryOwner(v.id)&&localStorage.getItem('banaSyncOwner')===uid&&['banaDailyMustLegacyOwnerV1','banaTopikTodayOwnerV1','banaTopikPracticeOwnerV1'].every(k=>!localStorage.getItem(k)||localStorage.getItem(k)===uid);
 }catch{return false;}
}
function storyContextMount1240(b,v,story,targets,phase){
 if(phase!=='D1'||root.Bana2027Season?.vocabularyWeekend?.(today()))return null;
 const guard=()=>storyContextOwner1240(v);
 if(!guard())return tag('p','帳號來源尚未核實，活用題略過；原故事題目照常作答。','bws-muted');
 let snapshot=null;
 try{if(!v.demo&&root.banaDailyMustCloud?.uid?.()&&guard())snapshot=root.banaCourseP0?.snapshot?.()||null;}catch{}
 try{return root.BanaStoryPractice1240?.mount?.(b,v,{story,targets,phase,snapshot,guard})||null;}catch{return tag('p','活用題暫無可核實來源，原故事題目照常作答。','bws-muted');}
}
function storyContextCorrection1240(b,v){
 try{const x=root.BanaStoryPractice1240?.correction?.(v,()=>storyContextOwner1240(v));if(x)b.append(x);}catch{}
}
"""
for file in sys.argv[1:]:
    p=Path(file)
    s=p.read_text()
    assert '<meta name="bana-content-version" content="1239">' in s
    assert 'BANA_LANGUAGE_LAB_1239' in s and 'BANA_WORD_ARCHIVE_1238' in s
    assert 'BANA_STORY_CONTEXT_1240:' not in s
    def swap(a,b):
        global s
        assert s.count(a)==1,(file,s.count(a),a[:120])
        s=s.replace(a,b,1)
    swap("function show(v){\n const batch=v.job.batch,phase=v.job.phase,short=shortPhase1230(phase);",helper+"\nfunction show(v){\n const batch=v.job.batch,phase=v.job.phase,short=shortPhase1230(phase);")
    swap("  const status=tag('p');status.setAttribute('role','status');b.append(qwrap,status,button(short?'交卷看訂正':'交卷後看中文',()=>{","  const status=tag('p');status.setAttribute('role','status');b.append(qwrap);const extra=typeof storyContextMount1240==='function'?storyContextMount1240(b,v,v.story,batch.targets,phase):null;if(extra)b.append(extra);b.append(status,button(short?'交卷看訂正':'交卷後看中文',()=>{")
    swap("    v.stage='practice';show(v);\n  },'bws-btn primary'));return;","    if(!short)root.BanaStoryPractice1240?.submitted?.(v);v.stage='practice';show(v);\n  },'bws-btn primary'));return;")
    swap("items.forEach(({q,i},position)=>grade.append(tag('p',(position+1)+'. '+(correct[i]?'✓ ':'混淆：')+q.choices[q.answer]+'。'+q.explanation)));b.append(grade);","items.forEach(({q,i},position)=>grade.append(tag('p',(position+1)+'. '+(correct[i]?'✓ ':'混淆：')+q.choices[q.answer]+'。'+q.explanation)));b.append(grade);if(!short&&typeof storyContextCorrection1240==='function')storyContextCorrection1240(b,v);")
    swap("  story.questions.forEach((q,i)=>b.append(tag('p',(i+1)+'. '+(r.answers[i]===q.answer?'答對':'答錯')+'・'+q.choices[q.answer]+'。'+q.explanation)));","  story.questions.forEach((q,i)=>b.append(tag('p',(i+1)+'. '+(r.answers[i]===q.answer?'答對':'答錯')+'・'+q.choices[q.answer]+'。'+q.explanation)));if(typeof storyContextCorrection1240==='function')storyContextCorrection1240(b,v);")
    swap(" const status=tag('p');status.setAttribute('role','status');\n b.append(qwrap,status,button('交卷後看中文',()=>{"," const status=tag('p');status.setAttribute('role','status');\n b.append(qwrap);const extra=typeof storyContextMount1240==='function'?storyContextMount1240(b,v,story,targets,'D1'):null;if(extra)b.append(extra);b.append(status,button('交卷後看中文',()=>{")
    swap("  v.attempt={...r,answers:answer};drawReview(v);","  root.BanaStoryPractice1240?.submitted?.(v);v.attempt={...r,answers:answer};drawReview(v);")
    swap("v.attempt=attempt;v.reviewStage='study';v.responses={};drawReview(v);","v.attempt=attempt;v.reviewStage='study';v.responses={};delete v.contextPractice1240;drawReview(v);")
    i=s.rindex('</body>')
    s=s[:i]+'<style id="bana-story-context-1240-css">\n'+css+'\n</style>\n<script id="bana-story-context-1240-source">\n'+source+'\n</script>\n<script id="bana-story-context-1240-ui">\n'+ui+'\n</script>\n'+s[i:]
    p.write_text(s)
    print('BANA 1240 story context + compact story reading candidate:',p)
