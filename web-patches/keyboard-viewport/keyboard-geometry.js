// BANA_DAILY_CHECK_VISIBLE_KEYBOARD_START
  const bwpCheckDockStates=new WeakMap();
  let bwpCheckDockRAF=0;
  const bwpCheckPhone=()=>Boolean(window.BanaAndroid)||matchMedia('(pointer: coarse) and (max-width: 820px)').matches;
  function bwpCheckViewport(){
    const vv=window.visualViewport;
    const useVisual=vv&&vv.height>0&&vv.height<=innerHeight+1;
    const top=useVisual?vv.offsetTop:0, left=useVisual?vv.offsetLeft:0;
    const width=useVisual?Math.min(vv.width,innerWidth):innerWidth;
    let bottom=top+(useVisual?vv.height:innerHeight);
    const overlap=navigator.virtualKeyboard?.boundingRect;
    if(overlap?.height>0&&overlap.top>top)bottom=Math.min(bottom,overlap.top);
    return {top,left,width,bottom,height:bottom-top};
  }
  function bwpCheckUpdateDock(){
    const page=document.querySelector('#banaDailyWordsPage.active');
    const field=page?.querySelector('#bwpCheckAnswer');
    const form=field?.form,dock=form&&bwpCheckDockStates.get(form);
    if(!dock)return;
    const viewport=bwpCheckViewport(), active=document.activeElement===field;
    const phone=bwpCheckPhone();
    page.toggleAttribute('data-bwp-check-phone',phone);
    if(!active||Math.abs(viewport.width-dock.width)>48){
      dock.full=viewport.height;dock.width=viewport.width;
    }
    const keyboard=phone&&active&&(dock.full-viewport.height>=76||
      (navigator.virtualKeyboard?.boundingRect?.height||0)>=76);
    if(!keyboard){
      form.removeAttribute('data-bwp-docked');
      form.removeAttribute('data-bwp-short');
      dock.mount.style.removeProperty('min-height');
      return;
    }
    if(!form.hasAttribute('data-bwp-docked')){
      dock.mount.style.minHeight=form.offsetHeight+'px';
      form.setAttribute('data-bwp-docked','');
    }
    const width=Math.max(0,Math.min(620,viewport.width-16));
    form.style.setProperty('--bwp-dock-x',(viewport.left+(viewport.width-width)/2)+'px');
    form.style.setProperty('--bwp-dock-y',(viewport.bottom-8)+'px');
    form.style.setProperty('--bwp-dock-w',width+'px');
    form.style.setProperty('--bwp-dock-h',Math.max(1,viewport.height-16)+'px');
    form.toggleAttribute('data-bwp-short',viewport.height<240);
  }
  function bwpCheckScheduleDock(){
    if(!bwpCheckDockRAF)bwpCheckDockRAF=requestAnimationFrame(()=>{
      bwpCheckDockRAF=0;bwpCheckUpdateDock();
    });
  }
  window.visualViewport?.addEventListener('resize',bwpCheckScheduleDock);
  window.visualViewport?.addEventListener('scroll',bwpCheckScheduleDock);
  window.addEventListener('resize',bwpCheckScheduleDock);
  navigator.virtualKeyboard?.addEventListener('geometrychange',bwpCheckScheduleDock);
  function bwpCheckAttachDock(form,mount,input){
    const viewport=bwpCheckViewport();
    bwpCheckDockStates.set(form,{mount,full:viewport.height,width:viewport.width});
    input.addEventListener('focus',bwpCheckScheduleDock);
    input.addEventListener('blur',bwpCheckScheduleDock);
    bwpCheckScheduleDock();
  }
// BANA_DAILY_CHECK_VISIBLE_KEYBOARD_END
