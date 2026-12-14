const {contextBridge,ipcRenderer}=require('electron');
const desktopBridge=Object.freeze({
  checkUpdate:()=>ipcRenderer.invoke('bana-update-check'),
  retryStartup:()=>ipcRenderer.send('bana-retry'),
  close:()=>ipcRenderer.send('bana-close'),minimize:()=>ipcRenderer.send('bana-minimize'),login:()=>ipcRenderer.invoke('bana-login'),
  setOpacity:value=>ipcRenderer.invoke('bana-opacity',value),opacity:()=>ipcRenderer.invoke('bana-opacity-current'),
  onOpacity:callback=>{if(typeof callback==='function')ipcRenderer.on('bana-opacity',(_event,value)=>callback(value));},
  studyMode:()=>ipcRenderer.invoke('bana-study-mode'),selectStudy:value=>ipcRenderer.invoke('bana-study-select',value),
  onStudyMode:callback=>{if(typeof callback==='function')ipcRenderer.on('bana-study-mode',(_event,value)=>callback(value));},
  onStudyUnavailable:callback=>{if(typeof callback==='function')ipcRenderer.on('bana-study-unavailable',()=>callback());},
  collapse:()=>ipcRenderer.invoke('bana-collapse'),pin:()=>ipcRenderer.invoke('bana-pin'),autoHide:()=>ipcRenderer.invoke('bana-auto-hide'),
  mouseEnter:()=>ipcRenderer.send('bana-mouse-enter'),mouseLeave:()=>ipcRenderer.send('bana-mouse-leave'),
  windowState:()=>ipcRenderer.invoke('bana-window-state'),
  onWindowState:callback=>{if(typeof callback==='function')ipcRenderer.on('bana-window-state',(_event,value)=>callback(value));}
});
contextBridge.exposeInMainWorld('banaDesktop',desktopBridge);
