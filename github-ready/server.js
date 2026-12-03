// Run with: node server.js. Persist shared data in ./data/state.json.
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const root=__dirname, dir=process.env.DATA_DIR||path.join(root,'data'), file=path.join(dir,'state.json');
const port=Number(process.env.PORT)||3000;
const publicFiles={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/style.css':'style.css','/xlsx-lite.js':'xlsx-lite.js','/vendor/jszip.min.js':'vendor/jszip.min.js'};
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
function read(){try{return JSON.parse(fs.readFileSync(file,'utf8'))}catch(e){if(e.code==='ENOENT')return {revision:0,players:[],matches:{},nextId:1,manualSlots:[],blockedSlots:[],settings:{}};throw e}}
function respond(res,status,body){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(body))}
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/state'){
  if(req.method==='GET')return respond(res,200,read());
  if(req.method!=='PUT')return respond(res,405,{error:'Method not allowed'});
  let chunks=[],size=0;req.on('data',chunk=>{size+=chunk.length;if(size>10_000_000)req.destroy();else chunks.push(chunk)});
  req.on('end',()=>{try{const incoming=JSON.parse(Buffer.concat(chunks).toString('utf8'));const current=read();if(incoming.revision!==current.revision)return respond(res,409,{error:'数据已被其他窗口更新，请刷新页面',current});if(!Array.isArray(incoming.players)||!incoming.matches||typeof incoming.matches!=='object'||!Number.isInteger(incoming.nextId)||incoming.nextId<1||incoming.nextId>10000||!Array.isArray(incoming.manualSlots)||!Array.isArray(incoming.blockedSlots)||!incoming.settings||typeof incoming.settings!=='object')return respond(res,400,{error:'数据格式不正确'});const ids=new Set();for(const p of incoming.players){if(!/^\d{4}$/.test(p.id)||ids.has(p.id))return respond(res,400,{error:'选手 ID 无效或重复'});ids.add(p.id)}if(incoming.players.length>9999)return respond(res,400,{error:'选手数量已达上限'});for(const pair of Object.values(incoming.matches))if(!Array.isArray(pair)||pair.some(id=>!ids.has(id)))return respond(res,400,{error:'对阵包含不存在的选手'});const result={revision:current.revision+1,players:incoming.players,matches:incoming.matches,nextId:incoming.nextId,manualSlots:incoming.manualSlots,blockedSlots:incoming.blockedSlots,settings:incoming.settings};fs.mkdirSync(dir,{recursive:true});const temp=file+'.tmp';fs.writeFileSync(temp,JSON.stringify(result));fs.renameSync(temp,file);respond(res,200,result)}catch(e){respond(res,400,{error:e.message})}});return;
 }
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end()}
 const name=publicFiles[url.pathname];if(!name){res.writeHead(404);return res.end('Not found')}
 const target=path.join(root,name);fs.readFile(target,(err,content)=>{if(err){res.writeHead(404);return res.end('Not found')}res.writeHead(200,{'content-type':mime[path.extname(target)]||'application/octet-stream','cache-control':'no-cache'});res.end(req.method==='HEAD'?undefined:content)})
});
if(require.main===module)server.listen(port,()=>console.log(`Debate Bracket: http://localhost:${port}`));
module.exports={server,read};
