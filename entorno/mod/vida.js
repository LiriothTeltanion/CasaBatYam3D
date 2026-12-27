import {portrait,digits} from './gestos-paseo.js';
// vida.js · quiet life far from the house: a few people on the promenade and the beach, two sitting, a cyclist, a dog and two sails.
// Bodies are lofted ellipses with jointed limbs; the stride is bent in the vertex shader, so nothing is recomputed on the CPU
// except one matrix per figure. With reduced motion time stands still and everybody stays in mid step.
import { azar, lin, Malla, SUELO, NIVEL_MAR, material, mezcla, limite } from './comun.js';
import { companion, materialFauna } from './fauna.js';
import { altura, orilla } from './terreno.js';
import { materialSolido } from './solido.js';

const TELA = [0.92, 0, 0, -1], TINTE = [0.92, 2, 0, -1], PIEL = [0.6, 0, 0.1, -1], PELO = [0.7, 0, 0.1, -1], ACERO = [0.35, 0, 1, -1], GOMA = [0.85, 0, 0, -1];
const gira = (x, y, p, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - (y - p) * s, p + x * s + (y - p) * c]; };

/** mesh that remembers, for every vertex, which joint moves it: (swing, pivot height, knee bend, knee height) and the resting bend */
class Figura extends Malla {
  constructor() { super(); this.j = []; this.b = []; this.pv = [0, 0, 0, 0]; this.ba = [0, 0]; this.fija = null; }
  v(x, y, z, nx, ny, nz, ...resto) { if (this.fija) { [x, y, z] = this.fija(x, y, z); const o = this.fija(0, 0, 0), q = this.fija(nx, ny, nz); [nx, ny, nz] = q.map((k, i) => k - o[i]); } this.j.push(...this.pv); this.b.push(...this.ba); return super.v(x, y, z, nx, ny, nz, ...resto); }
  parte(pv, ba = [0, 0]) { this.pv = pv; this.ba = ba; return this; }
  /** stack of ellipses: [x, y, z, half depth, half width] */
  torno(sec, n, col, m, tapa = true) {
    const f = sec.map(([x, y, z, a, b], i) => { const p = sec[Math.max(0, i - 1)], q = sec[Math.min(sec.length - 1, i + 1)], dy = q[1] - p[1] || 1e-3, pe = -((q[3] - p[3]) + (q[4] - p[4])) / 2 / dy; return Array.from({ length: n + 1 }, (_, j) => { const g = (j / n) * 6.28318, c = Math.cos(g), s = -Math.sin(g), u = c / Math.max(a, 1e-3), w = s / Math.max(b, 1e-3), l = Math.hypot(u, w), N = [u / l, limite(pe, -3, 3), w / l], L = Math.hypot(...N); return this.v(x + c * a, y, z + s * b, N[0] / L, N[1] / L, N[2] / L, col, 0, 0, mezcla(0.62, 1, limite(y / 1.1)), m); }); });
    const sube = sec.at(-1)[1] > sec[0][1]; for (let i = 0; i < sec.length - 1; i++) for (let j = 0; j < n; j++) { const k = [f[i][j], f[i][j + 1], f[i + 1][j + 1], f[i + 1][j]]; if (sube) this.q(...k); else this.q(k[3], k[2], k[1], k[0]); }
    if (tapa) for (const i of [0, sec.length - 1]) { const s = sec[i], arriba = (i > 0) === sube, c = this.v(s[0], s[1], s[2], 0, arriba ? 1 : -1, 0, col, 0, 0, 0.8, m); for (let j = 0; j < n; j++) if (arriba) this.t(f[i][j], f[i][j + 1], c); else this.t(f[i][j + 1], f[i][j], c); }
  }
  cierra(T) { const j = new Float32Array(this.j), b = new Float32Array(this.b), g = this.geometria(T); g.setAttribute('aPaso', new T.BufferAttribute(j, 4)); g.setAttribute('aBase', new T.BufferAttribute(b, 2)); return g; }
}

