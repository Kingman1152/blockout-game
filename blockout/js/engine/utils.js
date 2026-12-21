export const $ = s => document.querySelector(s);
export const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export const r2 = v => Math.round(v * 100) / 100;
export const dirOf = (yaw, p) => [-Math.sin(yaw) * Math.cos(p), Math.sin(p), -Math.cos(yaw) * Math.cos(p)];
