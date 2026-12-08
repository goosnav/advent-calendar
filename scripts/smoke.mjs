// Use local-only signing keys. No credentials, test accounts or URLs from input.
import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {chromium} from '@playwright/test';import {sign,bytes,hex} from '../src/core.js';
const origin='http://localhost:8795',store='https://www.goosnav.shop';
const local=fs.readFileSync('.dev.vars','utf8').match(/^HANDOFF_KEY='([0-9a-f]{64})'/m)?.[1];
if(!local||local===fs.readFileSync('.private/HANDOFF_KEY','utf8').trim())throw Error('Use separate local credentials.');
const id=String(BigInt('0x'+crypto.randomBytes(7).toString('hex'))),claim='goosnav-advent-2026.'+id+'.'+Math.floor(Date.now()/1000);
const req=(path,opts={})=>fetch(origin+path,opts);
assert.equal((await req('/api/doors/1/model')).status,401);assert.equal((await req('/vault/1.bin')).status,404);
const x=await req('/access',{method:'POST',headers:{Origin:store},body:new URLSearchParams({claim,signature:await sign(local,claim)}),redirect:'manual'});assert.equal(x.status,303,'Shopify handoff');const cookie=x.headers.get('set-cookie').split(';')[0];
const headers={Cookie:cookie,Origin:origin};const state=await(await req('/api/state',{headers})).json();assert.ok(state.paid);assert.ok(state.through>=1);
assert.equal((await req('/api/doors/1/model',{headers})).status,403);
if(state.through<24)assert.equal((await req('/api/doors/24/open',{method:'POST',headers})).status,403);
assert.equal((await req('/api/doors/1/open',{method:'POST',headers:{...headers,Origin:'https://example.com'}})).status,403);
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
 const ctx=await b.newContext({viewport:{width:390,height:800},reducedMotion:'reduce'});await ctx.addCookies([{name:cookie.split('=')[0],value:cookie.split('=')[1],domain:"localhost",path:"/",secure:true,httpOnly:true}]);
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(origin);
 await p.locator('dialog[open] #viewer canvas').waitFor({timeout:25000});await p.locator('#turn').click();await p.locator('#reset').click();
 await p.locator('dialog').screenshot({path:'/tmp/advent-collected.png'});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await p.getByRole('button',{name:'Close collectible'}).click();await p.locator('.door').first().click();await p.locator('dialog[open] #viewer canvas').waitFor();assert.equal((await(await req('/api/state',{headers})).json()).opened.length,1);
 const files={};for(const [suffix,kind] of [['GLB','model'],['Certificate','certificate']]){const download=p.waitForEvent('download');await p.getByRole('link',{name:suffix}).click();files[kind]=await(await download).path()}
 const mdl=fs.readFileSync(files.model),cert=JSON.parse(fs.readFileSync(files.certificate));const data=JSON.parse(cert.payload),vk=await crypto.subtle.importKey('jwk',await(await req('/issuer.json')).json(),'Ed25519',false,['verify']);
 assert.equal(mdl.toString('ascii',0,4),'glTF');assert.ok(await crypto.subtle.verify('Ed25519',vk,bytes(cert.signature),new TextEncoder().encode(cert.payload)));assert.equal(data.sha256,hex(await crypto.subtle.digest('SHA-256',mdl)));assert.equal(JSON.parse(mdl.subarray(20,20+mdl.readUInt32LE(12))).asset.extras.goosnav.collectibleId,data.collectibleId);
 const proof=await(await req('/api/doors/1/proof',{headers,method:'POST',body:JSON.stringify({audience:'https://example.org',nonce:'local_fixture_challenge_123456789'})})).json();assert.equal(JSON.parse(proof.payload).collector,data.collector);assert.ok(await crypto.subtle.verify('Ed25519',vk,bytes(proof.signature),new TextEncoder().encode(proof.payload)));
 await p.goto(origin+'/verify');await p.locator('#cert').setInputFiles(files.certificate);await p.locator('#model').setInputFiles(files.model);await p.getByRole('button',{name:'Verify collectible'}).click();await p.getByText(/Model matches/).waitFor();
 assert.deepEqual(errors,[]);console.log('PASS · access, calendar dates, durable collection, real GLB preview, download, certificate, model hash, holder proof and mobile layout');
}finally{await b.close()}
