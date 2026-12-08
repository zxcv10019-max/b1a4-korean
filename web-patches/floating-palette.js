(function(){'use strict';
const mask=document.getElementById('grammarEditorMask');if(!mask)return;
const dock=document.createElement('div');dock.className='bana-floating-palette';dock.hidden=true;dock.setAttribute('role','toolbar');dock.setAttribute('aria-label','文字顏色');document.body.append(dock);let active=null;
function position(){const modal=mask.querySelector('.hero-modal');if(!modal)return;const r=modal.getBoundingClientRect();dock.style.left=(r.left+r.width/2)+'px';dock.style.bottom=Math.max(10,innerHeight-r.bottom+10)+'px';dock.style.maxWidth=Math.max(200,Math.min(r.width-24,innerWidth-24))+'px'}
function hide(){dock.hidden=true;if(mask.classList.contains('bana-has-floating-palette'))mask.classList.remove('bana-has-floating-palette');active=null}
function show(field){const original=[...field.closest('label').querySelectorAll('.brc-swatch')];if(!original.length){hide();return}active=field;dock.replaceChildren();const label=document.createElement('span');label.textContent='文字顏色';dock.append(label);original.forEach(source=>{const b=source.cloneNode(true);b.disabled=false;b.addEventListener('pointerdown',e=>e.preventDefault());b.addEventListener('mousedown',e=>e.preventDefault());b.onclick=()=>{if(active?.isConnected)source.click()};dock.append(b)});dock.hidden=false;mask.classList.add('bana-has-floating-palette');position()}
document.addEventListener('focusin',e=>{if(dock.contains(e.target))return;if(!mask.contains(e.target)){hide();return}const field=e.target.closest('label')?.querySelector('textarea');if(field?.banaColorEditor)show(field);else hide()});
new MutationObserver(()=>{if(getComputedStyle(mask).display==='none')hide()}).observe(mask,{attributes:true,attributeFilter:['style','class']});
window.addEventListener('resize',position);document.addEventListener('scroll',()=>{if(!dock.hidden)position()},true);
})();
