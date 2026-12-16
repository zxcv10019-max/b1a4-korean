(() => {
  'use strict';
  // Exact semantic variants only. Never use edit distance or substring matching.
  const groups=[
    '學校放假|學校假期','假期|放假期間','暑假|夏季學校假期','寒假|冬季學校假期',
    '課|課程','上課|上課學習','學生|在校學生','老師|教師','教|教授|教導','詢問|問|發問',
    '現在|目前|此刻','剛才|剛剛|方才','一開始|起初|一開頭','終於|總算','一直|始終','通常|平常|一般來說',
    '又|再度|再次','真的|確實','非常|十分','也許|或許|可能','萬一|倘若','週末|周末','週一|周一|星期一|禮拜一',
    '週二|周二|星期二|禮拜二','週三|周三|星期三|禮拜三','週四|周四|星期四|禮拜四',
    '週五|周五|星期五|禮拜五','週六|周六|星期六|禮拜六','週日|周日|星期日|星期天|禮拜日|禮拜天',
    '星期|禮拜|一週|一周','昨天|昨日','今天|今日','明天|明日','前天|前日','早晨|清晨','晚上|晚間','中午|正午',
    '消息|音訊','忙|忙碌','等候|等待|等','加油|打氣','想念|思念|想念某人','想見|想見面|想見某人',
    '看|觀看','讀|閱讀','睡覺|睡|就寢','喝|飲用','吃|食用','購買|買','賣|出售','開始|開頭','整理|收拾',
    '乾淨|潔淨','打掃|清掃','結束|完結','休息|歇息','準備|預備','練習|演練','測驗|測試',
    '選擇|選|挑選','合適|適合|恰當','最合適|最適合|最恰當','地點|場所','附近|近處',
    '位置|所在位置','理由|原因|緣故','意思|含義','主題|題旨','內容|內文',
    '旅行|旅遊','火車|列車','計程車|計程車輛|的士|出租車','捷運|地鐵',
    '腳踏車|自行車|單車','公車|公共汽車|巴士','機車|摩托車','車站|站點',
    '手機|行動電話|移動電話','電腦|計算機設備','垃圾桶|垃圾筒','腳踝|足踝',
    '鳳梨|菠蘿','番茄|西紅柿','馬鈴薯|土豆','花椰菜|菜花','玉米|粟米','優格|酸奶',
    '郵件|信件','寄|寄送','送出|發出','度過|過完','蔬菜店|菜店','衛生紙|廁紙','泡麵|方便麵|速食麵',
    '飲料|飲品','早餐|早飯','午餐|午飯','晚餐|晚飯','餅乾|曲奇餅乾',
    '廁所|洗手間|化妝室|衛生間','冰箱|電冰箱','電梯|升降機','影印|複印',
    '影片|視頻','照片|相片','郵遞區號|郵政編碼','行李箱|旅行箱','錢包|皮夾',
    '收據|收款憑證','結帳|買單','價錢|價格|售價','商店|店鋪','市場|市集','附近|周邊',
    '喜歡|喜愛','漂亮|美麗','好看|美觀','高興|開心|愉快','傷心|難過|悲傷','害怕|恐懼',
    '疲倦|疲累|疲勞','簡單|容易','困難|艱難','重要|要緊','安靜|寧靜',
    '認識|相識','了解|瞭解','不知道|不曉得','知道|曉得','沒關係|沒關系|不要緊','謝謝|感謝|多謝',
    '抱歉|對不起|不好意思','你好|您好','再見|再會'
  ];
  const norm=value=>String(value??'').normalize('NFKC').trim()
    .replace(/\s+/gu,'').replace(/^[「『"“]+|[」』"”]+$/gu,'').replace(/[。！？!?;；.]+$/gu,'').toLowerCase();
  const lexical=value=>norm(String(value??'').replace(/\s*[（(](?:名詞|動詞|形容詞|副詞|敬語|口語|書面語|正式用語)[）)]\s*$/u,''));
  const alternatives=value=>String(value??'').split(/[、;,；，\/／\n|｜]+/u).map(lexical).filter(Boolean);
  const senses=groups.map(g=>new Set(alternatives(g)));
  function compare(entered,expected) {
    const a=String(entered??''),b=String(expected??'');
    if(!a.trim()||!b.trim()||a.length>160||b.length>2000)return false;
    const n=norm(a),t=norm(b);
    if(!n||!t||!/\p{Script=Han}/u.test(n)||t==='中文資料尚未同步')return false;
    if(n===t||lexical(a)===lexical(b))return true;
    const got=alternatives(a), formats=alternatives(b);
    return got.length>0&&formats.length>0&&got.every(x=>formats.some(y=>x===y||senses.some(group=>group.has(x)&&group.has(y))));
  }
  window.banaChineseMeaning=Object.freeze({compare});
})();

