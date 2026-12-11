from pathlib import Path
import json
import re
import sys
page=Path(sys.argv[1] if len(sys.argv)>1 else 'index.html')
here=Path(__file__).parent
src=page.read_text(encoding='utf-8')
tag='<script id="bana-topik-script">'
i=src.index(tag)+len(tag)
m=re.search(r'\bconst DATA\s*=\s*\{',src[i:])
assert m
base,_=json.JSONDecoder().raw_decode(src[i+m.end()-1:])
questions={r['id']:r for r in base['questions']}
data={}
for section in ('reading','listening'):
    for line in (here/f'topik-review-{section}.tsv').read_text(encoding='utf-8').splitlines():
        if not line.strip():continue
        key,prompt,task,passage,evidence,reason,choices,words=map(str.strip,line.split('\t'))
        q=questions[key]
        options=choices.split('|')
        vocab=[[seg.strip() for seg in item.split('=',1)] for item in words.split('；')]
        assert key not in data and all([prompt,task,passage,evidence,reason])
        assert evidence in q['stimulus'] or evidence in q['prompt'],(key,evidence)
        assert len(options)==len(q['options']) and len(set(options))==len(options) and all(options),key
        assert len(vocab)>=3 and all(len(pair)==2 and all(pair) for pair in vocab),key
        data[key]=dict(prompt=prompt,task=task,passage=passage,evidence=evidence,reason=reason,options=options,vocab=vocab)
assert set(data)==set(questions),(set(questions)-set(data),set(data)-set(questions))
anchor='// BANA_MOBILE_COMPACT_END'
a='// BANA_TOPIK_REVIEW_GUIDE_START'
b='// BANA_TOPIK_REVIEW_GUIDE_END'
src=re.sub(r'\n'+re.escape(a)+r'.*?'+re.escape(b),'',src,flags=re.S)
assert src.count(anchor)==1
bundle=(here/'topik-review-guide.js').read_text(encoding='utf-8').strip()
key='/*__BANA_REVIEW_GUIDE__*/null'
assert bundle.count(key)==1
bundle=bundle.replace(key,json.dumps(data,ensure_ascii=False).replace('<','\\u003c'))
src=src.replace(anchor,anchor+'\n'+a+'\n'+bundle+'\n'+b,1)
style='<style id="bana-topik-review-guide-style">'
src=re.sub(re.escape(style)+r'.*?</style>\s*','',src,flags=re.S)
assert src.count('</body>')==1
src=src.replace('</body>',style+'\n'+(here/'topik-review-guide.css').read_text(encoding='utf-8')+'</style>\n</body>',1)
page.write_text(src,encoding='utf-8')
