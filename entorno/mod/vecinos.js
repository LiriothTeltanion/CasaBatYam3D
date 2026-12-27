// vecinos.js · Ultra only: the buildings near the house, with real openings instead of painted ones. Four block models, a tower
// and two different houses next door. Balconies, awnings, shutters, air conditioners, washing lines, cables and salt stains.
// Own design in the manner of the Bat Yam seafront; no real building is copied.
import { lin, giro, SUELO, mezcla, limite, VECINAS } from './comun.js';
import { altura } from './terreno.js';

const YESO = [0.9, 0, 0, 10], HORM = [0.9, 0, 0, 11], PIEDRA = [0.9, 0, 0, 17], TELA = [0.95, 0, 0, -1], ALU = [0.42, 0, 0.35, -1], ACERO = [0.35, 0, 1, -1], VIDRIO = [0.07, 0, 0.6, -1], MAD = [0.7, 0, 0, 7], PINT = [0.6, 0, 0.1, -1], CUBIERTA = [0.95, 0, 0, 14], LOSA = [0.85, 0, 0, 19], ALBARDILLA = [0.8, 0, 0, 17];
const TR = (m) => [m, 0, 0, 16], CELDA = { aire: [0.004, 0.496, 0.496, 0.004], persiana: [0.504, 0.496, 0.996, 0.004] }; // quarters of the bits-and-pieces layer
const oscuro = (c, k) => c.map((v) => v * k), BLANCO = lin('#dedcd5'), ANTRACITA = lin('#3d4145'), BRONCE = lin('#5a4a3c'), GRIS = lin('#8f9496'), ROPA = ['#c9d4dc', '#e8e4da', '#8fa6b5', '#b4534a', '#e6e3da', '#46627d', '#d9b45a', '#6f7f6a', '#e7c9c4', '#2f3b4a'];

