const origin = 'https://yasmiranda87-stack.github.io';
let ready;
export default {
 async fetch(req, env) {
  const headers = {'Cache-Control':'no-store','Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Max-Age':'600','Vary':'Origin','X-Content-Type-Options':'nosniff'};
  const reply = (body,status=200)=>Response.json(body,{status,headers});
  if(new URL(req.url).pathname!='/v2') return reply({service:'Envios Panama',version:2});
  if(req.headers.get('Origin')!==origin) return reply({},403);
  if(req.method==='OPTIONS') return new Response(null,{status:204,headers});
  const auth=req.headers.get('Authorization')||'';
  if(!/^Bearer [a-f0-9]{64}$/.test(auth))return reply({},401);
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(auth));
  const vault=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
  const db=env.DB;
  try {
   if(!ready)ready=db.prepare('CREATE TABLE IF NOT EXISTS envios_v2 (vault TEXT NOT NULL,id TEXT NOT NULL,rev INTEGER NOT NULL,box TEXT NOT NULL,previous TEXT,PRIMARY KEY(vault,id))').run().then(()=>true);
   await ready;
   if(req.method==='GET') {
    const rows=await db.prepare('SELECT id, rev, box FROM envios_v2 WHERE vault=?').bind(vault).all();
    return reply({rows:rows.results});
   }
   if(req.method!=='POST')return reply({},405);
   if(Number(req.headers.get('Content-Length')||0)>650000)return reply({},413);
   const {id,rev,box}=await req.json();
   if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{6,90}$/.test(id)||!Number.isSafeInteger(rev)||rev<0||typeof box!=='string'||box.length<42||box.length>640000||!/^[a-zA-Z0-9+/]+=*$/.test(box))return reply({},400);
   const stmt=rev===0?db.prepare('INSERT OR IGNORE INTO envios_v2(vault,id,rev,box) VALUES(?,?,1,?)').bind(vault,id,box):db.prepare('UPDATE envios_v2 SET previous=box,box=?,rev=rev+1 WHERE vault=? AND id=? AND rev=?').bind(box,vault,id,rev);
   const saved=await stmt.run();
   if(!saved.meta.changes)return reply({},409);
   return reply({rev:rev+1});
  }catch {ready=null;return reply({},503)}
 }
};
