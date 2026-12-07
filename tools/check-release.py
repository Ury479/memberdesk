from pathlib import Path
from zipfile import ZipFile
from tempfile import TemporaryDirectory
import subprocess,os,time,json,socket,urllib.request,urllib.error
root=Path(__file__).resolve().parents[1];checks=[]
with TemporaryDirectory(prefix='memberdesk-release-') as temp:
 with ZipFile(root.parent/'MemberDesk-English-Delivery.zip') as z:
  assert not any('/data/' in n for n in z.namelist());z.extractall(temp)
 folder=Path(temp)/'MemberDesk';app=folder/'app'
 required=['docs/MemberDesk SE499 Proposal.docx','docs/MemberDesk SE499 Proposal.pdf','docs/MemberDesk Engineering Report.docx','docs/MemberDesk Engineering Report.pdf','docs/RECORDING-GUIDE.md','ppt/MemberDesk SE499.pptx','ppt/MemberDesk SE499.pdf','ppt/index.html']
 assert all((folder/n).is_file() for n in required);checks.append('Archive contains all documents, deck formats, script and source, with no live database')
 result=subprocess.run(['npm','test'],cwd=app,text=True,capture_output=True,timeout=35)
 (root/'evidence/integration-results.tap').write_text(result.stdout+result.stderr)
 assert result.returncode==0,result.stdout+result.stderr
 assert '# pass 22' in result.stdout and '# fail 0' in result.stdout;checks.append('All 22 integration tests pass from the clean extracted package')
 sock=socket.socket();sock.bind(('127.0.0.1',0));port=sock.getsockname()[1];sock.close();url=f'http://127.0.0.1:{port}'
 env={**os.environ,'PORT':str(port)}
 log=open(Path(temp)/'server.log','w');proc=subprocess.Popen(['node','scripts/demo.mjs'],cwd=app,env=env,stdout=log,stderr=log)
 try:
  for n in range(80):
   try:
    with urllib.request.urlopen(url+'/api/health',timeout=1) as r: health=json.load(r)
    break
   except Exception:time.sleep(.1)
  else:raise RuntimeError('Fresh demo did not start')
  assert health['app']=='MemberDesk';checks.append('A first-run demo starts and passes its health endpoint without npm install')
  def login(email):
   req=urllib.request.Request(url+'/api/auth/login',json.dumps({'email':email,'password':'MemberDeskDemo!26'}).encode(),{'Content-Type':'application/json','Origin':url},method='POST')
   with urllib.request.urlopen(req) as r:return json.load(r),r.headers['Set-Cookie'].split(';')[0]
  admin,cookie=login('admin@memberdesk.test');member,_=login('maya@memberdesk.test')
  assert admin['user']['role']=='admin' and member['user']['status']=='pending'
  with urllib.request.urlopen(urllib.request.Request(url+'/api/admin/users',headers={'Cookie':cookie})) as r:directory=json.load(r)
  assert len(directory['users'])==5;checks.append('Documented credentials work and Maya starts Pending among five fixture accounts')
  with urllib.request.urlopen(url+'/presentation/index.html') as r:deck=r.read().decode()
  assert 'MemberDesk' in deck and 'assets/motion.min.js' in deck;checks.append('The extracted package serves the complete local presentation')
  locked=subprocess.run(['node','scripts/demo.mjs','--reset','--seed-only'],cwd=app,env=env,text=True,capture_output=True,timeout=5)
  assert locked.returncode!=0 and 'already running' in locked.stderr;checks.append('Reset refuses to delete the demonstration database while the server is running')
 finally:
  proc.terminate();proc.wait(timeout=10);log.close()
 reset=subprocess.run(['node','scripts/demo.mjs','--reset','--seed-only'],cwd=app,env=env,text=True,capture_output=True,timeout=10)
 assert reset.returncode==0,reset.stderr;checks.append('After stopping the server, the isolated demonstration database resets successfully')
result={'date':'2026-11-24','passed':len(checks),'checks':checks,'integrationPassed':22,'integrationFailed':0,'runtime':subprocess.check_output(['node','--version'],text=True).strip()}
(root/'evidence/release-results.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