/** tools bound to one wall: u runs along it, y is the real height, d comes out of it */
import { baranda } from './balcones.js';
function marco(F, S, r, { cx, cz, nx, nz, len, y0, y1, c, sem, va = 3.4, pl = 3.05, gr = 0.17, perf = BLANCO, macetas = null, cerca = true, sucio = 1 }) {
  const tx = nz, tz = -nx, gi = Math.atan2(nx, nz), L = len / 2, M = [20, va, pl, sem], P = (u, y, d = 0) => [cx + tx * u + nx * d, y, cz + tz * u + nz * d], N = [nx, 0, nz];
  const caja = (u, y, d, w, h, f, col, m = YESO, caras = 'xXyYzZ', ao = null) => { const [X, , Z] = P(u, 0, d); S.caja(X, y, Z, w, h, f, col, { giro: gi, m, caras, ao }); };
  const cuad = (a, b, e, f, col, m = YESO, uv = null, ao = null) => S.cara(a, b, e, f, col, { m, uv, ao });
  const doble = (a, b, e, f, col, m = TELA) => { cuad(a, b, e, f, col, m, null, [1, 1, 1, 1]); cuad(b, a, f, e, oscuro(col, 0.8), m, null, [0.7, 0.7, 0.7, 0.7]); };
  const celda = (u, y, d, w, h, cual, col, m = 0.6) => { const [a, b, e, f] = CELDA[cual]; cuad(P(u - w / 2, y, d), P(u + w / 2, y, d), P(u + w / 2, y + h, d), P(u - w / 2, y + h, d), col, TR(m), [[a, b], [e, b], [e, f], [a, f]]); };
  const pano = (u0, u1, v0, v1, cA = c, cB = cA, a0 = 1, a1 = 1) => { if (u1 - u0 < 0.004 || v1 - v0 < 0.004) return; const k = [[u0, v0, cA, a0], [u1, v0, cA, a0], [u1, v1, cB, a1], [u0, v1, cB, a1]].map(([u, v, q, a]) => F.v(...P(u, v), ...N, q, u + L, v - y0, a, M)); F.q(...k); };
  const cristal = (u, y, d, w, h, ao) => { const k = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]], m = [21, w, h, sem + r() * 60]; F.q(...k.map(([s, v]) => F.v(...P(u + s * w, y + v * h, d), ...N, [0.5, 0.5, 0.5], (s + 0.5) * w, v * h, ao, m))); };
  const K = { P, caja, cuad, doble, celda, pano, gi, N, L };

  /** window or door: reveal, frame, glass, sliding leaf, shutter and sill */
  K.vano = ({ u, w, y, h, t = 'v', hojas = 2, pers = 0, cajon = false, alf = t === 'v', reja = false, contra = null, perfil = perf, prof = gr }) => {
    const a = u - w / 2, b = u + w / 2, t1 = y + h, jam = oscuro(c, 0.96), Z = -prof;
    for (const [A, B, o] of [[[a, y], [a, t1], 0.62], [[b, t1], [b, y], 0.62], [[a, t1], [b, t1], 0.45], [[b, y], [a, y], 0.8]]) cuad(P(A[0], A[1], 0), P(A[0], A[1], Z), P(B[0], B[1], Z), P(B[0], B[1], 0), jam, YESO, null, [1, o, o, 1]);
    cristal(u, y, Z, w, h, 0.75);
    const g = 0.055, d = Z + 0.035, fz = cerca ? (s) => s : () => 'Z'; // far away only the front faces count
    caja(a + g / 2, y + h / 2, d, g, h, 0.07, perfil, ALU, fz('ZX'), 0.8); caja(b - g / 2, y + h / 2, d, g, h, 0.07, perfil, ALU, fz('Zx'), 0.8); caja(u, y + g / 2, d, w, g, 0.07, perfil, ALU, fz('ZY'), 0.9); caja(u, t1 - g / 2, d, w, g, 0.07, perfil, ALU, fz('Zy'), 0.6);
    for (let i = 1; i < hojas; i++) caja(a + (w * i) / hojas, y + h / 2, d + (i % 2 ? 0.012 : 0), g * 0.95, h, 0.06, perfil, ALU, fz('ZxX'), 0.85);
    if (cajon) caja(u, t1 - 0.11, -0.05, w, 0.22, 0.1, perfil, ALU, 'Zy', 0.8);
    if (pers > 0.02) { const alto = (h - (cajon ? 0.2 : 0)) * pers; celda(u, t1 - (cajon ? 0.2 : 0) - alto, Z + 0.085, w - 0.04, alto, 'persiana', r() < 0.6 ? [1, 1, 0.98] : oscuro(perfil, 1.2)); }
    if (alf) caja(u, y - 0.03, 0.02, w + 0.16, 0.06, 0.16, oscuro(BLANCO, 0.95), ALBARDILLA, cerca ? 'ZYyxX' : 'ZY');
    if (reja) { for (const v of [0.04, h * 0.5, h - 0.04]) caja(u, y + v, 0.05, w + 0.06, 0.022, 0.022, oscuro(BLANCO, 0.9), PINT, 'ZyY'); for (let q = a + 0.06; q < b; q += 0.125) caja(q, y + h / 2, 0.05, 0.018, h + 0.05, 0.018, oscuro(BLANCO, 0.9), PINT, 'ZxX'); }
    if (contra) for (const s of [-1, 1]) { const q = u + s * (w / 2 + w / 4 + 0.02); caja(q, y + h / 2, 0.03, w / 2, h, 0.045, contra, PINT, 'xXyY'); celda(q - 0, y, 0.055, w / 2, h, 'persiana', oscuro(contra, 1.5), 0.7); }
  };

  /** outdoor unit on brackets, with its pipe */
  K.aire = (u, y, { w = 0.82, h = 0.58, tubo = 0.9 } = {}) => {
    celda(u, y, 0.36, w, h, 'aire', [1, 1, 1]); caja(u, y + h / 2, 0.2, w, h, 0.318, lin('#d5d4cc'), PINT, 'xXyY', 0.9);
    for (const s of [-1, 1]) caja(u + s * w * 0.34, y - 0.02, 0.2, 0.035, 0.035, 0.4, GRIS, ACERO, 'ZyxX'); caja(u + w / 2 + 0.07, y + 0.15 + tubo / 2, 0.03, 0.075, tubo, 0.05, oscuro(BLANCO, 0.92), PINT, 'ZxX');
  };
  /** washing line on two arms, with clothes */
  K.ropa = (u, y, w, n = 4) => {
    for (const s of [-1, 1]) caja(u + (s * w) / 2, y, 0.28, 0.025, 0.03, 0.56, GRIS, ACERO, 'xXyZ'); for (const d of [0.16, 0.34, 0.52]) caja(u, y + 0.015, d, w, 0.008, 0.008, oscuro(BLANCO, 0.9), TELA, 'ZY');
    let q = u - w / 2 + 0.1; for (let i = 0; i < n && q < u + w / 2 - 0.2; i++) { const a = r.entre(0.22, 0.6), h = r.entre(0.35, 0.85), d = r.de([0.16, 0.34, 0.52]), co = lin(r.de(ROPA)), e = r.entre(-0.03, 0.05); doble(P(q, y - h, d + e), P(q + a, y - h * r.entre(0.94, 1.03), d + e * 0.5), P(q + a, y, d), P(q, y, d), co); q += a + r.entre(0.03, 0.16); }
  };
  /** striped awning: folds down from the wall, with its valance */
  K.toldo = (u, y, w, sale, cae, c1, c2) => {
    const n = Math.max(4, Math.round(w / 0.28)), m = sale * 0.55, ym = y - cae * 0.42;
    for (let i = 0; i < n; i++) { const a = u - w / 2 + (w * i) / n, b = a + w / n, co = i % 2 ? c1 : c2, f = y - cae - (i % 2 ? 0.19 : 0.23); doble(P(a, ym, m), P(b, ym, m), P(b, y, 0.06), P(a, y, 0.06), co); doble(P(a, y - cae, sale), P(b, y - cae, sale), P(b, ym, m), P(a, ym, m), co); doble(P(a, f, sale + 0.01), P(b, f, sale + 0.01), P(b, y - cae, sale), P(a, y - cae, sale), co); }
    for (const s of [-1, 1]) S.tubo([P(u + (s * (w - 0.1)) / 2, y - cae - 0.35, 0.05), P(u + (s * (w - 0.1)) / 2, y - cae, sale)], 0.014, 4, GRIS, { m: ACERO }); caja(u, y + 0.03, 0.06, w, 0.11, 0.12, BLANCO, ALU, 'ZyYxX');
  };
  K.maceta = (u, y, d, s = 1) => { const R = 0.15 * s, A = P(u, y, d); S.tubo([[A[0], y, A[2]], [A[0], y + 0.27 * s, A[2]], [A[0], y + 0.28 * s, A[2]]], [R * 0.72, R, R * 0.9], 8, lin(r.de(['#a8623f', '#c9c4b8', '#4d565c', '#8d5a3e'])), { m: [0.85, 0, 0, -1] }); macetas?.push({ l: [A[0], A[2]], y: y + 0.24 * s, s: s * r.entre(0.9, 1.35) }); };

  /** one balcony: slab, railing of its type and whatever people leave on it */
  K.balcon = ({ u, w, y, fondo = 1.4, tipo = 'obra', toldo = null, techo = pl, vida = 1 }) => {
    const f = fondo, bl = oscuro(c, 1.03).map((v) => Math.min(v, 0.82)), h = 1.02, cap = oscuro(BLANCO, 0.95);
    caja(u, y - 0.09, f / 2, w, 0.2, f, bl, YESO, 'xXyYZ', 0.92); caja(u, y + 0.018, f / 2, w - 0.12, 0.02, f - 0.08, lin('#b7ab98'), LOSA, 'Y', 0.75);
    if (tipo === 'obra') {
      caja(u, y + h / 2, f - 0.06, w, h, 0.12, bl, YESO, 'zZxX'); for (const s of [-1, 1]) caja(u + s * (w / 2 - 0.06), y + h / 2, f / 2 - 0.06, 0.12, h, f - 0.12, bl, YESO, 'xX');
      caja(u, y + h + 0.02, f - 0.06, w + 0.04, 0.045, 0.18, cap, ALBARDILLA, 'zZyYxX'); for (const s of [-1, 1]) caja(u + s * (w / 2 - 0.06), y + h + 0.02, f / 2 - 0.08, 0.17, 0.045, f - 0.16, cap, ALBARDILLA, 'xXyY');
    }
    if (tipo === 'barrotes') {
      const co = r() < 0.6 ? oscuro(BLANCO, 0.92) : ANTRACITA, p = cerca ? 0.125 : 0.19, k = cerca ? 'ZzxX' : 'Zz'; caja(u, y + h, f - 0.05, w, 0.045, 0.05, co, PINT, 'zZyYxX'); caja(u, y + 0.1, f - 0.05, w, 0.03, 0.03, co, PINT, 'zZyY');
      for (let q = u - w / 2 + 0.06; q < u + w / 2; q += p) caja(q, y + h / 2 + 0.05, f - 0.05, 0.018, h - 0.1, 0.018, co, PINT, k);
      for (const s of [-1, 1]) { caja(u + s * (w / 2 - 0.02), y + h, f / 2, 0.05, 0.045, f - 0.05, co, PINT, 'xXyY'); for (let q = 0.1; q < f - 0.08; q += p) caja(u + s * (w / 2 - 0.02), y + h / 2 + 0.05, q, 0.018, h - 0.1, 0.018, co, PINT, cerca ? 'xXzZ' : 'xX'); }
    }
    if (tipo === 'cristal') {
      const co = lin('#6f868b'); caja(u, y + 0.03, f - 0.04, w, 0.14, 0.09, GRIS, ALU, 'zZyYxX'); caja(u, y + 0.56, f - 0.04, w - 0.02, 0.94, 0.02, co, VIDRIO, 'zZ'); for (const s of [-1, 1]) caja(u + s * (w / 2 - 0.03), y + 0.56, f / 2 - 0.03, 0.02, 0.94, f - 0.1, co, VIDRIO, 'xX');
      caja(u, y + 1.05, f - 0.04, w, 0.035, 0.055, GRIS, ACERO, 'zZyY'); for (const s of [-1, 1]) caja(u + s * (w / 2 - 0.03), y + 1.05, f / 2 - 0.03, 0.055, 0.035, f - 0.06, GRIS, ACERO, 'xXyY'); const np = Math.max(2, Math.round(w / 1.1)); for (let i = 1; i < np; i++) caja(u - w / 2 + (w * i) / np, y + 0.55, f - 0.027, 0.03, 0.98, 0.02, GRIS, ACERO, 'ZxX');
    }
    if (tipo === 'cerrado') { // balcony closed with sliding slatted panels, some of them open
      const Y1 = y + techo - 0.2, np = Math.max(2, Math.round(w / 0.85)), pa = w / np, co = r() < 0.75 ? [1, 1, 0.97] : [0.72, 0.62, 0.5], H = Y1 - y - 0.95, [a, b, e, g] = CELDA.persiana; caja(u, y + 0.46, f - 0.05, w, 0.98, 0.1, bl, YESO, 'ZxX');
      for (const s of [-1, 1]) { const X = u + (s * w) / 2, A = [f - 0.02, 0]; caja(u + s * (w / 2 - 0.05), y + 0.46, f / 2 - 0.05, 0.1, 0.98, f - 0.1, bl, YESO, s > 0 ? 'X' : 'x'); if (s < 0) A.reverse(); cuad(P(X, y + 0.95, A[0]), P(X, y + 0.95, A[1]), P(X, Y1, A[1]), P(X, Y1, A[0]), co, TR(0.65), [[a, b], [e, b], [e, g], [a, g]]); }
      for (let i = 0; i < np; i++) { const q = u - w / 2 + pa * (i + 0.5); if (r() < 0.34) cristal(q, y + 0.95, f - 0.09, pa, H, 0.8); else celda(q, y + 0.95, f - 0.03 - 0.03 * (i % 2), pa, H, 'persiana', co, 0.65); }
      for (const v of [0.95, 0.95 + H]) caja(u, y + v, f - 0.03, w, 0.06, 0.08, BLANCO, ALU, 'ZyY'); for (let i = 0; i <= np; i++) caja(u - w / 2 + pa * i, y + 0.95 + H / 2, f - 0.02, 0.04, H, 0.05, BLANCO, ALU, 'ZxX'); return;
    }
    baranda(S,cx+tx*u,cz+tz*u,nx,nz,y+.03,f,w,1.01);
    if (toldo) K.toldo(u, y + techo - 0.35, w * 0.98, f + 0.35, 0.62, ...toldo);
    if (!vida || !cerca && r() < 0.6) return;
    if (r() < 0.5) K.maceta(u + (r() - 0.5) * (w - 0.6), y + 0.02, f - 0.35, r.entre(0.9, 1.5)); if (tipo === 'obra' && r() < 0.35) K.maceta(u + (r() - 0.5) * (w - 0.6), y + h + 0.04, f - 0.06, 0.8);
    if (r() < 0.4) { const q = u + (r() - 0.5) * (w - 1.3), co = lin(r.de(['#e4e2da', '#3c5a48', '#7a5238', '#c8c4b8'])); caja(q, y + 0.44, f * 0.45, 0.44, 0.04, 0.42, co, PINT); caja(q, y + 0.68, f * 0.45 - 0.2, 0.44, 0.46, 0.04, co, PINT); for (const a of [-0.19, 0.19]) for (const b of [-0.18, 0.18]) caja(q + a, y + 0.22, f * 0.45 + b, 0.035, 0.44, 0.035, co, PINT, 'xXzZ'); }
    if (tipo !== 'cristal' && r() < 0.22) { const a = r.entre(0.5, 0.95), q = u + (r() - 0.5) * (w - a), co = lin(r.de(ROPA)); doble(P(q - a / 2, y + h - r.entre(0.5, 0.75), f + 0.025), P(q + a / 2, y + h - 0.6, f + 0.025), P(q + a / 2, y + h + 0.05, f + 0.015), P(q - a / 2, y + h + 0.05, f + 0.015), co); }
  };

  /** plain wall around a list of openings; stains run down from every sill */
  K.pared = (huecos) => {
    const G = new Map(); for (const o of huecos) { const k = `${o.u.toFixed(2)}|${o.w.toFixed(2)}`; if (!G.has(k)) G.set(k, []); G.get(k).push(o); }
    const pilas = [...G.values()].sort((a, b) => a[0].u - b[0].u); let u = -L;
    for (const pila of pilas) {
      const a = pila[0].u - pila[0].w / 2, b = pila[0].u + pila[0].w / 2; pano(u, a, y0, y1, c, c, 0.84, 1); pila.sort((p, q) => p.y - q.y); let y = y0;
      for (const o of pila) { const largo = Math.min(1.1, o.y - y), su = r.entre(0.62, 0.95), mancha = [c[0] * su, c[1] * su * 0.975, c[2] * su * 0.94]; if (sucio && (o.t ?? 'v') === 'v' && largo > 0.3) { pano(a, b, y, o.y - largo); pano(a, b, o.y - largo, o.y, c, mancha); } else pano(a, b, y, o.y, c, c, y === y0 ? 0.84 : 0.95); K.vano(o); y = o.y + o.h; }
      pano(a, b, y, y1); u = b;
    }
    pano(u, L, y0, y1, c, c, 0.84, 1);
  };
  return K;
}

