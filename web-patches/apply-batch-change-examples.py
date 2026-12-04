from pathlib import Path
import sys

HELPERS=r'''function parseChangeExamples(text){
 const rows=[],invalid=[];str(text).split(/\r\n|\n|\r/).forEach((line,index)=>{line=line.trim();if(!line)return;let zh='',body=line;const columns=line.split(/[\t|｜]/);if(columns.length>2){invalid.push(index+1);return}if(columns.length===2){body=columns[0].trim();zh=columns[1].trim()}
 const forms=body.split(/\s*(?:→|↓|⇒|->)\s*/u).map(x=>x.trim());if(columns.length===1&&forms.length>1){const last=forms.length-1,pair=forms[last].match(/^(.+?)\s+([\u3400-\u9fff].*)$/u);if(pair){forms[last]=pair[1].trim();zh=pair[2].trim()}}
 if(forms.length<2||forms.some(x=>!x)){invalid.push(index+1);return}rows.push({base:forms[0],kr:forms[1],zh,changeSteps:forms.slice(2).map(kr=>({kr,label:''}))})});return{rows,invalid};
}
function changeExamplesBatch(ctx,b,host){
 const bulk=el('details','cb-change-batch');bulk.dataset.changeBatch='1';bulk.append(el('summary','','批次新增變化例句'));bulk.append(el('p','cb-batch-help','一行一組獨立例句，以 → 分隔各個形式；中文可接在最後，或用 | 分欄。'));
 const area=input(ctx,b.changeBatchDraft||'',v=>b.changeBatchDraft=v,{multi:true,label:'批次變化例句',placeholder:'일해요 → 일했어요 → 일했습니다 | 工作\n일을 해요 → 일을 했어요 → 일을 했습니다 | 工作'});area.rows=4;area.dataset.changeBatchInput='1';
 const layout=el('select','cb-example-register');layout.dataset.changeBatchLayout='1';for(const [value,label]of [['inline','向右排列 →'],['vertical','向下排列 ↓']]){const o=el('option','',label);o.value=value;layout.append(o)}layout.value=b.changeBatchLayout==='vertical'?'vertical':'inline';layout.onchange=()=>{b.changeBatchLayout=layout.value;changed(ctx)};
 const status=el('small','cb-change-batch-status');status.setAttribute('role','status');const add=button('加入全部變化例句',()=>{const parsed=parseChangeExamples(area.value);if(!parsed.rows.length||parsed.invalid.length){update();return}structural(ctx,()=>{b.ruleExamples=(b.ruleExamples||[]).filter(e=>e.exampleFormat||e.base||e.kr||e.zh||e.register||e.usageCondition||(e.changeSteps||[]).some(v=>v.kr||v.label)||(e.equivalents||[]).some(v=>v.kr));for(const row of parsed.rows){const entry={id:id(),...row,exampleMode:'variation',changeLayout:layout.value,equivalents:[],changeSteps:row.changeSteps.map(step=>({id:id(),...step}))};b.ruleExamples.push(entry);ctx.compactOpen?.set('example:'+entry.id,false)}b.changeBatchDraft='';b.changeBatchNotice='已新增 '+parsed.rows.length+' 組變化例句';ctx.compactOpen?.set('use:'+b.id,true)})});add.dataset.changeBatchApply='1';
 function update(){const parsed=parseChangeExamples(area.value);add.disabled=!parsed.rows.length||!!parsed.invalid.length;status.textContent=parsed.invalid.length?'第 '+parsed.invalid.join('、')+' 行格式不完整，請用「形式 → 形式」。':parsed.rows.length?'將新增 '+parsed.rows.length+' 組獨立變化例句。':'';add.textContent=parsed.rows.length?'一次新增 '+parsed.rows.length+' 組':'加入全部變化例句'}area.addEventListener('input',update);bulk.open=!!b.changeBatchDraft;bulk.append(area,labeled('閱讀排列',layout),status,add);update();host.append(bulk);if(b.changeBatchNotice){const notice=el('small','cb-change-batch-result',b.changeBatchNotice);notice.setAttribute('role','status');host.append(notice)}
}
'''

