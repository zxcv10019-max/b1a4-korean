from pathlib import Path
import sys,re

def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8');root=Path(__file__).resolve().parent
 # Refresh the shared renderer after adding rule examples.
 for tag,marker,name in [('script','bana-similar-tips-script','similar-tips.js'),('style','bana-similar-tips-style','similar-tips.css')]:
  replacement='<'+tag+' id="'+marker+'">'+(root/name).read_text(encoding='utf-8')+'</'+tag+'>';s,count=re.subn('<'+tag+' id="'+marker+'">[\\s\\S]*?</'+tag+'>',lambda _:replacement,s,count=1);assert count==1
 if 'bana-rule-similar-example-style' in s:p.write_bytes(s.encode('utf-8'));return
 changes=[("rows.forEach((r,i)=>{if(r.exampleFormat==='qa')","rows.forEach((r,i)=>{if(r.exampleFormat==='similar'&&window.banaSimilarTips){banaSimilarTips.mountRuleExample(ctx,r,i,rows,host,{changed:()=>changed(ctx),structural:run=>structural(ctx,run)});return}if(r.exampleFormat==='qa')"),
 ("mode.onchange=()=>{r.exampleMode=mode.value;expanded=false;updateMode();changed(ctx)};","mode.onchange=()=>{if(mode.value==='comparison'){structural(ctx,()=>{r.exampleFormat='similar';r.similarPair??={id:id(),relation:'=',firstKr:r.base||r.kr||'',firstZh:r.zh||'',secondKr:r.base?r.kr||'':r.equivalents?.[0]?.kr||'',secondZh:r.zh||'',firstKrHighlights:r.base?r.baseHighlights||[]:r.krHighlights||[],secondKrHighlights:r.base?r.krHighlights||[]:r.equivalents?.[0]?.krHighlights||[]}});return}r.exampleMode=mode.value;expanded=false;updateMode();changed(ctx)};"),
 ("if(e.exampleFormat==='qa')return qaExampleHTML(e);","if(e.exampleFormat==='similar'&&window.banaSimilarTips)return banaSimilarTips.ruleExampleHTML(e);if(e.exampleFormat==='qa')return qaExampleHTML(e);"),
 ("(s.ruleExamples||[]).some(r=>r.base||r.kr||r.zh||r.answerZh||","(s.ruleExamples||[]).some(r=>r.base||r.kr||r.zh||r.answerZh||r.similarPair&&['firstKr','firstZh','secondKr','secondZh'].some(k=>r.similarPair[k])||"),
 ("(e.changeSteps||[]).some(v=>str(v.kr).trim()));return entries.length?","(e.changeSteps||[]).some(v=>str(v.kr).trim())||e.similarPair&&['firstKr','firstZh','secondKr','secondZh'].some(k=>str(e.similarPair[k]).trim()));return entries.length?"),
 ("!(unit.ruleExamples||[]).some(e=>e.base||e.kr||e.zh||(e.changeSteps||[]).some(v=>v.kr))","!(unit.ruleExamples||[]).some(e=>e.base||e.kr||e.zh||(e.changeSteps||[]).some(v=>v.kr)||e.similarPair&&['firstKr','firstZh','secondKr','secondZh'].some(k=>e.similarPair[k]))"),
 ("(data.exampleFormat==='qa'?'問答例句 ':'例句 ')","(data.exampleFormat==='qa'?'問答例句 ':data.exampleFormat==='similar'?'說法對照 ':'例句 ')"),
 ("str(data.kr||data.base||'尚未填寫')","str(data.similarPair?.firstKr||data.kr||data.base||'尚未填寫')")]
 for old,new in changes:
  assert s.count(old)==1,'Rule comparison integration changed: '+old;s=s.replace(old,new,1)
 start=s.index('function ruleExamplesEditor(');end=s.index('\nfunction ',start+1);part=s[start:end];old="[['plain','一般例句'],['variation','變化例句']]";assert part.count(old)==1;part=part.replace(old,"[['plain','一般例句'],['variation','變化例句'],['comparison','說法對照']]",1);s=s[:start]+part+s[end:]
 s=s.replace('</head>','<style id="bana-rule-similar-example-style">.bstc-rule-example .cb-example-register{width:100%}</style>\n</head>',1);p.write_bytes(s.encode('utf-8'))

if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