const CLAROS = ['#e7e1d3', '#dcd3c1', '#efece4', '#d8d4ca', '#e6d9bf', '#d9c9ae', '#e2dfd8', '#cfc8ba', '#e8d8cc', '#d6dbd6'], TOLDOS = [['#b5462f', '#e9e0cc'], ['#2f5f86', '#e8e6dd'], ['#3d6b4d', '#ece4d0'], ['#c58a35', '#efe6d2'], ['#8a8d8f', '#dddad2']].map((p) => p.map(lin));

/** solar water heater: collector and drum. P(u, v, h) gives the place */
function calentador(S, P, tubo = true) {
  S.cara(P(-0.5, -0.95, 0.35), P(0.5, -0.95, 0.35), P(0.5, 0.75, 1.25), P(-0.5, 0.75, 1.25), lin('#101a26'), { m: VIDRIO }); S.cara(P(0.5, -0.95, 0.32), P(-0.5, -0.95, 0.32), P(-0.5, 0.75, 1.22), P(0.5, 0.75, 1.22), GRIS, { m: PINT });
  for (const u of [-0.5, 0.5]) S.tubo([P(u, -0.95, 0.34), P(u, 0.75, 1.24), P(u, 0.95, 1.2), P(u, 0.95, 0)], 0.02, 4, GRIS, { m: ACERO }); S.tubo([P(-0.67, 0.95, 1.47), P(-0.6, 0.95, 1.47), P(0.6, 0.95, 1.47), P(0.67, 0.95, 1.47)], [0.1, 0.27, 0.27, 0.1], 12, lin('#e6e5df'), { m: [0.45, 0, 0, -1], cierra: true });
  if (tubo) S.tubo([P(0.4, 0.95, 1.2), P(0.45, 1.0, 0.15), P(0.45, 2.2, 0.08)], 0.025, 4, lin('#33373a'), { m: PINT });
}
/** condenser standing on a roof */
function condensador(S, X, Y, Z) { S.caja(X, Y + 0.55, Z, 0.85, 0.75, 0.4, lin('#d5d4cc'), { m: PINT, caras: 'xXzY' }); const [a, b, e, f] = CELDA.aire; S.cara([X - 0.425, Y + 0.18, Z + 0.205], [X + 0.425, Y + 0.18, Z + 0.205], [X + 0.425, Y + 0.92, Z + 0.205], [X - 0.425, Y + 0.92, Z + 0.205], [1, 1, 1], { m: TR(0.6), uv: [[a, b], [e, b], [e, f], [a, f]] }); }
function antena(S, X, Y, Z, alto = 3.4) { S.tubo([[X, Y, Z], [X, Y + alto, Z]], 0.022, 4, GRIS, { m: ACERO }); for (let j = 0; j < 6; j++) S.caja(X, Y + alto - 0.1, Z - 0.5 + j * 0.2, 0.7 - j * 0.07, 0.012, 0.012, GRIS, { m: ACERO, caras: 'xzZY' }); }
function parabolica(S, X, Y, Z) { const D = [], k = 12, R = 0.42, B = [X, Y + 1.25, Z]; S.tubo([[X, Y, Z], [X, Y + 1.2, Z]], 0.025, 5, GRIS, { m: ACERO }); for (let j = 0; j < k; j++) { const q = (j / k) * 6.283; D.push([B[0] + Math.cos(q) * R, B[1] + Math.sin(q) * R * 0.8, B[2] + 0.2 + Math.sin(q) * R * 0.5]); } for (let j = 0; j < k; j++) { const A = D[j], C = D[(j + 1) % k]; S.cara(A, C, B, B, lin('#cfd0cc'), { m: PINT }); S.cara(C, A, B, B, lin('#a7a9a7'), { m: PINT }); } }

