(function () {
  'use strict';
  const LIMIT = 1048576;
  const utf8 = new TextEncoder();
  function stringSize(s) {
    if (typeof s !== 'string') throw new Error('invalid-string');
    return utf8.encode(s).length + 1;
  }
  function documentNameSize(name) {
    if (typeof name !== 'string') throw new Error('invalid-name');
    const match = /^projects\/[^/]+\/databases\/[^/]+\/documents\/(.+)$/.exec(name);
    const parts = match ? match[1].split('/') : [];
    if (!parts.length || parts.length % 2 || parts.some(x => !x)) throw new Error('invalid-name');
    return 16 + parts.reduce((acc, part) => acc + stringSize(part), 0);
  }
  function fieldSizes(fields) {
    return Object.entries(fields ?? {}).map(([field, value]) => {
      const nameBytes = stringSize(field);
      const valueBytes = valueSize(value);
      return {field, nameBytes, valueBytes, bytes:nameBytes + valueBytes};
    });
  }
  function valueSize(v) {
    if (!v || typeof v !== 'object' || Object.keys(v).length !== 1) throw new Error('invalid-field');
    const [type, x] = Object.entries(v)[0];
    switch (type) {
      case 'stringValue': return stringSize(x);
      case 'bytesValue': return atob(x.replace(/-/g, '+').replace(/_/g, '/')).length;
      case 'integerValue': case 'doubleValue': case 'timestampValue': return 8;
      case 'booleanValue': case 'nullValue': return 1;
      case 'geoPointValue': return 16;
      case 'referenceValue': return documentNameSize(x);
      case 'arrayValue': return (x.values ?? []).reduce((a, item) => a + valueSize(item), 0);
      case 'mapValue': {
        const fields = x.fields ?? {};
        // Firestore SDK encodes native vector values as this reserved tagged map.
        if (Object.keys(fields).length === 2 && fields.__type__?.stringValue === '__vector__' &&
            fields.value?.arrayValue) {
          const values = fields.value.arrayValue.values ?? [];
          if (!values.every(y => 'doubleValue' in y || 'integerValue' in y)) throw new Error('invalid-vector');
          return 8 * values.length;
        }
        return 32 + fieldSizes(fields).reduce((a, field) => a + field.bytes, 0);
      }
      default: throw new Error('unknown-field-type');
    }
  }
  function measure(doc, expectedName) {
    if (!doc || doc.name !== expectedName) throw new Error('different-document');
    const overhead = documentNameSize(doc.name) + 32;
    const rows = fieldSizes(doc.fields).sort((a,b)=>b.bytes - a.bytes || a.field.localeCompare(b.field));
    const total = overhead + rows.reduce((a,r)=>a+r.bytes,0);
    return {total, overhead, remaining:LIMIT-total, rows};
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {stringSize, documentNameSize, valueSize, measure};
    return;
  }
  const config = {
  apiKey: "AIzaSyCX897x7c1-va19xeQajWr97gK_eY4w_ys",
  authDomain: "b1a4-cc0af.firebaseapp.com",
  projectId: "b1a4-cc0af",
  storageBucket: "b1a4-cc0af.firebasestorage.app",
  messagingSenderId: "1010872861745",
  appId: "1:1010872861745:web:9bb41e47d8ef06921d0110",
  measurementId: "G-01H07Z4RGW"
};
  const ownerHash = '20597defbdb768a562cc5bc4f72b069d81b60f744d1a0f3562cab8befce697fe';
  const apiBase = 'https://firestore.googleapis.com';
  const el = id => document.getElementById(id);
  const format = n => n.toLocaleString('en-US');
  const note = t => { el('status').textContent = t; };
  let auth, allowedUid, sequence=0, busy=false, report=null;
  function clearReport(){
    report=null;
    el('result').hidden=true;
    el('fields').replaceChildren();
    el('copy').disabled=true;
    el('copy-status').textContent='';
  }
  function showReport(r){
    report=r;
    el('total').textContent=format(r.total);
    el('overhead').textContent=format(r.overhead);
    el('remaining').textContent=r.remaining>=0 ? '剩餘 '+format(r.remaining)+' bytes' : '超出 '+format(-r.remaining)+' bytes';
    const frag=document.createDocumentFragment();
    for(const f of r.rows){
      const row=document.createElement('tr');
      for(const s of [f.field,format(f.nameBytes),format(f.valueBytes),format(f.bytes)]){
        const td=document.createElement('td');td.textContent=s;row.appendChild(td);
      }
      frag.appendChild(row);
    }
    el('fields').replaceChildren(frag);
    el('result').hidden=false;el('copy').disabled=false;
  }
  async function fingerprint(value){
    const bytes=await crypto.subtle.digest('SHA-256',utf8.encode(value));
    return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
  }
  async function onAuth(user){
    const turn=++sequence;
    allowedUid=null;el('measure').disabled=true;clearReport();
    if(!user){note('請先在同一個瀏覽器登入 BANA Forest，再開啟此頁。');return;}
    try {
      if(await fingerprint(user.uid)!==ownerHash){
        if(turn===sequence)note('目前登入的帳號不是這筆備份的擁有者。未讀取任何文件。');
        return;
      }
      if(turn!==sequence || auth.currentUser?.uid!==user.uid)return;
      allowedUid=user.uid;
      el('measure').disabled=busy;
      note('已確認備份帳號。點按鈕才會量測。');
    } catch(_) {
      if(turn===sequence)note('無法確認登入。未讀取任何文件。');
    }
  }
  el('measure').addEventListener('click',async ()=>{
    const u=auth?.currentUser;
    if(busy || !u || u.uid!==allowedUid)return;
    const turn=sequence;
    const name='projects/'+config.projectId+'/databases/(default)/documents/b1a4StudyData/'+u.uid;
    const active=()=>turn===sequence && allowedUid===u.uid && auth.currentUser?.uid===u.uid;
    busy=true;el('measure').disabled=true;clearReport();note('正在從 Firestore 唯讀量測…');
    const abort=new AbortController();
    const timer=setTimeout(()=>abort.abort(),18000);
    try {
      const token=await u.getIdToken();
      if(!active())return;
      const res=await fetch(apiBase+'/v1/'+name,{
        method:'GET',headers:{Authorization:'Bearer '+token},cache:'no-store',
        credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:abort.signal
      });
      if(!active())return;
      if(res.status===404){note('找不到這筆雲端備份，沒有資料被改動。');return;}
      if(res.status===401 || res.status===403){note('Firestore 拒絕讀取，沒有資料被改動。');return;}
      if(!res.ok){note('伺服器暫時無法讀取，沒有資料被改動。');return;}
      const result=measure(await res.json(),name);
      if(!active())return;
      showReport(result);
      note('唯讀量測完成。網站未寫入任何學習或備份資料。');
    }catch(_){
      if(active())note('無法完成量測。可能是網路或欄位格式問題；沒有資料被改動。');
    }finally{
      clearTimeout(timer);busy=false;el('measure').disabled=!allowedUid;
    }
  });
  el('copy').addEventListener('click',async ()=>{
    if(!report || !allowedUid || auth.currentUser?.uid!==allowedUid)return;
    const r=report;
    const lines=['BANA Forest 備份容量（bytes）','總大小：'+r.total,'上限：'+LIMIT,
      '剩餘空間（負數表示超出）：'+r.remaining,'文件路徑及固定開銷：'+r.overhead,
      '欄位\t名稱\t值\t合計',...r.rows.map(f=>[f.field.replace(/[\t\r\n]+/g,' '),f.nameBytes,f.valueBytes,f.bytes].join('\t'))];
    try { await navigator.clipboard.writeText(lines.join('\n'));el('copy-status').textContent='已複製欄位名稱及大小，未包含欄位內容。'; }
    catch(_) { el('copy-status').textContent='未能存取剪貼簿，可直接選取上面的容量數字。'; }
  });
  try{
    if(!firebase.apps.length)firebase.initializeApp(config);
    auth=firebase.auth();
    auth.onAuthStateChanged(onAuth,()=>note('無法確認登入。未讀取任何文件。'));
  }catch(_){note('暫時無法載入登入服務。未讀取任何文件。');}
})();
