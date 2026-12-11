(function(){
  'use strict';
  const rate=.85;
  let active=null, notice=null, hideTimer=null;
  function voices(){
    try{return window.speechSynthesis?.getVoices?.()||[];}catch{return []}
  }
  function voice(){return voices().find(v=>/^ko(?:[-_]|$)/i.test(v.lang||''))||null;}
  function setState(button,state){
    if(!button)return;
    if(state){
      button.dataset.banaSpeechState=state;
      button.setAttribute('aria-busy','true');
    }else{
      delete button.dataset.banaSpeechState;
      button.removeAttribute('aria-busy');
    }
  }
  function sayStatus(node,message,isError){
    if(node){node.textContent=message;return}
    if(!isError)return;
    if(!notice){
      notice=document.createElement('p');
      notice.id='banaSpeechNotice';
      notice.setAttribute('role','status');
      document.body.append(notice);
    }
    notice.textContent=message;
    notice.hidden=false;
    clearTimeout(hideTimer);
    hideTimer=setTimeout(()=>{notice.hidden=true},3500);
  }
  function stop(){
    if(!active)return;
    const old=active;active=null;
    setState(old.button,null);
    if(old.status?.isConnected)old.status.textContent='';
    try{window.speechSynthesis?.cancel()}catch{}
  }
  function stopWithin(root){
    if(root&&active&&(root.contains(active.button)||root.contains(active.status)))stop();
  }
  function play(raw,button=null,options={}){
    const text=String(raw??'').trim(), status=options.status||null,engine=window.speechSynthesis,chosen=voice();
    if(!text)return false;
    if(!engine||!window.SpeechSynthesisUtterance||(!chosen&&voices().length)){
      const message='找不到可用的韓語語音，請確認系統的韓語語音已安裝。';
      sayStatus(status,message,true);
      options.onError?.(message);
      return false;
    }
    stop();
    if(notice)notice.hidden=true;
    const token={button,status};
    active=token;
    const finish=(event,error)=>{
      if(active!==token)return;
      active=null;
      setState(button,null);
      if(error&&['canceled','interrupted'].includes(event?.error)){
        if(status?.isConnected)status.textContent='';
        return;
      }
      const message=error?'沒有播出韓文，請再試一次。':'播放完畢，可以再聽一次。';
      sayStatus(status,message,error);
      if(error)options.onError?.(message);
    };
    try{
      engine.cancel();
      const u=new SpeechSynthesisUtterance(text);
      u.lang='ko-KR';if(chosen)u.voice=chosen;u.rate=rate;
      u.onend=e=>finish(e,false);
      u.onerror=e=>finish(e,true);
      setState(button,'playing');
      sayStatus(status,'播放中…',false);
      engine.speak(u);
      return true;
    }catch(e){
      finish(e,true);
      return false;
    }
  }
  function button(text,label){
    const b=document.createElement('button');
    b.type='button';
    b.className='bana-topik-player-button';
    b.textContent='▶ '+label;
    b.setAttribute('aria-label',label);
    b.addEventListener('click',e=>{e.stopPropagation();play(text,b)});
    return b;
  }
  window.banaTopikPlayer={play,voice,stop,stopWithin,button};
})();