/** one near building. modelo: 0 blocks of the seventies, 1 renewed with glass balconies, 2 long bands, 3 closed balconies, 4 tower */
export function edificioFino(F, S, o, r, macetas, dist) {
  const { x, z, w, d, n, pl = 3.05, tipo } = o, torre = tipo === 'torre', y = o.y ?? altura(x, z), a = o.giro ?? 0, modelo = torre ? 4 : o.modelo ?? Math.floor(r() * 4), sem = Math.floor(r() * 900) + (modelo === 1 || o.piedra ? 0.71 : 0.2), H = n * pl, alto = torre ? 4.2 : 3.1, base = y + alto;
  const c = lin(modelo === 1 ? r.de(['#eeece6', '#e3e0d8', '#d9d8d3']) : torre ? o.color : r.de(CLAROS)), hor = lin('#b8b2a6'), cerca = dist < 74, me = [], perf = modelo === 1 || torre ? r.de([ANTRACITA, GRIS]) : r.de([BLANCO, BLANCO, BRONCE]), toldo = r.de(TOLDOS), cap = oscuro(BLANCO, 0.95);
  F.con(giro(a, x, 0, z)); S.con(giro(a, x, 0, z));
  const com = { y0: base, y1: base + H, c, sem, pl, perf, macetas: me, cerca }, pisos = [...Array(n).keys()];
  // rooms along a façade: B balcony, V window, b bathroom, S safe room, E stairs
  const planta = (largo, pat) => { const A = { B: 3.5, V: 2.9, b: 1.7, S: 2.6, E: 2.2 }, t = [...pat].reduce((s, k) => s + A[k], 0), e = largo / t; let u = -largo / 2; return [...pat].map((k) => { const q = { k, u: u + (A[k] * e) / 2, an: A[k] * e }; u += A[k] * e; return q; }); };
  const frentes = w < 19 ? ['BVbVB', 'VBbBV'] : w < 25 ? ['BVbEbVB', 'VBSESBV'] : ['BVbVEVbVB', 'VBbSESbBV'], lados = d < 13 ? ['VbV', 'bVb'] : ['VbVb', 'bVSb'];
  const fachada = (K, col, frente) => {
    const hu = [];
    for (const q of col) for (const k of pisos) {
      const yb = base + k * pl, cier = r(), pers = modelo === 1 || torre ? (cier < 0.2 ? r() : 0) : cier < 0.35 ? 0 : cier < 0.55 ? 1 : r(), viejo = modelo !== 1 && !torre;
      if (q.k === 'B') hu.push({ u: q.u, w: Math.min(2.5, q.an - 0.7), y: yb + 0.06, h: 2.2, t: 'p', hojas: 3, pers: modelo === 3 ? 0 : pers * 0.9, cajon: viejo });
      else if (q.k === 'V') hu.push({ u: q.u, w: torre ? q.an - 0.5 : 1.55, y: yb + (torre ? 0.35 : 1.0), h: torre ? 2.15 : 1.35, t: 'v', hojas: torre ? 3 : 2, pers, cajon: viejo });
      else if (q.k === 'b') hu.push({ u: q.u, w: 0.6, y: yb + 1.65, h: 0.65, t: 'v', hojas: 1 });
      else if (q.k === 'S') hu.push({ u: q.u, w: 1.0, y: yb + 1.05, h: 1.1, t: 'v', hojas: 1, contra: modelo === 1 ? null : oscuro(BLANCO, 0.6) });
      else hu.push({ u: q.u, w: 1.0, y: yb + pl * 0.5 + 0.5, h: 1.5, t: 'v', hojas: 1 });
    }
    K.pared(hu.filter((h) => h.y + h.h < base + H - 0.1));
    for (const q of col) for (const k of pisos) {
      const yb = base + k * pl;
      if (q.k === 'B') K.balcon({ u: q.u, w: q.an * (modelo === 2 ? 1.02 : 0.97), y: yb, fondo: torre || modelo === 1 ? 1.9 : 1.4, tipo: torre || modelo === 1 ? 'cristal' : modelo === 3 ? (r() < 0.62 ? 'cerrado' : 'obra') : modelo === 2 ? 'obra' : r() < 0.55 ? 'barrotes' : 'obra', toldo: !torre && modelo !== 3 && r() < 0.26 ? toldo : null, techo: pl });
      if (q.k === 'V' && !torre && modelo !== 1) { if (r() < 0.30) K.aire(q.u + (r() < 0.5 ? -1.12 : 1.12) * Math.min(1, q.an / 3), yb + 0.35, { tubo: r.entre(0.5, 1.4) }); if (!frente && r() < 0.34) K.ropa(q.u, yb + 0.82, 1.7, 5); else if (frente && r() < 0.16) K.toldo(q.u, yb + 2.55, 1.85, 0.75, 0.55, ...toldo); }
      if (q.k === 'b' && cerca && k === 0) K.caja(q.u + q.an * 0.32, base + H / 2, 0.06, 0.1, H, 0.1, oscuro(c, 0.95), PINT, 'ZxX');
    }
    for (const k of pisos) K.caja(0, base + k * pl - 0.03, 0.012, K.L * 2, 0.05, 0.03, oscuro(c, 0.93), YESO, 'ZyY'); // line of every slab
  };
  for (const s of [1, -1]) fachada(marco(F, S, r, { ...com, cx: 0, cz: (s * d) / 2, nx: 0, nz: s, len: w, sem: sem + s }), planta(w, frentes[s > 0 ? 0 : 1]), true);
  for (const s of [1, -1]) {
    const K = marco(F, S, r, { ...com, cx: (s * w) / 2, cz: 0, nx: s, nz: 0, len: d, sem: sem + 20 + s }), col = planta(d, torre ? 'BVB' : lados[s > 0 ? 0 : 1]); if (torre) { fachada(K, col, false); continue; }
    const hu = []; for (const q of col) for (const k of pisos) { const yb = base + k * pl; if (q.k === 'b') hu.push({ u: q.u, w: 0.6, y: yb + 1.65, h: 0.65, hojas: 1 }); else hu.push({ u: q.u, w: q.k === 'S' ? 1.0 : 1.3, y: yb + 1.0, h: 1.25, hojas: 2, pers: r() < 0.4 ? r() : 0, cajon: modelo !== 1 }); } K.pared(hu);
    for (const q of col) for (const k of pisos) { const yb = base + k * pl; if (q.k === 'b') { if (r() < 0.5) K.aire(q.u, yb + 0.55, { tubo: 0.6 }); } else if (r() < 0.3 && modelo !== 1) K.ropa(q.u, yb + 0.84, 1.6, 4); }
    K.caja(d / 2 - 0.35, base + H / 2, 0.06, 0.11, H, 0.11, oscuro(c, 0.9), PINT, 'ZxX'); if (cerca) for (let i = 0; i < 3; i++) { const u0 = -d / 2 + 0.3 + i * 0.07; S.tubo([0, 0.3, 0.55, 1].map((t) => K.P(u0 + 0.12 * Math.sin(t * 7 + i), base + H * (1 - t), 0.03)), 0.011, 3, lin('#202224'), { m: PINT }); }
  }
  // street level: pilotis, entrance lobby, planters, letter boxes
  const wi = w - (torre ? 2 : 5), di = d - (torre ? 2 : 4.5);
  for (const [cx, cz, nx, nz, l] of [[0, di / 2, 0, 1, wi], [0, -di / 2, 0, -1, wi], [wi / 2, 0, 1, 0, di], [-wi / 2, 0, -1, 0, di]]) {
    const K = marco(F, S, r, { cx, cz, nx, nz, len: l, y0: y - 0.3, y1: base, c: modelo === 1 ? lin('#c9bda6') : hor, sem: sem + 50, pl: alto + 0.31, perf, sucio: 0 }), np = Math.max(1, Math.floor(l / 4.2)), med = Math.floor(np / 2), hu = [];
    if (nz) for (let i = 0; i < np; i++) { const p = torre || i === med; hu.push({ u: -l / 2 + (l * (i + 0.5)) / np, w: torre ? l / np - 0.6 : p ? 2.4 : 1.5, y: y + (p ? 0.06 : 0.9), h: torre ? 3.3 : p ? 2.3 : 1.2, t: 'p', hojas: torre ? 4 : 3 }); } K.pared(hu);
    if (nz && !torre) { const q = hu[med]; K.caja(q.u, y + 2.62, 0.75, 3.2, 0.12, 1.5, cap, YESO); K.caja(q.u + 2.0, y + 1.25, 0.05, 1.0, 0.7, 0.1, GRIS, ALU, 'ZyYxX'); }
  }
  S.caja(0, base - 0.13, 0, w, 0.26, d, hor, { m: YESO, caras: 'yxXzZ' }); const px = Math.max(2, Math.round(w / 5)), pz = Math.max(2, Math.round(d / 6));
  for (let i = 0; i <= px; i++) for (const k of [0, pz]) S.caja(-w / 2 + 0.3 + ((w - 0.6) * i) / px, (y + base) / 2 - 0.2, -d / 2 + 0.3 + ((d - 0.6) * k) / pz, 0.42, alto, 0.42, modelo === 1 ? lin('#cbbfa8') : hor, { m: modelo === 1 ? PIEDRA : YESO, caras: 'xXzZ', ao: 0.8 });
  for (const s of [1, -1]) for (const q of [-1, 1]) { const l = w * 0.34, X = q * w * 0.3, Z = s * (d / 2 + 1.5); S.caja(X, y + 0.22, Z, l, 0.6, 0.9, hor, { m: HORM, caras: 'xXzZY' }); for (let i = 0; i < l / 0.75; i++) me.push({ l: [X - l / 2 + 0.4 + i * 0.75, Z], y: y + 0.5, s: r.entre(1.1, 1.9) }); }
  // roof
  const T0 = base + H; S.cara([-w / 2, T0, d / 2], [w / 2, T0, d / 2], [w / 2, T0, -d / 2], [-w / 2, T0, -d / 2], r() < 0.5 ? lin('#a9a7a2') : lin('#8d8a84'), { m: CUBIERTA, ao: [0.8, 0.8, 0.8, 0.8] });
  for (const [cx, cz, lw, ld] of [[0, d / 2 - 0.1, w, 0.2], [0, -d / 2 + 0.1, w, 0.2], [w / 2 - 0.1, 0, 0.2, d - 0.4], [-w / 2 + 0.1, 0, 0.2, d - 0.4]]) { S.caja(cx, T0 + 0.5, cz, lw, 1.1, ld, c, { m: YESO, caras: 'xXzZ' }); S.caja(cx, T0 + 1.07, cz, lw + 0.08, 0.06, ld + 0.08, cap, { m: ALBARDILLA, caras: 'xXzZYy' }); }
  const sx = (r() - 0.5) * w * 0.4; marco(F, S, r, { cx: sx, cz: 1.8, nx: 0, nz: 1, len: 4.2, y0: T0, y1: T0 + 2.9, c, sem: sem + 70, perf, sucio: 0 }).pared([{ u: 1.2, w: 0.9, y: T0 + 0.05, h: 2.05, t: 'p', hojas: 1 }]); S.caja(sx, T0 + 1.45, 0, 4.2, 2.9, 3.6, c, { m: YESO, caras: 'xXz' }); S.caja(sx, T0 + 2.96, 0, 4.6, 0.14, 4, cap, { m: YESO });
  for (let i = 0; i < 2; i++) { const X = sx - 1 + i * 1.7, B0 = T0 + 3.05; S.tubo([[X, B0, -0.6], [X, B0 + 1.5, -0.6], [X, B0 + 1.62, -0.6]], [0.62, 0.62, 0.35], 12, lin(i ? '#e4e3dd' : '#23272a'), { m: PINT, cierra: true }); }
  const nh = Math.min(torre ? 4 : 12, Math.floor(w / 2.4)), ca = Math.cos(-a), sa = Math.sin(-a); for (let i = 0; i < nh; i++) { const hx = -w / 2 + 1.7 + (i * (w - 3.4)) / Math.max(1, nh - 1), hz = (i % 2 ? 1 : -1) * d * 0.28; if (Math.abs(hx - sx) < 3.2 && Math.abs(hz) < 3) continue; calentador(S, (u, v, h) => [hx + u * sa + v * ca, T0 + h, hz + u * ca - v * sa]); }
  for (let i = 0; i < (torre ? 5 : 4); i++) { const X = r.entre(-w / 2 + 1.6, w / 2 - 1.6), Z = r.entre(-d / 2 + 1.4, d / 2 - 1.4), t = r(); if (Math.abs(X - sx) < 2.9 && Math.abs(Z) < 2.6) continue; if (t < 0.45) condensador(S, X, T0, Z); else if (t < 0.75) parabolica(S, X, T0, Z); else antena(S, X, T0, Z); }
  if (!torre) { const X = sx > 0 ? -w * 0.28 : w * 0.28; tendedero(S, r, X - 1.5, X + 1.5, T0, 0.4); }
  F.con(null); S.con(null); const co = Math.cos(a), se = Math.sin(a); for (const m of me) macetas.push({ x: co * m.l[0] + se * m.l[1] + x, y: m.y, z: -se * m.l[0] + co * m.l[1] + z, s: m.s, d: dist });
}

