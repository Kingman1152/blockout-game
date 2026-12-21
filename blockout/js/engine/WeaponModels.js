// Detailed low-poly gun models built from boxes/cylinders. Origin = right-hand grip, barrel points down -Z.
// Used for the first-person viewmodel (with hands), the third-person held weapon, and the floor pickups.
import { THREE, boxGeo } from './Engine.js?v=1.4';
import { W } from './Weapons.js?v=1.4';
import { useFinishTexture } from './SurfaceTextures.js?v=1.4';

const cylGeo = new THREE.CylinderGeometry(.5, .5, 1, 14);   // unit cylinder along Y
const coneGeo = new THREE.CylinderGeometry(0, .5, 1, 14);
function makeChamferedBox() {
  const s = new THREE.Shape(), a = .46;
  s.moveTo(-a, -a); s.lineTo(a, -a); s.lineTo(a, a); s.lineTo(-a, a); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .92, steps: 1, bevelEnabled: true, bevelSegments: 1, bevelSize: .04, bevelThickness: .04, curveSegments: 1 });
  g.translate(0, 0, -.46); return g;
}
const detailBoxGeo = makeChamferedBox();
const mats = {};
const METAL = new Set([0x23262b, 0x3b4047, 0x585f6a, 0x667680]);
const M = c => mats[c] || (mats[c] = c === 0xe0b090 ? new THREE.MeshStandardMaterial({ color: c, metalness: .04, roughness: .84 }) : useFinishTexture(new THREE.MeshStandardMaterial({ color: c, metalness: METAL.has(c) ? .62 : .14, roughness: METAL.has(c) ? .38 : .66 })));
const flashMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, fog: false });
const lensMat = new THREE.MeshBasicMaterial({ color: 0x66ccff, fog: false });
const DARK = 0x23262b, MID = 0x3b4047, LIGHT = 0x585f6a, WOOD = 0x6b4a2b, SKIN = 0xe0b090, SLEEVE = 0x3c4a3a;

// per-weapon layout (index = weapon id): z of left-hand foregrip, right-hand grip, muzzle tip, muzzle height
export const FORE = [-.3, -.25, -.2, -.35, -.04, -.3, -.3, -.28, -.25, -.04, -.32, -.24, -.34];
export const GRIP = [.08, .1, .07, .05, .03, .08, 0, .08, .07, .03, .1, .08, .05];
export const MUZZLE = [-.72, -.99, -.42, -.73, -.17, -.72, -.63, -.7, -.68, -.22, -.94, -.64, -.78];
const MY = [.02, .02, .02, .03, .035, .03, .03, .02, .02, .035, .025, .03, .025];

const bx = (g, w, h, d, x, y, z, col, rx = 0) => { const m = new THREE.Mesh(detailBoxGeo, M(col)); m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; g.add(m); return m; };
const cy = (g, r, len, x, y, z, col) => { const m = new THREE.Mesh(cylGeo, M(col)); m.scale.set(r * 2, len, r * 2); m.position.set(x, y, z); m.rotation.x = Math.PI / 2; m.castShadow = true; g.add(m); return m; };

