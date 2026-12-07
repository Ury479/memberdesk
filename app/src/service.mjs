import { randomUUID } from 'node:crypto';
import { transaction, publicUser, audit } from './database.mjs';
import { hashPassword, verifyPassword, digest, randomToken, HttpError, validateText, normalizeEmail, validatePassword, onlyFields } from './security.mjs';

export function createService(db) {
  const byId = id => db.prepare('SELECT * FROM users WHERE id=?').get(id);
  // An absent account still incurs the same password derivation work.
  const dummy = hashPassword(randomToken());
  function current(token) {
    const u = db.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id
      WHERE s.token_hash=? AND s.expires_at>?`).get(digest(token || ''), Date.now());
    if(!u || u.status==='suspended') throw new HttpError(401, 'Your session has ended. Please sign in again.', 'SESSION_ENDED');
    return u;
  }
  function admin(u) { if(u.role!=='admin' || u.status!=='active') throw new HttpError(403,'Administrator access is required.','FORBIDDEN'); }
  async function register(body) {
    onlyFields(body, ['email','name','password']);
    const email = normalizeEmail(body.email), name = validateText(body.name,'Display name',2,60);
    const hash = await hashPassword(validatePassword(body.password));
    const id=randomUUID(), now=new Date().toISOString();
    try { return transaction(db,()=>{
      db.prepare('INSERT INTO users(id,email,name,password_hash,role,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(id,email,name,hash,'member','pending',now,now);
      audit(db,id,id,'account.applied',null,'pending','Self-service application');
      return publicUser(byId(id));
    }); } catch(error) {
      if(String(error.message).includes('UNIQUE constraint failed: users.email')) throw new HttpError(409,'An account already uses this email address.','DUPLICATE_EMAIL');
      throw error;
    }
  }
  async function login(body) {
    onlyFields(body,['email','password']);
    const email=normalizeEmail(body.email);
    const password=typeof body.password==='string' && body.password.length<=128 ? body.password : '';
    const initial=db.prepare('SELECT * FROM users WHERE email=?').get(email);
    const valid=await verifyPassword(password,initial?.password_hash || await dummy);
    if(!valid || !initial) throw new HttpError(401,'Email or password is incorrect.','INVALID_CREDENTIALS');
    // Re-read after the asynchronous hash so a simultaneous suspension wins.
    return transaction(db,()=>{
      const u=byId(initial.id);
      if(u.status==='suspended') throw new HttpError(403,'This account is suspended. Contact the club administrator.','ACCOUNT_SUSPENDED');
      const token=randomToken();
      db.prepare('DELETE FROM sessions WHERE expires_at<?').run(Date.now());
      db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(digest(token),u.id,Date.now()+8*60*60*1000,new Date().toISOString());
      audit(db,u.id,u.id,'session.signed_in',u.status,u.status);
      return {token,user:publicUser(u)};
    });
  }
  function logout(u,token) { transaction(db,()=>{db.prepare('DELETE FROM sessions WHERE token_hash=?').run(digest(token));audit(db,u.id,u.id,'session.signed_out',u.status,u.status);}); }
  function updateProfile(u,body) {
    onlyFields(body,['name','bio','version']);
    const name=validateText(body.name,'Display name',2,60), bio=validateText(body.bio ?? '', 'About you',0,280);
    if(!Number.isInteger(body.version)) throw new HttpError(400,'A profile version is required.','VALIDATION');
    return transaction(db,()=>{
      const changed=db.prepare('UPDATE users SET name=?,bio=?,version=version+1,updated_at=? WHERE id=? AND version=?').run(name,bio,new Date().toISOString(),u.id,body.version);
      if(!changed.changes) throw new HttpError(409,'This account changed. Refresh the page before saving again.','STALE_VERSION');
      audit(db,u.id,u.id,'profile.updated',u.status,u.status,'Member updated their own profile');
      return publicUser(byId(u.id));
    });
  }
  function transition(u,id,body) {
    admin(u);onlyFields(body,['status','reason','version']);
    const reason=validateText(body.reason,'Decision reason',5,240);
    if(!Number.isInteger(body.version)) throw new HttpError(400,'An account version is required.','VALIDATION');
    return transaction(db,()=>{
      const target=byId(id);
      if(!target) throw new HttpError(404,'Account not found.','NOT_FOUND');
      if(target.role==='admin') throw new HttpError(403,'Administrator accounts cannot be changed in this workflow.','PROTECTED_ADMIN');
      if(target.version!==body.version) throw new HttpError(409,'Another update was saved first. Refresh and review the latest account.','STALE_VERSION');
      const allowed={pending:['active','rejected'],active:['suspended'],suspended:['active'],rejected:['pending']};
      if(!allowed[target.status]?.includes(body.status)) throw new HttpError(409,'That status transition is not allowed.','INVALID_TRANSITION');
      db.prepare('UPDATE users SET status=?,version=version+1,updated_at=? WHERE id=?').run(body.status,new Date().toISOString(),id);
      if(body.status==='suspended') db.prepare('DELETE FROM sessions WHERE user_id=?').run(id);
      const actions={active:target.status==='suspended'?'account.reactivated':'account.approved',rejected:'account.rejected',suspended:'account.suspended',pending:'account.reopened'};
      audit(db,u.id,id,actions[body.status],target.status,body.status,reason);
      return publicUser(byId(id));
    });
  }
  function list(u,query) {
    admin(u);
    const search=(query.get('q')||'').slice(0,100), status=query.get('status')||'';
    const page=Math.max(1,Number.parseInt(query.get('page'),10)||1), limit=10;
    const where="(?='' OR instr(lower(name),lower(?))>0 OR instr(lower(email),lower(?))>0) AND (?='' OR status=?)";
    const params=[search,search,search,status,status];
    const total=db.prepare(`SELECT count(*) n FROM users WHERE ${where}`).get(...params).n;
    const users=db.prepare(`SELECT * FROM users WHERE ${where} ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END,created_at DESC,id LIMIT ? OFFSET ?`).all(...params,limit,(page-1)*limit).map(publicUser);
    const counts={total:0,pending:0,active:0,rejected:0,suspended:0};
    for(const row of db.prepare('SELECT status,count(*) n FROM users GROUP BY status').all()){counts[row.status]=row.n;counts.total+=row.n;}
    return {users,total,page,limit,counts};
  }
  function history(u,query) {
    admin(u);const target=query.get('target')||'';const page=Math.max(1,parseInt(query.get('page'),10)||1),limit=20;
    const total=db.prepare("SELECT count(*) n FROM audit_events WHERE (?='' OR target_id=?)").get(target,target).n;
    const events=db.prepare(`SELECT a.*,actor.name actor_name,actor.email actor_email,target.name target_name,target.email target_email
      FROM audit_events a LEFT JOIN users actor ON a.actor_id=actor.id JOIN users target ON a.target_id=target.id
      WHERE (?='' OR a.target_id=?) ORDER BY a.id DESC LIMIT ? OFFSET ?`).all(target,target,limit,(page-1)*limit);
    return {events,total,page,limit};
  }
  function resources(u) {
    if(u.status!=='active') throw new HttpError(403,'Member resources are available after your account is approved.','MEMBERSHIP_REQUIRED');
    return {items:[{title:'Welcome guide',body:'Introduce yourself at the next club meeting. Your approved account gives you access to this member area.'},{title:'Club meeting information',body:'Demo club meeting: Friday, 16:00, Student Activity Room. This is fictional information for the demonstration.'},{title:'Code of conduct',body:'Respect other members, obtain consent before sharing personal information, and contact an administrator if your membership details change.'}]};
  }
  return {current,admin,register,login,logout,updateProfile,transition,list,history,resources,byId};
}
