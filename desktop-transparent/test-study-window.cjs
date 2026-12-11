const assert=require('node:assert/strict');
const {readStudyMode,createStudyWindow}=require('./study-window.cjs');
const {createOpacityControls}=require('./opacity-controls.cjs');
const {createWindowControls}=require('./window-controls.cjs');
assert.equal(readStudyMode(['BANA','--mini-study']),true);
assert.equal(readStudyMode(['BANA','--full-study'],true),false);
assert.equal(readStudyMode(['BANA']),false);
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
const studyWindow=createStudyWindow({win,screen,windowControls,opacityControls,miniInitial:80});
windowControls.toggleAutoHide();
studyWindow.apply(true);
assert.equal(studyWindow.isMini(),true);
assert.equal(op,.8);assert.equal(studyWindow.fullOpacity(),20);
assert.equal(title,'BANA Forest · 小狐狸讀書窗');assert.equal(top,false);
assert.deepEqual(bounds,{x:650,y:325,width:460,height:580});
assert.equal(windowControls.state().autoHide,false);
opacityControls.setPercent(10);
assert.equal(op,.10);
assert.equal(studyWindow.miniOpacity(),10);
studyWindow.apply(false);
assert.equal(op,.2);assert.equal(studyWindow.miniOpacity(),10);
assert.equal(top,true);assert.equal(windowControls.state().autoHide,true);
assert.deepEqual(bounds,{x:650,y:325,width:550,height:620});
studyWindow.apply(true);
assert.equal(op,.10);
console.log('PASS: separate launch arguments, small window without concealment controls, native opacity and full-mode restoration');
