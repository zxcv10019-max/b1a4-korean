"""Isolated localhost instrumentation for exact live 1156; no deployment output."""
from pathlib import Path
s=Path('exact-1156.html').read_text()
assert '<meta name="bana-content-version" content="1156">' in s
a=s.index('const refs=uid=>firebaseDb.collection(CLOUD_COLLECTION).doc(uid);')
b=s.index('window.banaSync=engine;',a)
legacy=s[a:b]
old='const refs=uid=>firebaseDb.collection(CLOUD_COLLECTION).doc(uid);'
assert legacy.count('firebaseDb.runTransaction(')==10
draft="""// Local synthetic migration adapter only.
const stagingAdapters=new Map();
function localAdapter(uid){
  if(location.hostname!=='127.0.0.1'||firebase.app().options.projectId!=='demo-bana-gate-local')throw Error('emulator only');
  if(!stagingAdapters.has(uid))stagingAdapters.set(uid,BanaV2RendererDraft.create(firebase,new BanaV2Draft.Store({uid,driver:banaEmulatorDriver(firebase)})));
  return stagingAdapters.get(uid);
}
const refs=uid=>localAdapter(uid).doc(uid);
const runLogicalTransaction=work=>localAdapter(firebaseAuth.currentUser?.uid).runTransaction(work);
"""
x=legacy.replace(old,draft,1).replace('firebaseDb.runTransaction(','runLogicalTransaction(')
# Over-limit legacy retry is not used as a migration technique. Keep typed activity writes and no source deletes.
x=x.replace('||topikFirestoreSize({...doc,[field]:next})>1000000','')
# P1 size constraint removed only on the test virtual document. No content or enablement changes.
assert 'typeof next!==\'string\')throw Error(\'p1-limit\')' in x
s=s[:a]+x+s[b:]
import re
s=re.sub(r'const firebaseConfig\s*=\s*\{[\s\S]*?\};','const firebaseConfig={apiKey:"fake",projectId:"demo-bana-gate-local",authDomain:"local-demo.test",appId:"1:5:web:fake"};',s,count=1)
s=s.replace('https://www.gstatic.com/firebasejs/10.12.5/','/sdk/')
vendor='<script src="/sdk/firebase-firestore-compat.js"></script>'
assert s.count(vendor)==1
binding='<script>firebase.initializeApp({projectId:"demo-bana-gate-local",apiKey:"fake",authDomain:"local-demo.test",appId:"1:5:web:fake"});firebase.auth().useEmulator("http://127.0.0.1:49499",{disableWarnings:true});firebase.firestore().useEmulator("127.0.0.1",48480);</script>'
modules=''.join('<script src="/'+n+'"></script>' for n in ['shard-plan.js','transport.js','driver-emulator.js','renderer-adapter.js'])
s=s.replace(vendor,vendor+binding+modules,1)
Path('exact-1156-staging-only.html').write_text(s)
