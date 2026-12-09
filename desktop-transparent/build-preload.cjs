const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const early='\nwindow.addEventListener("DOMContentLoaded",()=>{window.banaDesktop=desktopBridge;\n'+read('skin.js')+'\n},{once:true});\n';
fs.writeFileSync(path.join(__dirname,'preload-bundle.cjs'),read('preload.cjs')+early);
console.log('Prepared desktop toolbar preload');