/** a person looking towards +x, 1.75 m tall. ropa: 'pantalon' | 'corto' | 'vestido'; postura: 'anda' | 'sienta' | 'pedalea' */
function persona({ piel, pelo, pierna = '#3b4654', zapato = '#e4e2dc', ropa = 'pantalon', largoPelo = 0, gorra = null, bolso = false, mochila = false, postura = 'anda', fino = true, swing = false, reading = false }) {
  const F = new Figura(), P = lin(piel), H = lin(pelo), J = lin(pierna), Z = lin(zapato), n = fino ? 16 : 9, k = fino ? 11 : 7, blanco = [1, 1, 1], anda = postura === 'anda', sienta = postura === 'sienta', bici = postura === 'pedalea', mujer = ropa === 'vestido' || largoPelo > 0, hw = mujer ? 0.93 : 1.03;
  const baja = sienta ? -0.38 : bici ? 0.08 : 0, inc = bici ? -0.42 : sienta ? 0.12 : -0.03; // the trunk leans about the hips
  const tronco = (x, y, z) => { const [a, b] = gira(x, y, 0.92, inc); return [a, b + baja, z]; }; F.fija = tronco;
  F.parte([0, 0, 0, 0]); F.torno([[0, 0.84, 0, 0.10, 0.145 * hw], [-0.01, 0.92, 0, 0.122, 0.172 * hw], [0, 1.0, 0, 0.112, 0.160 * hw], [0.005, 1.09, 0, 0.098, 0.138 * hw], [0.012, 1.20, 0, 0.112, 0.158 * hw], [mujer ? 0.028 : 0.012, 1.29, 0, 0.118, 0.172 * hw], [0, 1.385, 0, 0.098, 0.186 * hw], [-0.008, 1.435, 0, 0.075, 0.150 * hw], [-0.008, 1.465, 0, 0.056, 0.070]], n + 2, blanco, TINTE);
  F.torno([[-0.006, 1.44, 0, 0.052, 0.054], [0.006, 1.50, 0, 0.048, 0.049], [0.014, 1.545, 0, 0.052, 0.05]], k, P, PIEL, false);
  portrait(F,P,H,fino,mujer,gorra);
  if (largoPelo) F.torno([[-0.055, 1.54 - largoPelo, 0, 0.020, 0.050], [-0.060, 1.60 - largoPelo * 0.5, 0, 0.034, 0.072], [-0.036, 1.60, 0, 0.066, 0.084], [-0.018, 1.665, 0, 0.088, 0.084], [-0.008, 1.715, 0, 0.083, 0.072], [-0.004, 1.752, 0, 0.048, 0.042], [0, 1.764, 0, 0.012, 0.012]], n, H, PELO); else F.torno([[-0.046, 1.585, 0, 0.044, 0.066], [-0.022, 1.640, 0, 0.082, 0.079], [-0.008, 1.690, 0, 0.094, 0.079], [-0.002, 1.728, 0, 0.076, 0.064], [0, 1.756, 0, 0.034, 0.030]], n, H, PELO);
  if (gorra) { F.torno([[0.006, 1.682, 0, 0.102, 0.082], [0.004, 1.728, 0, 0.088, 0.074], [0, 1.768, 0, 0.040, 0.036]], n, lin(gorra), TELA); F.torno([[0.085, 1.684, 0, 0.085, 0.066], [0.085, 1.694, 0, 0.083, 0.064]], n, lin(gorra), TELA); }
  if (mochila) F.torno([[-0.17, 1.03, 0, 0.075, 0.12], [-0.175, 1.16, 0, 0.092, 0.135], [-0.17, 1.33, 0, 0.080, 0.125], [-0.15, 1.40, 0, 0.040, 0.09]], k, lin('#46525c'), TELA); if (bolso) F.torno([[0.02, 0.78, 0.235, 0.12, 0.038], [0.02, 0.90, 0.235, 0.135, 0.045], [0.02, 1.0, 0.235, 0.11, 0.030]], k, lin('#8a5f3f'), TELA);
  if(!swing)for (const s of [1, -1]) { // arms swing against the legs; sitting or riding they are set once
    const z = s * 0.212 * hw, codo = [0.0, 1.135], an = bici ? 1.05 : sienta ? 0.55 : 0, ca = bici ? 0.35 : sienta ? 0.95 : 0, po = anda ? [-s * 0.42, 1.40, -0.35, 1.135] : [0, 0, 0, 0], brazo = (x, y, q) => { [x, y] = gira(x, y, 1.40, an); return tronco(x, y, q); }, ante = (x, y, q) => { [x, y] = gira(x, y, codo[1], ca); [x, y] = gira(x, y, 1.40, an); return tronco(x, y, q); };
    F.fija = anda ? (x, y, q) => [x, y + baja, q] : brazo; F.parte([po[0], po[1], 0, 0], [0, 0]); F.torno([[0, 1.448, z * 0.72, 0.034, 0.037], [0, 1.433, z * 0.78, 0.054, 0.06], [0, 1.405, z * 0.91, 0.063, 0.063], [0, 1.32, z * 1.02, 0.050, 0.047], [0, 1.235, z * 1.05, 0.047, 0.044]], k, blanco, TINTE); F.torno([[0, 1.25, z * 1.05, 0.040, 0.037], [0, 1.135, z * 1.08, 0.034, 0.033]], k, P, PIEL, false);
    F.fija = anda ? (x, y, q) => [x, y + baja, q] : ante; F.parte(po, [0, anda ? 0.30 : 0]); F.torno([[0, 1.145, z * 1.08, 0.035, 0.034], [0.004, 1.05, z * 1.09, 0.034, 0.031], [0.006, 0.90, z * 1.10, 0.023, 0.021], [0.012, 0.85, z * 1.10, 0.030, 0.017], [0.018, 0.812, z * 1.10, 0.027, 0.015], [0.018, 0.793, z * 1.10, 0.022, 0.011]], k, P, PIEL);
    digits(F,z*1.10,s,P,fino,reading);
  }
  const A = sienta ? 1.50 : bici ? 1.02 : 0, B = sienta ? 1.46 : bici ? 1.18 : 0;
  for (const s of [1, -1]) { // legs
    const z = s * 0.088, y0 = (x, y, q) => [x, y + baja, q], cp = ropa === 'pantalon' ? J : P, mp = ropa === 'pantalon' ? TELA : PIEL, amp = anda ? s * 0.44 : bici ? s * 0.34 : 0, kn = anda ? 1 : bici ? -0.42 : 0, pv = [amp, 0.90 + baja, kn, 0.49 + baja]; F.fija = y0;
    F.parte([amp, 0.90 + baja, 0, 0], [A, 0]); F.torno([[0, 0.955, z * 0.92, 0.070, 0.070], [0, 0.88, z, 0.092, 0.088], [0.004, 0.74, z, 0.083, 0.079], [0.006, 0.60, z, 0.068, 0.065], [0.008, 0.49, z, 0.058, 0.055]], k, ropa === 'pantalon' ? J : ropa === 'corto' ? J : P, ropa === 'vestido' ? PIEL : TELA);
    F.parte(pv, [A, B]); F.torno([[0.008, 0.505, z, 0.057, 0.054], [-0.004, 0.40, z, 0.060, 0.056], [-0.008, 0.28, z, 0.053, 0.048], [0, 0.14, z, ropa === 'pantalon' ? 0.052 : 0.036, ropa === 'pantalon' ? 0.046 : 0.034], [0.002, 0.07, z, ropa === 'pantalon' ? 0.056 : 0.038, 0.040]], k, cp, mp);
    F.torno([[0.052, 0.0, z * 1.05, 0.130, 0.044], [0.052, 0.028, z * 1.05, 0.134, 0.047], [0.030, 0.062, z * 1.05, 0.100, 0.043], [0.004, 0.10, z * 1.05, 0.052, 0.038]], k, Z, GOMA);
  }
  if (ropa === 'vestido' && !sienta) { F.fija = (x, y, q) => [x, y + baja, q]; F.parte([0, 0, 0, 0]); F.torno([[0, 0.50, 0, 0.215, 0.235], [0, 0.66, 0, 0.180, 0.212], [0, 0.82, 0, 0.145, 0.190], [0, 0.97, 0, 0.122, 0.166]], n + 4, blanco, TINTE); }
  F.fija = null; return F;
}