/** roof washing line between two posts */
function tendedero(S, r, x0, x1, Y, Z, alto = 1.95) {
  for (const q of [x0, x1]) S.caja(q, Y + alto / 2, Z, 0.05, alto + 0.05, 0.05, GRIS, { m: ACERO, caras: 'xXzZ' }); S.caja((x0 + x1) / 2, Y + alto + 0.01, Z, x1 - x0, 0.012, 0.012, BLANCO, { m: TELA });
  for (let q = x0 + 0.2; q < x1 - 0.4;) { const l = Math.min(r.entre(0.35, 0.9), x1 - 0.1 - q), h = r.entre(0.5, 1.1), co = lin(r.de(ROPA)), A = [q, Y + alto - h, Z + 0.04], B = [q + l, Y + alto - h, Z - 0.03], C = [q + l, Y + alto, Z], D = [q, Y + alto, Z]; S.cara(A, B, C, D, co, { m: TELA }); S.cara(B, A, D, C, oscuro(co, 0.8), { m: TELA }); q += l + r.entre(0.05, 0.2); }
}

/** the two houses next door: a modern one to the right, an older two-storey one to the left. Neither competes with the main house */
export function villasFinas(F, S, r, visto, macetas) {
  const y = SUELO, blanco = lin('#e9e6de'), piedra = lin('#d3c4a6'), mad = lin('#a5764c'), ocre = lin('#dcc79c'), cap = oscuro(BLANCO, 0.95), me = [], muro = (x0, x1, z0, z1, h, c, m = YESO, y0 = y - 0.1) => S.caja((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2, x1 - x0, h, z1 - z0, c, { m, caras: 'xXzZY' });
  const volumen = (x0, x1, z0, z1, y0, y1, c, sem, huecos, o = {}) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, K = {}; for (const [k, px, pz, nx, nz, len] of [['calle', cx, z1, 0, 1, x1 - x0], ['mar', cx, z0, 0, -1, x1 - x0], ['der', x1, cz, 1, 0, z1 - z0], ['izq', x0, cz, -1, 0, z1 - z0]]) { K[k] = marco(F, S, r, { cx: px, cz: pz, nx, nz, len, y0, y1, c: o.c?.[k] ?? c, sem: sem + nx * 3 + nz * 7, va: 3.2, pl: 3.1, perf: o.perf ?? ANTRACITA, macetas: me, gr: o.gr ?? 0.22 }); K[k].pared(huecos[k] ?? []); } return K; };
  const cubierta = (x0, x1, z0, z1, yy, vuela, c, alto = 0.5) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0 + vuela * 2, D = z1 - z0 + vuela * 2; S.caja(cx, yy + 0.12, cz, W, 0.26, D, c, { m: YESO }); S.caja(cx, yy + 0.256, cz, W - 0.3, 0.01, D - 0.3, lin('#9b9892'), { m: CUBIERTA, caras: 'Y', ao: 0.82 }); for (const [a, b, e, f] of [[cx, cz + D / 2 - 0.1, W, 0.2], [cx, cz - D / 2 + 0.1, W, 0.2], [cx + W / 2 - 0.1, cz, 0.2, D - 0.4], [cx - W / 2 + 0.1, cz, 0.2, D - 0.4]]) S.caja(a, yy + 0.25 + alto / 2, b, e, alto, f, c, { m: YESO, caras: 'xXzZY' }); };
  const jardin = (s, alto, c) => { const X = (a, b) => (s > 0 ? [a, b] : [-b, -a]), tramo = (x0, x1, z0, z1, h, q = c, m = YESO) => { muro(...X(x0, x1), z0, z1, h + 0.1, q, m); muro(...X(x0 - 0.03, x1 + 0.03), z0 - 0.04, z1 + 0.04, 0.06, cap, ALBARDILLA, y + h); }; tramo(10.3, 21.2, 9.1, 9.34, alto); tramo(25.9, 28, 9.1, 9.34, alto); tramo(27.8, 28, -7.8, 9.1, 1.6, piedra, PIEDRA); tramo(10.3, 28, -7.8, -7.6, 0.6); tramo(10.3, 10.5, -7.6, 9.1, 1.35); };
  const P1 = (u, yy = 0.06, w = 1.7, o = {}) => ({ u, w, y: y + yy, h: 2.3, t: 'p', hojas: 3, ...o });

  // right: modern, white and stone, upper floor behind timber slats
  const nueva = F.id = S.id = visto.nuevo(13, y, -5, 26, y + 6.9, 5.6, 255);
  const A = volumen(13.4, 25.6, -4.6, 4.6, y, y + 3.1, blanco, 40.2, { calle: [P1(-4.4, 0.08, 2.6), P1(-1.3, 0.05, 1.2, { hojas: 1, h: 2.4 })], mar: [P1(3.4, 0.08, 4.4, { hojas: 4, h: 2.55 }), P1(-2.6, 0.08, 5.2, { hojas: 4, h: 2.55 })], der: [{ u: 1.6, w: 1.2, y: y + 1.2, h: 1.1 }], izq: [{ u: -2.2, w: 2.2, y: y + 0.9, h: 1.5, hojas: 3 }, { u: 2.2, w: 0.7, y: y + 1.5, h: 0.8, hojas: 1 }] }).calle;
  A.caja(3.2, y + 1.2, 0.03, 3.6, 2.4, 0.08, lin('#d8d6cf'), PINT, 'xXyY'); for (let i = 0; i < 8; i++) A.caja(3.2, y + 0.16 + i * 0.3, 0.05, 3.6, 0.28, 0.06, lin('#cfcdc5'), PINT, 'ZYy', 0.95); A.caja(3.2, y + 2.52, 0.12, 3.9, 0.14, 0.34, ANTRACITA, ALU); A.caja(-1.3, y + 2.62, 0.6, 2.0, 0.1, 1.3, ANTRACITA, ALU); A.caja(0.35, y + 1.55, 0.02, 1.5, 3.1, 0.06, piedra, PIEDRA, 'ZxX'); A.aire(5.6, y + 0.2, { tubo: 0.1 }); for (let i = 0; i < 9; i++) A.caja(-1.3, y + 0.24 + i * 0.25, -0.15, 1.1, 0.22, 0.03, mad, MAD, 'ZYy'); A.maceta(-2.35, y, 0.45, 2.4); A.maceta(-0.35, y, 0.5, 2.1);
  cubierta(13.4, 25.6, -4.6, 4.6, y + 3.1, 0.3, blanco, 0.28);
  const B = volumen(17.4, 26.0, -4.1, 3.0, y + 3.36, y + 6.15, blanco, 63.2, { calle: [P1(-2.3, 3.75, 2.8, { h: 2.1 }), { u: 2.2, w: 2.4, y: y + 4.35, h: 1.4 }], mar: [P1(2.0, 3.6, 3.6, { h: 2.25, hojas: 4 }), P1(-2.3, 3.6, 2.6, { h: 2.25 })], der: [{ u: 0, w: 1.0, y: y + 4.5, h: 1.2, hojas: 1 }], izq: [P1(0.4, 3.6, 2.4, { h: 2.2 })] }, { c: { der: piedra } }).calle;
  for (let i = 0; i < 30; i++) B.caja(-4.2 + i * 0.145, y + 4.72, 0.16, 0.05, 2.5, 0.09, mad, MAD, 'ZxX', 0.95); for (const v of [3.5, 5.94]) B.caja(-2.1, y + v, 0.16, 4.4, 0.07, 0.11, ANTRACITA, ALU);
  cubierta(17.4, 26.0, -4.1, 3.0, y + 6.15, 0.22, blanco, 0.34); const sur = (X, Z, Y) => (u, v, h) => [X + u, Y + h, Z - v]; calentador(S, sur(21.4, -1.4, y + 6.4), false); calentador(S, sur(23.0, -1.4, y + 6.4), false); condensador(S, 19.3, y + 6.35, 0.6); condensador(S, 19.3, y + 6.35, -0.4); S.tubo([[24.8, y + 6.4, 1.6], [24.8, y + 8.0, 1.6]], 0.02, 4, GRIS, { m: ACERO });
  // terrace over the living room
  for (const [cx, cz, nx, nz, l] of [[15.35, 4.72, 0, 1, 4.2], [13.28, 0, -1, 0, 9.4], [15.35, -4.72, 0, -1, 4.2]]) { const g = Math.atan2(nx, nz); S.caja(cx, y + 4.05, cz, l, 0.95, 0.02, lin('#6f868b'), { giro: g, m: VIDRIO, caras: 'zZ' }); S.caja(cx, y + 4.54, cz, l, 0.04, 0.06, GRIS, { giro: g, m: ACERO }); }
  S.caja(15.4, y + 3.372, 0, 3.9, 0.02, 9.0, lin('#b7ab98'), { m: LOSA, caras: 'Y' }); for (const q of [-1.6, 0.2]) { S.caja(15.2, y + 3.66, q, 1.9, 0.07, 0.65, lin('#e6e2d6'), { m: TELA }); S.caja(16.0, y + 3.86, q, 0.5, 0.07, 0.65, lin('#e6e2d6'), { m: TELA }); for (const a of [-0.8, 0.8]) S.caja(15.2 + a, y + 3.5, q, 0.05, 0.28, 0.6, mad, { m: MAD, caras: 'xXzZ' }); }
  { const C = [15.4, y + 5.6, -2.7], R = 1.35, Q = (q) => [C[0] + Math.cos((q / 8) * 6.283) * R, C[1] - 0.42, C[2] + Math.sin((q / 8) * 6.283) * R]; S.tubo([[15.4, y + 3.4, -2.7], [15.4, y + 5.75, -2.7]], 0.03, 6, GRIS, { m: ACERO }); for (let i = 0; i < 8; i++) { const co = lin(i % 2 ? '#e8e2d2' : '#d9d0bb'), t = [C[0], C[1] + 0.12, C[2]], b = [C[0], C[1] + 0.1, C[2]]; S.cara(Q(i + 1), Q(i), t, t, co, { m: TELA }); S.cara(Q(i), Q(i + 1), b, b, oscuro(co, 0.7), { m: TELA }); } }
  F.id = S.id = 0; // pergola, table, pool and deck, garden walls
  for (let i = 0; i < 13; i++) S.caja(15.5 + i * 0.36, y + 2.72, 6.2, 0.07, 0.14, 3.2, mad, { m: MAD }); for (const q of [4.75, 7.6]) S.caja(17.7, y + 2.58, q, 4.8, 0.16, 0.1, mad, { m: MAD }); for (const a of [15.5, 19.9]) S.caja(a, y + 1.25, 7.6, 0.13, 2.5, 0.13, ANTRACITA, { m: ALU, caras: 'xXzZ' });
  S.caja(17.7, y + 0.72, 6.3, 1.6, 0.05, 0.85, mad, { m: MAD }); for (const a of [-0.7, 0.7]) S.caja(17.7 + a, y + 0.36, 6.3, 0.06, 0.7, 0.7, ANTRACITA, { m: ALU, caras: 'xXzZ' });
  for (const [a, b] of [[-0.5, -0.75], [0.5, -0.75], [-0.5, 0.75], [0.5, 0.75]]) { const w = lin('#e2dfd6'); S.caja(17.7 + a, y + 0.45, 6.3 + b, 0.46, 0.05, 0.44, w, { m: PINT }); S.caja(17.7 + a, y + 0.7, 6.3 + b * 1.28, 0.46, 0.45, 0.04, w, { m: PINT }); for (const p of [-0.19, 0.19]) S.caja(17.7 + a + p, y + 0.22, 6.3 + b, 0.035, 0.44, 0.4, oscuro(w, 0.9), { m: PINT, caras: 'xXzZ' }); }
  S.caja(20, y + 0.05, -6.1, 9.4, 0.12, 2.8, lin('#d8cdb8'), { m: LOSA }); S.caja(20, y + 0.115, -6.1, 7.5, 0.03, 2.1, oscuro(BLANCO, 0.98), { m: ALBARDILLA, caras: 'xXzZY' }); S.caja(20, y + 0.122, -6.1, 7, 0.04, 1.7, lin('#2a8d9c'), { m: [0.04, 0, 0.6, -1], caras: 'Y' });
  S.caja(19.2, y + 0.95, -7.7, 17.6, 0.85, 0.02, lin('#7f979c'), { m: VIDRIO, caras: 'zZ' }); S.caja(19.2, y + 1.39, -7.7, 17.6, 0.04, 0.05, GRIS, { m: ACERO }); for (let i = 0; i < 13; i++) S.caja(10.6 + i * 1.43, y + 0.9, -7.69, 0.04, 1.0, 0.03, GRIS, { m: ACERO, caras: 'zZxX' });
  jardin(1, 1.5, blanco); for (let i = 0; i < 16; i++) S.caja(23.55, y + 0.13 + i * 0.105, 9.22, 4.6, 0.085, 0.05, mad, { m: MAD, caras: 'zZYy' }); for (const a of [21.3, 23.55, 25.8]) S.caja(a, y + 0.9, 9.2, 0.09, 1.85, 0.09, ANTRACITA, { m: ALU }); S.caja(21.0, y + 1.1, 9.36, 0.34, 0.42, 0.06, ANTRACITA, { m: ALU });

  // left: older, ochre plaster over two floors, blue shutters, roof terrace with washing
  const vieja = F.id = S.id = visto.nuevo(-26, y, -5.4, -13, y + 6.9, 6.2, 255); const azul = lin('#5f86a0'), V = (u, yy = 1.0, o = {}) => ({ u, w: 1.15, y: y + yy, h: 1.35, contra: azul, ...o }), D = (u, yy) => P1(u, yy, 1.7, { hojas: 2, contra: azul, h: 2.25 }), v = (u, yy, o = {}) => ({ u, w: 0.65, y: y + yy, h: 0.72, hojas: 1, ...o });
  const K = volumen(-25.2, -14.0, -4.4, 4.2, y, y + 6.2, ocre, 77.7, { calle: [D(-3.6, 0.06), D(-3.6, 3.2), V(0.2, 1, { reja: true }), V(0.2, 4.15), V(3.8, 1, { reja: true }), V(3.8, 4.15)], mar: [D(3.2, 0.06), D(3.2, 3.2), D(-2.8, 0.06), D(-2.8, 3.2), v(0.2, 1.6), v(0.2, 4.75)], der: [V(-2.4, 1, { reja: true }), V(-2.4, 4.15), v(1.9, 1.6, { reja: true }), v(1.9, 4.75)], izq: [V(1.8, 1), V(1.8, 4.15), v(-2.2, 4.75)] }, { perf: lin('#e4e1d8'), gr: 0.2 });
  K.calle.balcon({ u: -3.6, w: 3.7, y: y + 3.12, fondo: 1.35, tipo: 'barrotes' }); K.mar.balcon({ u: 3.2, w: 4.0, y: y + 3.12, fondo: 1.5, tipo: 'barrotes', toldo: TOLDOS[1] }); K.mar.balcon({ u: -2.8, w: 3.4, y: y + 3.12, fondo: 1.2, tipo: 'obra' }); K.calle.toldo(-3.6, y + 5.85, 3.4, 1.7, 0.6, ...TOLDOS[0]); K.mar.toldo(-2.8, y + 2.85, 3.2, 1.6, 0.55, ...TOLDOS[2]);
  K.calle.aire(1.98, y + 3.6, { tubo: 1.6 }); K.calle.aire(5.1, y + 4.5, { tubo: 0.5 }); K.der.aire(0.1, y + 3.75, { tubo: 1.2 }); K.der.ropa(-2.4, y + 3.98, 1.7, 5); K.izq.aire(-0.2, y + 3.75); K.izq.ropa(1.8, y + 3.98, 1.6, 4); for (const [k, u] of [['calle', 5.45], ['der', 4.15], ['mar', 5.4]]) K[k].caja(u, y + 3.1, 0.07, 0.11, 6.2, 0.11, oscuro(ocre, 0.9), PINT, 'ZxX'); for (const k of ['calle', 'mar', 'der', 'izq']) K[k].caja(0, y + 3.08, 0.03, K[k].L * 2 + 0.06, 0.14, 0.06, oscuro(BLANCO, 0.98), YESO, 'ZyY');
  K.calle.maceta(-2.2, y, 0.4, 2.0); K.calle.maceta(-5.0, y, 0.4, 2.3); K.calle.maceta(-2.4, y + 3.14, 1.0, 1.2); for (const q of [-1.2, 0, 1.2]) K.calle.maceta(-3.6 + q, y + 4.17, 1.3, 0.85); K.calle.caja(1.95, y + 1.5, 0.05, 0.42, 0.55, 0.12, GRIS, ALU, 'ZxXyY');
  cubierta(-25.2, -14.0, -4.4, 4.2, y + 6.2, 0.12, oscuro(ocre, 1.04), 0.85); calentador(S, sur(-22.4, -1.6, y + 6.45), false); calentador(S, sur(-20.8, -1.6, y + 6.45), false); S.tubo([[-16.2, y + 6.45, -2.6], [-16.2, y + 7.8, -2.6], [-16.2, y + 7.9, -2.6]], [0.55, 0.55, 0.3], 14, lin('#e4e3dd'), { m: PINT, cierra: true }); antena(S, -24.3, y + 6.4, 3.2, 3); parabolica(S, -23.4, y + 6.4, 2.9); tendedero(S, r, -18.9, -15.2, y + 6.4, 1.6);
  F.id = S.id = 0; // vine pergola, plastic chairs, garden wall with an iron gate
  const viejo = oscuro(mad, 0.7), hierro = lin('#2f3f46'); for (let i = 0; i < 10; i++) S.tubo([[-21.6 + i * 0.5, y + 2.5, 4.4], [-21.6 + i * 0.5, y + 2.42, 7.3]], 0.03, 5, viejo, { m: MAD }); for (const q of [4.6, 7.1]) S.caja(-19.35, y + 2.38, q, 4.9, 0.09, 0.07, viejo, { m: MAD }); for (const a of [-21.6, -17.1]) S.caja(a, y + 1.2, 7.1, 0.1, 2.4, 0.1, viejo, { m: MAD, caras: 'xXzZ' }); for (let i = 0; i < 26; i++) me.push({ l: [r.entre(-21.6, -17.1), r.entre(4.7, 7.2)], y: y + 2.35, s: r.entre(1.3, 2.3), vid: 1 });
  for (const [a, b, g] of [[-20.3, 5.9, 0.4], [-18.5, 6.1, -0.5], [-19.4, 6.7, 3.0]]) { const q = { giro: g, m: PINT }, w = lin('#e9e8e2'), c = Math.cos(g), s = Math.sin(g); S.caja(a, y + 0.43, b, 0.46, 0.04, 0.44, w, q); S.caja(a - s * 0.21, y + 0.68, b - c * 0.21, 0.46, 0.46, 0.035, w, q); for (const e of [-0.2, 0.2]) { S.caja(a + c * e, y + 0.22, b - s * e, 0.035, 0.44, 0.42, w, q); S.caja(a + c * e * 1.15, y + 0.62, b - s * e * 1.15, 0.04, 0.03, 0.4, w, q); } } S.caja(-19.4, y + 0.7, 6.0, 0.8, 0.04, 0.8, lin('#e9e8e2'), { m: PINT }); S.caja(-19.4, y + 0.35, 6.0, 0.1, 0.7, 0.1, lin('#d9d8d2'), { m: PINT });
  jardin(-1, 1.15, oscuro(ocre, 0.97)); for (let i = 0; i < 34; i++) S.caja(-21.35 - i * 0.135, y + 0.85, 9.22, 0.022, 1.6, 0.022, hierro, { m: PINT, caras: 'xXzZ' }); for (const q of [0.1, 0.9, 1.62]) S.caja(-23.55, y + q, 9.22, 4.6, 0.035, 0.035, hierro, { m: PINT }); for (let i = 0; i < 80; i++) S.caja(-10.4 - i * 0.135, y + 1.5, 9.22, 0.02, 0.62, 0.02, hierro, { m: PINT, caras: 'xXzZ' }); S.caja(-15.75, y + 1.78, 9.22, 10.9, 0.03, 0.03, hierro, { m: PINT }); S.caja(-19.2, y + 0.99, -7.7, 17.6, 0.03, 0.03, hierro, { m: PINT }); for (let i = 0; i < 88; i++) S.caja(-10.5 - i * 0.2, y + 0.8, -7.7, 0.018, 0.4, 0.018, hierro, { m: PINT, caras: 'xXzZ' });
  // wall lanterns, a lamp under each pergola and a string of bulbs over the vine: the same points that light the walls in the shader
  for (const [x, yy, z] of VECINAS) { S.id = z > 5.6 ? 0 : x > 0 ? nueva : vieja; /* the ones on a wall fade with their house */ S.tubo([[x, yy + 0.22, z], [x, yy + 0.09, z]], 0.012, 4, ANTRACITA, { m: ALU }); S.tubo([[x, yy + 0.10, z], [x, yy + 0.07, z], [x, yy - 0.07, z], [x, yy - 0.085, z]], [0.02, 0.055, 0.065, 0.02], 8, [1, 0.80, 0.52], { m: [0.4, 2.0, 0, -1], cierra: true }); S.tubo([[x, yy + 0.11, z], [x, yy + 0.085, z]], [0.03, 0.085], 8, ANTRACITA, { m: ALU }); }
  S.id = 0;
  for (const [x0, x1, zz, yy] of [[-21.5, -17.2, 7.15, 2.36], [15.6, 19.8, 7.55, 2.56]]) for (let i = 0; i <= 14; i++) { const t = i / 14, X1 = mezcla(x0, x1, t), Y1 = y + yy - 0.16 - 0.2 * 4 * t * (1 - t); if (i < 14) { const t2 = (i + 1) / 14; S.tubo([[X1, Y1 + 0.05, zz], [mezcla(x0, x1, t2), y + yy - 0.11 - 0.8 * t2 * (1 - t2), zz]], 0.005, 3, ANTRACITA, { m: PINT }); } S.caja(X1, Y1, zz, 0.045, 0.07, 0.045, [1, 0.78, 0.45], { m: [0.4, 2.6, 0, -1] }); }
  for (const m of me) macetas.push({ x: m.l[0], y: m.y, z: m.l[1], s: m.s, d: 20, vid: m.vid });
}

