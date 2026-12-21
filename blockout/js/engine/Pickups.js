// Shared weapon pickups, chests and small health/shield loot drops.
import { THREE, scene, boxGeo } from './Engine.js?v=1.3';
import { S } from './gamestate.js?v=1.3';
import { W } from './Weapons.js?v=1.3';
import { GAME } from '../../config.js?v=1.3';
import { PICKUP_SPOTS, CHEST_SPOTS, boxes, world } from './Map.js?v=1.3';
import { feed } from './FX.js?v=1.3';
import { tone } from './AudioManager.js?v=1.3';
import { buildWeapon } from './WeaponModels.js?v=1.3';
import { buildVM } from './Combat.js?v=1.3';
import { send } from '../network/NetworkManager.js?v=1.3';

export const pk = [], chests = [];
const beamGeo = new THREE.CylinderGeometry(.35, .35, 3, 10, 1, true);
function putPickup(p,i){while(pk.length<=i)pk.push(null);pk[i]=p;return p;}
function releaseMesh(mesh, allMaterials = false) {
  const geometries = new Set(), materials = new Set();
  mesh.traverse(o => {
    if (o.geometry && o.userData.ownGeometry) geometries.add(o.geometry);
    if (o.material && (allMaterials || o.userData.own)) {
      for (const material of (Array.isArray(o.material) ? o.material : [o.material])) materials.add(material);
    }
  });
  geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
}
function weaponPickup(x,z,w,i,kind='weapon') {
  const def=W[w], g=new THREE.Group();
  const plinth=new THREE.Mesh(new THREE.CylinderGeometry(.58,.68,.16,10),new THREE.MeshStandardMaterial({color:0x26313b,metalness:.52,roughness:.38}));
  plinth.position.y=.1; plinth.userData.own=true; plinth.userData.ownGeometry=true; plinth.castShadow=true; plinth.receiveShadow=true; g.add(plinth);
  const halo=new THREE.Mesh(new THREE.TorusGeometry(.48,.035,6,16),new THREE.MeshBasicMaterial({color:def.c}));
  halo.rotation.x=Math.PI/2;halo.position.y=.2;halo.userData.own=true;halo.userData.ownGeometry=true;g.add(halo);
  const b=buildWeapon(w);b.scale.setScalar(kind==='weapon'?1.5:1.15);b.position.y=1;g.add(b);
  const beam=new THREE.Mesh(beamGeo,new THREE.MeshBasicMaterial({color:def.c,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide,fog:false}));
  beam.position.y=1.5; beam.userData.own=true; g.add(beam); g.position.set(x,0,z); scene.add(g);
  const p={x,z,w,mesh:g,box:b,on:true,t:0,i,kind}; return putPickup(p,i);
}
function makeChest(x,z,i) {
  const g=new THREE.Group(), wood=new THREE.MeshStandardMaterial({color:0x80502d,roughness:.78}), trim=new THREE.MeshStandardMaterial({color:0xe6b34d,metalness:.72,roughness:.32}), dark=new THREE.MeshStandardMaterial({color:0x202832,metalness:.45,roughness:.42}), lamp=new THREE.MeshStandardMaterial({color:0x58d8ff,emissive:0x1680b0,emissiveIntensity:.8,metalness:.15,roughness:.3});
  const base=new THREE.Mesh(boxGeo,wood); base.scale.set(1.2,.65,.85); base.position.y=.42; g.add(base);
  const lid=new THREE.Mesh(boxGeo,wood); lid.scale.set(1.23,.2,.88); lid.position.y=.83; g.add(lid);
  const band=new THREE.Mesh(boxGeo,trim); band.scale.set(.16,.72,.9); band.position.set(0,.48,0); g.add(band);
  for(const sx of [-1,1]) for(const sz of [-1,1]){const guard=new THREE.Mesh(boxGeo,dark);guard.scale.set(.08,.64,.09);guard.position.set(sx*.55,.43,sz*.385);guard.castShadow=true;g.add(guard);}
  const front=new THREE.Mesh(boxGeo,dark);front.scale.set(.48,.32,.045);front.position.set(0,.52,-.445);g.add(front);
  const lock=new THREE.Mesh(boxGeo,trim);lock.scale.set(.19,.24,.055);lock.position.set(0,.54,-.478);g.add(lock);
  const lockCore=new THREE.Mesh(boxGeo,lamp);lockCore.scale.set(.075,.09,.024);lockCore.position.set(0,.54,-.512);g.add(lockCore);
  const lidMark=new THREE.Mesh(boxGeo,trim);lidMark.scale.set(.46,.025,.025);lidMark.position.set(0,.91,-.18);g.add(lidMark);
  for(const sx of [-1,1]){const hinge=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.16,10),trim);hinge.userData.ownGeometry=true;hinge.rotation.z=Math.PI/2;hinge.position.set(sx*.34,.82,.44);g.add(hinge);}
  g.position.set(x,0,z); scene.add(g); chests.push({x,z,i,mesh:g,lid,open:false});
}
function boosterPickup(x,z,kind,i){
  const g=new THREE.Group(),color=kind==='shield'?0x39bfff:0x5bff85,orb=new THREE.Mesh(new THREE.IcosahedronGeometry(.48,1),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.42,metalness:.18,roughness:.28}));
  orb.userData.own=true;orb.userData.ownGeometry=true;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.035,8,24),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.85}));ring.userData.own=true;ring.userData.ownGeometry=true;ring.rotation.x=Math.PI/2;ring.position.y=.2;g.add(ring);
  orb.position.y=1;g.add(orb);g.position.set(x,0,z);scene.add(g);putPickup({x,z,w:4,mesh:g,box:orb,on:true,t:0,i,kind},i);
}
export function initPickups() {
  for(const p of pk){if(!p)continue;scene.remove(p.mesh);releaseMesh(p.mesh);} pk.length=0;
  for(const c of chests){scene.remove(c.mesh);releaseMesh(c.mesh,true);} chests.length=0;
  PICKUP_SPOTS.forEach((s,i)=>weaponPickup(s.x,s.z,s.w,i));
  CHEST_SPOTS.forEach((s,i)=>makeChest(s.x,s.z,i));
}
function take(p){p.on=false;p.t=GAME.PICKUP_RESPAWN;p.mesh.visible=false;}
export function remoteTake(i){const p=pk[i];if(p&&p.on)take(p);}
export function addRemoteDrop(i,w,x,z){if(pk[i])return;weaponPickup(x,z,w,i,'drop');}
function safeDrop(x,z){
  const lim=world.half-2;
  for(let r=0;r<=4;r+=.8)for(let a=0;a<8;a++){
    const q=a*Math.PI/4,px=Math.max(-lim,Math.min(lim,x+Math.cos(q)*r)),pz=Math.max(-lim,Math.min(lim,z+Math.sin(q)*r));
    if(!boxes.some(b=>px>.55+b.x0&&px<b.x1+.55&&pz>.55+b.z0&&pz<b.z1+.55))return[px,pz];
  }
  return[Math.max(-lim,Math.min(lim,x)),Math.max(-lim,Math.min(lim,z))];
}
function collect(P,p){
  const w=W[p.w],a=P.ammo[p.w];
  if(P.has[p.w]){if(a.r>=w.res&&a.m>=w.mag)return false;a.r=Math.min(w.res*2,a.r+Math.ceil(w.res/2));feed('+ '+w.n+' ammo');}
  else {const slot=P.slots.findIndex(x=>x==null);if(slot<0){if((p.notice||0)<=0){feed('5 slots full — press G to drop a weapon');p.notice=1.5;}return false;}
    P.has[p.w]=true;P.slots[slot]=p.w;a.m=w.mag;a.r=w.res;P.slot=slot;P.wi=p.w;P.rel=0;P.cool=.25;buildVM();feed('Picked up '+w.n);}
  tone(700,.08,'triangle',.12,1100);return true;
}
export function dropWeapon(wi,x=S.P?.x||0,z=S.P?.z||0,broadcast=true){
  const P=S.P,slot=P?.slots.indexOf(wi);if(!P||slot<0)return false;if(wi===4){feed('Keep your pistol; select another weapon to drop it');return false;}
  P.slots[slot]=null;P.has[wi]=false;if(P.wi===wi){P.burstLeft=0;const fallback=P.slots.findIndex(v=>v!=null);P.slot=fallback<0?0:fallback;P.wi=P.slots[P.slot]??4;buildVM();}
  const i=pk.length,[dx,dz]=safeDrop(x,z);weaponPickup(dx,dz,wi,i,'drop');if(broadcast&&S.online)send('d',{i,w:wi,x:dx,z:dz});return true;
}
export function dropLoadout(P){
  for(const wi of [...P.slots])if(wi!=null&&wi!==4)dropWeapon(wi,P.x+(Math.random()-.5)*2,P.z+(Math.random()-.5)*2);
}
export function openChest(i,remote=false,loot=null,actor=null,weapon=null,pickupIndex=null){
  const c=chests[i];if(!c||c.open)return;c.open=true;c.lid.rotation.x=-1.15;
  const kind=loot||(['weapon','weapon','shield','health'][(Math.random()*4)|0]);
  if(!remote){const P=S.P;
    const pi=pk.length;
    if(kind==='shield'||kind==='health'){boosterPickup(c.x+1.5,c.z,kind,pi);}
    else {weapon=[0,1,2,3,5,6,7,8,9,10,11,12][(Math.random()*12)|0];weaponPickup(c.x+1.5,c.z,weapon,pi,'drop');feed('Chest: '+W[weapon].n);}
    send('o',{i,loot:kind,actor:S.P?.id,w:weapon,pi});
  } else {
    const pi=pickupIndex??pk.length;
    if(kind==='weapon')weaponPickup(c.x+1.5,c.z,weapon??0,pi,'drop');
    else boosterPickup(c.x+1.5,c.z,kind,pi);
  }
  tone(900,.14,'triangle',.1,500);
}
export function interactChest(){const P=S.P;if(!P?.alive)return;let best=-1,bd=2.5;for(const c of chests){const d=Math.hypot(P.x-c.x,P.z-c.z);if(!c.open&&d<bd){best=c.i;bd=d;}}if(best>=0)openChest(best);}
export function remoteOpenChest(i,loot,actor,weapon,pi){openChest(i,true,loot,actor,weapon,pi);}
export function getRoomLoot(){return{p:pk.map(p=>p?{x:p.x,z:p.z,w:p.w,kind:p.kind,on:p.on,t:p.t}:null),c:chests.map(c=>c.open)};}
export function applyRoomLoot(state){
  if(!state)return;
  for(let i=0;i<(state.p||[]).length;i++){
    const item=state.p[i];if(!item)continue;const kind=item.kind||'drop';let p=pk[i];
    if(p&&(p.kind!==kind||p.w!==item.w)){scene.remove(p.mesh);releaseMesh(p.mesh);p=null;}
    if(!p){if(kind==='health'||kind==='shield')boosterPickup(item.x,item.z,kind,i);else weaponPickup(item.x,item.z,item.w,i,kind);p=pk[i];}
    p.x=item.x;p.z=item.z;p.w=item.w;p.kind=item.kind||p.kind;
    if(item.on&&!p.on){p.on=true;p.mesh.visible=true;}else if(!item.on&&p.on)take(p);
    if(!item.on&&Number.isFinite(item.t))p.t=item.t;
  }
  for(let i=0;i<(state.c||[]).length;i++)if(state.c[i]&&chests[i]&&!chests[i].open){chests[i].open=true;chests[i].lid.rotation.x=-1.15;}
}
export function updatePickups(dt){
  const P=S.P,now=performance.now()/1000;
  for(const p of pk){if(!p)continue;if(p.notice>0)p.notice-=dt;if(!p.on){p.t-=dt;if(p.t<=0){p.on=true;p.mesh.visible=true;}continue;}p.box.rotation.y+=dt*1.8;p.box.position.y=1+Math.sin(now*2+p.i)*.12;
    if(P&&P.alive&&Math.abs(P.x-p.x)<1.2&&Math.abs(P.z-p.z)<1.2&&P.y<1.5){
      let got=false;if(p.kind==='shield'){const n=Math.min(50,P.maxShield-P.shield);if(n){P.shield+=n;feed(`Shield +${n}`);got=true;}}
      else if(p.kind==='health'){const n=Math.min(50,P.mhp-P.hp);if(n){P.hp+=n;feed(`Health +${n}`);got=true;}}
      else got=collect(P,p);
      if(got){take(p);send('p',{i:p.i});}
    }}
}