/** medium dog looking towards +x */
function perro(T,lite=false) {
  return companion(Figura,false,lite);
}

/** town bicycle under the rider, wheels on y = 0 */
function bicicleta(F) {
  F.fija = null; F.parte([0, 0, 0, 0]); const c = lin('#2f6f73'), g = lin('#1b1d1e'), p = lin('#a7abad'), m = [0.35, 0, 0.6, -1], R = 0.335, aro = (x) => { const pts = [], pi = []; for (let i = 0; i <= 26; i++) { const a = (i / 26) * 6.28318; pts.push([x + Math.cos(a) * R, R + Math.sin(a) * R, 0]); pi.push([x + Math.cos(a) * (R - 0.028), R + Math.sin(a) * (R - 0.028), 0]); } F.tubo(pts, 0.019, 5, g, { m: GOMA }); F.tubo(pi, 0.010, 4, p, { m: ACERO }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28318; F.tubo([[x, R, (i % 2 ? 1 : -1) * 0.02], [x + Math.cos(a) * (R - 0.03), R + Math.sin(a) * (R - 0.03), 0]], 0.0022, 3, p, { m: ACERO }); } F.tubo([[x, R, -0.06], [x, R, 0.06]], 0.018, 6, p, { m: ACERO }); };
  aro(-0.52); aro(0.53); const pe = [-0.06, 0.29, 0], si = [-0.20, 0.80, 0], di = [0.36, 0.80, 0], T = (a, b, r = 0.016, col = c) => F.tubo([a, b], r, 6, col, { m }); T(pe, si); T(pe, di, 0.019); T([-0.185, 0.74, 0], [0.35, 0.83, 0]); T([0.33, 0.92, 0], [0.40, 0.64, 0], 0.019); for (const s of [1, -1]) { T(pe, [-0.52, R, s * 0.055], 0.009); T([-0.19, 0.76, 0], [-0.52, R, s * 0.055], 0.008); F.tubo([[0.40, 0.64, s * 0.035], [0.44, 0.50, s * 0.045], [0.53, R, s * 0.05]], 0.011, 5, c, { m }); F.tubo([[0.31, 1.03, 0], [0.33, 1.05, s * 0.10], [0.24, 1.05, s * 0.27]], 0.012, 5, p, { m: ACERO }); F.tubo([[0.28, 1.05, s * 0.21], [0.235, 1.05, s * 0.275]], 0.017, 5, g, { m: GOMA }); F.tubo([[pe[0], pe[1], s * 0.05], [pe[0] + s * 0.12, pe[1] - s * 0.12, s * 0.07]], 0.010, 5, p, { m: ACERO }); F.caja(pe[0] + s * 0.12, pe[1] - s * 0.12, s * 0.12, 0.09, 0.022, 0.08, g, { m: GOMA }); } T([0.33, 0.92, 0], [0.31, 1.03, 0], 0.013, p); T(si, [-0.225, 0.89, 0], 0.013, p); F.torno([[-0.25, 0.885, 0, 0.11, 0.07], [-0.235, 0.915, 0, 0.13, 0.075], [-0.235, 0.935, 0, 0.11, 0.06]], 8, g, GOMA); F.caja(0.50, 0.80, 0, 0.24, 0.17, 0.30, lin('#6e5136'), { m: [0.9, 0, 0, -1] });
}