(() => {
  'use strict';
  const mobile=()=>matchMedia('(max-width: 650px) and (pointer: coarse)').matches;
  const active=()=>document.activeElement?.closest?.('[data-chinese-meaning-form]');
  let dock=null;
  function reflow(){
    const now=mobile()?active():null;
    if(dock!==now){dock?.removeAttribute('data-meaning-docked');dock=now;}
    if(!dock)return;
    const v=window.visualViewport, bottom=v?Math.max(0,window.innerHeight-v.height-v.offsetTop):0;
    dock.style.setProperty('--meaning-keyboard-bottom',bottom+'px');
    dock.setAttribute('data-meaning-docked','');
  }
  document.addEventListener('focusin',reflow);
  document.addEventListener('focusout',()=>queueMicrotask(reflow));
  window.visualViewport?.addEventListener('resize',reflow);
  window.visualViewport?.addEventListener('scroll',reflow);
  window.addEventListener('resize',reflow);
  const records=new WeakMap();
  function mount(host,state){
    let r=records.get(host);
    if(!r){
      const form=document.createElement('form'), lead=document.createElement('label'), line=document.createElement('div');
      const input=document.createElement('input'), submit=document.createElement('button'), status=document.createElement('p');
      const override=document.createElement('button');
      form.dataset.chineseMeaningForm='';form.className='bana-meaning-form';form.noValidate=true;
      lead.className='bana-meaning-word';lead.lang='ko';lead.htmlFor=state.inputId;
      line.className='bana-meaning-line';
      Object.assign(input,{type:'text',id:state.inputId,lang:'zh-Hant',maxLength:160,autocomplete:'off',autocapitalize:'off',spellcheck:false,placeholder:'輸入中文意思'});
      input.setAttribute('aria-label','輸入這個韓文單字的中文意思');input.enterKeyHint='next';
      submit.type='submit';submit.className=state.buttonClass||'primary';
      override.type='button';override.className='bana-meaning-override';override.textContent='意思相同，算對';override.hidden=true;
      status.className='bana-meaning-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
      line.append(input,submit);form.append(lead,line,status,override);host.append(form);
      const preventBlur=ev=>{if(document.activeElement===input)ev.preventDefault();};
      submit.addEventListener('pointerdown',preventBlur);submit.addEventListener('mousedown',preventBlur);
      override.addEventListener('pointerdown',preventBlur);override.addEventListener('mousedown',preventBlur);
      override.addEventListener('click',()=>{
        if(r.pending===null)return;
        const answer=r.pending;r.pending=null;r.state.onAnswer(answer,true);
      });
      input.addEventListener('input',()=>{
        if(r.pending===null)return;
        r.pending=null;override.hidden=true;submit.textContent='確認';status.textContent='';
      });
      let composing=false,imeEnter=false;
      input.addEventListener('compositionstart',()=>{composing=true;});
      input.addEventListener('compositionend',()=>{composing=false;});
      form.addEventListener('keydown',e=>{
        if(e.key!=='Enter'&&e.code!=='NumpadEnter')return;
        if(e.isComposing||e.keyCode===229){imeEnter=true;setTimeout(()=>{imeEnter=false;},0);return;}
        if(e.repeat||composing)e.preventDefault();
      },true);
      form.addEventListener('submit',e=>{
        e.preventDefault();if(composing||imeEnter)return;
        const s=r.state;
        if(s.feedback){s.onNext();return;}
        if(r.pending!==null){const entered=r.pending;r.pending=null;s.onAnswer(entered);return;}
        const answer=input.value.trim();
        if(!answer){status.textContent='先輸入中文意思。';return;}
        if(s.reference&&s.reference!=='中文資料尚未同步'&&!window.banaChineseMeaning.compare(answer,s.reference)){
          r.pending=answer;
          status.textContent='沒有比對到同義。參考答案：'+s.reference;
          override.hidden=false;submit.textContent='算錯';
          return;
        }
        s.onAnswer(answer);
      });
      records.set(host,r={form,lead,input,submit,status,override,pending:null,state:null});
    }
    const prev=r.state;r.state=state;
    if(!prev||prev.word!==state.word||prev.feedback&&!state.feedback){r.input.value='';r.pending=null;}
    r.lead.textContent=state.word;
    r.status.textContent=state.feedback ? (state.feedback.ok?'正確。':'不正確。')+' 參考答案：'+state.feedback.reference:
      r.pending!==null?'沒有比對到同義。參考答案：'+state.reference:'';
    r.override.hidden=r.pending===null||!!state.feedback;
    r.submit.textContent=state.feedback?'下一題 ›':r.pending!==null?'算錯':'確認';
    r.submit.setAttribute('aria-keyshortcuts','Enter');
    reflow();
    return r;
  }
  window.banaChineseMeaningInput=Object.freeze({mount});
})();
