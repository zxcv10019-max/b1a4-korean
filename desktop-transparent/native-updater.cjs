'use strict';
const path=require('node:path');
const provenance=require('./release-provenance.cjs');
const core=require('./portable-update.cjs');
function createNativeUpdater({app,dialog,window,mode,onChange=()=>{},impl=core,execPath=process.execPath,platform=process.platform,arch=process.arch,args=process.argv,loadRelease=provenance.loadRelease}){
  const install=platform==='win32'?impl.layout(execPath):null;
  let busy=false;
  const show=(opts)=>{const win=window();return win&&!win.isDestroyed()?dialog.showMessageBox(win,opts):dialog.showMessageBox(opts);};
  const info=(message,detail)=>show({type:'info',title:'BANA Forest',message,detail,buttons:['好']});
  const restart=(exec,token)=>{
    const launchArgs=[mode()?'--mini-study':'--full-study'];
    if(token)launchArgs.push('--bana-confirm-upgrade='+token);
    app.relaunch({execPath:exec,args:launchArgs});app.quit();
  };
  async function check(){
    if(busy||!install)return; busy=true;onChange();
    try{
      if(arch!=='x64')throw Error('這個電腦的架構不支援目前的更新。');
      const newest=await loadRelease({arch,currentVersion:app.getVersion(),tufCachePath:path.join(app.getPath('userData'),'bana-release-trust')});
      if(!newest||impl.compare(newest.version,app.getVersion())<=0){await info('目前沒有新版本。','你正在用 '+app.getVersion()+'。');return;}
      const answer=await show({type:'question',title:'BANA Forest 程式更新',message:'更新到 '+newest.version+'？',
        detail:'會下載並驗證新版，完成後自動重新開啟。題庫、筆記和進度不會刪除。建議先完成手上的測驗。',
        buttons:['下載並更新','稍後'],defaultId:1,cancelId:1,noLink:true});
      if(answer.response!==0)return;
      const installed=await impl.stage(newest,install);
      restart(installed.execPath,installed.token);
    }catch(error){await info('暫時無法更新。',String(error?.message||'請稍後再試。'));}
    finally{busy=false;onChange();}
  }
  function canRollback(){return !busy&&Boolean(install&&impl.selection(install.root)[0]===install.version&&impl.selection(install.root)[1]);}
  async function previous(){
    if(!canRollback())return;
    const user=await show({type:'question',title:'BANA Forest',message:'切回上一版程式？',
      detail:'學習資料不會刪除。程式會重新開啟。',buttons:['切回上一版','取消'],defaultId:1,cancelId:1,noLink:true});
    if(user.response!==0||!canRollback())return;
    try{const exe=impl.rollback(install);if(exe)restart(exe);}
    catch(error){await info('無法切回上一版。',String(error?.message||''));}
  }
  const token=args.find(v=>typeof v==='string'&&v.startsWith('--bana-confirm-upgrade='))?.slice('--bana-confirm-upgrade='.length);
  return {check, enabled:()=>!!install, busy:()=>busy, canRollback, previous,
    needsActivation:()=>Boolean(token),
    booted:()=>token&&impl.promote(install,token,app.getVersion())};
}
module.exports={createNativeUpdater};