export function buildWeapon(wi, opt = {}) {
  const g = new THREE.Group(), A = W[wi].c;
  switch (wi) {
    case 0: // assault rifle
      bx(g, .06, .09, .34, 0, .02, -.05, DARK); bx(g, .055, .07, .26, 0, .015, -.33, MID);
      cy(g, .012, .22, 0, .02, -.56, DARK); cy(g, .02, .05, 0, .02, -.69, MID);
      bx(g, .012, .04, .012, 0, .065, -.52, DARK); bx(g, .02, .025, .06, 0, .075, .02, DARK);
      bx(g, .05, .1, .22, 0, -.005, .3, MID); bx(g, .055, .12, .03, 0, -.005, .42, DARK);
      bx(g, .04, .11, .05, 0, -.09, .08, DARK, .2); bx(g, .04, .15, .07, 0, -.11, -.1, LIGHT, -.12);
      bx(g, .062, .02, .2, 0, .065, -.1, A);
      bx(g,.045,.045,.11,0,.105,-.13,DARK);bx(g,.028,.018,.055,0,.132,-.13,A);
      for(let i=0;i<4;i++)bx(g,.072,.012,.025,0,.072,-.24-i*.045,LIGHT);break;
    case 1: // sniper
      bx(g, .055, .085, .4, 0, .015, 0, DARK); cy(g, .014, .7, 0, .02, -.55, DARK); cy(g, .02, .08, 0, .02, -.92, MID);
      bx(g, .06, .12, .4, 0, -.01, .35, MID); bx(g, .062, .03, .2, 0, .06, .35, A);
      cy(g, .028, .3, 0, .1, -.05, DARK); cy(g, .036, .06, 0, .1, -.22, MID); cy(g, .031, .05, 0, .1, .12, MID);
      cy(g, .026, .004, 0, .1, -.255, 0x66ccff).material = lensMat;
      bx(g, .02, .04, .03, 0, .065, -.12, MID); bx(g, .02, .04, .03, 0, .065, .06, MID);
      bx(g, .05, .015, .015, .04, .03, .04, LIGHT); bx(g, .04, .1, .05, 0, -.09, .1, DARK, .2); bx(g, .035, .07, .08, 0, -.07, -.02, MID);
      bx(g,.055,.016,.42,0,.155,-.39,A);bx(g,.055,.012,.12,0,-.09,-.56,DARK);
      bx(g,.035,.018,.04,0,.15,-.47,0x86d9ff);break;
    case 2: // smg
      bx(g, .055, .09, .3, 0, .01, -.02, DARK); cy(g, .022, .2, 0, .02, -.3, MID);
      bx(g, .012, .012, .2, .02, .02, .24, LIGHT); bx(g, .012, .012, .2, -.02, .02, .24, LIGHT); bx(g, .06, .07, .015, 0, .02, .35, DARK);
      bx(g, .035, .2, .05, 0, -.15, -.08, LIGHT, -.1); bx(g, .04, .1, .05, 0, -.09, .07, DARK, .2);
      bx(g, .02, .03, .03, 0, .07, -.1, DARK); bx(g, .058, .015, .16, 0, .058, -.02, A);
      cy(g,.026,.19,0,.02,-.43,DARK);cy(g,.03,.035,0,.02,-.535,LIGHT);
      bx(g,.085,.10,.08,0,-.12,-.03,MID);for(let i=0;i<3;i++)bx(g,.02,.012,.035,0,.066,-.22-i*.06,LIGHT);break;
    case 3: // shotgun
      bx(g, .06, .09, .28, 0, .01, 0, DARK); cy(g, .018, .6, 0, .03, -.42, MID); cy(g, .014, .5, 0, -.015, -.37, DARK);
      bx(g, .07, .06, .2, 0, -.005, -.35, WOOD); bx(g, .055, .1, .34, 0, -.01, .3, WOOD, .06);
      bx(g, .01, .02, .01, 0, .055, -.7, LIGHT); bx(g, .065, .03, .1, 0, .05, .02, A); bx(g, .04, .1, .05, 0, -.09, .06, DARK, .2);
      bx(g,.075,.07,.16,0,.012,-.33,WOOD);bx(g,.07,.018,.24,0,.055,-.27,A);
      bx(g,.013,.045,.015,-.045,.005,-.04,LIGHT);break;
    case 4: // pistol
      bx(g, .035, .045, .2, 0, .035, -.04, MID); bx(g, .032, .03, .18, 0, .005, -.04, DARK);
      bx(g, .034, .11, .05, 0, -.06, .03, DARK, .25); bx(g, .02, .02, .06, 0, -.015, -.06, DARK);
      cy(g, .01, .02, 0, .035, -.15, LIGHT); bx(g, .01, .012, .01, 0, .062, -.13, DARK); bx(g, .014, .012, .01, 0, .062, .05, DARK);
      bx(g, .037, .008, .12, 0, .06, -.04, A);
      bx(g,.041,.012,.13,0,.064,-.035,MID);for(let i=0;i<4;i++)bx(g,.045,.012,.01,0,-.055+i*.025,.035,LIGHT);
      bx(g,.014,.03,.075,0,.01,.105,DARK);break;
    case 5: // lmg
      bx(g, .07, .11, .4, 0, .015, -.02, DARK); cy(g, .016, .4, 0, .03, -.5, MID); cy(g, .03, .28, 0, .03, -.42, DARK);
      bx(g, .01, .16, .01, .045, -.07, -.58, LIGHT, .4); bx(g, .01, .16, .01, -.045, -.07, -.58, LIGHT, .4);
      bx(g, .1, .12, .12, 0, -.11, -.02, LIGHT); bx(g, .02, .02, .1, .05, -.03, -.05, A); bx(g, .015, .05, .15, 0, .08, -.2, DARK);
      bx(g, .05, .11, .26, 0, -.005, .32, MID); bx(g, .04, .11, .05, 0, -.09, .08, DARK, .2); bx(g, .072, .02, .2, 0, .075, -.05, A);
      bx(g,.09,.13,.18,0,-.13,-.08,LIGHT);for(let i=0;i<5;i++)bx(g,.105,.012,.012,0,-.18+i*.025,-.08,DARK);
      bx(g,.08,.018,.3,0,.09,-.18,MID);break;
    case 6: { // rocket launcher
      cy(g, .06, .9, 0, .03, -.1, MID); cy(g, .075, .12, 0, .03, .37, DARK); cy(g, .075, .1, 0, .03, -.58, DARK);
      const n = new THREE.Mesh(coneGeo, M(A)); n.scale.set(.1, .14, .1); n.rotation.x = -Math.PI / 2; n.position.set(0, .03, -.68); g.add(n);
      cy(g, .065, .06, 0, .03, -.3, A); bx(g, .1, .06, .2, 0, -.05, .25, LIGHT); bx(g, .04, .11, .05, 0, -.1, 0, DARK, .1); bx(g, .02, .05, .02, 0, .1, -.2, DARK);
      bx(g,.12,.018,.42,0,.108,-.12,LIGHT);bx(g,.085,.12,.13,0,.05,.23,A);bx(g,.02,.07,.05,.07,.035,.23,0xffb34e);break;
    }
    case 7: // burst rifle: twin rails and triple vented handguard
      bx(g,.06,.09,.34,0,.02,-.04,DARK); bx(g,.055,.07,.25,0,.015,-.32,MID); cy(g,.014,.2,0,.02,-.55,DARK);
      bx(g,.02,.03,.24,-.035,.07,-.3,A); bx(g,.02,.03,.24,.035,.07,-.3,A); bx(g,.05,.1,.2,0,-.005,.3,MID); bx(g,.04,.11,.05,0,-.1,.08,DARK,.2);
      for(let i=0;i<3;i++) bx(g,.07,.014,.035,0,.06,-.14-i*.08,LIGHT); break;
    case 8: // pulse carbine: illuminated energy chamber
      bx(g,.07,.12,.4,0,.01,-.02,DARK); bx(g,.09,.09,.22,0,.02,-.32,A); cy(g,.026,.28,0,.02,-.56,MID);
      cy(g,.035,.13,0,.02,-.67,A); bx(g,.05,.13,.18,0,-.12,-.05,MID); bx(g,.055,.11,.2,0,-.005,.28,DARK);
      for(let i=0;i<3;i++) bx(g,.012,.075,.025,0,.02,-.22-i*.06,0xeaffaa); break;
    case 9: // hand cannon: heavy short barrel and oversized grip
      bx(g,.06,.09,.23,0,.03,-.04,MID); cy(g,.027,.26,0,.03,-.25,DARK); cy(g,.033,.05,0,.03,-.4,LIGHT);
      bx(g,.075,.07,.18,0,.02,-.2,A); bx(g,.06,.16,.08,0,-.08,.08,DARK,.2); bx(g,.05,.12,.07,0,-.005,.13,MID);
      bx(g,.012,.02,.1,0,.085,-.12,LIGHT); break;
    case 10: // marksman carbine: long precision barrel, adjustable stock and raised optic
      bx(g,.065,.11,.38,0,.02,.08,MID); bx(g,.06,.09,.35,0,.015,-.30,DARK);
      cy(g,.018,.62,0,.025,-.72,MID); cy(g,.027,.075,0,.025,-1.04,LIGHT);
      bx(g,.07,.13,.38,0,-.005,.37,DARK); bx(g,.085,.055,.16,0,.075,.43,A);
      bx(g,.04,.11,.07,0,-.1,.12,DARK,.2); bx(g,.11,.035,.2,0,-.09,.48,MID);
      cy(g,.033,.24,0,.13,-.16,DARK); cy(g,.04,.055,0,.13,-.32,LIGHT); cy(g,.035,.05,0,.13,.01,LIGHT);
      cy(g,.029,.006,0,.13,-.35,0x83ddff).material=lensMat;
      for(let i=0;i<4;i++)bx(g,.09,.012,.024,0,.085,-.38-i*.05,LIGHT);break;
    case 11: // arc repeater: forked emitter and glowing capacitor cells
      bx(g,.08,.13,.34,0,.015,-.04,DARK); bx(g,.085,.10,.25,0,.02,-.29,MID);
      bx(g,.02,.09,.34,-.075,.055,-.46,A); bx(g,.02,.09,.34,.075,.055,-.46,A);
      cy(g,.04,.23,0,.015,-.59,0x43f0dc); cy(g,.026,.18,0,.015,-.78,LIGHT);
      bx(g,.08,.14,.22,0,-.1,.27,MID); bx(g,.05,.12,.08,0,-.08,.07,DARK,.2);
      for(let i=0;i<4;i++){bx(g,.035,.055,.06,0,.03,-.26+i*.105,0x43f0dc);bx(g,.095,.012,.035,0,.09,-.26+i*.105,LIGHT);}break;
    case 12: // scatter cannon: twin heavy barrels and side shell drum
      bx(g,.085,.12,.32,0,.015,.02,DARK); cy(g,.023,.62,-.035,.035,-.42,MID); cy(g,.023,.62,.035,.035,-.42,MID);
      cy(g,.031,.08,-.035,.035,-.75,LIGHT); cy(g,.031,.08,.035,.035,-.75,LIGHT);
      bx(g,.105,.08,.22,0,-.01,-.38,WOOD); bx(g,.06,.14,.34,0,-.01,.34,WOOD,.08);
      cy(g,.075,.16,.09,-.035,-.18,A); cy(g,.083,.035,.09,-.035,-.27,LIGHT);
      for(let i=0;i<5;i++)bx(g,.025,.035,.045,.09,-.035,-.13+i*.065,0xffc66b);break;
  }
  // Shared finish details: top rail, receiver plates, fasteners and a textured grip.
  // These stay within the existing weapon silhouette and make each model read cleanly at play distance.
  const longGun = wi !== 4 && wi !== 9 && wi !== 6 && wi !== 11;
  if (longGun) {
    bx(g, .025, .018, .28, 0, .095, -.17, DARK); // accessory rail
    for (let i = 0; i < 5; i++) bx(g, .032, .009, .018, 0, .107, -.28 + i * .045, LIGHT);
    bx(g, .009, .045, .11, -.034, .005, -.12, A); // receiver accent plate
    bx(g, .009, .045, .11, .034, .005, -.12, MID);
    bx(g, .012, .035, .07, .039, .035, -.055, LIGHT); // bolt detail
    bx(g, .018, .02, .055, 0, .105, MUZZLE[wi] + .08, A); // front sight bead
  } else {
    bx(g, .026, .012, .12, 0, .064, -.06, DARK); // compact sight rail
    bx(g, .012, .024, .025, 0, .079, -.105, LIGHT);
  }
  // Grip checkering, small controls, and paired receiver pins.
  for (let i = 0; i < 4; i++) bx(g, .042, .008, .012, 0, -.095 + i * .018, .105, LIGHT);
  for (const x of [-.035, .035]) {
    const pin = new THREE.Mesh(cylGeo, M(LIGHT)); pin.scale.set(.014, .004, .014); pin.position.set(x, .018, -.015); pin.rotation.x = Math.PI / 2; g.add(pin);
  }
  if (wi === 1) { // distinct scope caps and adjustment turrets
    cy(g, .043, .025, 0, .1, -.205, LIGHT);
    cy(g, .021, .045, .045, .1, -.06, DARK);
    cy(g, .021, .045, -.045, .1, -.06, DARK);
  } else if (wi === 0 || wi === 7 || wi === 8) { // compact optic for rifle family
    bx(g, .045, .025, .075, 0, .112, -.12, MID);
    bx(g, .028, .022, .038, 0, .135, -.12, wi === 8 ? 0x63e6d1 : 0x78caff);
  } else if (wi === 3 || wi === 5 || wi === 12) { // heat shield and side vent details
    for (let i = 0; i < 3; i++) bx(g, .012, .018, .055, .039, .025, -.18 - i * .07, DARK);
  }
  if (wi !== 6) {
    cy(g, .028, .035, 0, MY[wi], MUZZLE[wi] + .015, LIGHT); // reinforced muzzle collar
    bx(g, .016, .025, .045, -.052, -.01, .02, A); // fire selector accent
  }
  const mz = new THREE.Mesh(boxGeo, flashMat); mz.scale.set(.12, .12, .07); mz.position.set(0, MY[wi], MUZZLE[wi] - .04); mz.visible = false; g.add(mz);
  g.userData.muzzle = mz;
  if (opt.fp) { // first-person hands + sleeves
    bx(g, .055, .06, .09, 0, -.075, GRIP[wi], SKIN); bx(g, .075, .075, .4, .01, -.12, GRIP[wi] + .24, SLEEVE);
    bx(g, .055, .055, .09, -.015, -.045, FORE[wi], SKIN); bx(g, .075, .075, .4, -.05, -.1, FORE[wi] + .26, SLEEVE);
  }
  return g;
}
