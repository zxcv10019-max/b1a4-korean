const assert=require('node:assert/strict');
const {readStudyMode,createStudyWindow}=require('./study-window.cjs');
const {createOpacityControls}=require('./opacity-controls.cjs');
const {createWindowControls}=require('./window-controls.cjs');
assert.equal(readStudyMode(['BANA','--mini-study']),true);
assert.equal(readStudyMode(['BANA','--full-study'],true),false);
assert.equal(readStudyMode(['BANA']),true);
assert.equal(readStudyMode(['BANA'],false),false);
let bounds={x:650,y:325,width:550,height:620}, min=[400,400],top=true,op=1,title='',resize=true;
const win={
  getBounds:()=>({...bounds}),setBounds:b=>{bounds=b;},isMaximized:()=>false,
  isAlwaysOnTop:()=>top,setAlwaysOnTop:b=>{top=b;},setTitle:s=>{title=s;},
  setOpacity:n=>{op=n;},getMinimumSize:()=>min,setMinimumSize:(...v)=>{min=v;},
  isResizable:()=>resize,setResizable:v=>{resize=v;}
};
const screen={getDisplayMatching:()=>({workArea:{x:0,y:0,width:1200,height:1000}})};
const windowControls=createWindowControls({win,screen});
const opacityControls=createOpacityControls({win,initial:20});
let saved=0;
const studyWindow=createStudyWindow({win,screen,windowControls,opacityControls,miniInitial:80,save:()=>saved++});
windowControls.toggleAutoHide();
studyWindow.apply(true);
assert.equal(studyWindow.isMini(),true);
assert.equal(op,.8);assert.equal(studyWindow.fullOpacity(),20);
assert.equal(title,'BANA Forest · 小狐狸讀書窗');assert.equal(top,false);
assert.deepEqual(bounds,{x:650,y:300,width:460,height:700});
assert.equal(saved,1);
// A manually resized study window is restored after full mode and on restart.
bounds={x:500,y:200,width:490,height:720};studyWindow.rememberBounds();
assert.deepEqual(studyWindow.miniBounds(),bounds);
assert.equal(windowControls.state().autoHide,false);
windowControls.togglePin();
windowControls.toggleAutoHide();
windowControls.toggleCollapse();
assert.equal(bounds.height,40);
assert.deepEqual(studyWindow.miniSettings(),{pinned:true,autoHide:true});
opacityControls.setPercent(10);
assert.equal(op,.10);
assert.equal(studyWindow.miniOpacity(),10);
studyWindow.apply(false);
assert.equal(op,.2);assert.equal(studyWindow.miniOpacity(),10);
assert.equal(top,true);assert.equal(windowControls.state().autoHide,true);
assert.deepEqual(bounds,{x:650,y:325,width:550,height:620});
const persisted=JSON.parse(JSON.stringify(studyWindow.miniBounds()));
bounds={x:440,y:190,width:550,height:620};
studyWindow.apply(true);
assert.equal(op,.10);
assert.deepEqual(studyWindow.miniSettings(),{pinned:true,autoHide:true});
assert.equal(windowControls.state().collapsed,false);
assert.deepEqual(bounds,{x:440,y:190,width:490,height:720},'explicit switch preserves the current full anchor, not the stored x/y');
studyWindow.apply(false);
assert.deepEqual(bounds,{x:440,y:190,width:550,height:620},'return restores original full bounds');
const savedSettings=JSON.parse(JSON.stringify(studyWindow.miniSettings()));
windowControls.togglePin();
windowControls.toggleAutoHide();
const restarted=createStudyWindow({win,screen,windowControls,opacityControls,miniBounds:persisted,miniSettings:savedSettings});
restarted.apply(true,{restoreSavedPosition:true});
assert.deepEqual(bounds,persisted);
assert.equal(windowControls.state().pinned,true);
assert.equal(windowControls.state().autoHide,true);
restarted.apply(false);
assert.equal(windowControls.state().pinned,false);
assert.equal(windowControls.state().autoHide,false);
const offscreen=createStudyWindow({win,screen,windowControls,opacityControls,miniBounds:{x:5000,y:5000,width:1600,height:1400}});
offscreen.apply(true,{restoreSavedPosition:true});
assert.deepEqual(bounds,{x:0,y:0,width:1200,height:1000});
offscreen.apply(false);
const invalid=createStudyWindow({win,screen,windowControls,opacityControls,miniBounds:{x:NaN,y:0,width:10,height:0}});
invalid.apply(true);
assert.equal(bounds.width,460);assert.equal(bounds.height,700);
invalid.apply(false);
const monitors={getDisplayMatching:rect=>({workArea:rect.x+rect.width/2<0
 ?{x:-1200,y:0,width:1200,height:950}:{x:0,y:0,width:1200,height:1000}})};
const differentScreen=createStudyWindow({win,screen:monitors,windowControls,opacityControls,
  miniBounds:{x:850,y:180,width:490,height:680}});
bounds={x:-980,y:125,width:550,height:620};
differentScreen.apply(true);
assert.deepEqual(bounds,{x:-980,y:125,width:490,height:680},'do not jump to a remembered second monitor');
differentScreen.apply(false);
bounds={x:-500,y:390,width:500,height:500};
differentScreen.apply(true);
assert.deepEqual(bounds,{x:-500,y:270,width:490,height:680},'clamp only the axis that would fall outside the monitor');
differentScreen.apply(false);
differentScreen.apply(true,{restoreSavedPosition:true});
assert.equal(bounds.x,-500,'direct mini launch uses last saved mini position');
console.log('PASS: switching preserves current x/y and monitor; edges clamp, startup restore, saved size, opacity and full settings preserved');

