from pathlib import Path
import sys

EDITOR=r'''r.changeSteps=Array.isArray(r.changeSteps)?r.changeSteps:[];
 const firstLabel=labeled('第一步標註（選填）',input(ctx,r.krStageLabel,v=>r.krStageLabel=v,{label:'第一步標註',placeholder:'例如：現在式'}));firstLabel.classList.add('cb-first-step-label');grid.querySelector('.cb-example-primary').before(firstLabel);
 const chain=el('section','cb-change-steps');chain.append(el('small','','後續變化步驟'));
 r.changeSteps.forEach((step,j)=>{step.id??=id();const box=el('section','cb-change-step-editor');box.dataset.changeStepId=step.id;const head=el('header','cb-change-step-head');head.append(el('b','','↓ 步驟 '+(j+2)),controls(ctx,r.changeSteps,j,()=>{if((step.kr||step.label)&&!confirm('刪除這個變化步驟？'))return;structural(ctx,()=>r.changeSteps.splice(j,1))}));box.append(head,labeled('步驟標註（選填）',input(ctx,step.label,v=>step.label=v,{label:'步驟標註 '+(j+2),placeholder:'例如：過去式／正式過去式'})),coloredField(step,'kr','變化形式 '+(j+2)));chain.append(box)});
 const addStep=button('＋新增變化步驟',()=>structural(ctx,()=>r.changeSteps.push({id:id(),label:'',kr:''})));addStep.dataset.addChangeStep='1';chain.append(addStep);grid.querySelector('.cb-example-shared-zh').before(chain);
 '''

READER=r'''function ruleExamplesHTML(b){const entries=(b.ruleExamples||[]).filter(e=>str(e.usageCondition).trim()||str(e.base).trim()||str(e.kr).trim()||str(e.zh).trim()||str(e.answerZh).trim()||(e.answerVariants||[]).some(v=>str(v.kr).trim())||(e.equivalents||[]).some(v=>str(v.kr).trim())||(e.changeSteps||[]).some(v=>str(v.kr).trim()));return entries.length?'<div class="cb-rule-examples-read"><small>例句</small>'+entries.map(e=>{
 if(e.exampleFormat==='qa')return qaExampleHTML(e);
 const heading=(str(e.usageCondition).trim()?'<div class="cb-example-condition-read">'+compactRuleExample(e.usageCondition,e.usageConditionHighlights||[])+'</div>':'')+(['formal','spoken'].includes(e.register)?'<span class="cb-example-register-label cb-register-'+e.register+'">'+(e.register==='formal'?'正式說法':'口語說法')+'</span>':'');
 const meaning=str(e.zh).trim()?'<div class="cb-formula-translation cb-rule-example-zh" lang="zh-Hant">'+compactRuleExample(e.zh,e.zhHighlights||[])+'</div>':'';
 if(e.exampleMode==='plain'||(e.exampleMode!=='variation'&&!['formal','spoken'].includes(e.register)))return '<div class="cb-rule-example-read cb-plain-example-read">'+heading+(str(e.kr).trim()?'<div class="cb-rule-example-kr" lang="ko">'+compactRuleExample(e.kr,e.krHighlights||[])+'</div>':'')+meaning+'</div>';
 const forms=[...(str(e.kr).trim()?[{text:e.kr,highlights:e.krHighlights||[]}]:[]),...(e.equivalents||[]).filter(v=>str(v.kr).trim()).map(v=>({text:v.kr,highlights:v.krHighlights||[]}))],nodes=[];
 if(str(e.base).trim())nodes.push('<div class="cb-example-base-read">'+compactRuleExample(e.base,e.baseHighlights||[])+'</div>');
 if(forms.length)nodes.push((str(e.krStageLabel).trim()?'<small class="cb-step-label">'+compactRuleExample(e.krStageLabel,[])+'</small>':'')+'<div class="cb-example-result">'+forms.map((v,i)=>(i?'<span class="cb-example-relation">＝</span>':'')+'<span>'+compactRuleExample(v.text,v.highlights)+'</span>').join('')+'</div>');
 for(const step of e.changeSteps||[])if(str(step.kr).trim())nodes.push('<div class="cb-change-step-read">'+(str(step.label).trim()?'<small class="cb-step-label">'+compactRuleExample(step.label,[])+'</small>':'')+'<div>'+compactRuleExample(step.kr,step.krHighlights||[])+'</div></div>');
 return '<div class="cb-rule-example-read">'+heading+(nodes.length?'<div class="cb-rule-example-kr cb-example-forms cb-example-vertical" lang="ko">'+nodes.join('<span class="cb-example-down" aria-label="變成">↓</span>')+'</div>':'')+meaning+'</div>';
 }).join('')+'</div>':''}
'''

def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8')
 if 'bana-example-chain-style' in s:return
 old="let expanded=false;const retained=button("
 assert s.count(old)==1;s=s.replace(old,EDITOR+old,1)
 old=".cb-example-base,.cb-example-equivalents,[data-add-equivalent]"
 assert s.count(old)==1;s=s.replace(old,old+",.cb-first-step-label,.cb-change-steps",1)
 old="hasOld=!!(str(r.base).trim()||(r.equivalents||[]).some(v=>str(v.kr).trim()))"
 assert s.count(old)==1;s=s.replace(old,"hasOld=!!(str(r.base).trim()||(r.equivalents||[]).some(v=>str(v.kr).trim())||(r.changeSteps||[]).some(v=>str(v.kr).trim()))",1)
 old="const filled=()=>r.usageCondition||r.base||r.kr||r.zh||(r.equivalents||[]).some(v=>v.kr);"
 assert s.count(old)==1;s=s.replace(old,old[:-1]+"||(r.changeSteps||[]).some(v=>v.kr||v.label);",1)
 old="(s.ruleExamples||[]).some(r=>r.base||r.kr||r.zh||r.answerZh||"
 assert s.count(old)==1;s=s.replace(old,"(s.ruleExamples||[]).some(r=>r.base||r.kr||r.zh||r.answerZh||(r.changeSteps||[]).some(v=>v.kr)||",1)
 old="!(unit.ruleExamples||[]).some(e=>e.kr||e.zh)"
 assert s.count(old)==1;s=s.replace(old,"!(unit.ruleExamples||[]).some(e=>e.base||e.kr||e.zh||(e.changeSteps||[]).some(v=>v.kr))",1)
 start=s.index('function ruleExamplesHTML(');end=s.index('\nfunction ',start+1);s=s[:start]+READER.rstrip()+s[end:]
 s=s.replace('</head>','''<style id="bana-example-chain-style">
.cb-change-steps{display:grid;gap:6px;padding:7px;border:1px dashed #d6e2c9;border-radius:8px}.cb-change-steps[hidden],.cb-first-step-label[hidden]{display:none!important}.cb-change-step-editor{padding:6px;border-radius:7px;background:#f1f5eb;min-width:0}.cb-change-step-head{display:flex;justify-content:space-between;align-items:center;gap:5px;font-size:12px}.cb-step-label{display:block;color:#879878;font-size:11px;line-height:1.4}.cb-change-step-read{white-space:pre-wrap;overflow-wrap:anywhere}
</style>\n</head>''',1);p.write_bytes(s.encode('utf-8'))

if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
