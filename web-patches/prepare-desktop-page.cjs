// Keep the desktop entry small while preserving every embedded asset byte.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'));
const out=path.join(root,'assets','desktop-media');fs.mkdirSync(out,{recursive:true});
const types={'font/ttf':'ttf','font/woff2':'woff2','font/woff':'woff','image/png':'png','image/webp':'webp','image/jpeg':'jpg','image/gif':'gif','image/svg+xml':'svg'};
const files={},vendors={},originals=new Map();
let text=source.toString('latin1').replace(/data:([^;,"\s]+);base64,([A-Za-z0-9+/=]+)/g,(uri,mime,encoded)=>{
  if(!types[mime]||encoded.length<32768)return uri;
  const data=Buffer.from(encoded,'base64');assert.equal(data.toString('base64'),encoded);
  const name=crypto.createHash('sha256').update(data).digest('hex').slice(0,24)+'.'+types[mime],url='assets/desktop-media/'+name;
  if(fs.existsSync(path.join(out,name)))assert.deepEqual(fs.readFileSync(path.join(out,name)),data);
  fs.writeFileSync(path.join(out,name),data);files[name]=data.length;
  if(originals.has(url))assert.equal(originals.get(url),uri);originals.set(url,uri);return url;
});
text=text.replace(/(<script\b[^>]*\bsrc=["'])(https:\/\/[^"']+)(["'][^>]*>)/g,(tag,before,url,after)=>{
  const parsed=new URL(url),name=parsed.pathname.split('/').pop();
  assert.ok(['www.gstatic.com','cdnjs.cloudflare.com','cdn.jsdelivr.net','unpkg.com'].includes(parsed.hostname));
  assert.match(name,/^[A-Za-z0-9._-]+\.js$/);
  const data=fs.readFileSync(path.join(root,'android','app','src','main','assets','vendor',name));
  const dir=path.join(root,'assets','desktop-vendor');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,name),data);
  const local='assets/desktop-vendor/'+name;originals.set(local,url);vendors[name]=crypto.createHash('sha256').update(data).digest('hex');
  return before+local+after;
});
const page=Buffer.from(text,'latin1');
let restoredText=text;for(const [url,original]of originals)restoredText=restoredText.split(url).join(original);
const restored=Buffer.from(restoredText,'latin1');
assert.deepEqual(restored,source);assert.deepEqual(fs.readFileSync(path.join(root,'index.html')),source);
assert.ok(page.length<5*1024*1024,'Desktop HTML must stay below 5 MB');
fs.writeFileSync(path.join(root,'desktop.html'),page);
const summary={sourceBytes:source.length,desktopBytes:page.length,sourceSHA256:crypto.createHash('sha256').update(source).digest('hex'),assets:files,vendors};
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify({...summary,assets:Object.keys(files).length,roundTrip:true}));