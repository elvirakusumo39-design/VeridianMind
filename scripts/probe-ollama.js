const http = require('http')
const https = require('https')
const url = require('url')

function pretty(v){ try{ return JSON.stringify(v,null,2) } catch(e){ return String(v) } }

async function get(path){
  return new Promise((resolve,reject)=>{
    const u = url.parse('http://127.0.0.1:11434'+path);
    const req = http.request({ hostname: u.hostname, port: u.port, path: u.path, method: 'GET' }, res=>{
      let s = '';
      res.on('data', c=> s+=c);
      res.on('end', ()=> resolve({ status: res.statusCode, headers: res.headers, body: s }));
    });
    req.on('error', reject);
    req.end();
  });
}

async function post(path, body){
  return new Promise((resolve,reject)=>{
    const data = JSON.stringify(body);
    const u = url.parse('http://127.0.0.1:11434'+path);
    const req = http.request({ hostname: u.hostname, port: u.port, path: u.path, method: 'POST', headers: { 'Content-Type':'application/json', 'Content-Length': Buffer.byteLength(data) } }, res=>{
      let s=''; res.on('data', c=> s+=c); res.on('end', ()=> resolve({ status: res.statusCode, headers: res.headers, body: s }));
    });
    req.on('error', reject);
    req.write(data); req.end();
  });
}

(async ()=>{
  try{
    console.log('GET /api/models');
    const gm = await get('/api/models');
    console.log('Status', gm.status);
    console.log('Body:', gm.body);
  }catch(e){ console.error('GET failed', e); }

  try{
    console.log('\nPOST /api/generate');
    const pg = await post('/api/generate', { model: 'llama2', prompt: 'Hello' });
    console.log('Status', pg.status);
    console.log('Headers', pg.headers);
    console.log('Body:', pg.body);
  }catch(e){ console.error('POST failed', e); }
})();
