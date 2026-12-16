from pathlib import Path
base=Path(__file__).parent
core=(base/'web-patches/bana-course-p0-core.js').read_text()
page='''<!doctype html><html lang="zh-Hant"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'">
<title>BANA Forest P0 資料核對</title>
<style>
:root{color-scheme:light;font-family:system-ui,sans-serif;color:#443c37;background:#fff8ee}body{max-width:850px;margin:0 auto;padding:18px}h1{font-size:clamp(20px,5vw,28px);margin:3px 0}h2{font-size:18px}h3{font-size:16px}p{line-height:1.55}section,details,.tile{background:#fffdf9;border:1px solid #ead5d5;border-radius:12px;padding:10px 12px;margin:7px 0}summary{cursor:pointer;font-weight:650}label{display:block;font-weight:700}input,button{max-width:100%;font:inherit;margin:5px 0}button{background:#f0e4e8;padding:5px 10px;border:1px solid #dabdc8;border-radius:8px;color:#664559;cursor:pointer}#counts{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:5px}#counts .tile{display:grid;margin:0;gap:4px}.tile b{font-size:21px;color:#4a6955}.tile small{color:#675854}[role=status]{color:#445f49;font-weight:700}.muted{color:#6e625b}.tag{border-radius:8px;background:#f2e6eb;color:#603c54;padding:2px 6px;margin:2px;display:inline-block;font-size:12px}.note{white-space:pre-wrap;overflow-wrap:anywhere}ul{padding-left:22px}li{margin:4px 0}table{width:100%;border-collapse:collapse}th,td{line-height:1.35;text-align:left;border-bottom:1px solid #eedddd;padding:5px}
</style>
<header><small>BANA FOREST 🦊　P0 唯讀驗收</small><h1>先核對資料，再改課表</h1><p>這個預覽不會登入或連線，也不會匯入、修改或刪除 BANA Forest 資料。備份只在你這台電腦讀取。</p></header>
<section><label for="backup">選擇 BANA Forest 匯出的備份 JSON</label><input id="backup" type="file" accept=".json,application/json">
<details><summary>可選：載入人工對應表</summary><label for="rules">對應表 JSON（只影響這次預覽）</label><input id="rules" type="file" accept=".json,application/json"><small>可用 grammar、dialogues 或 banks 的原始 ID 指定 sourceBook、sourceLesson；文法可設 alias 或 distinct。</small></details>
<p id="status" role="status">尚未選檔。</p></section>
<main id="output" hidden>
<section><h2>原始資料數量</h2><div id="counts"></div><p class="muted">參考數量來自你的規格；若備份日期不同，以這次選的備份為準。合併的是列表顯示，不是原始筆記。</p></section>
<section><h2>合併顯示的文法</h2><div id="merged"></div></section>
<section><h2>《大家的韓國語》課別對應</h2><table><thead><tr><th scope="col">課別</th><th scope="col">單字</th><th scope="col">文法</th><th scope="col">對話</th></tr></thead><tbody id="lessons"></tbody></table><details><summary>待核對課別</summary><div id="unmapped"></div></details></section>
<section><h2>單字例句核對</h2><p class="muted">只取同一課已存在的原句，找不到就留空。下面最多顯示 20 筆。</p><ul id="examples"></ul></section>
</main>
<script>__CORE__</script>
<script>
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const rawArray=x=>Array.isArray(x)?x:[];
let snapshot=null,overrides={},current=0;
async function read(file){if(!file||file.size>30*1024*1024)throw Error('請選 30 MB 以內的備份 JSON。');return JSON.parse(await file.text());}
function render(){
 if(!snapshot)return;
 const before=JSON.stringify(snapshot),view=BanaCourseP0Core.build(snapshot,overrides),same=before===JSON.stringify(snapshot), inv=view.inventory;
 $('status').textContent=same?'核對完成：這次讀取沒有改動任何原始欄位。':'檢查失敗，未改寫備份檔。';
 const counts=[['題庫',inv.banks,'原規格 239'],['單字',inv.words,'原規格 5,638'],['文法原始筆記',inv.grammarRecords,'原規格 72'],['文法合併顯示',inv.grammarGroups,'原始筆記仍保留'],['對話',inv.dialogues,'原始對話數'],['日常用語',inv.expressions,'原規格 17']];
 $('counts').replaceChildren(...counts.map(([label,count,note])=>{const n=el('div',undefined,'tile');n.append(el('span',label),el('b',count),el('small',note));return n;}));
 const byId=new Map(view.grammar.map(g=>[g.id,g]));const groups=view.grammarGroups.filter(g=>g.sourceIds.length>1);
 $('merged').replaceChildren(...(groups.length?groups.map(g=>{
   const d=el('details');d.append(el('summary',g.title+' · '+g.sourceIds.length+' 筆原始筆記'));
   for(const source of g.sources)d.append(el('span',BanaCourseP0Core.sourceLabel(source),'tag'));
   for(const id of g.sourceIds){
     const data=byId.get(id),n=el('details');n.append(el('summary',data.title+' · '+BanaCourseP0Core.sourceLabel(data)));
     const note=[data.raw.meaning,data.raw.rule,data.raw.note].filter(Boolean).join('\\n');if(note)n.append(el('p',note,'note'));
     const examples=el('ul');for(const x of rawArray(data.raw.examples))examples.append(el('li',[x?.kr,x?.zh].filter(Boolean).join('　')));
     if(examples.children.length)n.append(examples);d.append(n);
   }return d; }):[el('p','這份備份沒有找到可安全合併的已確認別名。')]));
 $('lessons').replaceChildren(...view.lessons.map(row=>{const tr=el('tr');tr.append(el('th',typeof row.lesson==='number'?'第 '+row.lesson+' 課':row.lesson),el('td',row.vocabIds.length),el('td',row.grammarIds.length),el('td',row.dialogueIds.length));return tr;}));
 const unmapped=[...view.grammar,...view.dialogue].filter(x=>x.sourceBook==='大家的韓國語'&&x.sourceLesson===null);
 $('unmapped').replaceChildren(...(unmapped.length?unmapped.map(x=>el('p',x.title)): [el('p','沒有資料夾已標為《大家的韓國語》、但未辨認課別的文法或對話。')]));
 $('examples').replaceChildren(...view.vocabulary.filter(v=>v.exampleSentence).slice(0,20).map(v=>el('li',v.term+'：'+v.exampleSentence+ (v.exampleSource?.zh?'　'+v.exampleSource.zh:''))));
 $('output').hidden=false;
}
$('backup').addEventListener('change',async ev=>{
 const token=++current;$('output').hidden=true;snapshot=null;
 try{const raw=await read(ev.target.files[0]);if(token!==current)return;if(!raw||!Array.isArray(raw.folders))throw Error('這不是 BANA Forest 完整備份；請用網站的「匯出備份檔」。');snapshot=raw;render();}
 catch(error){if(token===current)$('status').textContent=error instanceof SyntaxError?'JSON 無法讀取，未變更任何資料。':error.message;}
});
$('rules').addEventListener('change',async ev=>{
 try{const data=await read(ev.target.files[0]);if(!data||Array.isArray(data)||typeof data!=='object')throw Error('對應表格式有誤。');overrides=data;render();}
 catch(error){$('status').textContent=error.message;}
});
</script></html>'''
(base/'BANA-Forest-P0-資料核對.html').write_text(page.replace('__CORE__',core),encoding='utf-8')
