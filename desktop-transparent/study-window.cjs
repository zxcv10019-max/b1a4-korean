function readStudyMode(args,fallback=true){
  if(args.includes('--mini-study'))return true;
  if(args.includes('--full-study'))return false;
  return fallback;
}

function createStudyWindow({win,screen,windowControls,opacityControls,miniInitial=100,miniBounds,miniSettings,save=()=>{}}){
  const clampMini=value=>Number.isFinite(value)&&value>=10&&value<=100?Math.round(value):100;
  const validBounds=value=>value&&['x','y','width','height'].every(key=>Number.isFinite(value[key]))&&value.width>=400&&value.height>=400
    ?Object.fromEntries(['x','y','width','height'].map(key=>[key,Math.round(value[key])])):null;
  let compactBounds=validBounds(miniBounds);
  const opts=state=>({pinned:state?.pinned===true,autoHide:state?.autoHide===true});
  let remembered=opts(miniSettings);
  function restoreControls(value){
    if(windowControls.state().autoHide!==value.autoHide)windowControls.toggleAutoHide();
    if(win.isAlwaysOnTop()!==value.pinned)win.setAlwaysOnTop(value.pinned);
  }
  let mini=false,full=null,originalOpacity=100,compactOpacity=clampMini(miniInitial);
  const areaBounds=(area,width,height,x,y)=>{
    width=Math.min(width,area.width);height=Math.min(height,area.height);
    return {x:Math.max(area.x,Math.min(x,area.x+area.width-width)),y:Math.max(area.y,Math.min(y,area.y+area.height-height)),width,height};
  };
  function rememberBounds(){
    if(!mini||win.isMaximized())return;
    const next=validBounds(win.getBounds());
    if(next&&(!compactBounds||Object.keys(next).some(key=>next[key]!==compactBounds[key]))){compactBounds=next;save();}
  }
  function apply(next,{restoreSavedPosition=false}={}){
    if(mini===next)return;
    if(next){
      originalOpacity=opacityControls.current();
      const previousState=windowControls.state();
      windowControls.expand();
      const entryBounds=win.getBounds(),wasMaximized=win.isMaximized();
      if(wasMaximized)win.unmaximize();
      const bounds=win.getBounds();
      const size=compactBounds||{width:460,height:700};
      // An explicit toggle shrinks at the current window on the current display.
      // Only direct startup into mini mode restores a previous mini position.
      const anchor=restoreSavedPosition&&compactBounds?compactBounds:entryBounds;
      const area=screen.getDisplayMatching(anchor).workArea;
      const target={x:anchor.x,y:anchor.y,width:size.width,height:size.height};
      full={bounds,wasMaximized,previousState};
      mini=true;
      restoreControls(remembered);
      win.setTitle('BANA Forest · 小狐狸讀書窗');
      win.setBounds(areaBounds(area,target.width,target.height,target.x,target.y));
      opacityControls.setPercent(compactOpacity,{persist:false});
      rememberBounds();
    }else{
      windowControls.expand();
      rememberBounds();
      compactOpacity=opacityControls.current();
      remembered=opts(windowControls.state());
      mini=false;
      win.setTitle('BANA Forest');
      const b=full.bounds,area=screen.getDisplayMatching(b).workArea;
      win.setBounds(areaBounds(area,b.width,b.height,b.x,b.y));
      if(full.wasMaximized)win.maximize();
      restoreControls(full.previousState);
      opacityControls.setPercent(originalOpacity,{persist:false});
    }
  }
  return {apply,rememberBounds,isMini:()=>mini,miniBounds:()=>compactBounds&&({...compactBounds}),
    miniSettings:()=>mini?opts(windowControls.state()):{...remembered},
    fullOpacity:()=>mini?originalOpacity:opacityControls.current(),
    miniOpacity:()=>mini?opacityControls.current():compactOpacity};
}
module.exports={createStudyWindow,readStudyMode};

