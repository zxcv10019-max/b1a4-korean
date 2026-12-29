const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
function scriptFor(s,n){const p=s.indexOf(n);assert(p>=0,n);const i=s.lastIndexOf('<script',p);return s.slice(s.indexOf('>',i)+1,s.indexOf('</script>',p));}
const s=fs.readFileSync(process.argv[2],'utf8'),storage=new Map(),ctx=vm.createContext({console,structuredClone,URL,AbortController,setTimeout,clearTimeout,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),get length(){return storage.size},key:i=>[...storage.keys()][i]},banaDailyMustCloud:{uid:()=> 'qa'},getOpenAiKey:()=>null,BanaDesktopWide:{active:()=>true}});ctx.window=ctx;ctx.addEventListener=()=>{};ctx.document={addEventListener:()=>{}};
vm.runInContext(scriptFor(s,'root.BANAStoryModel=Object.freeze'),ctx);
vm.runInContext(scriptFor(s,'root.BanaOfflineLockedStory=Object.freeze'),ctx);
vm.runInContext(scriptFor(s,'root.BanaIntegratedStories=Object.freeze').replace('root.BanaIntegratedStories=Object.freeze','root.qa={createReview,reviewLoad,reviewSave,reviewKey,visibleStoryRows1227,storyTemplate1227,authoredStory1228,reviewCanonical,naturalPack1228,storyRegenPlan1228};root.BanaIntegratedStories=Object.freeze'),ctx);
let ok=0,fail=[];for(const [i,p] of ctx.qa.naturalPack1228.entries()){
 let targets=p.words.map(w=>({term:w.ko,definition:w.zh.at(-1)})),rows=targets.map(w=>({ko:w.term,zh:w.definition}));try{
 const a=ctx.qa.authoredStory1228({source:'daily',scope:'daily',day:20815},rows,targets,'D7',null,true,1);
 assert(a&&a.questions.every(q=>q.choices.length===4&&new Set(q.choices).size===4));assert(a.order.length===targets.length);
 ok++;
 }catch(e){fail.push({i,title:p.title,terms:targets.map(x=>x.term),err:e.message});}
}console.log(JSON.stringify({ok,failed:fail.length,fail},null,2));if(fail.length)process.exit(1);