def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8')
 if 'bana-batch-change-examples-style' in s:return
 old='function ruleExamplesEditor(ctx,b,body){'
 assert s.count(old)==1;s=s.replace(old,HELPERS+old,1)
 start=s.index('function ruleExamplesEditor(');end=s.index('\nfunction ',start+1);part=s[start:end]
 part=part.replace("['variation','變化例句（↓）']","['variation','變化例句']",1)
 old="r.changeSteps=Array.isArray(r.changeSteps)?r.changeSteps:[];"
 new="""const layout=el('select','cb-example-register');layout.dataset.changeLayout='1';layout.setAttribute('aria-label','箭頭方向');for(const [value,label]of [['vertical','向下排列 ↓'],['inline','向右排列 →']]){const option=el('option','',label);option.value=value;layout.append(option)}layout.value=r.changeLayout==='inline'?'inline':'vertical';layout.onchange=()=>{r.changeLayout=layout.value;changed(ctx)};const layoutBox=labeled('箭頭方向',layout);layoutBox.classList.add('cb-chain-layout-field');grid.append(layoutBox);
 r.changeSteps=Array.isArray(r.changeSteps)?r.changeSteps:[];"""
 assert part.count(old)==1;part=part.replace(old,new,1)
 old='.cb-first-step-label,.cb-change-steps,.cb-step-options'
 assert part.count(old)==1;part=part.replace(old,old+',.cb-chain-layout-field',1)
 old="host.append(button('＋新增例句',add),addQA);body.append(host);"
 assert part.count(old)==1;part=part.replace(old,"host.append(button('＋新增例句',add),addQA);changeExamplesBatch(ctx,b,host);body.append(host);",1)
 s=s[:start]+part+s[end:]
 old="const options=compactFold(ctx,[register,label,eq,add],"
 assert s.count(old)==1;s=s.replace(old,"const options=compactFold(ctx,[grid.querySelector('.cb-chain-layout-field'),register,label,eq,add],",1)
 old="nodes.join('<span class=\"cb-example-down\" aria-label=\"變成\">↓</span>')"
 new="(e.changeLayout==='inline'?nodes.map(node=>'<div class=\"cb-chain-node\">'+node+'</div>').join('<span class=\"cb-example-right\" aria-label=\"變成\">→</span>'):nodes.join('<span class=\"cb-example-down\" aria-label=\"變成\">↓</span>'))"
 assert s.count(old)==1;s=s.replace(old,new,1)
 old="'<div class=\"cb-rule-example-kr cb-example-forms cb-example-vertical\" lang=\"ko\">'+"
 new="'<div class=\"cb-rule-example-kr cb-example-forms '+(e.changeLayout==='inline'?'cb-chain-inline':'cb-example-vertical')+'\" lang=\"ko\">'+"
 assert s.count(old)==1;s=s.replace(old,new,1)
 old='window.banaContentBlocks={TYPES,'
 assert s.count(old)==1;s=s.replace(old,'window.banaContentBlocks={parseChangeExamples,TYPES,',1)
 css='''<style id="bana-batch-change-examples-style">
.cb-change-batch{border-top:1px dashed #dce5d3;margin-top:8px;padding-top:6px}.cb-change-batch>summary{font-size:12px;color:#688151;cursor:pointer;padding:4px 0}.cb-change-batch textarea{box-sizing:border-box;width:100%;min-height:100px!important;height:auto!important;padding:8px;border:1px solid #d6e2c9;border-radius:8px;font:inherit;background:#fffef9;color:#405b3c}.cb-change-batch-status,.cb-change-batch-result{display:block;margin:5px 0;color:#748963;font-size:12px;line-height:1.5}.cb-chain-layout-field[hidden]{display:none!important}#banaGrammarNoteMask .cb-chain-inline,.cb-chain-inline{display:flex!important;flex-direction:row!important;flex-wrap:wrap!important;align-items:center!important;gap:3px 6px!important}.cb-chain-node{min-width:0;max-width:100%;display:flex;flex-direction:column;align-items:flex-start;white-space:pre-wrap;overflow-wrap:anywhere}.cb-example-right{flex:none;color:#8c9c7d;line-height:1.2}.cb-chain-inline .cb-example-base-read,.cb-chain-inline .cb-example-result,.cb-chain-inline .cb-change-step-read{margin:0!important;padding:0!important}.cb-change-batch .cb-field{display:block;margin-top:6px}
</style>'''
 s=s.replace('</head>',css+'\n</head>',1);p.write_bytes(s.encode('utf-8'))

if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
