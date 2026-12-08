const $=s=>document.querySelector(s);
$('#check').onsubmit=async e=>{
 e.preventDefault();const out=$('#result');out.textContent='Checking the signature…';
 try{const {signature,payload}=JSON.parse(await $('#cert').files[0].text());
 if(typeof payload!=='string'||!/^[0-9a-f]{128}$/.test(signature))throw Error();
 const key=await crypto.subtle.importKey('jwk',await (await fetch('/issuer.json')).json(),'Ed25519',false,['verify']);
 if(!await crypto.subtle.verify('Ed25519',key,Uint8Array.from(signature.match(/../g),s=>parseInt(s,16)),new TextEncoder().encode(payload)))throw Error();
 const v=JSON.parse(payload);if(v.format!=='goosnav.collectible.v1'||v.issuer!=='https://advent.goosnav.shop')throw Error();
 const file=$('#model').files[0];if(file){const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());if(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')!==v.sha256){out.textContent='The certificate is authentic, but this model does not match it.';return}}
 out.textContent='Verified Goosnav edition · '+v.title+' · Collector '+v.collector+' · '+v.collectibleId+(file?' · Model matches.':' · Model was not checked.');
 }catch{out.textContent='Could not verify this certificate. Use the original JSON downloaded from the calendar in a browser that supports Ed25519.'}
};
