from pathlib import Path
import sys

def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8');r=Path(__file__).resolve().parent
 if 'bana-similar-tips-script' in s:return
 changes=[("const kinds={usage:'使用規則',","const kinds={usage:'使用規則',similar:'相近用法',"),
 ("if(card.collectPolarityGroups)x.polarityGroups=card.collectPolarityGroups();","if(card.collectPolarityGroups)x.polarityGroups=card.collectPolarityGroups();if(card.collectSimilarExamples)x.similarExamples=card.collectSimilarExamples();"),
 ("window.banaVocabTips?.mount(card,rows[i]);","window.banaVocabTips?.mount(card,rows[i]);window.banaSimilarTips?.mount(card,rows[i]);"),
 ("return x}).filter(x=>","if(x.kind==='similar'){x.similarExamples=(Array.isArray(raw.similarExamples)?raw.similarExamples:[]).map(row=>{const next={...row,relation:['=','≈','↔'].includes(row.relation)?row.relation:'='};for(const key of ['firstKr','firstZh','secondKr','secondZh']){const value=String(row[key]??'');next[key]=value.trim();next[key+'Highlights']=window.banaTipTextColors?banaTipTextColors.trim(value,row[key+'Highlights']||[]):row[key+'Highlights']||[]}return next}).filter(row=>row.firstKr||row.firstZh||row.secondKr||row.secondZh)}return x}).filter(x=>"),
 ("||x.noteBlocks?.length||","||x.kind==='similar'&&x.similarExamples?.some(row=>row.firstKr||row.firstZh||row.secondKr||row.secondZh)||x.noteBlocks?.length||"),
 ("[x.title,x.content,...(x.kind==='vocab'?","[x.title,x.content,...(x.kind==='similar'?(x.similarExamples||[]).map(row=>[row.firstKr,row.firstZh,row.relation||'=',row.secondKr,row.secondZh].filter(Boolean).join(' ')):[]),...(x.kind==='vocab'?")]
 for old,new in changes:
  assert s.count(old)==1,'Similar tip integration changed: '+old;s=s.replace(old,new,1)
 s=s.replace('</head>','<style id="bana-similar-tips-style">'+(r/'similar-tips.css').read_text(encoding='utf-8')+'</style>\n</head>',1)
 s=s.replace('</body>','<script id="bana-similar-tips-script">'+(r/'similar-tips.js').read_text(encoding='utf-8')+'</script>\n</body>',1);p.write_bytes(s.encode('utf-8'))

if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
