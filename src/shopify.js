import {HOME,STORE,sign} from './core.js';
const CLIENT='ef0d7a96-0ae1-426a-b907-f0ad008f3aaa', CALLBACK=HOME+'/auth/callback',PASS='gid://shopify/ProductVariant/68326512787609';
const FLOW='__Host-advent_flow',enc=new TextEncoder(),base64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_'),random=()=>base64(crypto.getRandomValues(new Uint8Array(32)));
const cookie=(name,val,age)=>name+'='+val+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+age;
const redirect=(to,...cookies)=>{const headers=new Headers({Location:to,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});for(const c of cookies)headers.append('Set-Cookie',c);return new Response(null,{status:303,headers})};
const notice=(txt,code)=>new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Advent Hotel</title><link rel="stylesheet" href="/site.css"><main class="verify"><h1>Advent Hotel</h1><p>'+txt+'</p><p><a href="'+STORE+'/products/goosnav-advent-calendar-2026">View the $0.99 pass</a> · <a href="/auth/login">Sign in again</a> · <a href="/">Hotel</a></p></main></html>',{status:code,headers:{'content-type':'text/html;charset=utf-8','cache-control':'private, no-store','referrer-policy':'no-referrer','set-cookie':cookie(FLOW,'',0)}});
const good=line=>line.variantId===PASS&&line.quantity>0&&Number(line.currentTotalPrice?.amount)>0;
// Limit data to IDs, payment status and the fields needed to match the pass.
export async function paidCustomer(query){
 let after=null;do{
  const first=await query('query($after:String){customer{id orders(first:10,after:$after,reverse:true){pageInfo{hasNextPage endCursor} nodes{id cancelledAt financialStatus lineItems(first:25){pageInfo{hasNextPage endCursor} nodes{variantId quantity currentTotalPrice{amount}}}}}}}',{after});
  const customer=first?.customer,id=/^gid:\/\/shopify\/Customer\/(\d+)$/.exec(customer?.id)?.[1];if(!id)throw Error('No customer identity');
  for(const order of customer.orders.nodes){if(order.cancelledAt||!['PAID','PARTIALLY_REFUNDED'].includes(order.financialStatus))continue;
   // The current quantity excludes refunded units. Fail closed on fully refunded orders.
   let items=order.lineItems;for(;;){if(items.nodes.some(good))return id;if(!items.pageInfo.hasNextPage)break;
    const more=await query('query($id:ID!,$cursor:String!){order(id:$id){lineItems(first:100,after:$cursor){pageInfo{hasNextPage endCursor} nodes{variantId quantity currentTotalPrice{amount}}}}}',{id:order.id,cursor:items.pageInfo.endCursor});items=more.order.lineItems;
   }
  }
  after=customer.orders.pageInfo.hasNextPage?customer.orders.pageInfo.endCursor:null;
 }while(after);return null;
}
// Merchant endpoints from www.goosnav.shop/.well-known/{openid-configuration,customer-account-api}.
// Provision them at deploy time: Shopify can challenge discovery traffic from shared Worker egress.
const oidc={authorization_endpoint:'https://account.goosnav.com/authentication/oauth/authorize',token_endpoint:'https://account.goosnav.com/authentication/oauth/token'};
const graphql_api='https://account.goosnav.com/customer/api/2026-10/graphql';
export async function shopifyAuth(req,env){
 const u=new URL(req.url);if(req.method!=='GET')return new Response(null,{status:405});
 if(u.pathname==='/auth/login'){
  const state=random(),verifier=random(),auth=new URL(oidc.authorization_endpoint);
  auth.search=new URLSearchParams({client_id:CLIENT,response_type:'code',scope:'openid email customer-account-api:full',redirect_uri:CALLBACK,state,nonce:random(),code_challenge_method:'S256',code_challenge:base64(await crypto.subtle.digest('SHA-256',enc.encode(verifier)))}).toString();
  return redirect(auth.href,cookie(FLOW,state+'.'+verifier,600));
 }
 const flow=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(FLOW+'='))?.slice(FLOW.length+1)||'', [state,verifier]=flow.split('.');
 if(!state||!verifier||state!==u.searchParams.get('state')||!u.searchParams.get('code'))return notice('Sign-in expired or was cancelled.',403);
 const res=await fetch(oidc.token_endpoint,{method:'POST',headers:{'User-Agent':'Goosnav Advent Hotel/1.0',Origin:HOME,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',client_id:CLIENT,redirect_uri:CALLBACK,code:u.searchParams.get('code'),code_verifier:verifier})});
 if(!res.ok)return notice('Shopify could not complete this sign-in.',403);const token=(await res.json()).access_token;if(!token)return notice('Sign-in expired.',403);
 const query=async(query,variables)=>{const r=await fetch(graphql_api,{method:'POST',headers:{'Content-Type':'application/json','User-Agent':'Goosnav Advent Hotel/1.0',Origin:HOME,Authorization:token},body:JSON.stringify({query,variables})});if(!r.ok)throw Error('Order check unavailable');const result=await r.json();if(result.errors)throw Error('Order check failed');return result.data};
 const id=await paidCustomer(query);if(!id)return notice('No paid pass was found on this Shopify account.',402);
 const v='advent-session-2026.'+id+'.'+Math.floor(Date.now()/1000);return redirect(HOME+'/',cookie(FLOW,'',0),cookie('__Host-goosnav_advent',v+'.'+await sign(env.HANDOFF_KEY,v),1800));
}
