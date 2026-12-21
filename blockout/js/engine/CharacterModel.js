// Articulated low-poly character rig. The decorative mesh stays inside the
// existing 0.8 x 1.8 player hitbox and never changes collision dimensions.
import { THREE, boxGeo } from './Engine.js';
import { buildWeapon, FORE, GRIP } from './WeaponModels.js';

const mats = {};
const M = c => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c }));
const bx = (parent,w,h,d,x,y,z,material) => { const m=new THREE.Mesh(boxGeo,material);m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m; };
const joint = (parent,r,material,x=0,y=0,z=0) => { const m=new THREE.Mesh(new THREE.SphereGeometry(r,8,6),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m; };

export function mkCharacter(col) {
  const g=new THREE.Group(), body=new THREE.MeshLambertMaterial({color:col});
  const pants=M(0x293440),boot=M(0x14191f),belt=M(0x1c252c),vest=M(0x303b42),skin=M(0xd8a37e),visor=M(0x111923),metal=M(0x667680),glow=M(0x36c7e8),rubber=M(0x10171d);

  // Hip pivots with separate knees, shins and boots for a readable stride.
  const legL=new THREE.Group(),legR=new THREE.Group(),kneeL=new THREE.Group(),kneeR=new THREE.Group();
  legL.position.set(-.13,.82,0);legR.position.set(.13,.82,0);
  for(const [leg,knee] of [[legL,kneeL],[legR,kneeR]]){
    bx(leg,.19,.42,.21,0,-.21,0,pants);joint(leg,.115,metal,0,-.42,0);
    knee.position.y=-.42;leg.add(knee);bx(knee,.17,.34,.18,0,-.17,0,pants);
    bx(knee,.23,.12,.31,0,-.34,-.04,boot);
    bx(knee,.20,.035,.28,0,-.39,-.045,rubber); // boot sole
    bx(leg,.19,.12,.08,0,-.27,-.135,metal); // knee plate
    bx(leg,.22,.07,.24,0,-.43,0,belt);g.add(leg);
  }

  // Torso has its own pivot for running lean and landing recoil.
  const torso=new THREE.Group();torso.position.y=.84;g.add(torso);
  bx(torso,.43,.16,.26,0,0,0,belt);
  bx(torso,.47,.56,.30,0,.32,0,body);
  bx(torso,.37,.36,.07,0,.33,-.17,vest); // chest plate
  bx(torso,.37,.38,.12,0,.30,.19,vest); // back plate
  bx(torso,.30,.24,.08,0,.35,-.22,metal); // readable chest rig
  for(const side of [-1,1]){
    bx(torso,.12,.20,.31,side*.30,.48,0,body); // shoulder silhouette
    bx(torso,.10,.20,.33,side*.30,.48,0,metal); // shoulder armor edge
    bx(torso,.09,.18,.12,side*.24,.29,-.225,metal); // magazine pouch
  }
  bx(torso,.28,.34,.16,0,.32,.22,visor); // compact back pack
  bx(torso,.08,.19,.08,0,.52,-.205,metal); // chest stripe
  const strap=bx(torso,.045,.68,.035,-.16,.34,-.22,rubber);strap.rotation.z=-.42;
  const strap2=bx(torso,.045,.68,.035,.16,.34,-.22,rubber);strap2.rotation.z=.42;
  for(const side of [-1,1]){
    bx(torso,.12,.17,.13,side*.23,.16,-.205,metal);
    bx(torso,.08,.08,.025,side*.23,.19,-.277,glow);
    bx(torso,.09,.16,.10,side*.31,.48,-.02,vest);
  }
  bx(torso,.10,.10,.035,0,.43,-.272,glow); // chest status lamp
  const radio=bx(torso,.10,.16,.055,-.27,.37,-.02,metal);radio.rotation.z=-.12;
  bx(torso,.025,.11,.02,-.27,.39,-.058,glow); // radio display

  const head=new THREE.Group();head.position.set(0,.67,0);torso.add(head);
  joint(head,.16,skin,0,0,0);
  const helmet=new THREE.Mesh(new THREE.SphereGeometry(.18,10,8),body);helmet.scale.set(1,.65,1);helmet.position.y=.10;helmet.castShadow=true;helmet.receiveShadow=true;head.add(helmet);
  bx(head,.25,.055,.035,0,.015,-.158,visor); // forward visor
  bx(head,.20,.022,.018,0,.047,-.171,glow); // visor reflection strip
  bx(head,.04,.08,.04,0,-.07,-.17,metal); // respirator
  for(const side of [-1,1]){joint(head,.045,metal,side*.18,.04,0);bx(head,.07,.04,.08,side*.19,.04,0,body);bx(head,.055,.07,.04,side*.18,.04,-.025,glow);}

  const aim=new THREE.Group();aim.position.set(0,1.4,0);g.add(aim);
  const held=new THREE.Group();held.position.set(.2,-.13,-.3);aim.add(held);
  const mkArm=side=>{
    const root=new THREE.Group();root.rotation.order='YXZ';aim.add(root);
    const upper=bx(root,.115,.125,1,0,0,.5,body),elbow=new THREE.Group();root.add(elbow);
    joint(elbow,.075,metal);const lower=bx(elbow,.105,.11,1,0,0,.5,body),hand=bx(elbow,.10,.10,.12,0,0,1,skin);
    bx(root,.13,.12,.15,side*.025,0,.03,metal);
    return{root,upper,elbow,lower,hand};
  };
  g.userData={body,torso,head,aim,held,legL,legR,kneeL,kneeR,armR:mkArm(1),armL:mkArm(-1),heldWi:-1};
  return g;
}

function pointArm(arm,from,to){
  const vx=to[0]-from[0],vy=to[1]-from[1],vz=to[2]-from[2],h=Math.hypot(vx,vz),len=Math.hypot(h,vy),upperLen=len*.56,lowerLen=len-upperLen;
  arm.root.position.set(...from);arm.root.rotation.y=Math.atan2(vx,vz);arm.root.rotation.x=-Math.atan2(vy,h);
  arm.upper.scale.z=upperLen;arm.upper.position.z=upperLen/2;
  arm.elbow.position.z=upperLen;arm.lower.scale.z=lowerLen;arm.lower.position.z=lowerLen/2;arm.hand.position.z=lowerLen;
}

export function setHeldWeapon(g,wi){
  const u=g.userData;while(u.held.children.length)u.held.remove(u.held.children[0]);
  u.held.add(buildWeapon(wi));u.heldWi=wi;const h=u.held.position;
  pointArm(u.armR,[.30,0,0],[h.x,h.y-.07,h.z+GRIP[wi]]);
  pointArm(u.armL,[-.30,0,0],[h.x-.01,h.y-.04,h.z+FORE[wi]]);
}
