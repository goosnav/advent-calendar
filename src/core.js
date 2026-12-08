export const STORE='https://www.goosnav.shop', HOME='https://advent.goosnav.shop';
const enc=new TextEncoder();
export const bytes=s=>Uint8Array.from(s.match(/../g)||[],v=>parseInt(v,16));
export const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
export function unlocked(date=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(date).map(({type,value})=>[type,Number(value)]));
 return parts.year>2026?24:parts.year!==2026||parts.month!==12?0:Math.min(parts.day,24);
}
async function key(secret){return crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
export async function sign(secret,msg){return hex(await crypto.subtle.sign('HMAC',await key(secret),enc.encode(msg)))}
export async function check(secret,msg,sig){return /^[a-f0-9]{64}$/.test(sig)&&crypto.subtle.verify('HMAC',await key(secret),bytes(sig),enc.encode(msg))}
export async function identity(secret,claim,sig,kind,now){
 const pattern=kind==='ticket'?/^goosnav-advent-2026\.(\d{1,22})\.(\d{10})$/:/^advent-session-2026\.(\d{1,22})\.(\d{10})$/;
 const m=pattern.exec(claim); if(!m||!secret||now<+m[2]||now-Number(m[2])>(kind==='ticket'?120:1800)||!await check(secret,claim,sig))return null;
 return m[1];
}
// A keyed permutation of all unsigned 64-bit Shopify IDs, then an injective
// factoradic mapping into 24! possible calendars. There are no shuffle collisions.
export async function doorOrder(customer,key){
 const n=BigInt(customer);if(n<0n||n>0xffffffffffffffffn)throw Error('Invalid customer id');
 let l=n>>32n,r=n&0xffffffffn;
 for(let round=0;round<6;round++){
  const h=await sign(key,'calendar-order-v1/'+round+'/'+r);
  [l,r]=[r,l^BigInt('0x'+h.slice(0,8))];
 }
 let rank=(l<<32n)|r;const pool=Array.from({length:24},(_,i)=>i),order=[];
 while(pool.length){const len=BigInt(pool.length);order.push(pool.splice(Number(rank%len),1)[0]);rank/=len}
 return order;
}
export function personalize(source,record){
 const src=new DataView(source.buffer,source.byteOffset,source.byteLength),old=src.getUint32(12,true);
 const doc=JSON.parse(new TextDecoder().decode(source.subarray(20,20+old)));
 doc.asset.extras={...doc.asset.extras,goosnav:record};
 const txt=new TextEncoder().encode(JSON.stringify(doc)),length=Math.ceil(txt.length/4)*4,offset=20+length;
 const data=new Uint8Array(source.length-old+length);data.set(source.subarray(0,20));data.fill(32,20,offset);data.set(txt,20);data.set(source.subarray(20+old),offset);
 const view=new DataView(data.buffer);view.setUint32(8,data.length,true);view.setUint32(12,length,true);return data;
}
export async function envelope(jwk,payload){
 const serialized=JSON.stringify(payload),key=await crypto.subtle.importKey('jwk',JSON.parse(jwk),{name:'Ed25519'},false,['sign']);
 return {payload:serialized,signature:hex(await crypto.subtle.sign('Ed25519',key,new TextEncoder().encode(serialized)))};
}
