// Read-only checks. No account, session secret, or purchase needed.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {HOME,STORE,unlocked} from '../src/core.js';

const get=url=>fetch(url,{redirect:'manual',signal:AbortSignal.timeout(20000)});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const local=name=>readFile(new URL('../public/'+name,import.meta.url));
const res=await get(STORE+'/products/goosnav-advent-calendar-2026.js');
assert.equal(res.status,200,'Shopify product is public');
const product=await res.json();
const variant=product.variants.find(v=>String(v.id)==='68326512787609');
assert.ok(variant?.available,'Pass available for purchase');
assert.equal(variant.price,99);assert.equal(variant.requires_shipping,false);
assert.ok(product.description.includes(HOME+'/'));
console.log('Shopify digital pass · $0.99 · links to hotel');

const alias=await get('https://advent-calendar.goosnav.shop/verify?from=alias');
assert.equal(alias.status,303);assert.equal(alias.headers.get('location'),HOME+'/verify?from=alias');
for(const path of ['/','/verify'])assert.equal((await get(HOME+path)).status,200,path);
for(const file of ['graphics.js','art/hotel.webp','art/season-pass.png']){
 const r=await get(HOME+'/'+file);assert.equal(r.status,200,file);
 assert.equal(sha(new Uint8Array(await r.arrayBuffer())),sha(await local(file)),file+' should match this checkout');
}
console.log('Both domains · deployed scene and artwork match checkout');

const state=await (await get(HOME+'/api/state')).json();
assert.deepEqual(state,{paid:false,through:unlocked(),opened:[]});
assert.equal((await get(HOME+'/api/doors/1/model')).status,401);
assert.equal((await get(HOME+'/vault/1.bin')).status,404);
assert.deepEqual(await (await get(HOME+'/issuer.json')).json(),JSON.parse(await local('issuer.json')));
const start=await get(HOME+'/auth/login');assert.equal(start.status,303);
const auth=new URL(start.headers.get('location'));
const oidc=await(await fetch(STORE+'/.well-known/openid-configuration')).json();
assert.equal(auth.origin+auth.pathname,oidc.authorization_endpoint);
assert.equal(auth.searchParams.get('redirect_uri'),HOME+'/auth/callback');
assert.equal(auth.searchParams.get('code_challenge_method'),'S256');
assert.ok(auth.searchParams.get('code_challenge')?.length>=43);
const cookie=start.headers.get('set-cookie')||'';
for(const flag of ['__Host-advent_flow=','Secure','HttpOnly','SameSite=Lax'])assert.ok(cookie.includes(flag));
assert.equal((await get(HOME+'/auth/callback')).status,403);
console.log('Guest access denied · dates and issuer verified · Shopify sign-in configured');
