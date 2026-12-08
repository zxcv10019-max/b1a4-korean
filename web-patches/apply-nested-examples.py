from pathlib import Path
import sys
def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8');r=Path(__file__).resolve().parent
 if 'bana-nested-examples-script' in s:return
 old="!assigned.has(e.id)&&!blocks.some(b=>b.text&&e.kr&&b.text.includes(e.kr))"
 assert s.count(old)==1;s=s.replace(old,old+"&&!window.banaNestedExamples?.owns(e,blocks)",1)
 old='return {blocks:normalizeBlocks(blocks),examples};';assert s.count(old)==1;s=s.replace(old,"return {blocks:normalizeBlocks(window.banaNestedExamples?banaNestedExamples.prune(blocks,examples):blocks),examples};",1)
 old="function reading(items,examples=[]){const blocks=normalizeBlocks(items),ex=normalizeExamples(examples);"
 assert s.count(old)==1;s=s.replace(old,"function reading(items,examples=[]){let blocks=normalizeBlocks(items);const ex=normalizeExamples(examples);if(window.banaNestedExamples)blocks=banaNestedExamples.prune(blocks,ex);",1)
 s=s.replace('</body>','<script id="bana-nested-examples-script">'+(r/'nested-examples.js').read_text(encoding='utf-8')+'</script>\n</body>',1);p.write_bytes(s.encode('utf-8'))
if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
