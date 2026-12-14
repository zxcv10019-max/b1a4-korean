const {app,BrowserWindow,Tray,Menu,dialog,ipcMain,shell,nativeImage,screen}=require('electron');
const fs=require('fs'),path=require('path');
const {createNativeUpdater}=require('./native-updater.cjs');
const {createStudyWindow,readStudyMode}=require('./study-window.cjs');
function startupLog(message){try{const file=path.join(__dirname,'startup.log');if(fs.existsSync(file)&&fs.statSync(file).size>65536)fs.writeFileSync(file,'');fs.appendFileSync(file,new Date().toISOString()+' '+message+'\n');}catch{}}
startupLog('Starting '+process.pid);
process.on('uncaughtException',error=>startupLog('Uncaught: '+error.stack));
process.on('unhandledRejection',error=>startupLog('Rejected: '+(error?.stack||error)));
const SITE='https://zxcv10019-max.github.io/b1a4-korean/',smoke=process.argv.includes('--smoke-test');
if(smoke){const p=path.join(app.getPath('temp'),'bana-smoke-'+process.pid);fs.mkdirSync(p,{recursive:true});app.setPath('userData',p);}
let win,tray,windowControls,opacityControls,studyWindow,pendingLogin,prefsFile,saveTimer,trayTimer,loadTimer,loadAttempt=0,prefsDirty=false;
let desiredMini=readStudyMode(process.argv),miniRequest=Promise.resolve(),siteReady=false;
const updater=createNativeUpdater({app,dialog,window:()=>win,mode:()=>studyWindow?.isMini()??desiredMini,onChange:()=>queueTray()});
async function selectStudyWindow(next,{restoreSavedPosition=false}={}){
  desiredMini=next;
  if(!siteReady||!win||win.isDestroyed())return;
  miniRequest=miniRequest.catch(()=>{}).then(async()=>{
    if(!siteReady||win.isDestroyed())return;
    const requested=desiredMini;
    const applied=await win.webContents.executeJavaScript('window.banaTopik?.setMiniStudy?.('+JSON.stringify(requested)+')');
    if(!applied&&requested){
      win.webContents.send('bana-study-unavailable');return;
    }
    if(requested!==studyWindow.isMini()){studyWindow.apply(requested,{restoreSavedPosition});saveOpacity();}
    win.webContents.send('bana-study-mode',studyWindow.isMini());
    windowControls.publish();
  });
  return miniRequest;
}
function loadSite(){
  siteReady=false;
  const attempt=++loadAttempt;
  clearTimeout(loadTimer);
  loadTimer=setTimeout(()=>{if(win&&!win.isDestroyed()&&attempt===loadAttempt){++loadAttempt;startupLog('Site startup timed out');win.webContents.stop();win.loadFile(path.join(__dirname,'startup.html'),{query:{failed:'1'}}).catch(error=>startupLog(error.message));win.show();}},30000);
  win.loadURL(SITE+'desktop.html?desktopOpacity=1&desktopBuild='+encodeURIComponent(app.getVersion())).catch(error=>{if(attempt!==loadAttempt||error.code==='ERR_ABORTED'||error.errno===-3)return;startupLog('Site load: '+error.message);clearTimeout(loadTimer);if(win&&!win.isDestroyed()){win.loadFile(path.join(__dirname,'startup.html'),{query:{failed:'1'}}).catch(error=>startupLog(error.message));win.show();}});
}
ipcMain.on('bana-retry',event=>{if(fromWindow(event)&&event.senderFrame.url.startsWith(require('url').pathToFileURL(path.join(__dirname,'startup.html')).href))loadSite();});
function queueTray(){if(trayTimer)return;trayTimer=setTimeout(()=>{trayTimer=null;renderTray();},100);}
function writePrefs(){if(smoke||!prefsDirty||!prefsFile)return;try{fs.writeFileSync(prefsFile,JSON.stringify({opacityPercent:studyWindow.fullOpacity(),miniOpacityPercent:studyWindow.miniOpacity(),miniWindowBounds:studyWindow.miniBounds(),miniWindowSettings:studyWindow.miniSettings()}));prefsDirty=false;}catch(error){console.warn('Cannot save desktop preferences:',error.message);}}
function saveOpacity(){if(smoke)return;prefsDirty=true;clearTimeout(saveTimer);saveTimer=setTimeout(writePrefs,250);}
function renderTray(){
  if(!tray)return;
  const state=windowControls.state(),percent=opacityControls.current(),mini=studyWindow?.isMini()===true;tray.setToolTip('BANA Forest：不透明度 '+percent+'%');
  tray.setContextMenu(Menu.buildFromTemplate([
    {label:'恢復100%不透明度',click:()=>opacityControls.setPercent(100)},
    {label:'整體不透明度',submenu:[100,80,60,40,20,10].map(value=>({label:value+'%',type:'radio',checked:percent===value,click:()=>opacityControls.setPercent(value)}))},
    {label:mini?'回到完整版':'開啟小狐狸讀書窗',click:()=>selectStudyWindow(!mini).catch(error=>startupLog(error.message))},
    {type:'separator'},{label:'滑鼠移出時隱藏主體',type:'checkbox',checked:state.autoHide,click:()=>{windowControls.toggleAutoHide();if(mini)saveOpacity();}},
    {label:state.collapsed?'展開主體':'收合成工具列',click:()=>windowControls.toggleCollapse()},
    {label:'置頂',type:'checkbox',checked:state.pinned,click:()=>{windowControls.togglePin();if(mini)saveOpacity();}},
    {type:'separator'},{label:'顯示視窗',click(){win.show();win.focus();}},
    {label:'放大視窗',click(){windowControls.expand();const [w,h]=win.getSize();win.setSize(Math.min(w+100,1200),Math.min(h+100,1100));}},
    {label:'縮小視窗',click(){windowControls.expand();const [w,h]=win.getSize();win.setSize(Math.max(w-100,400),Math.max(h-100,400));}},
    {label:'重新載入最新內容',click:()=>win.reload()},
    ...(updater.enabled()?[{label:updater.busy()?'正在檢查或下載…':'檢查程式更新',enabled:!updater.busy(),click:()=>updater.check()}]:[]),
    ...(updater.canRollback()?[{label:'切回上一版程式',click:()=>updater.previous()}]:[]),
    {label:'結束',click:()=>app.quit()}
  ]));
}
function fromWindow(event){return win&&!win.isDestroyed()&&event.sender===win.webContents;}
ipcMain.on('bana-close',event=>{if(fromWindow(event))app.quit();});
ipcMain.on('bana-minimize',event=>{if(fromWindow(event))win.minimize();});
ipcMain.handle('bana-opacity-current',event=>fromWindow(event)&&opacityControls.current());
ipcMain.handle('bana-opacity',(event,value)=>fromWindow(event)&&opacityControls.setPercent(value));
ipcMain.handle('bana-study-mode',event=>fromWindow(event)&&studyWindow.isMini());
ipcMain.handle('bana-study-select',(event,next)=>{if(fromWindow(event)&&event.senderFrame===event.sender.mainFrame&&event.senderFrame.url.startsWith(SITE)&&typeof next==='boolean')return selectStudyWindow(next);});
ipcMain.handle('bana-window-state',event=>fromWindow(event)&&windowControls.state());
ipcMain.handle('bana-collapse',event=>fromWindow(event)&&windowControls.toggleCollapse());
ipcMain.handle('bana-pin',event=>{if(fromWindow(event)){const state=windowControls.togglePin();if(studyWindow.isMini())saveOpacity();return state;}});
ipcMain.handle('bana-auto-hide',event=>{if(fromWindow(event)){const state=windowControls.toggleAutoHide();if(studyWindow.isMini())saveOpacity();return state;}});
ipcMain.on('bana-mouse-enter',event=>{if(fromWindow(event))windowControls.enter();});
ipcMain.on('bana-mouse-leave',event=>{if(fromWindow(event))windowControls.leave();});
ipcMain.handle('bana-update-check',event=>{
  if(fromWindow(event)&&event.senderFrame===event.sender.mainFrame&&event.senderFrame.url.startsWith(SITE))return updater.check();
});
ipcMain.handle('bana-login',async event=>{
  if(!fromWindow(event)||!event.senderFrame.url.startsWith(SITE))throw Error('Untrusted login request');
  if(pendingLogin)throw Error('Google 登入已在進行中，請先完成瀏覽器的登入。');
  const handoff=require('./auth-handoff.cjs').createHandoff({origin:new URL(SITE).origin});pendingLogin=handoff;handoff.result.catch(()=>{});
  try{const {port,state}=await handoff.ready;await shell.openExternal(SITE+'?desktopOpacity=1&desktopAuthPort='+port+'&desktopAuthState='+state);return await handoff.result;}
  catch(error){handoff.cancel();throw error;}finally{pendingLogin=null;}
});
const gotInstanceLock=app.requestSingleInstanceLock({mini:desiredMini});startupLog('Instance lock: '+gotInstanceLock);
app.on('will-finish-launching',()=>startupLog('Will finish launching'));
app.on('before-quit',()=>startupLog('Before quit'));
if(!gotInstanceLock)app.quit();
else{
  app.on('second-instance',(_event,args,_cwd,data)=>{selectStudyWindow(typeof data?.mini==='boolean'?data.mini:readStudyMode(args)).catch(error=>startupLog(error.message));if(win){if(win.isMinimized())win.restore();win.show();win.focus();}});
  app.whenReady().then(async()=>{
    startupLog('Ready');
    win=new BrowserWindow({width:560,height:800,minWidth:400,minHeight:400,show:false,title:'BANA Forest',frame:false,transparent:true,opacity:1,backgroundColor:'#fffef7',hasShadow:false,thickFrame:false,icon:path.join(__dirname,'logo.png'),webPreferences:{preload:path.join(__dirname,fs.existsSync(path.join(__dirname,'preload-bundle.cjs'))?'preload-bundle.cjs':'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true}});
    win.webContents.on('did-navigate',(_event,url)=>{if(url.startsWith(SITE))clearTimeout(loadTimer);});
    win.webContents.on('did-start-navigation',(_event,_url,inPlace,mainFrame)=>{if(mainFrame&&!inPlace)siteReady=false;});
    win.once('close',()=>{++loadAttempt;clearTimeout(loadTimer);});
    prefsFile=path.join(app.getPath('userData'),'manual-opacity.json');let initial=100,miniInitial=100,miniBounds,miniSettings;
    if(!smoke)try{const saved=JSON.parse(fs.readFileSync(prefsFile,'utf8'));initial=saved.opacityPercent;miniInitial=saved.miniOpacityPercent;miniBounds=saved.miniWindowBounds;miniSettings=saved.miniWindowSettings;}catch{}
    opacityControls=require('./opacity-controls.cjs').createOpacityControls({win,initial,save:saveOpacity,onChange:value=>{win.webContents.send('bana-opacity',value);queueTray();}});
    windowControls=require('./window-controls.cjs').createWindowControls({win,screen,onChange:state=>{win.webContents.send('bana-window-state',state);renderTray();}});
    studyWindow=createStudyWindow({win,screen,windowControls,opacityControls,miniInitial,miniBounds,miniSettings,save:saveOpacity});
    win.on('move',()=>studyWindow.rememberBounds());win.on('resize',()=>studyWindow.rememberBounds());
    opacityControls.setPercent(opacityControls.current(),{persist:false});win.setMenu(null);
    win.webContents.setWindowOpenHandler(({url})=>{if(url.startsWith('https://'))shell.openExternal(url);return {action:'deny'};});
    win.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith(SITE)){event.preventDefault();if(url.startsWith('https://'))shell.openExternal(url);}});
    win.webContents.on('did-fail-load',(_event,code,description,_url,mainFrame)=>{if(mainFrame&&code!==-3)startupLog('Page load failed: '+code+' '+description);});
    if(smoke){win.webContents.on('preload-error',(_event,file,error)=>console.error('Preload error:',file,error.message));win.webContents.on('console-message',(event,_level,message)=>console.error('Renderer:',message||event.message||''));}
    win.webContents.on('dom-ready',async()=>{const remote=win.webContents.getURL().startsWith(SITE);if(remote){clearTimeout(loadTimer);win.setBackgroundColor('#00000000');}try{await win.webContents.executeJavaScript(fs.readFileSync(path.join(__dirname,'skin.js'),'utf8'));if(!smoke&&remote){await win.webContents.executeJavaScript(fs.readFileSync(path.join(__dirname,'login.js'),'utf8'));siteReady=true;await selectStudyWindow(desiredMini,{restoreSavedPosition:true});
      if(updater.needsActivation()&&await win.webContents.executeJavaScript('typeof window.banaTopik?.setMiniStudy==="function"')&&updater.booted())renderTray();}windowControls.publish();win.webContents.send('bana-opacity',opacityControls.current());}catch(error){startupLog('Injection: '+error.stack);if(smoke)app.exit(1);}finally{if(!smoke&&!win.isDestroyed())win.show();}});
    win.webContents.on('render-process-gone',(_event,details)=>startupLog('Renderer gone: '+JSON.stringify(details)));
    win.on('show',()=>startupLog('Window shown'));
    if(smoke){await runSmoke();return;}
    tray=new Tray(nativeImage.createFromPath(path.join(__dirname,'logo.png')).resize({width:24,height:24}));tray.on('double-click',()=>{windowControls.expand();win.show();win.focus();});renderTray();
    win.on('closed',()=>app.quit());
    await win.loadFile(path.join(__dirname,'startup.html'));
    // A stale offline worker can stall navigation even with a cached response.
    // Remove registrations only; keep IndexedDB, local storage and user notes.
    await win.webContents.session.clearStorageData({origin:new URL(SITE).origin,storages:['serviceworkers']});
    startupLog('Desktop offline worker reset');loadSite();
  });
  app.on('before-quit',()=>{clearTimeout(loadTimer);clearTimeout(saveTimer);clearTimeout(trayTimer);writePrefs();windowControls?.dispose();if(tray)tray.destroy();if(pendingLogin)pendingLogin.cancel();});
  app.on('window-all-closed',()=>app.quit());
}
async function runSmoke(){
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const evaluate=async source=>{const result=await win.webContents.executeJavaScript('(async()=>{try{return {ok:true,value:await eval('+JSON.stringify(source)+')}}catch(error){return {ok:false,error:error.stack}}})()');if(!result.ok)throw Error(result.error);return result.value;};
  try{
    await win.loadFile(path.join(__dirname,'fixture.html'));await evaluate(fs.readFileSync(path.join(__dirname,'skin.js'),'utf8'));win.showInactive();await wait(300);
    if(opacityControls.current()!==100||Math.abs(win.getOpacity()-1)>.01)throw Error('Default must be 100%');
    const original=await evaluate(`(()=>{const card=document.getElementById('card'),nested=document.getElementById('nested');const result={text:getComputedStyle(document.getElementById('text')).color,card:getComputedStyle(card).backgroundColor,nested:getComputedStyle(nested).backgroundColor,outline:getComputedStyle(card).outlineWidth,outlineStyle:getComputedStyle(card).outlineStyle};if(result.text!=='rgb(30, 70, 40)'||result.card!=='rgb(230, 240, 220)'||result.nested!=='rgb(250, 240, 220)'||result.outlineStyle!=='none')throw Error(JSON.stringify(result));return result})()`);
    const layoutCheck=await evaluate(fs.readFileSync(path.join(__dirname,'layout-check.js'),'utf8'));
    opacityControls.setPercent(45);await wait(80);if(Math.abs(win.getOpacity()-.45)>.01)throw Error('Whole window opacity');
    await evaluate("const range=document.querySelector('#bana-desktop-tools input');range.value='70';range.dispatchEvent(new Event('input',{bubbles:true}));");
    for(let i=0;i<20&&opacityControls.current()!==70;i++)await wait(50);
    if(opacityControls.current()!==70||Math.abs(win.getOpacity()-.7)>.01)throw Error('Slider must control native opacity');
    const expanded=win.getBounds();windowControls.toggleCollapse();await wait(150);
    if(win.getBounds().height!==40||!await evaluate("document.documentElement.classList.contains('bana-desktop-collapsed')&&getComputedStyle(document.getElementById('card')).visibility==='hidden'&&document.getElementById('bana-desktop-tools').getBoundingClientRect().left>=0"))throw Error('Toolbar collapse');
    windowControls.togglePin();if(!win.isAlwaysOnTop())throw Error('Always on top');
    fs.writeFileSync(path.join(__dirname,'smoke-toolbar.png'),(await win.webContents.capturePage()).toPNG());
    windowControls.expand();await wait(100);if(win.getBounds().width!==Math.min(expanded.width,screen.getDisplayMatching(win.getBounds()).workArea.width))throw Error('Restore size');windowControls.togglePin();
    windowControls.toggleAutoHide();windowControls.leave();await wait(400);if(!windowControls.state().collapsed)throw Error('Mouse leave auto hide');
    windowControls.enter();await wait(100);if(windowControls.state().collapsed)throw Error('Mouse enter expand');windowControls.toggleAutoHide();
    opacityControls.setPercent(100);await wait(100);if(Math.abs(win.getOpacity()-1)>.01)throw Error('Restore 100%');
    studyWindow.apply(true);
    await evaluate("document.documentElement.classList.add('bana-mini-study')");
    win.webContents.send('bana-study-mode',true);await wait(80);
    const workArea=screen.getDisplayMatching(win.getBounds()).workArea;
    if(win.getBounds().width!==Math.min(460,workArea.width)||win.getBounds().height!==Math.min(700,workArea.height)||studyWindow.fullOpacity()!==100)throw Error('Compact study window');
    if(windowControls.state().autoHide||win.isAlwaysOnTop())throw Error('Study window defaults: no automatic hide or pin');
    const toolbar=await evaluate(`(()=>{const t=document.getElementById('bana-desktop-tools');
      return ['pin','autoHide','collapse'].every(k=>getComputedStyle(t.querySelector('[data-action='+k+']')).display!=='none')
        && t.getBoundingClientRect().left>=0;})()`);
    if(!toolbar)throw Error('Compact toolbar must show pin and auto-hide');
    await evaluate("document.querySelector('[data-action=pin]').click();document.querySelector('[data-action=autoHide]').click();");
    for(let i=0;i<20&&(!windowControls.state().autoHide||!win.isAlwaysOnTop());i++)await wait(50);
    if(!windowControls.state().autoHide||!win.isAlwaysOnTop())throw Error('Compact toolbar uses native pin and auto-hide');
    // Drive the real renderer events and IPC, as the user's mouse would.
    await evaluate("document.documentElement.dispatchEvent(new MouseEvent('mouseleave'));");
    await wait(450);
    if(!windowControls.state().collapsed||win.getBounds().height!==40)throw Error('Compact hides to its toolbar');
    await evaluate("document.documentElement.dispatchEvent(new MouseEvent('mouseenter'));");
    await wait(130);
    if(windowControls.state().collapsed||!win.isAlwaysOnTop())throw Error('Compact restores on hover and stays pinned');
    opacityControls.setPercent(10);await wait(80);
    if(Math.abs(win.getOpacity()-.10)>.01)throw Error('Compact study native opacity');
    await evaluate("document.querySelector('[data-action=restoreOpacity]').click()");
    for(let i=0;i<20&&opacityControls.current()!==100;i++)await wait(50);
    if(Math.abs(win.getOpacity()-1)>.01)throw Error('Compact study restore opacity');
    await evaluate("document.documentElement.classList.remove('bana-mini-study')");
    studyWindow.apply(false);win.webContents.send('bana-study-mode',false);await wait(80);
    if(Math.abs(win.getOpacity()-1)>.01)throw Error('Full opacity restored after study');
    if(windowControls.state().autoHide||win.isAlwaysOnTop())throw Error('Mini options must not leak into full mode');
    if(!studyWindow.miniSettings().pinned||!studyWindow.miniSettings().autoHide)throw Error('Compact options are remembered');
    const initialMini=studyWindow.miniBounds(),active=win.getBounds();
    const rect=screen.getDisplayMatching(active).workArea;
    const offset=Math.min(60,rect.width-Math.max(active.width,initialMini.width),rect.height-Math.max(active.height,initialMini.height));
    if(offset>0){
      const x=initialMini.x===rect.x?rect.x+offset:rect.x;
      const y=initialMini.y===rect.y?rect.y+offset:rect.y;
      win.setPosition(x,y);
      const origin=win.getBounds();
      studyWindow.apply(true);
      const small=win.getBounds();
      if(small.x!==origin.x||small.y!==origin.y)throw Error('Switching to mini must stay at the current full position');
      studyWindow.apply(false);
    }
    fs.writeFileSync(path.join(__dirname,'smoke-transparent.png'),(await win.webContents.capturePage()).toPNG());
    const verifiedLegacyUpgrade=process.env.BANA_LEGACY_UPDATER_PACKAGE
      ?await require('./test-electron-upgrade.cjs').run(process.env.BANA_LEGACY_UPDATER_PACKAGE):false;
    fs.writeFileSync(path.join(__dirname,'smoke-result.json'),JSON.stringify({passed:true,verifiedLegacyUpgrade,defaultOpacity:100,compactStudy:true,layoutCheck,nativeSlider:true,originalColors:original,toolbarCollapse:true,alwaysOnTop:true,mouseLeaveHide:true,mouseEnterExpand:true,noAutomaticSchedule:true},null,2));app.exit(0);
  }catch(error){console.error(error);fs.writeFileSync(path.join(__dirname,'smoke-result.json'),JSON.stringify({passed:false,error:error.stack}));app.exit(1);}
}

