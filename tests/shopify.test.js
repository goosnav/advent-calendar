import test from 'node:test';import assert from 'node:assert/strict';import {paidCustomer,shopifyAuth} from '../src/shopify.js';
const yes={variantId:'gid://shopify/ProductVariant/68326512787609',quantity:1,currentTotalPrice:{amount:'0.99'}};
function result(lines,status='PAID',cancelledAt=null){return {customer:{id:'gid://shopify/Customer/42',orders:{pageInfo:{hasNextPage:false},nodes:[{id:'ord1',financialStatus:status,cancelledAt,lineItems:{nodes:lines,pageInfo:{hasNextPage:false}}}]}}}}
test('Shopify account must have this exact paid pass with remaining quantity',async()=>{assert.equal(await paidCustomer(()=>result([yes])),'42');for(const row of [result([yes],'PENDING'),result([yes],'REFUNDED'),result([yes],'PAID','2026-12-01'),result([{...yes,quantity:0}]),result([{...yes,variantId:'different'}])])assert.equal(await paidCustomer(()=>row),null)});
test('purchase can be on a later order page',async()=>{let page=0;assert.equal(await paidCustomer(()=>{if(++page===2)return result([yes]);const a=result([]);a.customer.orders.pageInfo={hasNextPage:true,endCursor:'next'};return a}),'42')});
test('callback with wrong state cannot start a paid session',async()=>{const r=await shopifyAuth(new Request('https://advent.goosnav.shop/auth/callback?state=invalid&code=test'),{});assert.equal(r.status,403);assert.ok(!r.headers.get('set-cookie').includes('__Host-goosnav_advent='))});

test('Shopify callback exchanges a PKCE code, checks the order, and issues only a hotel session',async t=>{
 const {HOME,identity}=await import('../src/core.js');
 const key='private-to-this-fixture',env={HANDOFF_KEY:key};
 const start=await shopifyAuth(new Request(HOME+'/auth/login'),env);
 const cookie=start.headers.get('set-cookie').split(';')[0];
 const params=new URL(start.headers.get('location')).searchParams;
 const callback=new URL(params.get('redirect_uri'));
 callback.searchParams.set('state',params.get('state'));callback.searchParams.set('code','fixture-code');
 let calls=0,lines=[yes];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  calls++;
  if(url.endsWith('/token')){
   const b=options.body;
   assert.equal(b.get('redirect_uri'),HOME+'/auth/callback');assert.equal(b.get('client_id'),params.get('client_id'));assert.equal(b.get('code'),'fixture-code');
   const challenge=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(b.get('code_verifier')));
   assert.equal(Buffer.from(challenge).toString('base64url'),params.get('code_challenge'));
   return Response.json({access_token:'fixture-access-token'});
  }
  assert.equal(options.headers.Authorization,'fixture-access-token');
  return Response.json({data:result(lines)});
 });
 const finish=()=>shopifyAuth(new Request(callback,{headers:{cookie}}),env);
 const r=await finish();assert.equal(r.status,303);assert.equal(r.headers.get('location'),HOME+'/');
 const session=r.headers.getSetCookie().find(c=>c.startsWith('__Host-goosnav_advent='));
 const tok=session.split(';')[0].split('=')[1],dot=tok.lastIndexOf('.');
 assert.equal(await identity(key,tok.slice(0,dot),tok.slice(dot+1),'session',Math.floor(Date.now()/1000)),'42');
 assert.ok(!session.includes('fixture-access-token'));
 lines=[];const noPass=await finish();assert.equal(noPass.status,402);
 assert.ok(!noPass.headers.get('set-cookie').includes('__Host-goosnav_advent='));assert.equal(calls,4);
});
