import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import room from '../tools/rooms/room.cjs';
const root=resolve('dist');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
createServer(async(req,res)=>{
 try {
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/room'){
  let data='';
  for await(const chunk of req){data+=chunk;if(data.length>4096){res.writeHead(413);return res.end()}}
  try{req.body=JSON.parse(data)}catch{res.writeHead(400);return res.end()}
  res.status=code=>{res.statusCode=code;return res};
  res.json=x=>{res.setHeader('content-type','application/json');res.end(JSON.stringify(x))};
  return room(req,res);
 }
 const file=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
 if(!file.startsWith(root+sep)){res.writeHead(403);return res.end();}
 const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});res.end(bytes);
 } catch {res.writeHead(404);res.end('Not found');}
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'));