/** cruising yacht, 11 m: lofted hull, cabin, mast and two bellied sails */
function velero(ocaso=false) {
  const M = new Malla(), cas = lin('#eceae3'), ve = lin('#f6f2e6'), az = lin('#28455e'), N = 12, n = 6, sec = [];
  for (let i = 0; i <= N; i++) { const t = i / N, x = mezcla(-5.2, 5.9, t), w = 1.62 * Math.sin(Math.PI * Math.min(1, 0.26 + 0.74 * t)) ** 0.75 * (t > 0.97 ? 0.35 : 1), c = 1.05 + 0.45 * t * t, q = 0.52 * Math.sin(Math.PI * limite(0.12 + 0.86 * t)); sec.push(Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * Math.PI / 2; return [x - (t > 0.9 ? 0 : 0) + 0.25 * t * Math.sin(a), mezcla(-q, c, Math.sin(a) ** 1.3), w * (1 - (1 - Math.sin(a)) ** 1.7)]; })); }
  for (const s of [1, -1]) { for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) { const q = [sec[i][j], sec[i + 1][j], sec[i + 1][j + 1], sec[i][j + 1]].map(([x, y, z]) => [x, y, z * s]); if (s < 0) q.reverse(); M.cara(...q, j === n - 1 ? az : cas, { m: [0.35, 0, 0.5, -1] }); } for (let i = 0; i < N; i++) { const a = sec[i][n], b = sec[i + 1][n], q = [[a[0], a[1], 0], [a[0], a[1], a[2] * s], [b[0], b[1], b[2] * s], [b[0], b[1], 0]]; if (s < 0) q.reverse(); M.cara(...q, lin('#c9b48e'), { m: [0.8, 0, 0, -1] }); } for (let j = 0; j < n; j++) { const a = sec[0][j], b = sec[0][j + 1], q = [[a[0], a[1], 0], [a[0], a[1], a[2] * s], [b[0], b[1], b[2] * s], [b[0], b[1], 0]]; if (s > 0) q.reverse(); M.cara(...q, cas, { m: [0.4, 0, 0.4, -1] }); } }
  M.caja(0.4, 1.45, 0, 4.2, 0.55, 1.7, cas, { m: [0.4, 0, 0.4, -1], caras: 'xXzZY' }); M.caja(0.4, 1.47, 0, 3.4, 0.2, 1.73, lin('#1d2a33'), { m: [0.1, 0, 0.6, -1], caras: 'zZ' }); M.tubo([[1.1, 1.2, 0], [1.05, 14.2, 0]], [0.085, 0.05], 7, lin('#c9cbc9'), { m: ACERO }); M.tubo([[1.0, 2.5, 0], [-4.1, 2.35, 0.75]], 0.06, 6, lin('#c9cbc9'), { m: ACERO }); for (const p of [[5.8, 1.5, 0], [-5.0, 1.3, 0], [0.9, 1.2, 1.4], [0.9, 1.2, -1.4]]) M.tubo([p, [1.05, 14.0, 0]], 0.014, 3, lin('#9a9d9d'), { m: ACERO });
  // Bow pulpit and stern rail, a dark dodger, cleats, fenders and a
  // working navigation light. Shared by all moored and offshore sloops.
  for (const side of [-1,1]) {
    const rail=[];
    for(const j of [0,2,4,7,9,11,12]){
      const [x,y,z]=sec[j][n], point=[x,y+.53,side*z];
      rail.push(point);
      M.tubo([[x,y,side*z],point],.025,4,lin('#d7dcd8'));
    }
    M.tubo(rail,.017,4,lin('#cacfcf'));
    M.tubo([[-1.7,1.62,side*1.59],[-1.7,1.19,side*1.65],[-1.7,.81,side*1.65],[-1.7,.59,side*1.65]],[.023,.15,.15,.025],7,lin('#e6e0ce'));
  }
  M.caja(-2.55,1.83,0,2.24,.16,2.2,lin(ocaso?'#136373':'#32526d'));
  for(const x of [-3.5,-1.64])for(const z of [-1,1])M.tubo([[x,1.08,z],[x,1.86,z]],.03,4,cas);
  M.caja(1.05,14.25,0,.13,.19,.13,cas,{m:[.32,1.45,0,-1]});
  const vela = (A, B, C, barriga, sep) => { const U = 6, V = 10, P = (i, j) => { const v = j / V, u = i / U, a = A.map((x, k) => mezcla(x, C[k], v)), b = B.map((x, k) => mezcla(x, C[k], v)), p = a.map((x, k) => mezcla(x, b[k], u)), ba = barriga * Math.sin(Math.PI * u ** 0.8) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.12)); return [p[0], p[1], p[2] + ba + sep]; }; for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], c = ocaso && (j===1||j===2||j===7) ? lin(j===1?'#1f7285':'#dc592f') : j % 3 === 2 ? ve.map((x) => x * 0.95) : ve; M.cara(...q, c, { m: [0.85, 0, 0, -1], ao: [1, 1, 1, 1] }); M.cara(...[...q].reverse(), c, { m: [0.85, 0, 0, -1], ao: [1, 1, 1, 1] }); } };
  vela([1.0, 2.6, 0], [-4.0, 2.45, 0.72], [1.05, 13.7, 0], 0.75, 0); vela([5.5, 1.7, 0], [0.2, 2.0, 0.95], [1.25, 12.6, 0.05], 0.7, 0.05); return M;
}

