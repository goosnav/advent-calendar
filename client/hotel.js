// The corridor, rooms, guest parcels and actor share the same world coordinates.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createPorter} from '../vendor/goosnav-3D-assets/characters/navigator-goose/porter.mjs';
const ease=v=>v*v*(3-2*v),mix=T.MathUtils.lerp;
const red=window.matchMedia('(prefers-reduced-motion: reduce)');
const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.78,...extra});
function brush(fn,w=512,h=512){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const unit=new T.BoxGeometry();
function block(parent,w,h,d,m,x,y,z){const o=new T.Mesh(unit,m);o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o}
function combine(g){g.updateMatrixWorld(true);const groups=new Map();g.traverse(o=>{if(o.isMesh){const copy=o.geometry.clone().applyMatrix4(o.matrixWorld);let items=groups.get(o.material);if(!items)groups.set(o.material,items=[]);items.push(copy)}});
 const out=new T.Group();for(const [m,gs]of groups){const geo=mergeGeometries(gs);gs.forEach(g=>g.dispose());out.add(new T.Mesh(geo,m))}return out}
function label(text){return brush((c,w,h)=>{c.fillStyle='#d6aa60';c.fillRect(0,0,w,h);c.fillStyle='#352d29';c.fillRect(4,4,w-8,h-8);c.strokeStyle='#eccc88';c.lineWidth=3;c.strokeRect(10,10,w-20,h-20);c.fillStyle='#f8e7bc';c.textAlign='center';c.textBaseline='middle';c.font='bold 78px Georgia';c.fillText(text,w/2,h/2+3)},180,100)}
export function hotel(el,onRoom){
 const r=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});r.setPixelRatio(Math.min(devicePixelRatio,1.6));el.prepend(r.domElement);r.domElement.setAttribute('aria-label','A goose with a clipboard walks through a three-dimensional hotel corridor.');r.domElement.setAttribute('role','img');
 const scene=new T.Scene();scene.background=new T.Color(0x76594c);scene.fog=new T.FogExp2(0x715849,.036);
 const cam=new T.PerspectiveCamera(53,1,.045,70),ambient=new T.HemisphereLight(0xffebc5,0x91755f,1.88);scene.add(ambient);
 const light=new T.DirectionalLight(0xffefd6,2.05);light.position.set(2,5,4);scene.add(light);
 const fixed=new T.Group(),wallpaper=brush((c,w,h)=>{c.fillStyle='#c4a578';c.fillRect(0,0,w,h);c.strokeStyle='#ad8b66';c.lineWidth=3;for(let x=-64;x<w+64;x+=64){for(let y=-64;y<h+64;y+=64){c.beginPath();c.moveTo(x,y-28);c.quadraticCurveTo(x+9,y-9,x+23,y);c.quadraticCurveTo(x+9,y+9,x,y+28);c.quadraticCurveTo(x-9,y+9,x-23,y);c.quadraticCurveTo(x-9,y-9,x,y-28);c.stroke();c.fillStyle='#b09870';c.fillRect(x-2,y-2,4,4)}}},256,256);
 wallpaper.wrapS=wallpaper.wrapT=T.RepeatWrapping;wallpaper.repeat.set(1.4,2.3);
 const wall=mat(0xffffff,{map:wallpaper}),wood=mat(0x543a32),edge=mat(0x855a40),walnut=mat(0x3b2c29),brass=mat(0xcb9b49,{metalness:.32,roughness:.4}),green=mat(0x31544b),greenDark=mat(0x203e38),cream=mat(0xf0d4a3),lamp=mat(0xffeab4,{emissive:0xffc469,emissiveIntensity:.5}),parcel=mat(0xc9a977),wine=mat(0x913e3d),pine=mat(0x284439),dark=mat(0x312c2e);
 const carpet=brush((c,w,h)=>{c.fillStyle='#873d44';c.fillRect(0,0,w,h);for(const x of [10,17,27,w-10,w-17,w-27]){c.fillStyle='#d1a975';c.fillRect(x,0,3,h)}c.strokeStyle='#ac6561';c.lineWidth=2;for(const y of [0,h/2,h]){c.beginPath();for(const [x,dy] of [[.5,-44],[.57,0],[.5,44],[.43,0],[.5,-44]])c.lineTo(w*x,y+dy);c.stroke()}},256,256);
 carpet.wrapS=carpet.wrapT=T.RepeatWrapping;carpet.repeat.set(1,24);const runner=new T.Mesh(new T.PlaneGeometry(2.6,48),mat(0xffffff,{map:carpet}));runner.rotation.x=-Math.PI/2;runner.position.set(0,.027,-19);fixed.add(runner);
 block(fixed,5.2,.16,49,wood,0,-.08,-19);block(fixed,5.2,.2,49,cream,0,3.55,-19);
 const rooms=[],leaves=[],hittable=[];
 function plinth(g,x,y,z){block(g,.68,.08,.52,brass,x,y,z);block(g,.56,.58,.45,wood,x,y+.32,z);block(g,.76,.09,.58,cream,x,y+.63,z)}
 for(let i=0;i<24;i++){
  const side=i%2===0?-1:1,z=-Math.floor(i/2)*3.72,group=new T.Group();group.position.set(side*2.48,0,z);group.rotation.y=-side*Math.PI/2;fixed.add(group);
  for(const sign of [-1,1]){
   const x=sign*1.28;block(group,1.23,3.45,.14,wall,x,1.76,-.08);block(group,1.26,1.03,.18,wood,x,.535,-.01);
   block(group,1.27,.085,.25,edge,x,1.07,.01);block(group,1.26,.13,.24,walnut,x,.11,.025);
   for(const dx of [-.47,.47])block(group,.045,.66,.045,edge,x+dx,.58,.11);
   for(const y of [.26,.90])block(group,.98,.042,.045,edge,x,y,.11)
  }
  block(group,1.38,.84,.14,wall,0,3.03,-.08);block(group,3.73,.14,.28,edge,0,3.39,0);block(group,3.73,.065,.33,cream,0,3.31,0);
  // A true recess behind each hinged door.
  block(group,1.55,2.64,.1,wood,0,1.33,-1.35);for(const x of [-.73,.73])block(group,.08,2.66,1.42,edge,x,1.33,-.65);
  block(group,1.52,.07,1.45,wood,0,.028,-.65);block(group,1.51,.09,1.45,cream,0,2.64,-.65);
  plinth(group,0,0,-.88);block(group,.43,.35,.35,parcel,0,.88,-.88);block(group,.065,.36,.36,wine,0,.88,-.88);block(group,.44,.045,.36,wine,0,.88,-.88);
  for(const x of [-.71,.71]){block(group,.135,2.66,.21,walnut,x,1.33,.03);block(group,.038,2.66,.24,brass,x,1.33,.055)}
  block(group,1.57,.14,.25,edge,0,2.67,.04);block(group,1.65,.065,.29,brass,0,2.76,.045);
  // Brass sconces, individual pleated shades.
  block(group,.14,.34,.07,brass,1.09,2.02,.06);block(group,.065,.06,.23,brass,1.09,1.98,.15);
  const shade=new T.Mesh(new T.CylinderGeometry(.105,.18,.24,8),lamp);shade.position.set(1.09,2.15,.22);group.add(shade);
  const leaf=new T.Group();const doorRoot=new T.Group();doorRoot.position.copy(group.position);doorRoot.rotation.copy(group.rotation);scene.add(doorRoot);doorRoot.add(leaf);leaf.position.set(-.626,0,-.025);
  const w=1.252;block(leaf,w,2.55,.11,green,.626,1.3,0);
  for(const y of [.57,1.72]){const ht=y<1?.73:1.17;block(leaf,.99,ht,.05,greenDark,.626,y,.069);block(leaf,.88,ht-.095,.065,green,.626,y,.086)}
  const plaque=new T.Mesh(new T.PlaneGeometry(.57,.315),mat(0xffffff,{map:label(String(i+1).padStart(2,'0'))}));plaque.position.set(.626,1.89,.127);leaf.add(plaque);
  block(leaf,.078,.24,.05,brass,1.10,1.10,.102);const knob=new T.Mesh(new T.SphereGeometry(.059,10,8),brass);knob.position.set(1.10,1.12,.163);leaf.add(knob);
  leaf.userData.day=i+1;hittable.push(leaf);rooms.push({z,side});leaves.push(leaf);
  if(i%2===0){block(fixed,5.0,.10,.15,edge,0,3.43,z+1.74);
   const pendant=new T.Mesh(new T.CylinderGeometry(.20,.26,.13,12),lamp);pendant.position.set(0,3.02,z+.85);fixed.add(pendant);block(fixed,.035,.42,.035,brass,0,3.28,z+.85)}
 }
 block(fixed,5.2,3.5,.2,green,0,1.75,-43);const endPlate=new T.Mesh(new T.PlaneGeometry(1.45,.46),mat(0xffffff,{map:label('G')}));endPlate.position.set(0,1.9,-42.88);fixed.add(endPlate);
 scene.add(combine(fixed));const goose=createPorter();goose.root.scale.setScalar(1.23);scene.add(goose.root);
 const board=new T.Group();goose.parts.body.add(board);board.scale.setScalar(.87);board.position.set(-.21,.045,.14);board.rotation.set(-.18,-1.38,.16);block(board,.28,.35,.035,wood,0,0,0);block(board,.24,.31,.012,cream,0,0,.025);block(board,.12,.045,.023,brass,0,.154,.035);
 block(board,.145,.056,.014,walnut,0,.145,.041);block(board,.132,.039,.014,brass,0,.15,.051);
 for(const x of [-.048,.048])block(board,.011,.011,.008,cream,x,.15,.060);
 const loop=new T.CatmullRomCurve3([new T.Vector3(-.06,.13,.025),new T.Vector3(-.07,.19,-.008),new T.Vector3(0,.195,-.054),new T.Vector3(.065,.13,-.030)]);
 board.add(new T.Mesh(new T.TubeGeometry(loop,14,.010,6,false),walnut));
 const sheet=brush((c,w,h)=>{c.fillStyle='#fff2ce';c.fillRect(0,0,w,h);c.fillStyle='#374a40';c.fillRect(20,26,75,5);c.fillStyle='#b98a51';c.fillRect(20,40,w-40,3);for(let n=0;n<3;n++){const y=59+n*29;c.strokeStyle='#856e56';c.lineWidth=2;c.strokeRect(18,y,15,15);c.fillStyle='#9e8b73';c.fillRect(46,y+6,65-n*6,2)}},140,180);
 const sheetFace=new T.Mesh(new T.PlaneGeometry(.24,.31),mat(0xffffff,{map:sheet}));sheetFace.position.z=.033;board.add(sheetFace);
 const tick=new T.Group();board.add(tick);block(tick,.022,.010,.008,pine,-.080,-.060,.043).rotation.z=-.68;block(tick,.044,.010,.008,pine,-.059,-.052,.043).rotation.z=.93;
 const pencil=new T.Group();goose.parts.bill.add(pencil);pencil.position.set(0,-.018,.092);pencil.rotation.z=-.28;
 block(pencil,.193,.012,.012,brass,0,0,0);block(pencil,.019,.014,.014,wine,.105,0,0);
 const nib=new T.Mesh(new T.ConeGeometry(.009,.031,6),dark);nib.rotation.z=Math.PI/2;nib.position.x=-.107;pencil.add(nib);
 const contact=brush((c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(35,22,20,.60)');g.addColorStop(.48,'rgba(35,22,20,.36)');g.addColorStop(1,'rgba(35,22,20,0)');c.fillStyle=g;c.fillRect(0,0,w,h)},64,64);const shadow=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.scale.set(.40,.65,1);scene.add(shadow);
 let current=0,sequence=0,lastCam,drag=0,pressed,wasDragged=false,active=false;
 const q=new T.Vector3();function render(){if(!lastCam)return;const {eye,aim}=lastCam;cam.position.copy(eye);cam.position.x+=drag*.65;cam.lookAt(q.copy(aim).add(new T.Vector3(drag*.25,0,0)));shadow.position.set(goose.root.position.x,.033,goose.root.position.z);shadow.rotation.z=goose.root.rotation.y;r.render(scene,cam)}
 const resize=()=>{r.setSize(el.clientWidth,el.clientHeight,false);cam.aspect=el.clientWidth/el.clientHeight;cam.updateProjectionMatrix();render()};new ResizeObserver(resize).observe(el);
 const ray=new T.Raycaster();r.domElement.onpointerdown=e=>{pressed={x:e.clientX,id:e.pointerId,d:drag};wasDragged=false;r.domElement.setPointerCapture(e.pointerId)};r.domElement.onpointermove=e=>{if(!pressed)return;const dx=e.clientX-pressed.x;if(Math.abs(dx)>5)wasDragged=true;drag=T.MathUtils.clamp(pressed.d+dx/el.clientWidth*3,-1.2,1.2);render()};r.domElement.onpointerup=e=>{if(!pressed)return;pressed=null;if(wasDragged||active)return;const rect=r.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),cam);let obj=ray.intersectObjects(hittable,true)[0]?.object;while(obj&&!obj.userData.day)obj=obj.parent;if(obj)onRoom(obj.userData.day)};r.domElement.onpointercancel=()=>{pressed=null};
 function frame(x,z,yaw,walk,stride,bend,check,side,zoom){
  goose.root.position.set(x,.041,z);goose.root.rotation.y=yaw;const carry=-side;
  board.position.set(carry*(.216+.024*bend),.065+.13*bend,.13+.12*bend);
  board.rotation.set(-.12,carry*(1.32-.24*bend),carry*(.22+.32*bend));
  pencil.rotation.y=carry<0?.48:Math.PI-.48;
  goose.pose({walk,stride,neck:-bend,look:carry*(.10+.78*bend),lean:.045*bend});
  tick.visible=check>0;tick.scale.setScalar(Math.max(.001,check));
  lastCam={eye:new T.Vector3(x-side*mix(1.05,1.65,zoom),mix(1.52,1.16,zoom),z+mix(2.85,1.64,zoom)),aim:new T.Vector3(x+side*mix(.15,.27,zoom),mix(.98,.78,zoom),z-mix(.94,.10,zoom))};render()
 }
 function wait(ms,fn,serial){return new Promise(resolve=>{let start=performance.now();function draw(t){if(sequence!==serial){resolve();return}let p=red.matches?1:Math.min(1,(t-start)/ms);fn(p);if(p===1)resolve();else requestAnimationFrame(draw)}requestAnimationFrame(draw)})}
 async function visit(day,{open=true}={}){
  const serial=++sequence,{side,z}=rooms[day-1];active=true;drag=0;leaves.forEach(o=>o.rotation.y=0);tick.visible=false;
  const prev=goose.root.position.clone(),old=current;current=day;
  // Walk out into the aisle, along it, then turn toward the chosen door.
  const startZ=old?prev.z:z+3.05,endX=side*1.89;
  const pts=[new T.Vector3(old?prev.x:side*.15,0,startZ),new T.Vector3(side*.20,0,startZ-.3),new T.Vector3(side*.23,0,z+.94),new T.Vector3(endX,0,z+.08)];
  const path=new T.CatmullRomCurve3(pts),dist=path.getLength();
  await wait(Math.min(4300,1100+dist*250),p=>{const v=path.getPointAt(p),dir=path.getTangentAt(p);frame(v.x,v.z,Math.atan2(dir.x,dir.z),p*dist*11,1,0,false,side,p*.80)},serial);
  if(sequence!==serial)return;
  await wait(1380,p=>{leaves[day-1].rotation.y=open?ease(Math.min(1,p*2.4))*1.51:0;
   const dip=open?Math.sin(Math.PI*T.MathUtils.clamp((p-.28)/.68,0,1)):0;
   const mark=open?ease(T.MathUtils.clamp((p-.57)/.15,0,1)):0;
   frame(endX,z+.08,side*(Math.PI/2-.98*ease(T.MathUtils.clamp((p-.69)/.31,0,1))),p*2,0,dip*.96,mark,side,.80+.20*p)},serial);active=false;
 }
 function lobby(){frame(-.45,2.35,Math.PI,0,0,0,false,-1,0)}resize();lobby();
 return {visit,lobby};
}
