from pathlib import Path
import sys

def patch(s):
    old="function frame(title,desc){"
    assert s.count(old)==1
    s=s.replace(old,'''// Native Windows toolbar cannot receive pointer input while a modal is open.
let storyOpacityView=null,storyOpacitySubscribed=false;
function storyOpacityRow(){
 const bridge=root.banaDesktop;
 if(typeof bridge?.setOpacity!=='function'||typeof bridge?.opacity!=='function')return null;
 const row=tag('div','','bws-native-opacity');
 const label=tag('label','顯示度');label.htmlFor='banaStoryNativeOpacity';
 const slider=tag('input');slider.id='banaStoryNativeOpacity';slider.type='range';slider.min='10';slider.max='100';slider.step='5';slider.value='100';slider.setAttribute('aria-label','故事小窗顯示度');
 const output=tag('output','100%');output.setAttribute('for',slider.id);
 const paint=value=>{const n=Number(value);if(Number.isFinite(n)&&n>=10&&n<=100){slider.value=String(n);output.textContent=n+'%';}};
 const set=value=>{paint(value);Promise.resolve(bridge.setOpacity(value)).then(actual=>{if(storyOpacityView===paint&&Number(actual)===value)paint(actual);}).catch(()=>{Promise.resolve(bridge.opacity()).then(paint).catch(()=>{});});};
 slider.addEventListener('input',()=>set(Number(slider.value)));
 const restore=button('100%',()=>set(100));restore.title='恢復 100% 顯示度';restore.setAttribute('aria-label','恢復 100% 顯示度');
 row.append(label,slider,output,restore);storyOpacityView=paint;
 if(!storyOpacitySubscribed&&typeof bridge.onOpacity==='function'){storyOpacitySubscribed=true;bridge.onOpacity(value=>storyOpacityView?.(value));}
 Promise.resolve(bridge.opacity()).then(value=>{if(storyOpacityView===paint)paint(value);}).catch(()=>{});
 return row;
}
function frame(title,desc){''',1)
    old="header.append(copy,button('回單字練習',()=>dlg.close()));dlg.append(header);"
    assert s.count(old)==1
    s=s.replace(old,"header.append(copy,button('回單字練習',()=>dlg.close()));const opacityRow=storyOpacityRow();if(opacityRow)header.append(opacityRow);dlg.append(header);",1)
    css='''<style id="bana-story-native-opacity-style">
#banaStoryFlowDialog .bws-head:has(>.bws-native-opacity){display:grid!important;grid-template-columns:minmax(0,1fr) max-content;align-items:center}\n#banaStoryFlowDialog .bws-native-opacity{grid-column:1/-1;flex:1 0 100%;display:flex;align-items:center;gap:8px;min-width:0;padding:3px 4px;color:#405b3c}
#banaStoryFlowDialog .bws-native-opacity label{white-space:nowrap;font:600 13px/1.2 system-ui}
#banaStoryFlowDialog .bws-native-opacity input[type=range]{flex:1 1 80px;width:80px;min-width:36px;max-width:220px;height:24px;margin:0;padding:0;accent-color:#78945b;appearance:auto;background:transparent;border:0;box-shadow:none;-webkit-app-region:no-drag}
#banaStoryFlowDialog .bws-native-opacity output{flex:0 0 37px;font:600 12px/1.2 system-ui;text-align:right}
#banaStoryFlowDialog .bws-native-opacity button{flex:0 0 auto;min-height:26px!important;height:26px;padding:3px 8px!important;font:600 12px/1.2 system-ui!important;white-space:nowrap}
#banaStoryFlowDialog .bws-native-opacity :focus-visible{outline:2px solid #315236}
</style>'''
    assert s.count('</head>')==1
    return s.replace('</head>',css+'\n</head>',1)
if __name__=='__main__':
    p=Path(sys.argv[1]);s=p.read_text();p.write_text(patch(s))
