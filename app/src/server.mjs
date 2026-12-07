import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { writeFileSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, publicUser } from './database.mjs';
import { createService } from './service.mjs';
import { HttpError, rateLimit } from './security.mjs';

const appRoot=path.resolve(import.meta.dirname,'..');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml'};
function cookieToken(req){return (req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('md_session='))?.slice(11)||'';}
async function jsonBody(req){
  if(!(req.headers['content-type']||'').startsWith('application/json'))throw new HttpError(415,'Send application/json.','CONTENT_TYPE');
  const chunks=[];let size=0;
  for await(const c of req){size+=c.length;if(size>16384)throw new HttpError(413,'The request is too large.','BODY_TOO_LARGE');chunks.push(c);}
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new HttpError(400,'The request is not valid JSON.','INVALID_JSON');}
}
export function createApp({db,origin,secureCookies=false}) {
  const service=createService(db);
  const sessionCookie=(token,clear=false)=>`md_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${clear?0:28800}${secureCookies?'; Secure':''}`;
  const server=http.createServer(async(req,res)=>{
    const send=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cache-Control','no-store');res.setHeader('X-Frame-Options','SAMEORIGIN');
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
    try{
      const expectedOrigin=origin||`http://127.0.0.1:${server.address().port}`;
      if(req.headers.host!==new URL(expectedOrigin).host)throw new HttpError(403,'Unrecognized host.','HOST_REJECTED');
      const url=new URL(req.url,expectedOrigin);
      if(url.pathname.startsWith('/api/')){
        if(!['GET','HEAD'].includes(req.method) && req.headers.origin!==expectedOrigin)throw new HttpError(403,'The request origin is not allowed.','ORIGIN_REJECTED');
        if(req.method==='GET' && url.pathname==='/api/health')return send(200,{status:db.prepare('SELECT 1 n').get().n===1?'ok':'error',app:'MemberDesk',version:'1.0.0'});
        if(req.method==='POST' && url.pathname==='/api/auth/register'){
          rateLimit(db,`register:${req.socket.remoteAddress}`,20);return send(201,{user:await service.register(await jsonBody(req))});
        }
        if(req.method==='POST' && url.pathname==='/api/auth/login'){
          rateLimit(db,`login:${req.socket.remoteAddress}`,30);const body=await jsonBody(req);
          rateLimit(db,`login-account:${String(body?.email||'').toLowerCase()}`,8);
          const result=await service.login(body);res.setHeader('Set-Cookie',sessionCookie(result.token));return send(200,{user:result.user});
        }
        const token=cookieToken(req),u=service.current(token);
        if(req.method==='GET' && url.pathname==='/api/me')return send(200,{user:publicUser(u)});
        if(req.method==='POST' && url.pathname==='/api/auth/logout'){service.logout(u,token);res.setHeader('Set-Cookie',sessionCookie('',true));return send(200,{ok:true});}
        if(req.method==='PATCH' && url.pathname==='/api/me'){const body=await jsonBody(req);return send(200,{user:service.updateProfile(service.current(token),body)});}
        if(req.method==='GET' && url.pathname==='/api/resources')return send(200,service.resources(u));
        if(req.method==='GET' && url.pathname==='/api/admin/users')return send(200,service.list(u,url.searchParams));
        if(req.method==='GET' && url.pathname==='/api/admin/audit')return send(200,service.history(u,url.searchParams));
        const detail=url.pathname.match(/^\/api\/admin\/users\/([a-f0-9-]{36})$/);
        if(req.method==='GET'&&detail){service.admin(u);const target=service.byId(detail[1]);if(!target)throw new HttpError(404,'Account not found.','NOT_FOUND');return send(200,{user:publicUser(target)});}
        const match=url.pathname.match(/^\/api\/admin\/users\/([a-f0-9-]{36})\/status$/);
        if(req.method==='PATCH'&&match)return send(200,{user:service.transition(u,match[1],await jsonBody(req))});
        throw new HttpError(404,'Endpoint not found.','NOT_FOUND');
      }
      if(req.method!=='GET'&&req.method!=='HEAD')throw new HttpError(405,'Method not allowed.','METHOD');
      const isDeck=url.pathname.startsWith('/presentation/');
      const base=isDeck?path.resolve(appRoot,'../ppt'):path.join(appRoot,'public');
      const route=isDeck?url.pathname.slice('/presentation/'.length):url.pathname.slice(1);
      const file=path.resolve(base,decodeURIComponent(route||'index.html'));
      if(!file.startsWith(base+path.sep))throw new HttpError(404,'Page not found.','NOT_FOUND');
      if(!isDeck)res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'self'");
      let data;
      try{if(!(await stat(file)).isFile())throw new Error();data=await readFile(file);}catch{throw new HttpError(404,'Page not found.','NOT_FOUND');}
      res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(req.method==='HEAD'?undefined:data);
    }catch(error){
      if(error.status===401)res.setHeader('Set-Cookie',sessionCookie('',true));
      if(!error.status)console.error('Request failed:',error.message);
      if(!res.headersSent)send(error.status||500,{error:error.status?error.message:'The server could not complete the request.',code:error.code||'INTERNAL'});
      else res.end();
    }
  });
  server.requestTimeout=15000;server.headersTimeout=10000;
  return {server,service};
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===path.resolve(process.argv[1])){
  const port=Number(process.env.PORT||4317), host='127.0.0.1';
  const file=path.resolve(process.env.MEMBERDESK_DB||path.join(appRoot,'data','memberdesk.sqlite'));
  const db=openDatabase(file),lock=file+'.lock';
  try{writeFileSync(lock,String(process.pid),{flag:'wx'});}catch{console.error(`Database already has a server lock: ${lock}. Check the process before removing a stale lock.`);process.exit(1);}
  const {server}=createApp({db,origin:process.env.ORIGIN||`http://${host}:${port}`,secureCookies:process.env.SECURE_COOKIES==='1'});
  const cleanup=()=>{try{unlinkSync(lock);}catch{};db.close();};
  server.on('error',error=>{console.error(error.message);cleanup();process.exit(1);});
  server.listen(port,host,()=>console.log(`MemberDesk ready at http://${host}:${port}\nDatabase: ${file}`));
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>{cleanup();process.exit(0);}));
}