export { persona, perro, velero, Figura };
export function materialPersona(T,U){
  return materialSolido(T, U, { instancias: true, corte: false, nombre: 'personas', declV: 'attribute vec4 aPaso, aAnda; attribute vec2 aBase;', mover: /* glsl */`
  float f = uTiempo * aAnda.x + aAnda.y, sg = sign( aPaso.x ), kb = aBase.y + ( aPaso.z > 0. ? ( .08 + .95 * max( sg * cos( f ), 0. ) * aAnda.z ) * aPaso.z : aPaso.z * sg * sin( f + .9 ) * aAnda.z ), an = aBase.x + aPaso.x * sin( f ) * aAnda.z; vec3 q = position;
  n=normal;
  float t = uTiempo+aAnda.y;
  if(aMat.w < -1.5) q.y = mix(aBase.y,q.y,smoothstep(.012,.11,abs(mod(t,4.07)-.29)));
  if(aMat.y > 1.5) vC.rgb *= .98+.044*sin(position.y*110.+position.z*9.)+.019*cos(position.z*170.);
  if(aAnda.w>.5&&aPaso.y>1.2) kb+=.16+max(0.,aAnda.x-6.)*.16;
  
  if ( aPaso.w > 0. ) { vec2 d = vec2( q.x, q.y - aPaso.w ); float g = aPaso.y > 1.2 ? kb : - kb, c = cos( g ), s = sin( g ); q.xy = vec2( d.x * c - d.y * s, aPaso.w + d.x * s + d.y * c ); n.xy=mat2(c,s,-s,c)*n.xy; }
  if ( aPaso.y > 0. ) { vec2 d = vec2( q.x, q.y - aPaso.y ); float c = cos( an ), s = sin( an ); q.xy = vec2( d.x * c - d.y * s, aPaso.y + d.x * s + d.y * c );n.xy=mat2(c,s,-s,c)*n.xy; }
  if(aAnda.w>.5){
    float upper=smoothstep(.94,1.44,q.y);
    float turn=(.09*sin(f)*aAnda.z+.19*sin(t*.86)*smoothstep(1.48,1.54,q.y))*upper;
    mat2 r=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
    q.xz=r*q.xz;n.xz=r*n.xz;
    q.y+=.006*sin(t*2.16)*upper;
  }
  n=normalize(mat3(M)*n);
  q.y += aAnda.z * aAnda.w * ( .022 * cos( f * 2. ) - .030 ); W = ( M * vec4( q, 1. ) ).xyz; if ( aAnda.z > .5 ) { vec3 oc = ( M * vec4( 0., 0., 0., 1. ) ).xyz; vec2 dc = oc.xz - cameraPosition.xz; W.z += ( dc.y < 0. ? -1. : 1. ) * max( 1.15 - abs( dc.y ), 0. ) * ( 1. - smoothstep( 1.4, 5.5, abs( dc.x ) ) ) * step( abs( cameraPosition.y - oc.y ), 3.2 ); }` });
}
export function crearVida({ T, U, calidad, grupo, ultra, poner, tirar, solido, bancos = [] }) {
  const r = azar(909), O = new T.Object3D(), fino = ultra || calidad === 'alta', CAM = ['#e9e6dd', '#3f5f7d', '#b4553f', '#c9b27c', '#54705a', '#d6d9da', '#7c8fa3', '#2e3a46', '#d98f6b', '#9aa77e'];
  const mat=materialPersona(T,U), dogMat=materialFauna(T,U); tirar.push(mat,dogMat);
  const todos = [], mallas = [];
  const grupoDe = (g, l, nombre) => { if (!l.length) return; const m = new T.InstancedMesh(g, nombre === 'perro' ? dogMat : mat, l.length), t = new Float32Array(l.length * 3), a = new Float32Array(l.length * 4); l.forEach((o, i) => { t.set(lin(o.c ?? CAM[Math.floor(r() * CAM.length)]), i * 3); a.set([o.w ?? 5.6, r() * 6.28, o.quieto ? 0 : 1, o.bici ? 0 : 1], i * 4); o.m = m; o.i = i; todos.push(o); }); g.setAttribute('aTinte', new T.InstancedBufferAttribute(t, 3)); g.setAttribute('aAnda', new T.InstancedBufferAttribute(a, 4)); m.name = nombre; m.frustumCulled = false; m.receiveShadow = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); poner(m); mallas.push(m); };
  // who walks where: centre, half length of the stroll, speed; y and z may follow the shore
  const paseo = (x, L, z, v = 1.22, o = {}) => ({ x, L, z: () => z, y: () => SUELO, v, s: r.entre(0.95, 1.04), ...o }), playa = (x, L, d, v, o = {}) => ({ x, L, z: (q) => orilla(q) + d, y: (q, z) => altura(q, z) - 0.015, v, s: r.entre(0.95, 1.04), ...o });
  const p = (o) => persona({ ...o, fino }).cierra(T);
  grupoDe(p({ piel: '#b9805a', pelo: '#2a211c', pierna: '#34404c', ropa: 'pantalon' }), [paseo(-38, 22, -26.1, 1.2), paseo(44, 26, -28.2, 1.28, { c: '#e9e6dd' }), paseo(74, 30, 10.7, 1.2)], 'personas-a');
  grupoDe(p({ piel: '#d3a17c', pelo: '#4a3122', zapato: '#b98d63', ropa: 'vestido', largoPelo: 0.14, bolso: true }), [paseo(-38, 22, -25.45, 1.2, { c: '#b4553f', junto: 1 }), paseo(-84, 28, -27.4, 1.15, { c: '#d8c48e' }), paseo(-72, 24, 21.1, 1.2, { c: '#54705a' })], 'personas-b');
  grupoDe(p({ piel: '#a06c48', pelo: '#1d1815', pierna: '#23272b', ropa: 'corto', zapato: '#d7503a', gorra: '#e8e6df' }), [paseo(8, 92, -24.6, 2.5, { c: '#7fa3b5', w: 8.6 }), playa(-30, 34, 3.4, 1.1, { c: '#e9e6dd' })], 'personas-c');
  grupoDe(p({ piel: '#d9ab88', pelo: '#b9b6ae', pierna: '#8c8371', ropa: 'pantalon', mochila: true }), [paseo(21, 20, -29.0, 0.95, { c: '#7c8fa3', w: 4.7, perro: true }), paseo(-2, 14, 40.6, 1.0, { c: '#9aa77e' })].map((o, i) => (i ? { ...o, z: (x) => 46 + 7 * Math.sin(x * 0.085), y: (x, z) => altura(x, z) } : o)), 'personas-d');
  grupoDe(p({ piel: '#c08a64', pelo: '#33241b', zapato: '#c08a64', ropa: 'vestido', largoPelo: 0.2 }), [playa(26, 30, 4.4, 1.05, { c: '#e0d6bf' }), playa(-96, 26, 3.2, 1.0, { c: '#7c8fa3' })], 'personas-e');
  // on the benches, facing the sea
  const libres = bancos.filter((b) => Math.abs(b.x) > 11 && Math.abs(b.x) < 62 && b.z < -20).sort((a, b) => Math.abs(a.x + 24) - Math.abs(b.x + 24)), sentar = (b, d, o) => ({ fijo: [b.x + d, SUELO, b.z + 0.03], ry: Math.PI / 2 + r.entre(-0.1, 0.1), quieto: true, s: 1, ...o });
  if (libres.length > 2) { grupoDe(p({ piel: '#c9966f', pelo: '#3a2c22', pierna: '#4c5661', ropa: 'pantalon', postura: 'sienta' }), [sentar(libres[0], -0.32, { c: '#54705a' }), sentar(libres[2], 0.2, { c: '#c9b27c' })], 'personas-sentadas'); grupoDe(p({ piel: '#d8aa85', pelo: '#6a4a30', pierna: '#d9d4c8', ropa: 'pantalon', largoPelo: 0.16, postura: 'sienta' }), [sentar(libres[0], 0.30, { c: '#d98f6b' })], 'personas-sentadas-b'); }
  { const F = persona({ piel: '#b27c56', pelo: '#241c18', pierna: '#2b3036', ropa: 'corto', gorra: '#d9d7cf', postura: 'pedalea', fino }); for (let i = 0; i < F.p.length; i += 3) F.p[i] -= 0.22; bicicleta(F); grupoDe(F.cierra(T), [paseo(-10, 120, -20.15, 4.4, { c: '#b4553f', bici: true, w: 5.2 }), paseo(60, 150, -21.2, 3.9, { c: '#e9e6dd', bici: true, w: 4.8 })], 'ciclistas'); }
  grupoDe(perro(T,!fino).cierra(T), todos.filter((o) => o.perro).map((o) => ({ ...o, perro: false, sigue: o, w: 8.4, c: '#ffffff' })), 'perro');

  // their shadows: a soft shape stretched away from the sun, only where the sun reaches the ground
  const gs = new T.PlaneGeometry(1, 1); gs.rotateX(-Math.PI / 2); const ms = material(T, U, { nombre: 'personas-sombra', luces: false, sombra: true, sinBruma: true, decl: 'varying vec2 vQ;', declV: 'attribute vec2 aTam; uniform vec3 uSolDir;', antes: '', mover: 'vec3 o = ( M * vec4( 0., 0., 0., 1. ) ).xyz; vec2 so = - normalize( uSolDir.xz + 1e-4 ); float la = min( aTam.y / max( uSolDir.y / max( length( uSolDir.xz ), .05 ), .16 ), 9. ), u = position.x + .5; vQ = vec2( u, position.z * 2. ); W = o + vec3( so.x, 0., so.y ) * ( u * ( la + .45 ) - .22 ) + vec3( - so.y, 0., so.x ) * position.z * aTam.x; W.y = o.y + .014;', cuerpo: 'float an = mix( .55, 1., smoothstep( .0, .45, vQ.x ) ) * mix( 1., .42, smoothstep( .80, .86, vQ.x ) ), d = abs( vQ.y ) / an, bo = mix( .25, .6, vQ.x ); alfa = ( 1. - smoothstep( 1. - bo, 1., d ) ) * smoothstep( 0., .06, vQ.x ) * ( 1. - smoothstep( .93, 1., vQ.x ) ) * .60 * clamp( dot( uSolCol, vec3( .33 ) ) * .5, 0., 1. ) * smoothstep( .02, .12, uSolDir.y ) * sombraLejana( vP, vec3( 0., 1., 0. ) ); col = ambiente( vec3( 0., 1., 0. ) ) * .02;', extra: { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 } }); tirar.push(ms);
  const so = new T.InstancedMesh(gs, ms, todos.length), tam = new Float32Array(todos.length * 2); todos.forEach((o, i) => tam.set(o.sigue ? [0.34, 0.65] : o.bici ? [0.5, 1.75] : o.quieto ? [0.6, 1.25] : [0.52, 1.72], i * 2)); gs.setAttribute('aTam', new T.InstancedBufferAttribute(tam, 2)); so.name = 'personas-sombra'; so.frustumCulled = false; so.renderOrder = -10; /* right after the ground and before the sea, whose sheet goes over it */ so.instanceMatrix.setUsage(T.DynamicDrawUsage); poner(so);

  const barcos = ultra || fino ? [{ x: -190, z: -395, L: 260, v: 1.2, s: 1.0, m: null }, { x: -560, z: -860, L: 420, v: 1.0, s: 1.15, m: null }] : []; if (barcos.length) { const g = velero().geometria(T); for (const b of barcos) { b.m = new T.Mesh(g, solido); b.m.name = 'velero-fino'; b.m.frustumCulled = false; poner(b.m); } }

  const andar = (o, t) => { const P = 2 * o.L, u = (((t * o.v + (o.f ??= r() * 4 * o.L)) % (2 * P)) + 2 * P) % (2 * P), ida = u < P, d = ida ? u : 2 * P - u, gi = limite((ida ? d : P - d) / (o.v * 0.9)), x = o.x - o.L + d, a1 = ida ? 0 : Math.PI, a0 = ida ? -Math.PI : 0; return [x, mezcla(a0, a1, gi * gi * (3 - 2 * gi))]; };
  // One closer, rigged sailing boat beyond the breakwater, in all quality
  // tiers. Its short mooring sweep is continuous even at the end of a cycle.
  const coastal=new T.Mesh(velero(true).geometria(T),solido);
  coastal.name='Sunset sailing boat';poner(coastal);coastal.frustumCulled=false;
  const mover = (t) => {
    coastal.position.set(-182+4.6*Math.sin(.053*t),NIVEL_MAR+.17*Math.sin(.91*t),-206+1.23*Math.cos(.044*t));
    coastal.rotation.set(.081+.041*Math.sin(.86*t),-.54+.083*Math.sin(.151*t),.032*Math.sin(t*.76));
    coastal.scale.setScalar(1.93);
    todos.forEach((o, i) => { if (o.fijo) { O.position.set(...o.fijo); O.rotation.set(0, o.ry, 0); } else { const b = o.sigue ?? (o.junto ? todos[0] : o); let [x, ry] = andar(b, t), z; if (o.sigue) { x += Math.cos(ry) * 1.1; z = b.z(x) + 0.55; } else { if (o.junto) x += 0.12; z = o.z(x); } const pe = o.sigue || o.bici ? 0 : Math.atan2(o.z(x + 0.5) - o.z(x - 0.5), 1) * Math.sign(Math.cos(ry) || 1); O.position.set(x, o.y(x, z) - (o.bici ? 0.115 * 0 : 0), z); O.rotation.set(0, ry - pe, 0); } O.scale.setScalar(o.s ?? 1); O.updateMatrix(); o.m.setMatrixAt(o.i, O.matrix); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); so.setMatrixAt(i, O.matrix); });
    for (const m of mallas) m.instanceMatrix.needsUpdate = true; so.instanceMatrix.needsUpdate = true;
    for (const b of barcos) { // Closed sailing arc avoids teleporting across the horizon at wrap.
    const phase=t*b.v*2/b.L, u=b.L*(.5+.5*Math.sin(phase));
    b.m.position.set(b.x + u, NIVEL_MAR + 0.10 * Math.sin(t * 0.8 + b.x), b.z+15*(1-Math.cos(phase))); b.m.rotation.set(0.13 + 0.025 * Math.sin(t * 0.7 + b.z), .30-Math.atan2(30*Math.sin(phase),b.L*Math.cos(phase)), 0.018 * Math.sin(t * 0.9)); b.m.scale.setScalar(b.s); }
  };
  mover(0); void grupo;
  return { aplicar(q, c) { const dia = limite((c.el + 0.12) / 0.1), n = dia > 0.5; for (const o of todos) void o; for (const m of mallas) m.visible = n || /ciclistas|-a$|-b$|sentadas/.test(m.name); for (const b of barcos) b.m.visible = c.el > -0.10 && q.viento<42 && !(q.lluvia>.44); coastal.visible=c.el>-.10 && q.viento<43; so.visible = c.el > 0.02; void q; }, actualizar: mover };
}
