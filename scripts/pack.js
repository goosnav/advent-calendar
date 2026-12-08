import fs from 'node:fs';
import {createHash,createCipheriv,randomBytes} from 'node:crypto';
const list=JSON.parse(fs.readFileSync('scripts/collection.json'));
const key=Buffer.from(fs.readFileSync('.private/REWARD_KEY','utf8').trim(),'hex');
const manifest=[];fs.mkdirSync('public/vault',{recursive:true});
for(const [i,[title,kind,path]] of list.entries()){
 const data=fs.readFileSync('vendor/goosnav-3D-assets/'+path);
 if(data.toString('ascii',0,4)!=='glTF') throw Error('Fetch Git LFS file '+path);
 const json=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));if([...json.images||[],...json.buffers||[]].some(x=>x.uri&&!x.uri.startsWith('data:')))throw Error('External resource in '+path);
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
 const encrypted=Buffer.concat([iv,cipher.update(data),cipher.final(),cipher.getAuthTag()]);
 fs.writeFileSync('public/vault/'+(i+1)+'.bin',encrypted);
 manifest.push({title,kind,sha256:createHash('sha256').update(data).digest('hex'),bytes:data.length});
}
fs.writeFileSync('src/manifest.json',JSON.stringify(manifest,null,2)+'\n');
