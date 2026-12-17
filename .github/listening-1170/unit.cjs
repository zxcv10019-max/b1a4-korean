const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(require('node:path').join(__dirname,'player.js'),'utf8');
const from=src.indexOf('    let stallWatch='),to=src.indexOf('    function tree('),p=src.indexOf('    async function play(){'),e=src.indexOf('\n    }',p)+6;
async function run(mode){
 let t=0,watch,grant, starts=0;
 const q={id:'test',audio:{src:'clip.mp3'}};
 const makeMedia=()=>({val:'',currentTime:0,ended:false,error:null,getAttribute(){return this.val;},removeAttribute(){this.val=''},load(){},pause(){},set src(s){this.val=s},play(){starts++;this.onplaying();return Promise.resolve()}});
 const env={mode,questions:[q],ids:[q.id],at:0,serial:0,dead:false,saving:false,done:null,heard:{},reserved:{},answers:{test:2},plays:{test:0},claims:new Set(),assets:'assets/',audioPath:x=>x,mediaPath:x=>x,owned:()=>true,noteDraft:()=>{},proof:()=>({}),putFace:()=>{},render:()=>{},beforePlay:()=>new Promise(r=>{grant=r}),pendingGrant:null,makeMedia,media:makeMedia(),warm:new Map(),isIndex:Number.isInteger,performance:{now:()=>t},setInterval:f=>(watch=f,1),clearInterval:()=>{watch=null}};
 vm.createContext(env);
 vm.runInContext('var busy=false, didPlay=false, notice="", attempted=false;'+src.slice(from,to)+src.slice(p,e),env);
 env.preparePractice();
 const play=env.play();grant(true);await play;
 assert.equal(env.plays.test,1);assert.equal(env.busy,true);
 if(mode==='exam'){assert.equal(watch,undefined);env.media.onended();await env.play();assert.equal(starts,1);return;}
 t=5000;env.media.currentTime=2;watch();t=10000;watch();assert.equal(env.busy,true,'movement resets the inactivity timer');
 t=13001;watch();assert.equal(env.busy,false);assert.equal(env.answers.test,2);assert.equal(env.heard.test,undefined);assert.match(env.notice,/可以重播/);
 const replay=env.play();grant(true);await replay;assert.equal(starts,2);env.media.onended();assert.equal(env.heard.test,true);assert.equal(env.answers.test,2);
}
Promise.all([run('practice'),run('exam')]).then(()=>console.log('Practice stall releases replay, keeps selection, does not mark as heard; normal replay ends and exam remains one play.')).catch(err=>{console.error(err);process.exitCode=1})
