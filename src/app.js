import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {timingSafeEqual,createHash} from 'node:crypto';
import {InputError,validateItem,validateOrder,priceOrder,canTransition} from './domain.js';
const assets={'/':['index.html','text/html; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8'],'/styles.css':['styles.css','text/css; charset=utf-8']};
const hash=s=>createHash('sha256').update(s).digest();
const body=async req=>{if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw new InputError('Envie JSON.',415);let size=0,parts=[];for await(const chunk of req){size+=chunk.length;if(size>16384)throw new InputError('Corpo muito grande.',413);parts.push(chunk);}try{const obj=JSON.parse(Buffer.concat(parts));if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error();return obj;}catch{throw new InputError('JSON inválido.');}};
export function createApp(db,{adminToken,rateLimit=120}={}){
 if(typeof adminToken!=='string'||adminToken.length<16)throw new Error('ADMIN_TOKEN precisa de pelo menos 16 caracteres.');
 const hits=new Map();const digest=hash(adminToken);
 const server=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  const json=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
  try{
   const path=new URL(req.url,'http://localhost').pathname;const method=req.method;
   if(path==='/api/health'&&method==='GET'){try{await db.health();return json(200,{status:'ok',database:'connected'});}catch{return json(503,{status:'unavailable'});}}
   if(path.startsWith('/api/')){
    const now=Date.now(),ip=req.socket.remoteAddress;for(const [key,v] of hits)if(v.until<=now)hits.delete(key);
    const h=hits.get(ip)||{count:0,until:now+60000};h.count++;hits.set(ip,h);if(h.count>rateLimit)return json(429,{error:'Muitas solicitações. Tente novamente em um minuto.'});
    if(path.startsWith('/api/admin/')){const auth=req.headers.authorization||'';if(!auth.startsWith('Bearer ')||!timingSafeEqual(hash(auth.slice(7)),digest))return json(401,{error:'Credencial administrativa inválida.'});}
    if(path==='/api/menu'&&method==='GET')return json(200,await db.menu());
    if(path==='/api/orders'&&method==='POST'){const input=validateOrder(await body(req));const priced=priceOrder(input.items,await db.menu());const order=await db.createOrder(input.customer,priced.lines,priced.total);return json(201,{id:order.id,total:order.total,status:order.status});}
    const tracking=path.match(/^\/api\/orders\/([a-f0-9-]{36})$/i);if(tracking&&method==='GET'){const order=await db.order(tracking[1]);return order?json(200,{id:order.id,status:order.status,total:order.total}):json(404,{error:'Pedido não encontrado.'});}
    if(path==='/api/admin/menu'&&method==='GET')return json(200,await db.menu(true));
    if(path==='/api/admin/menu'&&method==='POST')return json(201,await db.createItem(validateItem(await body(req))));
    const item=path.match(/^\/api\/admin\/menu\/([\w-]+)$/);if(item&&method==='PUT'){const result=await db.updateItem(item[1],validateItem(await body(req)));return result?json(200,result):json(404,{error:'Item não encontrado.'});}
    if(path==='/api/admin/orders'&&method==='GET')return json(200,await db.orders());
    const status=path.match(/^\/api\/admin\/orders\/([a-f0-9-]{36})$/i);if(status&&method==='PATCH'){const {status:to}=await body(req);const order=await db.order(status[1]);if(!order)return json(404,{error:'Pedido não encontrado.'});if(!canTransition(order.status,to))return json(409,{error:'Transição de status inválida.'});if(!await db.setStatus(order.id,order.status,to))return json(409,{error:'Pedido atualizado por outra operação.'});return json(200,{id:order.id,status:to});}
    return json(404,{error:'Rota não encontrada.'});
   }
   if(method==='GET'&&Object.hasOwn(assets,path)){const [file,type]=assets[path];const data=await readFile(new URL(`../public/${file}`,import.meta.url));res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});return res.end(data);}
   return json(404,{error:'Página não encontrada.'});
  }catch(e){if(e instanceof InputError)return json(e.status,{error:e.message});console.error('Erro interno:',e.message);if(!res.headersSent)json(500,{error:'Erro interno. Tente novamente.'});else res.end();}
 });server.requestTimeout=15000;server.headersTimeout=10000;return server;
}
