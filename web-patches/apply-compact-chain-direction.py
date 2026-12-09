"""Keep a compact direction toggle beside the example options disclosure."""
from pathlib import Path
import json,sys
REPLACEMENTS=json.loads(r'''[["function compactRuleEditor(ctx,card,b){","function compactChainDirection(layoutBox,summary){\n const select=layoutBox?.querySelector('[data-change-layout]');if(!select||!summary)return;\n layoutBox.classList.add('cb-chain-layout-compact');summary.classList.add('cb-direction-summary');\n const toggle=document.createElement('button');toggle.type='button';toggle.className='cb-chain-direction-toggle';\n const sync=()=>{const right=select.value==='inline';toggle.textContent=right?'→':'↓';toggle.title=right?'目前往右，按一下改為往下':'目前往下，按一下改為往右';toggle.setAttribute('aria-label',toggle.title);toggle.setAttribute('aria-pressed',String(right))};\n toggle.onclick=event=>{event.preventDefault();event.stopPropagation();select.value=select.value==='inline'?'vertical':'inline';select.dispatchEvent(new Event('change',{bubbles:true}));sync()};\n toggle.addEventListener('keydown',event=>event.stopPropagation());select.addEventListener('change',sync);\n select.tabIndex=-1;layoutBox.append(toggle);summary.append(layoutBox);sync();\n}\n\nfunction compactRuleEditor(ctx,card,b){"],["compactFold(ctx,[grid.querySelector('.cb-chain-layout-field'),register,label,eq,add]","compactFold(ctx,[register,label,eq,add]"],["if(options)grid.querySelector('[data-example-mode]')?.closest('label').after(options);const chain=grid.querySelector('.cb-change-steps');","if(options){grid.querySelector('[data-example-mode]')?.closest('label').after(options);compactChainDirection(grid.querySelector('.cb-chain-layout-field'),options.querySelector(':scope>summary'));}const chain=grid.querySelector('.cb-change-steps');"],["</head>","<style id=\"bana-compact-chain-direction-style\">.cb-direction-summary>.cb-chain-layout-compact{display:inline-flex!important;vertical-align:middle;width:auto!important;margin:0 0 0 8px!important;padding:0!important}.cb-chain-layout-compact>span,.cb-chain-layout-compact>select{display:none!important}.cb-chain-layout-compact[hidden]{display:none!important}.cb-chain-layout-compact>.cb-chain-direction-toggle{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:28px!important;min-width:28px;min-height:24px;padding:0 5px!important;border:1px solid #d8e1cc;border-radius:7px;background:#f4f7ed;color:#688151;font-size:16px!important;line-height:22px;cursor:pointer}</style></head>"]]''')
def apply(filename):
    p=Path(filename)
    text=p.read_text(encoding='utf-8')
    if 'id="bana-compact-chain-direction-style"' in text:
        return
    for old,new in REPLACEMENTS:
        if old not in text:
            raise ValueError('Missing direction anchor: '+old[:90])
        text=text.replace(old,new,1)
    p.write_text(text,encoding='utf-8')
if __name__=='__main__':
    apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
