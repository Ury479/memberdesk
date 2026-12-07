import { existsSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { openDatabase, transaction, audit } from '../src/database.mjs';
import { hashPassword } from '../src/security.mjs';
const root=path.resolve(import.meta.dirname,'..'), file=path.join(root,'data','demo.sqlite');
if(existsSync(file+'.lock')){console.error('The demo is already running. Stop that server before starting or resetting.');process.exit(1);}
if(process.argv.includes('--reset'))for(const suffix of ['', '-wal','-shm'])if(existsSync(file+suffix))unlinkSync(file+suffix);
const db=openDatabase(file);
if(!db.prepare('SELECT count(*) n FROM users').get().n){
  const password=await hashPassword('MemberDeskDemo!26');
  const rows=[['Club Administrator','admin@memberdesk.test','admin','active'],['Maya Chen','maya@memberdesk.test','member','pending'],['Alex Brooks','alex@memberdesk.test','member','active'],['Jordan Lee','jordan@memberdesk.test','member','active'],['Sam Rivera','sam@memberdesk.test','member','suspended']];
  transaction(db,()=>{
    let adminId;
    for(const [name,email,role,status] of rows){
      const id=randomUUID(),now=new Date().toISOString();if(role==='admin')adminId=id;
      db.prepare('INSERT INTO users(id,email,name,password_hash,role,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(id,email,name,password,role,status,now,now);
      audit(db,adminId,id,'demo.seeded',null,status,'Fictional demonstration data');
    }
  });
}
db.close();
console.log('Fictional demo accounts: admin@memberdesk.test / maya@memberdesk.test\nDemo password for all seeded accounts: MemberDeskDemo!26\nThis command uses only app/data/demo.sqlite.');
if(!process.argv.includes('--seed-only')){
  const child=spawn(process.execPath,['src/server.mjs'],{cwd:root,stdio:'inherit',env:{...process.env,MEMBERDESK_DB:file}});
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
  child.on('exit',code=>process.exit(code||0));
}
