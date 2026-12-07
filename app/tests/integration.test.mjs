import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase } from '../src/database.mjs';
import { createApp } from '../src/server.mjs';
const password='TestPassword!2026';
async function fixture(t,file=':memory:'){
  const db=openDatabase(file);const {server,service}=createApp({db});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));db.close();});
  const url=`http://127.0.0.1:${server.address().port}`;
  async function req(route,{method='GET',body,cookie,origin=url,raw,headers={}}={}){
    const r=await fetch(url+route,{method,headers:{Origin:origin,...(method!=='GET'?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{}),...headers},body:raw??(body===undefined?undefined:JSON.stringify(body))});
    return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0],headers:r.headers};
  }
  const register=(email,name='Test Member')=>req('/api/auth/register',{method:'POST',body:{email,name,password}});
  const login=(email)=>req('/api/auth/login',{method:'POST',body:{email,password}});
  const admin=(await register('admin@example.test','Test Administrator')).body.user;
  db.prepare("UPDATE users SET role='admin',status='active' WHERE id=?").run(admin.id);
  const adminCookie=(await login(admin.email)).cookie;
  const decide=(user,status,version=user.version,reason='Verified membership details')=>req(`/api/admin/users/${user.id}/status`,{method:'PATCH',cookie:adminCookie,body:{status,version,reason}});
  return {db,service,req,register,login,admin,adminCookie,decide,url};
}
test('AC01 registration validates input and stores a pending member with a password hash',async t=>{
  const f=await fixture(t);const result=await f.register('  Maya@Example.Test  ','Maya Chen');
  assert.equal(result.status,201);assert.equal(result.body.user.status,'pending');assert.equal(result.body.user.email,'maya@example.test');assert.equal(result.body.user.role,'member');assert.equal(result.body.user.password_hash,undefined);
  const stored=f.db.prepare('SELECT password_hash FROM users WHERE id=?').get(result.body.user.id);assert(!stored.password_hash.includes(password));
  const bad=await f.req('/api/auth/register',{method:'POST',body:{email:'not-email',name:'A',password:'short'}});assert.equal(bad.status,400);
});
test('AC01 normalized duplicate emails remain unique under concurrent requests',async t=>{
  const f=await fixture(t);const results=await Promise.all([f.register('same@example.test'),f.register('SAME@example.test')]);
  assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);assert.equal(f.db.prepare("SELECT count(*) n FROM users WHERE email='same@example.test'").get().n,1);
});
test('AC08 public registration rejects privileged role and state fields',async t=>{
  const f=await fixture(t);const r=await f.req('/api/auth/register',{method:'POST',body:{email:'attacker@example.test',name:'Member',password,role:'admin',status:'active'}});assert.equal(r.status,400);
});
test('AC02 pending members can read their profile but not protected resources or admin APIs',async t=>{
  const f=await fixture(t);await f.register('pending@example.test');const {cookie}=await f.login('pending@example.test');
  assert.equal((await f.req('/api/me',{cookie})).status,200);assert.equal((await f.req('/api/resources',{cookie})).status,403);
  assert.equal((await f.req('/api/admin/users',{cookie})).status,403);assert.equal((await f.req('/api/admin/audit',{cookie})).status,403);
});
test('Authentication uses generic errors and HttpOnly SameSite cookies',async t=>{
  const f=await fixture(t);const good=await f.login('admin@example.test');assert.match(good.headers.get('set-cookie'),/HttpOnly; SameSite=Strict/);
  const a=await f.req('/api/auth/login',{method:'POST',body:{email:'missing@example.test',password}});
  const b=await f.req('/api/auth/login',{method:'POST',body:{email:'admin@example.test',password:'wrong'}});assert.equal(a.status,401);assert.equal(a.body.error,b.body.error);
});
test('AC03 approval gives the same existing session access after revalidation',async t=>{
  const f=await fixture(t);const u=(await f.register('maya@example.test')).body.user;const {cookie}=await f.login(u.email);
  assert.equal((await f.decide(u,'active')).status,200);const r=await f.req('/api/resources',{cookie});assert.equal(r.status,200);assert.equal(r.body.items.length,3);
});
test('AC04 profile persists, rejects mass assignment, and never edits another account',async t=>{
  const f=await fixture(t);const a=(await f.register('a@example.test')).body.user;const b=(await f.register('b@example.test')).body.user;const {cookie}=await f.login(a.email);
  const r=await f.req('/api/me',{method:'PATCH',cookie,body:{name:'Updated Member',bio:'Persistent note',version:a.version}});assert.equal(r.status,200);
  assert.equal((await f.req('/api/me',{cookie})).body.user.bio,'Persistent note');assert.equal(f.service.byId(b.id).name,'Test Member');
  assert.equal((await f.req('/api/me',{method:'PATCH',cookie,body:{name:'Owner',bio:'',version:r.body.user.version,id:b.id,role:'admin'}})).status,400);
});
test('AC04 stale profile saves are rejected without overwriting the first edit',async t=>{
  const f=await fixture(t);const u=(await f.register('edit@example.test')).body.user;const {cookie}=await f.login(u.email);
  const send=name=>f.req('/api/me',{method:'PATCH',cookie,body:{name,bio:'',version:u.version}});
  assert.equal((await send('First name')).status,200);assert.equal((await send('Stale name')).status,409);assert.equal(f.service.byId(u.id).name,'First name');
});
test('AC05 suspension revokes all sessions and blocks new sign-in',async t=>{
  const f=await fixture(t);let u=(await f.register('suspend@example.test')).body.user;u=(await f.decide(u,'active')).body.user;
  const s1=await f.login(u.email),s2=await f.login(u.email);assert.equal((await f.decide(u,'suspended')).status,200);
  for(const cookie of [s1.cookie,s2.cookie])assert.equal((await f.req('/api/resources',{cookie})).status,401);
  assert.equal((await f.login(u.email)).status,403);assert.equal(f.db.prepare('SELECT count(*) n FROM sessions WHERE user_id=?').get(u.id).n,0);
});
test('AC05 login completing during suspension cannot create a usable session',async t=>{
  const f=await fixture(t);let u=(await f.register('race@example.test')).body.user;u=(await f.decide(u,'active')).body.user;
  const pending=f.service.login({email:u.email,password});f.service.transition(f.service.byId(f.admin.id),u.id,{status:'suspended',reason:'Membership ended during login',version:u.version});
  await assert.rejects(pending,e=>e.status===403);assert.equal(f.db.prepare('SELECT count(*) n FROM sessions WHERE user_id=?').get(u.id).n,0);
});
test('Reactivation requires a new session and rejected applications can reopen',async t=>{
  const f=await fixture(t);let u=(await f.register('reactivate@example.test')).body.user;
  u=(await f.decide(u,'rejected')).body.user;u=(await f.decide(u,'pending')).body.user;u=(await f.decide(u,'active')).body.user;
  const old=(await f.login(u.email)).cookie;u=(await f.decide(u,'suspended')).body.user;u=(await f.decide(u,'active')).body.user;
  assert.equal((await f.req('/api/me',{cookie:old})).status,401);assert.equal((await f.login(u.email)).status,200);
});
test('AC06 lifecycle audit contains actor target reason and before/after states',async t=>{
  const f=await fixture(t);const u=(await f.register('audit@example.test')).body.user;await f.decide(u,'active',u.version,'Roster checked with applicant');
  const result=await f.req(`/api/admin/audit?target=${u.id}`,{cookie:f.adminCookie});const entry=result.body.events.find(e=>e.action==='account.approved');
  assert.equal(entry.actor_id,f.admin.id);assert.equal(entry.target_id,u.id);assert.equal(entry.before_status,'pending');assert.equal(entry.after_status,'active');assert.equal(entry.reason,'Roster checked with applicant');assert(Number.isFinite(Date.parse(entry.created_at)));
});
test('AC06 audit records reject updates and deletion at the database boundary',async t=>{
  const f=await fixture(t);assert.throws(()=>f.db.prepare("UPDATE audit_events SET reason='changed'").run(),/cannot be updated/);assert.throws(()=>f.db.exec('DELETE FROM audit_events'),/cannot be deleted/);
});
test('Account state, session revocation and audit insertion roll back together on failure',async t=>{
  const f=await fixture(t);let u=(await f.register('atomic@example.test')).body.user;u=(await f.decide(u,'active')).body.user;const {cookie}=await f.login(u.email);
  f.db.exec("CREATE TRIGGER audit_fail BEFORE INSERT ON audit_events WHEN NEW.action='account.suspended' BEGIN SELECT RAISE(ABORT,'Injected audit failure'); END");
  assert.throws(()=>f.service.transition(f.service.byId(f.admin.id),u.id,{status:'suspended',reason:'Atomicity test',version:u.version}),/Injected audit failure/);
  assert.equal(f.service.byId(u.id).status,'active');assert.equal((await f.req('/api/resources',{cookie})).status,200);
});
test('AC07 two conflicting decisions from the same version yield one success and one conflict',async t=>{
  const f=await fixture(t);const u=(await f.register('review@example.test')).body.user;
  const r=await Promise.all([f.decide(u,'active'),f.decide(u,'rejected')]);assert.deepEqual(r.map(v=>v.status).sort(),[200,409]);
  assert.equal(f.db.prepare("SELECT count(*) n FROM audit_events WHERE target_id=? AND action IN ('account.approved','account.rejected')").get(u.id).n,1);
});
test('State machine protects administrators and rejects invalid transitions and short reasons',async t=>{
  const f=await fixture(t);const u=(await f.register('state@example.test')).body.user;
  assert.equal((await f.decide(u,'suspended')).status,409);assert.equal((await f.decide(u,'active',u.version,'no')).status,400);assert.equal((await f.decide(f.admin,'suspended')).status,403);
});
test('CSRF origin checks reject foreign and missing origins on mutations',async t=>{
  const f=await fixture(t);for(const origin of ['https://other.example',''])assert.equal((await f.req('/api/auth/logout',{method:'POST',cookie:f.adminCookie,origin,body:{}})).status,403);
  assert.equal((await f.req('/api/me',{cookie:f.adminCookie})).status,200);
});
test('Malformed JSON and oversized bodies are rejected before mutation',async t=>{
  const f=await fixture(t);assert.equal((await f.req('/api/auth/register',{method:'POST',raw:'{broken'})).status,400);
  assert.equal((await f.req('/api/auth/register',{method:'POST',raw:JSON.stringify({data:'a'.repeat(18000)})})).status,413);
});
test('Login rate limiting is enforced for repeated account attempts',async t=>{
  const f=await fixture(t);let last;for(let i=0;i<9;i++)last=await f.req('/api/auth/login',{method:'POST',body:{email:'nobody@example.test',password:'wrong'}});assert.equal(last.status,429);
});
test('Sign-out and session expiry reject old cookies',async t=>{
  const f=await fixture(t);assert.equal((await f.req('/api/auth/logout',{method:'POST',cookie:f.adminCookie,body:{}})).status,200);assert.equal((await f.req('/api/me',{cookie:f.adminCookie})).status,401);
  const {cookie}=await f.login('admin@example.test');f.db.exec('UPDATE sessions SET expires_at=0');assert.equal((await f.req('/api/me',{cookie})).status,401);
});
test('Search filters records without SQL injection and returns an explicit empty result',async t=>{
  const f=await fixture(t);await f.register('search@example.test','Search Person');
  const query=await f.req('/api/admin/users?q=Search&status=pending',{cookie:f.adminCookie});assert.equal(query.body.total,1);
  const empty=await f.req(`/api/admin/users?q=${encodeURIComponent("' OR 1=1 --")}`,{cookie:f.adminCookie});assert.equal(empty.body.total,0);
});
test('AC10 file-backed records survive closing and reopening the database',async()=>{
  const dir=mkdtempSync(path.join(os.tmpdir(),'memberdesk-persistence-')),file=path.join(dir,'test.sqlite');
  try{let db=openDatabase(file);let {service}=createApp({db});const u=await service.register({email:'persist@example.test',name:'Persistent Member',password});service.updateProfile(service.byId(u.id),{name:'Persistent Member',bio:'Survives a restart',version:1});db.close();db=openDatabase(file);
    assert.equal(db.prepare('SELECT bio FROM users WHERE id=?').get(u.id).bio,'Survives a restart');assert.equal(db.prepare('SELECT count(*) n FROM audit_events WHERE target_id=?').get(u.id).n,2);db.close();
  }finally{rmSync(dir,{recursive:true,force:true});}
});
