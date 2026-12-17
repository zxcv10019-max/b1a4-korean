"""Emit a Node builder with exactly the same guarded replacements as integrate.py."""
import ast,json
from pathlib import Path
p=Path(__file__).parent
tree=ast.parse((p/'integrate.py').read_text())
ops=[]
def replacements(call):
 if isinstance(call,ast.Call) and isinstance(call.func,ast.Attribute) and call.func.attr=='replace':
  yield from replacements(call.func.value)
  yield ['all',*[ast.literal_eval(o) for o in call.args]]
for x in tree.body:
 if isinstance(x,ast.Expr) and isinstance(x.value,ast.Call) and isinstance(x.value.func,ast.Name) and x.value.func.id=='one':
  a,b=x.value.args
  ops.append(['exact',ast.literal_eval(a),ast.literal_eval(b) if not isinstance(b,ast.Name) else None])
 elif isinstance(x,ast.Assign) and isinstance(x.targets[0],ast.Name) and x.targets[0].id=='sec' and isinstance(x.value,ast.Call):
  ops.extend(replacements(x.value))
body=r"""#!/usr/bin/env node
'use strict';
// Generated from integrate.py; builds only local HTML, never calls Firebase.
const fs=require('node:fs'),path=require('node:path');
if(process.argv.length!==4)throw Error('usage: node integrate-node.cjs INPUT.html OUTPUT.html');
const s=fs.readFileSync(process.argv[2],'utf8');
const start=s.indexOf("</script><script>(function(){'use strict';\nconst $=id=>document.getElementById(id),defaults=");
const end=s.indexOf('\n</script>\n<style id="bana-daily-batch-style">',start);
if(start<0||end<0)throw Error('verified 1156 connector anchors not found');
const files=['shard-plan.js','shared-lane-prototype.js','shared-lane-firebase-driver.js','client-logical.js','client-primary.js'];
const code=files.map(n=>{
 let f=path.join(__dirname,n);
 if(n==='shard-plan.js'&&!fs.existsSync(f))f=path.join(__dirname,'../sync-audit',n);
 const t=fs.readFileSync(f,'utf8').replace(/^if\(typeof module==='object'\)module\.exports=[^\n]+;\n/gm,'')
  .replace('else g.BanaLanePlan=adaptor(g.BanaShardPlan);','g.BanaLanePlan=adaptor(g.BanaShardPlan);');
 if(/<\/script/i.test(t))throw Error(n+' contains script close');
 return t;
}).join('\n');
const inject='</script>\n<script id="bana-sync-v2-shards-client">\n'+code+'\n</script><script>';
let sec=s.slice(start,end);
"""
body+='const ops='+json.dumps(ops,ensure_ascii=False,separators=(',',':'))+';\n'
body+=r"""for(const [kind,a,b] of ops){
 const n=sec.split(a).length-1;
 if(kind==='exact'&&n!==1)throw Error('connector anchor mismatch: '+a.slice(0,96));
 sec=sec.split(a).join(b===null?inject:b);
}
if(sec.includes('firebaseDb.runTransaction')||sec.includes('const refs=uid=>firebaseDb.collection('))throw Error('unmigrated cloud call');
fs.writeFileSync(process.argv[3],s.slice(0,start)+sec+s.slice(end));
"""
(p/'integrate-node.cjs').write_text(body)
