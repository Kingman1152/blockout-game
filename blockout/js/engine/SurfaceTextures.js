// Small generated, tileable material maps. No external texture downloads are needed.
import * as THREE from 'three';

export const GRAPHICS = {
  low:    { textureSize: 128, pixelRatio: 1.0, shadowSize: 0, anisotropy: 1, bump: 0.018 },
  medium: { textureSize: 256, pixelRatio: 1.3, shadowSize: 1024, anisotropy: 4, bump: 0.035 },
  high:   { textureSize: 512, pixelRatio: 1.75, shadowSize: 1536, anisotropy: 8, bump: 0.055 },
  ultra:  { textureSize: 768, pixelRatio: 2.0, shadowSize: 2048, anisotropy: 16, bump: 0.075 }
};
let finishTexture = null, finishBumpTexture = null, finishQuality = null;
const finishMaterials = new Set();

const seedFor = value => {
  let h = 2166136261;
  for (const c of value) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
function random(seed) {
  let s = seed | 0;
  return () => { s = Math.imul(s ^ (s >>> 15), 1 | s); s ^= s + Math.imul(s ^ (s >>> 7), 61 | s); return ((s ^ (s >>> 14)) >>> 0) / 4294967296; };
}

export function makeSurfaceTexture(kind, quality) {
  const spec = GRAPHICS[quality] || GRAPHICS.high;
  const size = spec.textureSize, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { alpha: false });
  const rnd = random(seedFor(kind + ':' + size));
  ctx.fillStyle = '#dedfdd'; ctx.fillRect(0, 0, size, size);

  const panel = (x, y, w, h, fill, edge = '#737a80') => {
    ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = edge; ctx.lineWidth = Math.max(1, size / 256); ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
  };
  if (kind === 'metal' || kind === 'tech' || kind === 'night') {
    const n = kind === 'metal' ? 4 : 6, step = size / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = 207 + Math.floor(rnd() * 34), pad = step * .08;
      panel(x * step + pad, y * step + pad, step - pad * 2, step - pad * 2, `rgb(${v},${v + 1},${v + 2})`, '#81898d');
      if ((x + y) % 2 === 0) {
        ctx.fillStyle = '#6e787e';
        for (const [sx, sy] of [[pad * 1.6, pad * 1.6], [step - pad * 1.6, step - pad * 1.6]]) ctx.fillRect(x * step + sx, y * step + sy, Math.max(1.5, size / 128), Math.max(1.5, size / 128));
      }
    }
    ctx.strokeStyle = kind === 'night' ? '#83898d' : '#d9dddc'; ctx.lineWidth = Math.max(1, size / 384);
    for (let i = 0; i < 5; i++) { const y = (i + .5) * size / 5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke(); }
  } else if (kind === 'stone' || kind === 'rock') {
    const cols = kind === 'stone' ? 4 : 7, step = size / cols;
    for (let y = -1; y < cols; y++) for (let x = -1; x < cols; x++) {
      const off = (y & 1) * step * .5, xx = x * step + off, yy = y * step;
      const v = kind === 'stone' ? 188 + Math.floor(rnd() * 40) : 176 + Math.floor(rnd() * 56);
      ctx.fillStyle = `rgb(${v},${v},${Math.max(0, v - (kind === 'rock' ? 4 : 0))})`;
      ctx.fillRect(xx + 1, yy + 1, step - 2, step - 2);
      if (kind === 'rock') {
        ctx.strokeStyle = `rgba(65,67,67,${.16 + rnd() * .22})`; ctx.lineWidth = Math.max(1, size / 384);
        ctx.beginPath(); ctx.moveTo(xx + rnd() * step, yy + rnd() * step); ctx.lineTo(xx + rnd() * step, yy + rnd() * step); ctx.stroke();
      }
    }
    ctx.strokeStyle = '#626768'; ctx.lineWidth = Math.max(1, size / 192);
    for (let i = 0; i <= cols; i++) { const y = i * step; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke(); }
  } else if (kind === 'ice') {
    ctx.fillStyle = '#e6eef0'; ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(94,111,119,.42)'; ctx.lineWidth = Math.max(1, size / 256);
    const step = size / 5;
    for (let i = 0; i <= 5; i++) {
      const x = i * step; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + step * .5, size); ctx.stroke();
      const y = i * step; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y + step * .5); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(250,255,255,.65)';
    for (let i = 0; i < 18; i++) { const x = rnd() * size, y = rnd() * size; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - .5) * size / 5, y + (rnd() - .5) * size / 5); ctx.stroke(); }
  } else {
    // Concrete and terrain use mineral flecks and soft, tileable hairline cracks.
    const count = size * size / 55;
    for (let i = 0; i < count; i++) {
      const x = rnd() * size, y = rnd() * size, v = 116 + Math.floor(rnd() * 112), r = .5 + rnd() * Math.max(1, size / 192);
      ctx.fillStyle = `rgba(${v},${v},${v},${.12 + rnd() * .2})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(68,70,66,.18)'; ctx.lineWidth = Math.max(1, size / 512);
    for (let i = 0; i < 18; i++) {
      let x = rnd() * size, y = rnd() * size; ctx.beginPath(); ctx.moveTo(x, y);
      for (let j = 0; j < 3; j++) { x += (rnd() - .5) * size / 5; y += (rnd() - .5) * size / 5; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = spec.anisotropy;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function useFinishTexture(material, quality) {
  finishMaterials.add(material);
  setFinishTextureQuality(quality || finishQuality || 'high');
  material.map = finishTexture;
  material.bumpMap = finishBumpTexture;
  material.bumpScale = GRAPHICS[finishQuality].bump * .65;
  material.needsUpdate = true;
  return material;
}

export function setFinishTextureQuality(quality) {
  if (!GRAPHICS[quality] || quality === finishQuality) return;
  const previous = finishTexture, previousBump = finishBumpTexture;
  finishQuality = quality;
  finishTexture = makeSurfaceTexture('metal', quality);
  finishBumpTexture = finishTexture.clone();
  finishBumpTexture.colorSpace = THREE.NoColorSpace;
  finishBumpTexture.needsUpdate = true;
  for (const material of finishMaterials) {
    material.map = finishTexture;
    material.bumpMap = finishBumpTexture;
    material.bumpScale = GRAPHICS[quality].bump * .65;
    material.needsUpdate = true;
  }
  if (previous) previous.dispose();
  if (previousBump) previousBump.dispose();
}

export function releaseFinishTexture(material) {
  finishMaterials.delete(material);
}
