// Keep the desktop entry small while preserving every embedded asset byte.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'));
const out=path.join(root,'assets','desktop-media');fs.mkdirSync(out,{recursive:true});
const types={'font/ttf':'ttf','font/woff2':'woff2','font/woff':'woff','image/png':'png','image/webp':'webp','image/jpeg':'jpg','image/gif':'gif','image/svg+xml':'svg'};
const files={},originals=new Map();
const page=Buffer.from(source.toString('latin1').replace(/data:([^;,"\s]+);base64,([A-Za-z0-9+/=]+)/g,(uri,mime,encoded)=>{
  if(!types[mime]||encoded.length<32768)return uri;
  const data=Buffer.from(encoded,'base64');assert.equal(data.toString('base64'),encoded);
  const name=crypto.createHash('sha256').update(data).digest('hex').slice(0,24)+'.'+types[mime],url='assets/desktop-media/'+name;
  if(fs.existsSync(path.join(out,name)))assert.deepEqual(fs.readFileSync(path.join(out,name)),data);
  fs.writeFileSync(path.join(out,name),data);files[name]=data.length;
  if(originals.has(url))assert.equal(originals.get(url),uri);originals.set(url,uri);return url;
}),'latin1');
const restored=Buffer.from(page.toString('latin1').replace(/assets\/desktop-media\/[a-f0-9]{24}\.[a-z0-9]+/g,url=>originals.get(url)||url),'latin1');
assert.deepEqual(restored,source);assert.deepEqual(fs.readFileSync(path.join(root,'index.html')),source);
assert.ok(page.length<5*1024*1024,'Desktop HTML must stay below 5 MB');
fs.writeFileSync(path.join(root,'desktop.html'),page);
const summary={sourceBytes:source.length,desktopBytes:page.length,sourceSHA256:crypto.createHash('sha256').update(source).digest('hex'),assets:files};
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify({...summary,assets:Object.keys(files).length,roundTrip:true}));