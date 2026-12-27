// playa.js · what stands on the sand all year: rows of hired parasols with their loungers and a volleyball net.
// Everything sits outside the stretch people can walk (x -43..15), so the way to the water stays clear.
import { azar, lin, mezcla } from './comun.js';
import { altura, orilla } from './terreno.js';

const PINT = [0.6, 0, 0.1, -1], LONA = [0.9, 0, 0, -1], ACERO = [0.35, 0, 1, -1], MAD = [0.75, 0, 0, 7];
const TELAS = [['#d9d4c6', '#4f7f9c'], ['#d8cfb8', '#d8cfb8'], ['#c9825a', '#d9d2c2'], ['#5f9a96', '#d9d4c8']];

function sombrilla(M, x, z, r, abierta, tela) {
  const y = altura(x, z), al = r.entre(2.12, 2.34), inc = r.entre(-0.10, 0.10), gi = r() * 6.28, [c0, c1] = TELAS[tela].map((c) => lin(c)), top = [x + inc * al, y + al, z];
  M.tubo([[x, y - 0.05, z], [x, y + 0.10, z], [x, y + 0.11, z]], [0.22, 0.20, 0.02], 8, lin('#8f8b80'), { m: [0.9, 0, 0, 11], cierra: true });
  M.tubo([[x, y, z], [top[0], top[1] + 0.10, z]], 0.021, 6, lin('#cfcfc9'), { m: PINT });
  const n = 8, R = abierta ? 1.22 : 0.13, baja = abierta ? 0.44 : 1.25;
  for (let i = 0; i < n; i++) {
    const a = gi + (i / n) * 6.2832, b = gi + ((i + 1) / n) * 6.2832, c = i % 2 ? c1 : c0, P = (an, k) => [top[0] + Math.cos(an) * R * k, top[1] - baja * k ** 1.25 - inc * Math.cos(an) * R * k, top[2] + Math.sin(an) * R * k], m = (a + b) / 2, A = P(a, 1), B = P(b, 1), A5 = P(a, 0.5), B5 = P(b, 0.5);
    const cara = (...q) => { M.cara(...q, c, { m: LONA }); M.cara(...[...q].reverse(), c.map((v) => v * 0.62), { m: LONA }); };
    const A0 = P(a, 0.04), B0 = P(b, 0.04); cara(A0, B0, B5, A5); cara(A5, B5, B, A);
    if (abierta) cara(A, B, [B[0] + Math.cos(b) * 0.015, B[1] - 0.15, B[2] + Math.sin(b) * 0.015], [A[0] + Math.cos(a) * 0.015, A[1] - 0.15, A[2] + Math.sin(a) * 0.015]);
    void m;
  }
}

function tumbona(M, x, z, r, color) {
  const y = altura(x, z), g = Math.PI / 2 + r.entre(-0.09, 0.09), C = Math.cos(g), S = Math.sin(g), w = 0.30, P = (u, h, v) => [x + u * C - v * S, y + h, z - u * S - v * C], blanco = lin('#dedbd2'), tela = lin(color), sube = r() < 0.6 ? 0.42 : 0.12;
  const placa = (u0, h0, u1, h1, c) => { const q = [P(u0, h0, w), P(u1, h1, w), P(u1, h1, -w), P(u0, h0, -w)]; M.cara(...q, c, { m: LONA }); M.cara(...[...q].reverse(), c.map((v) => v * 0.5), { m: LONA }); };
  placa(-0.35, 0.32, 1.0, 0.32, tela); placa(-0.98, 0.32 + sube, -0.35, 0.32, tela);
  for (const v of [-w, w]) { M.tubo([P(1.02, 0.31, v), P(-0.35, 0.31, v)], 0.018, 5, blanco, { m: PINT }); M.tubo([P(-0.35, 0.31, v), P(-1.0, 0.31 + sube, v)], 0.018, 5, blanco, { m: PINT }); for (const u of [0.85, -0.55]) M.tubo([P(u, -0.04, v), P(u - 0.06, 0.31, v)], 0.016, 4, blanco, { m: PINT }); }
}

export function playaFija(M, calidad) {
  if (calidad === 'baja') return;
  const r = azar(2212), fina = calidad !== 'media', zonas = fina ? [[21, 42, 2], [-75, -49, 2], [66, 92, 2], [-156, -128, 1]] : [[21, 42, 1], [-75, -49, 1]];
  zonas.forEach(([x0, x1, filas], k) => { for (let f = 0; f < filas; f++) for (let x = x0; x <= x1; x += 4.2) { if (r() < 0.14) continue; const q = x + (f % 2) * 2.1 + r.entre(-0.3, 0.3), z = orilla(q) + 19 + f * 5.4 + r.entre(-0.3, 0.3); sombrilla(M, q, z, r, r() < 0.68, (k + (r() < 0.2 ? 1 : 0)) % 4); for (const s of [-0.72, 0.72]) if (r() < 0.82) tumbona(M, q + s, z - 0.25, r, ['#3f6f8c', '#d9d4c6', '#b8683f', '#4f8a86'][k]); } });
  for (const x0 of [-150, -92, 20, 92, 150]) for (let i = 0; i < 3; i++) for (const q of [-1, 1]) tumbona(M, x0 + i * 6.4 + q, -60 + (i % 2) * 0.6, r, '#d9d4c6'); // under the timber shades
  if (!fina) return;
  // volleyball: two posts, a net and the tapes of the court
  const X0 = 22, X1 = 31, Z = -62, po = lin('#b9b5a8'), cinta = lin('#e4e1d6'), hilo = lin('#3a3d3c'); for (const x of [X0, X1]) M.tubo([[x, altura(x, Z) - 0.1, Z], [x, altura(x, Z) + 2.45, Z]], 0.045, 7, po, { m: ACERO });
  const h = (x) => mezcla(altura(X0, Z), altura(X1, Z), (x - X0) / (X1 - X0)); for (const [a, g] of [[2.40, 0.035], [1.46, 0.03]]) M.caja((X0 + X1) / 2, h((X0 + X1) / 2) + a, Z, X1 - X0, g * 2, 0.012, cinta, { m: LONA }); for (let x = X0 + 0.3; x < X1; x += 0.3) M.caja(x, h(x) + 1.93, Z, 0.006, 0.92, 0.006, hilo, { m: PINT, caras: 'zZ' }); for (let a = 1.61; a < 2.36; a += 0.15) M.caja((X0 + X1) / 2, h((X0 + X1) / 2) + a, Z, X1 - X0, 0.006, 0.006, hilo, { m: PINT, caras: 'zZ' });
  void MAD;
}
