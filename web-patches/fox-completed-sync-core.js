/* Separate, append-only account data: completed Fox words, not workbook sessions. */
(function(root){
'use strict';
const maxIds=8000;
const idFormat=/^[0-9a-f]{32}$/;
function normalize(value){
  if(!Array.isArray(value))return [];
  return [...new Set(value.filter(x=>typeof x==='string'&&idFormat.test(x)))].sort();
}
function merge(...lists){return normalize(lists.flatMap(normalize));}
function covers(have,want){return want.every(x=>have.has(x));}
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
function fromSession(saved){
  if(!saved||!['story','complete'].includes(saved.phase)||!Array.isArray(saved.keys))return [];
  return saved.keys.filter((key,i)=>typeof key==='string'&&saved.passed?.[i]?.spell===true&&saved.passed?.[i]?.translate===true);
}
class FoxSync{
  constructor(env){this.e=env;this.uid=null;this.owner=null;this.epoch=0;this.timer=null;this.ready=false;this.cached=[];this.server=[];this.writing=false;}
  begin(uid,knownOwner){
    const token=++this.epoch;
    clearTimeout(this.timer);this.uid=uid;this.ready=false;this.writing=false;this.server=[];
    this.owner=this.e.readOwner()||knownOwner||null;
    this.cached=uid?normalize(this.e.read(uid)):[];
    this.have=new Set(this.cached);
    if(uid&&this.owner===uid&&this.e.readOwner()!==uid)this.e.storeOwner(uid);
    if(uid&&this.owner===uid)this.capture();
    this.status(!uid?'本機紀錄保留。登入 Google 後可同步已背單字。':this.owner&&this.owner!==uid?'這台的練習屬於另一個帳號，不會上傳。':'準備同步狐狸已背單字。');
    this.e.changed();
    return token;
  }
  status(text){this.e.status(text);}
  capture(){
    if(this.uid&&this.owner===this.uid)try{this.setCached(merge(this.cached,this.e.collect(this.uid)));return true;}
    catch{this.status('無法儲存狐狸同步紀錄；練習本內容未被取代。');}
    return false;
  }
  setCached(ids){
    if(same(ids,this.cached))return;
    this.e.store(this.uid,ids);
    this.cached=ids;this.have=new Set(ids);
    this.e.changed();
  }
  observe(uid,doc,meta={}){
    if(!this.uid||uid!==this.uid||meta.cache||meta.pending)return;
    this.ready=doc!==null;
    if(!this.ready)return;
    this.server=normalize(doc);
    this.setCached(merge(this.cached,this.server));
    this.capture();
    this.queue();
  }
  changed(){if(this.capture())this.queue();}
  queue(){
    if(!this.ready||this.owner!==this.uid||!this.uid)return;
    if(covers(new Set(this.server),this.cached)){
      this.status('狐狸已背單字已同步。');return;
    }
    clearTimeout(this.timer);this.timer=setTimeout(()=>this.flush(),450);
  }
  claim(){
    if(!this.uid)return false;
    // Never switch the ownership of this device’s pre-existing workbook history.
    if(this.owner&&this.owner!==this.uid)return false;
    this.e.storeOwner(this.uid);this.owner=this.uid;
    this.changed();return true;
  }
  async flush(){
    if(!this.uid||!this.ready||this.owner!==this.uid||this.writing)return;
    const token=this.epoch,uid=this.uid;
    this.capture();
    if(covers(new Set(this.server),this.cached))return;
    this.writing=true;
    try{
      if(this.cached.length>maxIds)throw Error('cap');
      const result=await this.e.write(uid,this.cached,()=>this.epoch===token&&this.uid===uid);
      if(this.epoch!==token||result===null)return; // full-document sync has not created the account doc yet
      this.server=merge(this.server,result);
      this.setCached(merge(this.cached,result));
      this.queue();
    }catch{
      if(this.epoch===token)this.status('狐狸進度尚未同步；本機已背紀錄保留，可稍後重試。');
    }finally{if(this.epoch===token)this.writing=false;}
  }
  has(id){return !!this.uid&&this.have.has(id);}
}
root.BanaFoxCompletedSync={normalize,merge,same,fromSession,FoxSync,maxIds};
if(typeof module!=='undefined')module.exports=root.BanaFoxCompletedSync;
})(typeof window!=='undefined'?window:globalThis);
