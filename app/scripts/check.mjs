const url=process.env.MEMBERDESK_URL||'http://127.0.0.1:4317';
try{const r=await fetch(`${url}/api/health`,{signal:AbortSignal.timeout(3000)});const body=await r.json();if(!r.ok||body.status!=='ok')throw new Error('Health check failed');console.log(`READY: ${body.app} ${body.version} at ${url}`);}catch(error){console.error(`NOT READY: ${error.message}. Run npm run demo first.`);process.exit(1);}
