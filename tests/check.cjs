const fs=require('fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const js=html.split('<script>')[1].split('</script>')[0];
const ids=Array.from(html.split('<script>')[0].matchAll(/ id="(.*?)"/g),m=>m[1]);
assert.equal(ids.length,new Set(ids).size);
for (const m of js.matchAll(/(?:\$|text)\('([a-zA-Z]+)'/g))assert(ids.includes(m[1]),m[1]);
new Function(js); console.log(ids.length,"elements OK");
const program=js.slice(js.indexOf('"use strict"'),js.lastIndexOf('boot();'));
const fake={};
function element(id){
 if(!fake[id])fake[id]={id,style:{},classList:{add(){},toggle(){},contains(){return false}},
 value:'',dataset:{},setAttribute(){},scrollIntoView(){},focus(){},reset(){},append(){},addEventListener(){},showModal(){this.open=true},close(){this.open=false},
 querySelectorAll(){return []},querySelector(){return element('field')},rows:new Proxy({},{get:()=>element('row')})};
 return fake[id]
}
const doc={getElementById:element,addEventListener(){},createElement:element,createTextNode:v=>v,body:element('body'),querySelectorAll(){return []},querySelector:element};
let store={};
const local={getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v};
const make=new Function('document','window','navigator','localStorage','setInterval','setTimeout','fetch',program+
  '\nreturn {boot,save,restore,normalize,overview,calculate,purchase,shipment,suggested,scenario,mk,example,groupShops,shopsReport,review,vault,seal,unseal,randomCode,sync,openShipment,combine,showHistory,setView,storageKey,get db(){return db},get current(){return current}};');
async function run(){
 const {DatabaseSync}=require('node:sqlite');
 const db=new DatabaseSync(':memory:');
 const env={DB:{prepare(sql){let args=[];const stmt=db.prepare(sql);return {
   bind(...params){args=params;return this},async run(){return {meta:stmt.run(...args)}},async all(){return {results:stmt.all(...args)}}
 }}}};
 const {default:worker}=await import('../cloud/worker.mjs');
 const origin='https://yasmiranda87-stack.github.io';
 const send=(url,init)=>worker.fetch(new Request(url,{...init,headers:{...init.headers,Origin:origin}}),env);
 const instance=(online=false)=>make(doc,{addEventListener(){},crypto,scrollTo(){}},{onLine:online},local,()=>{},()=>{},send);
 const app=instance();
 const {calculate,overview,shipment,review,suggested,scenario,purchase,mk,example,restore}=app;
 const zero={commission:'0',wu:'0',aduana:'0',inOtros:'0',deliveryMode:'free'};
let s=shipment('Test');
const row=(name,q,u,w,sale)=>({...mk(name,q,u),w,sale});
s.rows=[row('Atomizador',1,10,1,20),row('Otro',1,20,3,40)];
assert.equal(calculate(s).total,null);
Object.assign(s.settings,{...zero,freight20:12,inMensajera:6});
let c=calculate(s);
assert.equal(c.total,48);assert.equal(c.profit,12);assert.equal(c.products[0].land,15);assert.equal(c.products[1].land,33);
assert.equal(suggested(c.products[0],c,'margin'),21.43);assert.equal(suggested(c.products[0],c,'markup'),19.5);
assert.equal(scenario(c,s.settings).balance,0);
s.settings.pack='10';assert.equal(calculate(s).total,null);
s.settings.pack='20';s.rows[0].w='';
assert.equal(calculate(s).products[0].land,16);
s.settings.metodo='peso';assert.equal(calculate(s).products[0].land,null);
s.rows[0].w=1;
s.rows[0].currency='CUP';assert.equal(calculate(s).profit,null);
s.settings.tasa='1000';s.rows[0].sale=20000;assert.equal(calculate(s).profit,12);
s.rows[1].type='personal';c=calculate(s);assert.equal(c.personal,33);assert.equal(c.profit,5);
s.settings.commission='2,5';assert.equal(calculate(s).fees,null);
s.settings.sent='200';assert.equal(calculate(s).fees,23);
s.settings.deliveryMode='paid';s.settings.delivery='5';assert.equal(calculate(s).fees,28);
s.rows[1].w=20;assert.equal(calculate(s).total,null);
assert.equal(purchase(mk('x',7,7,3,18)),43);
assert.equal(purchase(mk('x',6,'',3,7)),14);
assert.equal(purchase(mk('x',7,'',3,7)),null);
assert.equal(purchase(mk('x',7.5,7)),null);
for(const mode of ['initial','demo','v04']){
 s=shipment('Ex');example(s,mode);c=calculate(s);assert.equal(s.rows.length,mode==='v04'?8:9);
 if(mode!=='initial')assert(Number.isFinite(c.profit));
 console.log(mode,c.total,c.profit);
}
const old={settings:{mano:'3',otros:0,flete:'4'},rows:[row('xx',1,10,1,20)]};
 const historic=restore(k=>k.endsWith('v01')?JSON.stringify(old):k.endsWith('v04')?JSON.stringify(Array(54).fill('1')):null);
 assert.equal(historic.entries.length,2);assert.equal(overview(historic.entries[0]).spend,17);assert.equal(historic.entries[1].local.length,6);
 for(let i=0;i<300;i++){
   const test=shipment('prueba');
   Object.assign(test.settings,zero,{inMensajera:7,reserva:'4',venta:'5',budget:300});
   test.rows=Array.from({length:10},(_,j)=>({...row('foo',1+((j+i)%4),0.99+((i+j*7)%20),(1+j%5)/50,12),type:j%3?'venta':'personal'}));
   const o=overview(test),v=o.c;
   assert(Math.abs(v.total-v.products.reduce((a,r)=>a+r.land*r.q,0))<1e-7);
   assert(Math.abs(v.sales*.95-v.commercial*1.04-v.profit)<1e-7);
   assert(Math.abs(o.net-(v.sales*.95-v.commercial*.04-v.total))<.005001);
   assert(Math.abs(o.balance-(300-v.total))<.005001);
 }
 console.log('Cálculos, 300 repartos y prototipos OK');
 const legacy=shipment('Viejo');legacy.rows=[row('X',1,3,1,8)];legacy.settings.delivery='0';legacy.settings.budget='500';
 const v1=JSON.stringify({entries:[legacy],active:legacy.id});
 const migrated=restore(k=>k.endsWith('.v1')?v1:null).entries[0];
 assert.equal(migrated.settings.deliveryMode,'pending');assert.equal(migrated.settings.budget,'500');
 assert.equal(migrated.rows[0].name,'X');legacy.settings.delivery='12';
 assert.equal(app.normalize(legacy,true).settings.deliveryMode,'paid');
 app.boot();assert.equal(app.db.entries.length,0);assert.equal(app.current,null);
 const $=element,submit=()=>({preventDefault(){}});
 $('newForm').onsubmit(submit());assert.equal(app.current,null);
 $('newAmount').value='500';$('newName').value='Primera prueba';$('newForm').onsubmit(submit());
 s=app.current;assert.equal(s.settings.budget,'500');
 const input=(k,v)=>{const target=$(k);target.value=v;target.oninput({target})};
 $('add').onclick();
 for(const [id,value] of Object.entries({name:'Compra de prueba',q:'3',u:'2',store:' Beauty Style '}))$('editor').oninput({target:{id,value}});
 $('editor').oninput({target:{id:'bought',checked:true}});
 $('editor').onsubmit(submit());
 assert.equal(s.rows[0].store,'Beauty Style');assert.equal(s.rows[0].bought,true);
 assert.match($('shopGroups').innerHTML,/Beauty Style/);assert.equal($('shopsTotal').textContent,'$6.00 USD');
 $('add').onclick();assert.match($('knownStore').innerHTML,/Beauty Style/);
 $('knownStore').value='Beauty Style';$('knownStore').onchange();
 assert.equal(s.draft.r.store,'Beauty Style');
 $('cancel').onclick();
 $('prodList').onclick({target:{dataset:{edit:'0'}}});
 assert.equal($('store').value,'Beauty Style');assert.equal($('bought').checked,true);
 $('editor').oninput({target:{id:'q',value:'4'}});
 $('editor').onsubmit(submit());
 assert.equal($('shopsTotal').textContent,'$8.00 USD');
 // Pre-2.1 purchase: add the store in place, then recover the saved copy.
 const prior={name:'Anotación anterior',type:'venta',q:'12',u:'10',n:'',p:'',w:'',sale:'18',currency:'USD',note:'Conservar'};
 s.rows=[app.normalize({...s,rows:[prior]}).rows[0]];app.openShipment(s);
 assert.equal(s.rows[0].store,'');
 $('prodList').onclick({target:{dataset:{edit:'0'}}});
 assert.equal($('store').value,'');
 $('editor').oninput({target:{id:'store',value:'Beauty Style'}});
 $('editor').oninput({target:{id:'bought',checked:true}});
 $('editor').onsubmit(submit());
 assert.equal(s.rows.length,1);
 for(const [key,value] of Object.entries(prior))assert.equal(s.rows[0][key],value);
 assert.equal(s.rows[0].store,'Beauty Style');
 assert.equal($('shopsTotal').textContent,'$120.00 USD');
 const rec=app.restore(key=>store[key]||null).entries.find(x=>x.id===s.id);
 assert.equal(rec.rows.length,1); assert.equal(rec.rows[0].store,'Beauty Style');
 assert.equal(rec.rows[0].q,'12'); assert.equal(rec.rows[0].u,'10');

 s.rows=[];app.openShipment(s);
 input('inEnvio','40'); input('inMensajera','10');input('commission','2,5');input('sent','400');
 const add=(name,q,u,sale,personal=false)=>{
   $('add').onclick();
   for(const [id,value] of Object.entries({name,q,u,sale}))$('editor').oninput({target:{id,value}});
   if(personal)$('editor').oninput({target:{name:'purpose',value:'personal'}});
   $('editor').onsubmit(submit());assert(!s.draft);
 };
 add('Alarma', '12','10','20');add('Para mí','2','15','',true);
 assert.equal(overview(s).balance,290);assert.equal(overview(s).net,30);
 $('status').value='received';$('status').onchange();assert($('closeBtn').disabled);
 $('zeroOthers').onclick();$('agree').onclick();assert.deepEqual(overview(s).missing,['entrega en Ciego']);assert($('closeBtn').disabled);
 input('deliveryMode','paid');input('deliveryCurrency','CUP');input('delivery','10000');assert($('closeBtn').disabled);
 input('tasa','1000');assert.equal(overview(s).balance,280);assert.equal(overview(s).net,20);
 assert(!$('closeBtn').disabled);$('closeBtn').onclick();assert($('agree').disabled);
 $('agree').onclick();assert.equal(s.status,'closed');app.setView('history');assert($('historyList').innerHTML.includes('Alarma'));
 app.setView('active');assert(!$('historyList').innerHTML.includes('Alarma'));$('reopen').onclick();$('agree').onclick();
 assert.equal(s.status,'received');input('deliveryMode','free');assert.equal(overview(s).net,30);
 $('closeBtn').onclick();$('agree').onclick();assert.equal(s.status,'closed');
 const reread=instance();reread.boot();assert.equal(reread.current.status,'closed');assert.equal(reread.current.rows.length,2);
 assert.equal(overview(reread.current).net,30);
 $('new').onclick();$('newAmount').value='100';$('newName').value='Segunda';$('newForm').onsubmit(submit());
 assert.equal(reread.db.entries.length,2);assert.equal(overview(reread.current).balance,-10);
 assert.equal(overview(reread.db.entries[0]).balance,290);
 console.log('Migración, cuenta, artículos, confirmación, cierre, historial, reapertura y persistencia OK');
 const api='https://test.invalid/v2';
 assert.equal((await send(api,{method:'GET'})).status,401);
 assert.equal((await worker.fetch(new Request(api),env)).status,403);
 assert.equal((await send(api,{method:'OPTIONS'})).status,204);
 const device=instance(true);device.boot();await new Promise(resolve=>setTimeout(resolve,100));
 assert(device.db.entries.every(s=>s.rev===1&&!s.dirty));assert.equal(db.prepare('select count(*) as n from envios_v2').get().n,2);
 const v=await app.vault(device.db.code),isolated=await app.vault(app.randomCode());
 const read=async token=>(await (await send(api,{headers:{Authorization:'Bearer '+token}})).json()).rows;
 assert.equal((await read(isolated.token)).length,0);
 const rows=await read(v.token);assert(!JSON.stringify(rows).includes('Alarma'));
 const decoded=await Promise.all(rows.map(r=>app.unseal(v.key,r)));
 await assert.rejects(app.unseal(isolated.key,rows[0]));
 assert(decoded.some(s=>s.rows[0]?.name==='Alarma'));
 const ss=device.current;ss.title='Otra';device.save();await device.sync();assert.equal(ss.rev,2);
 const conflict=await send(api,{method:'POST',headers:{Authorization:'Bearer '+v.token},body:JSON.stringify({id:ss.id,rev:1,box:rows[0].box})});
 assert.equal(conflict.status,409);
 const remote=structuredClone(ss);remote.title='Remoto';remote.rev=3;ss.dirty=true;device.combine([remote]);assert.equal(device.db.entries.length,3);
 assert(device.db.entries.some(s=>s.title==='Remoto'));assert(device.db.entries.some(s=>s.title.includes('Copia local')));
 const b=shipment('Compras de prueba');
 b.rows=[
   {...mk('Alarma',12,10),store:' Todo  Moda ',bought:true,sale:'993.72'},
   {...mk('Atomizador',6,7,3,18,'nota privada'),store:'TODO MODA',type:'personal',bought:true},
   {...mk('Alarma',2,9),store:'Otra tienda',bought:true},
   {...mk('Gelatina',1,5),bought:true},
   {...mk('Cotización',99,80),store:'Tienda aparte',bought:false},
   {...mk('Sin precio',2,''),store:'Tienda aparte',bought:true}
 ];
 const g=app.groupShops(b.rows);
 assert.equal(g.quantity,21);assert.equal(g.cents,17900);assert.equal(g.pending,2);
 assert.equal(g.unassigned,1);assert.equal(g.groups.length,3);
 assert.equal(g.groups.find(x=>x.key==='todo moda').cents,15600);
 const report=app.shopsReport(b,g);
 assert.match(report,/Total gastado en mercancía: \$179.00/);
 assert.match(report,/Sin tienda asignada/);
 assert.doesNotMatch(report,/993\.72|nota privada|Cotización|Sin precio|Ganancia/);
 const modern=app.normalize(JSON.parse(JSON.stringify(b)));
 assert.equal(modern.rows[0].store,'Todo Moda');assert.equal(modern.rows[0].bought,true);
 const oldStores={...b,rows:b.rows.map(({store,bought,...r})=>r)};
 assert.equal(app.normalize(oldStores).rows[0].store,'');
 assert.equal(app.groupShops(app.normalize(oldStores).rows).cents,0);
 assert.equal(app.overview(oldStores).spend,app.overview(modern).spend);
 b.rows[0].u='9';b.rows[0].store='Otra tienda';
 assert.equal(app.groupShops(b.rows).cents,16700);
 const vault2=await app.vault(app.randomCode());
 const proof=await app.seal(vault2.key,b);
 const put=await send(api,{method:'POST',headers:{Authorization:'Bearer '+vault2.token},body:JSON.stringify({id:b.id,rev:0,box:proof})});
 assert.ok(put.ok);
 const pulled=(await read(vault2.token))[0];
 const recovered=await app.unseal(vault2.key,pulled);
 const legacyDecrypt=({id,rev,box})=>{
   const bytes=Uint8Array.from(atob(box),c=>c.charCodeAt(0));
   return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:new TextEncoder().encode(id+'-'+rev)},vault2.key,bytes.slice(12));
 };
 await assert.rejects(legacyDecrypt(pulled));
 const oldIv=crypto.getRandomValues(new Uint8Array(12));
 const oldBox=await crypto.subtle.encrypt({name:'AES-GCM',iv:oldIv,additionalData:new TextEncoder().encode(b.id+'-1')},vault2.key,new TextEncoder().encode(JSON.stringify(oldStores)));
 const legacyPayload={id:b.id,rev:1,box:Buffer.concat([oldIv,new Uint8Array(oldBox)]).toString('base64')};
 assert.equal((await app.unseal(vault2.key,legacyPayload)).rows[0].store,'');
 const fallbackStorage=app.restore(k=>k==='encargos.panama.historial.v2'?JSON.stringify({entries:[oldStores],active:b.id}):null);
 assert.equal(fallbackStorage.entries[0].id,b.id);
 assert.equal(fallbackStorage.entries[0].rows.length,oldStores.rows.length);

 assert.equal(recovered.rows[0].store,'Otra tienda');assert.equal(recovered.rows[0].bought,true);
 assert.equal(app.groupShops(recovered.rows).cents,16700);
 console.log('Tiendas, ofertas, reporte sin reventa, historial previo y recuperación cifrada OK');
 console.log('Cifrado, aislamiento, D1 simulado con SQLite, verificación, conflictos OK');
}
run().catch(e=>{console.error(e);process.exitCode=1});
