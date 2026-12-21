// Articulated low-poly character rig. The decorative mesh stays inside the
// existing 0.8 x 1.8 player hitbox and never changes collision dimensions.
import { THREE } from './Engine.js?v=1.4';
import { buildWeapon, FORE, GRIP } from './WeaponModels.js?v=1.4';
import { useFinishTexture } from './SurfaceTextures.js?v=1.4';

const mats = {};
const METAL = new Set([0x667680, 0x14191f, 0x1c252c]);
const M = c => mats[c] || (mats[c] = c === 0xd8a37e ? new THREE.MeshStandardMaterial({ color: c, metalness: .05, roughness: .82 }) : useFinishTexture(new THREE.MeshStandardMaterial({ color: c, metalness: METAL.has(c) ? .5 : .12, roughness: METAL.has(c) ? .4 : .7 })));
mats[0x36c7e8] = new THREE.MeshStandardMaterial({ color: 0x36c7e8, emissive: 0x087e9d, emissiveIntensity: .8, metalness: .14, roughness: .28 });
function makeChamferedBox() {
  const s = new THREE.Shape(), a = .46;
  s.moveTo(-a, -a); s.lineTo(a, -a); s.lineTo(a, a); s.lineTo(-a, a); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .92, steps: 1, bevelEnabled: true, bevelSegments: 1, bevelSize: .04, bevelThickness: .04, curveSegments: 1 });
  g.translate(0, 0, -.46); return g;
}
const armorBoxGeo = makeChamferedBox(), jointGeo = new THREE.SphereGeometry(1, 12, 8);
const helmetGeo = new THREE.SphereGeometry(.18, 14, 10);
const bx = (parent,w,h,d,x,y,z,material) => { const m=new THREE.Mesh(armorBoxGeo,material);m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m; };
const joint = (parent,r,material,x=0,y=0,z=0) => { const m=new THREE.Mesh(jointGeo,material);m.scale.setScalar(r);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m; };
function plateGeometry(points,depth){
  const shape=new THREE.Shape();shape.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)shape.lineTo(points[i][0],points[i][1]);shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:true,bevelSegments:1,bevelSize:.012,bevelThickness:.01,curveSegments:1});geo.translate(0,0,-depth/2);
  return geo;
}
const chestPlateGeo=plateGeometry([[-.17,.08],[-.20,.36],[-.13,.48],[.13,.48],[.20,.36],[.17,.08],[0,.035]],.045);
const chestRigGeo=plateGeometry([[-.12,.22],[-.14,.35],[-.10,.40],[.10,.40],[.14,.35],[.12,.22]],.035);
const plate=(parent,geo,material,x,y,z)=>{const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
const ellipsoid=(parent,material,x,y,z,sx,sy,sz)=>{const m=new THREE.Mesh(jointGeo,material);m.scale.set(sx,sy,sz);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};

export function mkCharacter(col) {
  const g=new THREE.Group(), body=useFinishTexture(new THREE.MeshStandardMaterial({color:col,metalness:.16,roughness:.58}));
  const pants=M(0x293440),boot=M(0x14191f),belt=M(0x1c252c),vest=M(0x303b42),skin=M(0xd8a37e),visor=M(0x111923),metal=M(0x667680),glow=M(0x36c7e8),rubber=M(0x10171d),cloth=M(0x46535b);

  // Hip pivots with separate knees, shins and boots for a readable stride.
  const legL=new THREE.Group(),legR=new THREE.Group(),kneeL=new THREE.Group(),kneeR=new THREE.Group();
  legL.position.set(-.13,.82,0);legR.position.set(.13,.82,0);
  for(const [leg,knee] of [[legL,kneeL],[legR,kneeR]]){
    bx(leg,.19,.42,.21,0,-.21,0,pants);joint(leg,.115,metal,0,-.42,0);
    bx(leg,.205,.25,.055,0,-.20,-.12,vest); // raised thigh armor
    bx(leg,.15,.035,.025,0,-.14,-.153,body); // team-color ID stripe
    bx(leg,.105,.20,.08,0,-.21,.13,belt); // rear utility pouch
    knee.position.y=-.42;leg.add(knee);bx(knee,.17,.34,.18,0,-.17,0,pants);
    bx(knee,.18,.16,.07,0,-.16,-.105,metal); // reinforced kneecap
    bx(knee,.075,.035,.015,0,-.16,-.146,body);
    bx(knee,.23,.12,.31,0,-.34,-.04,boot);
    bx(knee,.20,.035,.28,0,-.39,-.045,rubber); // boot sole
    bx(leg,.19,.12,.08,0,-.27,-.135,metal); // knee plate
    bx(leg,.22,.07,.24,0,-.43,0,belt);g.add(leg);
  }

  // Torso has its own pivot for running lean and landing recoil.
  const torso=new THREE.Group();torso.position.y=.84;g.add(torso);
  bx(torso,.43,.16,.26,0,0,0,belt);
  bx(torso,.47,.56,.30,0,.32,0,body);
  plate(torso,chestPlateGeo,vest,0,0,-.17); // sculpted chest plate
  bx(torso,.37,.38,.12,0,.30,.19,vest); // back plate
  plate(torso,chestRigGeo,metal,0,0,-.205); // raised chest rig
  bx(torso,.22,.12,.035,0,.44,-.273,body); // unit plate
  for(let i=0;i<3;i++)bx(torso,.025,.08,.018,-.08+i*.08,.29,-.273,cloth); // chest ventilation
  bx(torso,.39,.045,.035,0,.15,-.222,metal); // lower armor seam
  for(const side of [-1,1]){
    bx(torso,.12,.20,.31,side*.30,.48,0,body); // shoulder silhouette
    bx(torso,.10,.20,.33,side*.30,.48,0,metal); // shoulder armor edge
    ellipsoid(torso,body,side*.30,.49,-.005,.095,.105,.16); // rounded pauldron shell
    bx(torso,.16,.13,.035,side*.30,.49,-.17,body); // colored shoulder plate
    bx(torso,.09,.025,.018,side*.30,.49,-.191,glow);
    bx(torso,.09,.18,.12,side*.24,.29,-.225,metal); // magazine pouch
    bx(torso,.105,.16,.07,side*.34,.19,-.04,belt); // side utility pouch
  }
  bx(torso,.28,.34,.16,0,.32,.22,visor); // compact back pack
  bx(torso,.33,.22,.07,0,.40,.31,vest); // framed pack panel
  bx(torso,.12,.07,.025,0,.41,.35,metal);
  for(let i=0;i<3;i++)bx(torso,.055,.035,.025,-.075+i*.075,.31,.31,cloth); // pack straps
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
  const helmet=new THREE.Mesh(helmetGeo,body);helmet.scale.set(1,.65,1);helmet.position.y=.10;helmet.castShadow=true;helmet.receiveShadow=true;head.add(helmet);
  bx(head,.19,.035,.20,0,.205,0,metal); // helmet rail
  bx(head,.08,.025,.12,0,.231,0,body);
  bx(head,.25,.055,.035,0,.015,-.158,visor); // forward visor
  bx(head,.20,.022,.018,0,.047,-.171,glow); // visor reflection strip
  bx(head,.26,.035,.045,0,-.015,-.155,metal); // brow guard
  bx(head,.04,.08,.04,0,-.07,-.17,metal); // respirator
  for(const side of [-1,1]){joint(head,.045,metal,side*.18,.04,0);bx(head,.07,.04,.08,side*.19,.04,0,body);bx(head,.055,.07,.04,side*.18,.04,-.025,glow);bx(head,.035,.12,.10,side*.14,-.04,-.02,vest);}

  const aim=new THREE.Group();aim.position.set(0,1.4,0);g.add(aim);
  const held=new THREE.Group();held.position.set(.2,-.13,-.3);aim.add(held);
  const mkArm=side=>{
    const root=new THREE.Group();root.rotation.order='YXZ';aim.add(root);
    const upper=bx(root,.115,.125,1,0,0,.5,body),elbow=new THREE.Group();root.add(elbow);
    joint(elbow,.075,metal);const lower=bx(elbow,.105,.11,1,0,0,.5,body),hand=bx(elbow,.10,.10,.12,0,0,1,skin);
    bx(root,.13,.12,.15,side*.025,0,.03,metal);
    bx(root,.135,.065,.12,side*.025,.02,.12,body); // shoulder cap
    bx(elbow,.125,.13,.16,side*.01,0,.50,vest); // forearm guard
    bx(elbow,.13,.028,.06,side*.01,-.005,.57,metal);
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
