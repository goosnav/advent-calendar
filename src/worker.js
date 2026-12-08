import {DurableObject} from 'cloudflare:workers';
import {STORE,HOME,unlocked,bytes,hex,sign,identity,doorOrder,personalize,envelope} from './core.js';
import cards from './manifest.json';
export class Collection extends DurableObject {
 async list(){return (await this.ctx.storage.get('opened'))||{}}
 async open(day){return this.ctx.storage.transaction(async tx=>{const days=await tx.get('opened')||{};days[day]??=new Date().toISOString();await tx.put('opened',days);return days[day]})}
}
const privateHeaders={'cache-control':'private, no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff'};
const json=(v,status=200)=>Response.json(v,{status,headers:privateHeaders});
const cookie='__Host-goosnav_advent';
const redirect=(url,setCookie)=>new Response(null,{status:303,headers:{...privateHeaders,location:url,...(setCookie?{'set-cookie':setCookie}:{})}});
const serialize=(value,age)=>cookie+'='+value+'; Max-Age='+age+'; Path=/; HttpOnly; Secure; SameSite=Lax';
async function route(req,env){
 const u=new URL(req.url),p=u.pathname,now=Math.floor(Date.now()/1000);
 if(u.hostname==='advent-calendar.goosnav.shop')return redirect(HOME+p+u.search);
 if(p.startsWith('/vault/')||p==='/vault')return json({error:'Not found'},404);
 if(p==='/access'){
  if(req.method!=='POST'||![STORE,'https://goosnav.shop'].includes(req.headers.get('origin')))return json({error:'Enter through your Shopify account.'},403);
  const f=await req.formData(),id=await identity(env.HANDOFF_KEY,String(f.get('claim')),String(f.get('signature')),'ticket',now);
  if(!id)return new Response('This pass link expired. Open it again from your Shopify account.',{status:403,headers:privateHeaders});
  const v='advent-session-2026.'+id+'.'+now;
  return redirect(HOME+'/',serialize(v+'.'+await sign(env.HANDOFF_KEY,v),1800));
 }
 if(p==='/issuer.json'&&env.CERT_KEY){const {kty,crv,x}=JSON.parse(env.CERT_KEY);return json({kty,crv,x})}
 if(!p.startsWith('/api/')){
  if(!['GET','HEAD'].includes(req.method))return json({error:'Method not allowed'},405);
  const asset=await env.ASSETS.fetch(req);
  const out=new Response(asset.body,asset);out.headers.set('x-content-type-options','nosniff');out.headers.set('referrer-policy','strict-origin-when-cross-origin');
  out.headers.set('content-security-policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' blob: data:; worker-src 'self' blob:; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");return out;
 }
 const token=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)||'';
 const at=token.lastIndexOf('.'), id=await identity(env.HANDOFF_KEY,token.slice(0,at),token.slice(at+1),'session',now);
 const last=unlocked(),box=id&&env.COLLECTIONS.getByName(id);
 if(req.method==='POST'&&req.headers.get('origin')!==u.origin)return json({error:'Invalid origin'},403);
 if(p==='/api/logout'&&req.method==='POST')return redirect('/',serialize('',0));
 if(p==='/api/state'&&req.method==='GET')return json({paid:!!id,through:last,opened:box?Object.keys(await box.list()).map(Number):[]});
 if(!id)return json({error:'Open your pass through Shopify.'},401);
 const m=/^\/api\/doors\/(\d{1,2})\/(open|model|certificate|proof)$/.exec(p),day=Number(m?.[1]);
 if(!m||day<1||day>24)return json({error:'No such door'},404);
 if(day>last)return json({error:'This parcel has not arrived yet.'},403);
 const slot=(await doorOrder(id,env.EDITION_KEY))[day-1];
 const variant=parseInt((await sign(env.EDITION_KEY,'variant-v1/'+id+'/'+slot)).slice(0,2),16)%2;
 const index=slot+24*variant,card=cards[index];
 const collector=(await sign(env.EDITION_KEY,'collector-2026.'+id)).slice(0,32);
 const collectibleId='gsnv26-'+(await sign(env.EDITION_KEY,'edition.'+id+'.'+day)).slice(0,40);
 const record={format:'goosnav.collectible.v1',issuer:HOME,season:2026,day,collectibleId,collector,title:card.title,kind:card.kind};
 if(m[2]==='open'&&req.method==='POST'){await box.open(day);return json({day,...card,collectibleId,collector})}
 if(m[2]==='proof'&&req.method==='POST'){
  if(!(await box.list())[day])return json({error:'Open the door first.'},403);
  const {audience,nonce}=await req.json();
  if(typeof audience!=='string'||!/^https:\/\/[a-z0-9.-]+(?::[0-9]{1,5})?$/.test(audience)||typeof nonce!=='string'||!/^[a-zA-Z0-9_-]{22,120}$/.test(nonce))return json({error:'Supply an HTTPS origin and a fresh base64url challenge.'},400);
  return json(await envelope(env.CERT_KEY,{format:'goosnav.holder.v1',issuer:HOME,collectibleId,collector,audience,nonce,iat:now,exp:now+120}));
 }
 if(req.method!=='GET'||m[2]==='open'||m[2]==='proof')return json({error:'Method not allowed'},405);
 const issued=(await box.list())[day];if(!issued)return json({error:'Open the door first.'},403);
 {
  const r=await env.ASSETS.fetch(new Request(new URL('/vault/'+(index+1)+'.bin',u)));if(!r.ok)throw Error('missing asset');
  const data=new Uint8Array(await r.arrayBuffer()),key=await crypto.subtle.importKey('raw',bytes(env.REWARD_KEY),'AES-GCM',false,['decrypt']);
  const model=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)},key,data.slice(12));
  const edition=personalize(new Uint8Array(model),record);
  if(m[2]==='model')return new Response(edition,{headers:{...privateHeaders,'content-type':'model/gltf-binary','content-disposition':'attachment; filename="goosnav-day-'+day+'.glb"'}});
 const payload={...record,issued,sha256:hex(await crypto.subtle.digest('SHA-256',edition))};
 return new Response(JSON.stringify(await envelope(env.CERT_KEY,payload),null,2),{headers:{...privateHeaders,'content-type':'application/json','content-disposition':'attachment; filename="goosnav-day-'+day+'-certificate.json"'}});
 }
}
export default {async fetch(req,env){try{return await route(req,env)}catch(e){console.error('Advent request failed',e.name);return json({error:'The post office is temporarily unavailable. Please try again.'},503)}}};