/** wooden poles with sagging cables along the east street, as in the older blocks */
export function cables(S) {
  const c = lin('#1d1f20'), mad = lin('#6d5a46'), Z = 20.9, X = [-92, -64, -28, 27.5, 60, 92];
  for (const x of X) { S.tubo([[x, SUELO, Z], [x, SUELO + 7.8, Z]], [0.13, 0.09], 8, mad, { m: [0.9, 0, 0, 8] }); for (const h of [7.0, 7.45]) { S.caja(x, SUELO + h, Z, 0.09, 0.09, 1.5, mad, { m: MAD }); for (const q of [-0.65, 0, 0.65]) S.tubo([[x, SUELO + h + 0.05, Z + q], [x, SUELO + h + 0.17, Z + q]], [0.03, 0.045], 6, lin('#5b4030'), { m: [0.2, 0, 0.3, -1], cierra: true }); } }
  for (let i = 1; i < X.length; i++) if (i !== 3) for (const [h, q, f] of [[7.6, -0.65, 0.9], [7.6, 0, 1.0], [7.6, 0.65, 0.95], [7.15, -0.65, 1.3], [6.4, 0.1, 1.5]]) { const pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push([mezcla(X[i - 1], X[i], t), SUELO + h - 4 * f * t * (1 - t) * limite((X[i] - X[i - 1]) / 30, 0.8, 1.9), Z + q]); } S.tubo(pts, h < 7 ? 0.018 : 0.011, 3, c, { m: PINT }); }
  for (const [A, B] of [[[-28, SUELO + 7.1, Z], [-24.6, SUELO + 6.0, 4.3]], [[27.5, SUELO + 7.1, Z], [25.8, SUELO + 5.9, 3.1]]]) S.tubo(Array.from({ length: 11 }, (_, k) => { const t = k / 10; return [mezcla(A[0], B[0], t), mezcla(A[1], B[1], t) - 2.6 * t * (1 - t), mezcla(A[2], B[2], t)]; }), 0.012, 3, c, { m: PINT }); // service lines to the two houses
}
