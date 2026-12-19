import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('docs/mychecklist'), args=process.argv, opt=(k,d)=>args.includes(k)?args[args.indexOf(k)+1]:d;
const mime={'.js':'application/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.ttf':'font/ttf','.webmanifest':'application/manifest+json','.json':'application/json'};
createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost/').pathname;
  const file=resolve(root,'.'+(path=='/'?'/index.html':path));
  try{
    if(!file.startsWith(root+sep))throw Error();
    const data=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'text/plain','Cache-Control':'no-store'});res.end(data);
  }catch{res.writeHead(404);res.end();}
}).listen(Number(opt('--port',4173)),opt('--host','127.0.0.1'),()=>console.log('MyChecklist ready'));
