const $=s=>document.querySelector(s),grid=$('#grid'),status=$('#status'),dialog=$('#parcel');
let state={paid:false,through:0,opened:[]},busy=false,viewer,loadController,graphics,hotel;
const num=d=>String(d).padStart(2,'0'),msg=s=>status.textContent=s;
const buttons=Array.from({length:24},(_,i)=>{const b=document.createElement('button');b.className='door';b.textContent=num(i+1);grid.append(b);b.onclick=()=>visit(i+1);return b});
function paint(){
 buttons.forEach((b,i)=>{const d=i+1,opened=state.opened.includes(d),ready=d<=state.through;b.classList.toggle('done',opened);b.classList.toggle('ready',ready);b.setAttribute('aria-label','Room '+d+', '+(opened?'collected':ready?'available':'opens December '+d))});
 $('#buy').hidden=$('#signin').hidden=state.paid;$('#logout').hidden=!state.paid;
 $('#count').textContent=state.paid?state.opened.length+' / 24 collected':'24 collectible 3D assets';
}
async function open(d){const res=await fetch('/api/doors/'+d+'/open',{method:'POST'});if(!res.ok)throw Error(res.status===401?'Your calendar session expired. Sign in again through Shopify.':'This parcel could not be opened. Please try again.');return res.json()}
function link(text,href){const a=document.createElement('a');a.textContent=text;a.href=href;a.download='';return a}
async function show(card){
 const d=card.day,base='/api/doors/'+d+'/';$('#parcel-label').textContent='Room '+num(d);$('#kind').textContent=card.kind.toUpperCase();$('#reward').textContent=card.title;$('#serial').textContent='Edition '+card.collectibleId;$('#downloads').replaceChildren(link('Download GLB',base+'model'),link('Certificate',base+'certificate'));
 $('#viewer').textContent='Unpacking…';$('#turn').disabled=$('#reset').disabled=true;dialog.showModal();
 loadController=new AbortController();const signal=loadController.signal;
 try{const g=await graphics;signal.throwIfAborted();$('#viewer').replaceChildren();viewer=await g.inspect($('#viewer'),base+'model',card.kind,signal);$('#turn').disabled=$('#reset').disabled=false}catch{if(!signal.aborted)$('#viewer').textContent='3D preview unavailable. You can still download the model.'}
}
async function visit(d){
 if(busy||dialog.open)return;busy=true;
 try{
 const arrived=d<=state.through;const card=state.paid&&arrived?await open(d):null;
 $('#room-label').textContent='Room '+num(d);buttons.forEach((b,i)=>b.setAttribute('aria-current',String(i+1===d)));
 msg(arrived?(card?'Opening room '+num(d)+'…':'A pass unlocks this collectible.'):'Opens December '+d+' · Mountain time');
 await hotel?.visit(d,{open:arrived});
 if(card){if(!state.opened.includes(d))state.opened.push(d);paint();msg('Room '+num(d)+' · Collected');await show(card)}
 }catch(e){msg(e.message);if(/expired/.test(e.message)){state.paid=false;paint()}}finally{busy=false}
}
dialog.querySelector('.close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{loadController?.abort();viewer=null});$('#turn').onclick=()=>viewer?.turn();$('#reset').onclick=()=>viewer?.reset();
async function init(){
 graphics=import('/graphics.js');const scene=graphics.then(g=>{try{hotel=g.hotel($('#hotel'),visit);$('#scene-fallback').hidden=true}catch{/* The accessible room keys also work without WebGL. */}}).catch(()=>{});
 try{const res=await fetch('/api/state');if(!res.ok)throw Error();state=await res.json();paint();await scene;const next=buttons.findIndex((_,i)=>i<state.through&&!state.opened.includes(i+1))+1;
 if(state.through)await visit(state.paid?(next||state.through):state.through);else msg('Opens December 1 · Mountain time');
 }catch{msg('Calendar unavailable. Please refresh.')}}
init();
