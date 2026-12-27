// coches.js · generic parked cars with no brand. The body is one smooth lofted shell; glass, lamps, shut lines, wheel arches,
// grilles, handles and spokes are drawn by distance functions in the shader, so they stay crisp from 2 m to 200 m.
import { lin, limite, material, mezcla } from './comun.js';

const BAT = 1.33, REJ = 0.318; // half wheelbase, wheel radius
/** profiles: top line, half width, lower line (x forward is negative) */
const PERFIL = {
  compacto: {
    techo: [[-2.10, 0.56], [-2.085, 0.64], [-2.04, 0.72], [-1.95, 0.785], [-1.78, 0.85], [-1.5, 0.91], [-1.15, 0.965], [-0.90, 1.005], [-0.62, 1.175], [-0.26, 1.375], [-0.08, 1.425], [0.2, 1.462], [0.6, 1.478], [1.05, 1.455], [1.45, 1.40], [1.62, 1.355], [1.82, 1.20], [1.99, 1.045], [2.055, 0.95], [2.085, 0.80], [2.10, 0.62]],
    ancho: [[-2.10, 0.58], [-2.06, 0.685], [-1.98, 0.765], [-1.85, 0.818], [-1.55, 0.865], [-1.1, 0.885], [0, 0.895], [1.1, 0.90], [1.6, 0.885], [1.85, 0.85], [2.0, 0.80], [2.07, 0.74], [2.10, 0.67]],
    bajo: [[-2.10, 0.34], [-2.06, 0.27], [-1.9, 0.225], [-1.0, 0.205], [1.0, 0.205], [1.9, 0.25], [2.06, 0.30], [2.10, 0.38]],
    uA: [-0.905, 1.005, -0.20, 1.395], uB: [1.985, 1.05, 1.60, 1.365], uC: [0.235, 1.13, 0.955, 1.655], uD: [0.875, 0.985, 0.69, 0.80],
  },
  berlina: {
    techo: [[-2.22, 0.55], [-2.205, 0.63], [-2.15, 0.71], [-2.04, 0.765], [-1.82, 0.825], [-1.5, 0.885], [-1.15, 0.935], [-0.86, 0.975], [-0.55, 1.145], [-0.14, 1.345], [0.05, 1.39], [0.35, 1.42], [0.65, 1.42], [0.95, 1.385], [1.12, 1.345], [1.4, 1.215], [1.72, 1.075], [1.95, 1.052], [2.14, 1.035], [2.215, 0.95], [2.24, 0.80], [2.25, 0.60]],
    ancho: [[-2.22, 0.58], [-2.18, 0.68], [-2.08, 0.765], [-1.92, 0.82], [-1.55, 0.868], [-1.1, 0.888], [0, 0.90], [1.1, 0.905], [1.7, 0.885], [2.0, 0.85], [2.15, 0.80], [2.22, 0.735], [2.25, 0.66]],
    bajo: [[-2.22, 0.33], [-2.17, 0.26], [-2.0, 0.215], [-1.0, 0.195], [1.0, 0.195], [2.0, 0.24], [2.2, 0.29], [2.25, 0.38]],
    uA: [-0.865, 0.975, -0.09, 1.365], uB: [1.74, 1.08, 1.10, 1.355], uC: [0.20, 1.06, 0.935, 1.31], uD: [0.855, 0.975, 0.71, 0.81],
  },
  suv: {
    techo: [[-2.15, 0.62], [-2.13, 0.74], [-2.08, 0.84], [-1.98, 0.905], [-1.75, 0.965], [-1.4, 1.02], [-1.05, 1.06], [-0.88, 1.10], [-0.62, 1.28], [-0.30, 1.50], [-0.10, 1.575], [0.2, 1.625], [0.6, 1.645], [1.1, 1.63], [1.5, 1.59], [1.74, 1.54], [1.92, 1.38], [2.06, 1.16], [2.13, 1.04], [2.17, 0.86], [2.19, 0.64]],
    ancho: [[-2.15, 0.62], [-2.10, 0.74], [-2.0, 0.82], [-1.85, 0.87], [-1.5, 0.905], [-1.1, 0.92], [0, 0.925], [1.1, 0.93], [1.7, 0.915], [1.95, 0.88], [2.08, 0.83], [2.15, 0.76], [2.19, 0.69]],
    bajo: [[-2.15, 0.40], [-2.10, 0.32], [-1.9, 0.27], [-1.0, 0.25], [1.0, 0.25], [1.9, 0.29], [2.10, 0.34], [2.19, 0.44]],
    uA: [-0.895, 1.10, -0.215, 1.545], uB: [2.085, 1.14, 1.715, 1.50], uC: [0.22, 1.17, 1.045, 1.76], uD: [0.96, 1.07, 0.765, 0.885],
  },
};
/** Catmull-Rom over a table of [x, value] */
const curva = (t, x) => { let i = 0; while (i < t.length - 2 && x > t[i + 1][0]) i++; const [x0, a] = t[i], [x1, b] = t[i + 1], h = x1 - x0, u = limite((x - x0) / h), p = t[Math.max(0, i - 1)], q = t[Math.min(t.length - 1, i + 2)], m0 = i > 0 ? (b - p[1]) / (x1 - p[0]) * h : b - a, m1 = i < t.length - 2 ? (q[1] - a) / (q[0] - x0) * h : b - a, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b + (u3 - u2) * m1; };
const CINT = 0.93; // shoulder height
/** half width of the body at a height */
const medioAncho = (w, y) => (y < 0.60 ? w * (1 - 0.30 * (0.60 - y) ** 2) : y < CINT ? w * (1 - 0.34 * (y - 0.60) ** 2) : w * 0.963 - (y - CINT) * 0.47);

/** shell, wheels and dark underside; nx rings along the body, ny points on each half section */
function geometria(T, P, { anillos, lado, arco, techo, rueda, fina = false }) {
  const p = [], id = [], idx = [], xs = [], x0 = P.techo[0][0], x1 = P.techo.at(-1)[0];
  for (let i = 0; i <= anillos; i++) { const u = i / anillos, s = 0.5 - 0.5 * Math.cos(u * Math.PI); xs.push(mezcla(x0, x1, mezcla(u, s, 0.72))); }
  const filas = xs.map((x) => {
    const yt = curva(P.techo, x), yb = curva(P.bajo, x), w = curva(P.ancho, x), rc = Math.min(0.12, (yt - yb) * 0.42), f = [], ys = yt - rc, crown = 0.03 + 0.03 * limite((yt - 0.9) / 0.4);
    for (let k = 0; k < lado; k++) { const y = mezcla(yb, ys, (k / lado) ** 0.9); f.push([y, medioAncho(w, y)]); }
    const wS = medioAncho(w, ys), wT = Math.max(0.1, Math.min(wS, medioAncho(w, yt)) - rc * 0.9);
    for (let k = 0; k <= arco; k++) { const a = (k / arco) * Math.PI / 2; f.push([ys + (rc - crown * 0.4) * Math.sin(a), wT + (wS - wT) * Math.cos(a) ** 0.9]); }
    for (let k = 1; k <= techo; k++) { const q = 1 - k / techo; f.push([yt - crown * 0.4 * q * q, wT * q]); }
    const todo = f.map(([y, z]) => [x, y, z]); for (let k = f.length - 2; k >= 0; k--) todo.push([x, f[k][0], -f[k][1]]); return todo;
  });
  const m = filas[0].length, v = (q, t) => { p.push(...q); id.push(t); return p.length / 3 - 1; };
  const base = filas.map((f) => f.map((q) => v(q, 0)));
  for (let i = 0; i < anillos; i++) for (let j = 0; j < m - 1; j++) { const a = base[i][j], b = base[i + 1][j], c = base[i + 1][j + 1], d = base[i][j + 1]; idx.push(a, b, c, a, c, d); }
  for (const [i, s] of [[0, 1], [anillos, -1]]) for (let j = 0; j < (m - 1) / 2; j++) { const a = base[i][j], b = base[i][j + 1], c = base[i][m - 2 - j], d = base[i][m - 1 - j]; if (s > 0) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); }
  // normals come from the shell alone, so the nose and the tail stay round
  const N = new Float32Array(p.length); for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], w = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const q of [a, b, c]) { N[q] += n[0]; N[q + 1] += n[1]; N[q + 2] += n[2]; } }
  const nor = []; for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; nor.push(N[i] / l, N[i + 1] / l, N[i + 2] / l); }
  const cara = (A, B, C, D, n, t) => { const k = [A, B, C, D].map((q) => { nor.push(...n); return v(q, t); }); idx.push(k[0], k[1], k[2], k[0], k[2], k[3]); };
  const caja = (x, y, z, w, h, d, t) => { const [a, b, c] = [w / 2, h / 2, d / 2], q = (i, j, k) => [x + i * a, y + j * b, z + k * c]; cara(q(-1, -1, 1), q(1, -1, 1), q(1, 1, 1), q(-1, 1, 1), [0, 0, 1], t); cara(q(1, -1, -1), q(-1, -1, -1), q(-1, 1, -1), q(1, 1, -1), [0, 0, -1], t); cara(q(1, -1, 1), q(1, -1, -1), q(1, 1, -1), q(1, 1, 1), [1, 0, 0], t); cara(q(-1, -1, -1), q(-1, -1, 1), q(-1, 1, 1), q(-1, 1, -1), [-1, 0, 0], t); cara(q(-1, 1, 1), q(1, 1, 1), q(1, 1, -1), q(-1, 1, -1), [0, 1, 0], t); cara(q(-1, -1, -1), q(1, -1, -1), q(1, -1, 1), q(-1, -1, 1), [0, -1, 0], t); };
  caja(0, 0.27, 0, (x1 - x0) * 0.90, 0.16, 1.22, 2); for (const x of [-BAT, BAT]) caja(x, 0.50, 0, 0.84, 0.60, 1.20, 2); // underside and wheel wells
  if (fina) { // rounded tyre, deep rim with five double spokes, brake disc; handles, wipers, aerial and exhaust
    const vuelta = (x, s, an, t) => { const k = an.map(([r, z, nr, nz]) => Array.from({ length: rueda + 1 }, (_, i) => { const a = (i / rueda) * 6.28318; nor.push(Math.cos(a) * nr, Math.sin(a) * nr, nz * s); return v([x + r * Math.cos(a), REJ + r * Math.sin(a), s * z], t); })); for (let q = 0; q < an.length - 1; q++) for (let i = 0; i < rueda; i++) { const [a, b, c, d] = [k[q][i], k[q][i + 1], k[q + 1][i + 1], k[q + 1][i]]; if (s > 0) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); } };
    for (const x of [-BAT, BAT]) for (const s of [1, -1]) {
      vuelta(x, s, [[REJ - 0.03, 0.615, 0.8, -0.6], [REJ, 0.64, 1, 0], [REJ, 0.795, 1, 0.05], [REJ - 0.012, 0.822, 0.7, 0.7], [0.285, 0.842, 0.2, 0.98], [0.246, 0.836, -0.2, 0.98]], 4); vuelta(x, s, [[0.246, 0.838, 0.4, 0.9], [0.232, 0.842, 0, 1], [0.222, 0.834, -0.8, 0.6], [0.212, 0.74, -1, 0.1], [0.208, 0.68, -1, 0]], 5); vuelta(x, s, [[0.21, 0.688, 0, 1], [0.0, 0.688, 0, 1]], 6); vuelta(x, s, [[0.150, 0.722, 0.5, 0.86], [0.145, 0.726, 0, 1], [0.07, 0.726, 0, 1]], 7); vuelta(x, s, [[0.058, 0.78, 1, 0.1], [0.056, 0.822, 0.6, 0.8], [0.034, 0.832, 0, 1], [0.0, 0.834, 0, 1]], 5);
      const f0 = x * 1.7 + s * 0.6; for (let i = 0; i < 5; i++) for (const l of [-1, 1]) { const a0 = f0 + (i / 5) * 6.28318 + l * 0.10, a1 = f0 + (i / 5) * 6.28318 + l * 0.19, Q = (r, a, an, z) => [x + r * Math.cos(a) - an * Math.sin(a), REJ + r * Math.sin(a) + an * Math.cos(a), s * z], A = [Q(0.045, a0, -0.012, 0.826), Q(0.045, a0, 0.012, 0.826), Q(0.226, a1, 0.010, 0.832), Q(0.226, a1, -0.010, 0.832)], B = [Q(0.045, a0, -0.015, 0.785), Q(0.045, a0, 0.015, 0.785), Q(0.226, a1, 0.013, 0.79), Q(0.226, a1, -0.013, 0.79)], ca = Math.cos(a0), sa = Math.sin(a0); const pon = (w, n) => (s > 0 ? cara(...w, n, 5) : cara(w[0], w[3], w[2], w[1], n, 5)); pon([A[0], A[3], A[2], A[1]], [0, 0, s]); pon([A[1], A[2], B[2], B[1]], [-sa, ca, 0.2 * s]); pon([A[3], A[0], B[0], B[3]], [sa, -ca, 0.2 * s]); }
    }
    const hm = P.uC[2] - 0.075, we = (x, y) => medioAncho(curva(P.ancho, x), y); for (const s of [1, -1]) for (const x of [P.uC[0] - 0.13, P.uC[1] - 0.26]) caja(x, hm, s * (we(x, hm) + 0.018), 0.19, 0.026, 0.026, 8); for (const z of [0.36, -0.22]) { const a = [P.uA[0] - 0.02, P.uA[1] + 0.012, z], b = [P.uA[0] + 0.10, P.uA[1] + 0.078, z - 0.52]; cara([a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0] - 0.02, b[1] + 0.02, b[2]], [a[0] - 0.02, a[1] + 0.02, a[2]], [-0.5, 0.86, 0], 2); cara([a[0] - 0.02, a[1] + 0.02, a[2]], [b[0] - 0.02, b[1] + 0.02, b[2]], [b[0], b[1], b[2]], [a[0], a[1], a[2]], [-0.5, 0.86, 0], 2); } const xa = P.uB[2] - 0.16, ya = curva(P.techo, xa); caja(xa, ya + 0.03, 0, 0.13, 0.065, 0.028, 8); caja(x1 - 0.05, 0.30, 0.52, 0.12, 0.045, 0.09, 6); if (P === PERFIL.suv) for (const s of [1, -1]) caja(0.62, 1.66, s * 0.565, 1.75, 0.028, 0.035, 7);
  }
  if (!fina) for (const x of [-BAT, BAT]) for (const s of [1, -1]) { // tyre, then a dished rim
    const z0 = s * 0.60, z1 = s * 0.815, z2 = s * 0.838, z3 = s * 0.80, P2 = (r, a, z) => [x + r * Math.cos(a), REJ + r * Math.sin(a), z], an = [[REJ, z0, 1, 0], [REJ, z1, 1, 0], [REJ - 0.02, z2, 0.5, 0.86], [0.225, z2, 0, 1], [0.2, z3, 0, 1], [0.0, z3 + s * 0.015, 0, 1]], k = an.map(([r, z, nr, nz]) => Array.from({ length: rueda + 1 }, (_, i) => { const a = (i / rueda) * 6.28318; nor.push(Math.cos(a) * nr, Math.sin(a) * nr, nz * s); return v(P2(r, a, z), 1); }));
    for (let q = 0; q < an.length - 1; q++) for (let i = 0; i < rueda; i++) { const [a, b, c, d] = [k[q][i], k[q][i + 1], k[q + 1][i + 1], k[q + 1][i]]; if (s > 0) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); }
  }
  if (rueda > 12) for (const s of [1, -1]) { const X = P.uA[0] + 0.30, n0 = p.length / 3, R = 7, S = 8; for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) { const a = (i / R) * Math.PI, b = (j / S) * 6.28318, n = [Math.cos(a), Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b)], e = (t, q) => Math.sign(t) * Math.abs(t) ** q; v([X + e(n[0], 0.7) * 0.062, 1.015 + e(n[1], 0.7) * 0.066, s * 0.985 + e(n[2], 0.7) * 0.115], 3); nor.push(...n); } for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = n0 + i * (S + 1) + j; idx.push(a, a + S + 1, a + S + 2, a, a + S + 2, a + 1); } caja(X + 0.02, 0.968, s * 0.885, 0.05, 0.03, 0.16, 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('aId', new T.BufferAttribute(new Float32Array(id), 1)); g.setIndex(new T.BufferAttribute(new Uint16Array(idx), 1)); return g;
}

function pintura(T, U, P, ultra = false) {
  const v4 = (a) => ({ value: new T.Vector4(...a) });
  return material(T, U, {
    nombre: 'coches', defs: ultra ? { ULTRA: 1 } : {}, uniformes: { uA: v4(P.uA), uB: v4(P.uB), uC: v4(P.uC), uD: v4(P.uD), uL: { value: new T.Vector2(P.techo[0][0], P.techo.at(-1)[0]) } },
    decl: `varying vec3 vL, vNL, vT${ultra ? ', vCam' : ''}; varying float vI, vS;`, mover: ultra ? 'vCam = ( inverse( M ) * vec4( cameraPosition, 1. ) ).xyz;' : '', declV: 'attribute float aId; attribute vec4 aTinte;', antes: 'vL = position; vNL = normal; vT = aTinte.rgb; vS = aTinte.a; vI = aId;',
    declF: /* glsl */`
uniform vec4 uA, uB, uC, uD; uniform vec2 uL;
float smax( float a, float b, float k ) { float h = max( k - abs( a - b ), 0. ) / k; return max( a, b ) + h * h * k * .25; }
float dentro( float d, float w ) { return 1. - smoothstep( - w, w, d ); }
float raya( float d, float an, float w ) { return ( 1. - smoothstep( an - w, an + w, abs( d ) ) ) * min( 1., an * 2.4 / w ); }
float caja2( vec2 p, vec2 c, vec2 m ) { vec2 q = abs( p - c ) - m; return max( q.x, q.y ); }
/** what the paint mirrors: sky, a ragged skyline on land, the sea horizon to the west and the road below */
vec3 reflejo( vec3 R, float lod, float sombra ) {
  vec3 arriba = ambiente( vec3( 0., 1., 0. ) ), cal = ( arriba * .62 + uSolCol * max( uSolDir.y, 0. ) * .75 + luzFarolas( vP, vec3( 0., 1., 0. ), 0. ) ) * vec3( .105, .10, .094 ) / PI;
  float az = atan( R.z, R.x ), c = floor( az * 7. ), h = ( .10 + .26 * azar21( vec2( c, 3. ) ) ) * smoothstep( -.35, .05, R.z ), v = floor( R.y * 46. ) + floor( az * 70. ) * 17.;
  vec3 muro = arriba * vec3( .105, .098, .088 ) * ( .7 + .6 * azar21( vec2( c, 8. ) ) ) + uSolCol * .035 * max( - R.z * uSolDir.z - R.x * uSolDir.x, 0. ); muro += uNoche * vec3( 1., .62, .30 ) * .22 * step( .70, azar21( vec2( v, 2. ) ) );
  vec3 ci = min( cieloTodo( normalize( vec3( R.x, max( R.y, .012 ), R.z ) ), lod ), vec3( 4. ) ), s = mix( muro, ci, smoothstep( h - .035, h + .035, R.y ) );
  return mix( cal, s, smoothstep( -.05, .03, R.y ) );
}`,
    cuerpo: /* glsl */`
  vec3 p = vL, ln = normalize( vNL ); float az = abs( p.z ), w = max( length( fwidth( p ) ) * .55, .0009 ), s = min( sombraCasa(), sombraLejana( vP, N ) ), lejos = length( vP - cameraPosition );
  float ao = mix( .42, 1., smoothstep( .10, .75, p.y ) ), rug = .42, capa = 1., metal = vS, vidrio = 0.; vec3 alb = vT, luz = vec3( 0. ); vec3 bajoN = N;
  if ( vI > .5 && vI < 1.5 ) { // wheels
    vec2 q = vec2( abs( p.x ) - ${BAT}, p.y - ${REJ} ); q.x *= sign( p.x ); float r = length( q ), a = atan( q.y, q.x ) + 2.1 * fract( vS * 7.7 + p.x ); capa = 0.; metal = 0.; ao = .85;
    if ( r > .222 || abs( ln.z ) < .3 ) { alb = vec3( .019 ); rug = .82; alb *= 1. - .35 * raya( r - .262, .004, w ) ; }
    else { float n5 = vS > .5 ? 5. : 7., f = abs( fract( a / 6.28318 * n5 ) - .5 ) / n5 * 6.28318 * r, sp = dentro( f - mix( .026, .019, r / .2 ), w ); sp = max( sp, dentro( r - .052, w ) ); sp = max( sp, dentro( .203 - r, w ) ); sp *= 1. - .8 * dentro( abs( r - .030 ) - .003, w );
      alb = mix( vec3( .030, .029, .028 ) + .07 * dentro( r - .145, .004 ), vec3( .40, .41, .42 ) * ( vS > .78 ? .16 : 1. ), sp ); ao = mix( .35, .95, sp ); rug = .34; capa = sp * .55; metal = sp * .7; }
  } else if ( vI > 1.5 && vI < 2.5 ) { alb = vec3( .010 ); rug = .95; capa = 0.; metal = 0.; ao = .30; }
  else if ( vI > 3.5 && vI < 7.5 ) { // modelled wheels: tyre, alloy, dark drum, brake disc
    vec2 q = vec2( abs( p.x ) - ${BAT}, p.y - ${REJ} ); float r = length( q ); capa = 0.; metal = 0.;
    if ( vI < 4.5 ) { float ban = step( .301, r ) * step( az, .80 ), su = ban * ( 1. - smoothstep( .002, .01, w ) ); alb = vec3( .021 ) + .010 * smoothstep( .30, .25, r ); rug = .80; alb *= 1. - .6 * su * max( 1. - smoothstep( .004, .008, abs( abs( az - .717 ) - .028 ) ), .6 * step( .62, fract( atan( q.y, q.x ) * 11. + az * 9. ) ) ); alb = mix( alb, vec3( .20, .175, .14 ), .16 ); ao = mix( .35, .95, smoothstep( .64, .80, az ) ); }
    else if ( vI < 5.5 ) { alb = vS > .78 ? vec3( .070 ) : vec3( .46, .47, .48 ); rug = .32; capa = .75; metal = .8; ao = mix( .25, 1., smoothstep( .70, .83, az ) ); alb = mix( alb, vec3( .16, .14, .12 ), .18 * smoothstep( .25, .05, r ) ); }
    else if ( vI < 6.5 ) { alb = vec3( .012 ); rug = .9; ao = .25; }
    else { alb = vec3( .30, .29, .28 ) * ( .8 + .2 * step( .5, fract( r * 160. ) ) * ( 1. - smoothstep( .001, .004, w ) ) ); rug = .38; capa = .5; metal = .6; ao = .55; if ( p.y > 1. ) { alb = vec3( .42 ); ao = 1.; } }
  }
  else if ( vI > 7.5 ) { }
  else if ( vI > 2.5 ) { float pl = dentro( - .052 - p.y + 1.015 + .02, w ); if ( p.y < .985 ) { alb = vec3( .016 ); rug = .7; capa = .2; metal = 0.; } if ( p.x > uA.x + .335 ) { alb = vec3( .02 ); capa = 3.; metal = 0.; } }
  else {
    vec2 rw = vec2( abs( p.x ) - ${BAT}, p.y - ${REJ} ); float arco = length( rw ); if ( arco < .366 && az > .5 && p.y < .70 ) discard;
    float Wt = ${(0.963 * 0.893).toFixed(4)} - ( p.y - ${CINT} ) * .47, lat = step( Wt - .065, az );
    // shape lines pressed into the doors: they only bend the reflections
    float lado = smoothstep( .55, .85, abs( ln.z ) ) * step( p.y, ${CINT} ); float cl = p.y - .785 - .030 * p.x, cl2 = p.y - .42 - .02 * p.x; N = normalize( N + vec3( 0., 1., 0. ) * lado * ( .30 * ( smoothstep( -.05, 0., cl ) * ( 1. - smoothstep( 0., .016, cl ) ) ) * -1. + .26 * smoothstep( 0., .012, cl ) * ( 1. - smoothstep( .012, .075, cl ) ) + .34 * smoothstep( -.02, .0, cl2 ) * ( 1. - smoothstep( .0, .06, cl2 ) ) ) );
    // dark plastic: sills, arch lips, lower bumpers
    float del = - p.x + uL.x, tra = p.x - uL.y, plast = max( dentro( p.y - .285 - .03 * smoothstep( 1.75, 2.0, abs( p.x ) ), w ), dentro( arco - .392, w ) * step( .5, az ) );
    // glass
    float ax1 = ( p.x - uA.x - ( p.y - uA.y ) * ( uA.z - uA.x ) / ( uA.w - uA.y ) ) * .5, bx1 = ( uB.x - ( p.y - uB.y ) * ( uB.x - uB.z ) / ( uB.w - uB.y ) - p.x ) * .68;
    float alero = uA.w - .022 + .050 * smoothstep( uA.z, .45, p.x ) - .075 * smoothstep( .75, uB.z, p.x ), vent = smax( smax( uC.z + .012 * p.x - p.y, p.y - alero, .05 ), smax( .105 - ax1, .165 - bx1, .05 ), .05 ); vent = max( vent, Wt - .075 - az );
    float lunaD = smax( smax( uA.y + .028 - p.y + .030 * p.z * p.z, p.y - uA.w + .012, .03 ) * 2., az - Wt + .078, .06 ); lunaD = max( lunaD, p.x - uA.z - .12 ); float lunaT = smax( smax( uB.y + .022 - p.y, p.y - uB.w + .02, .03 ) * 1.4, az - Wt + .10, .06 ); lunaT = max( lunaT, uB.z - .12 - p.x );
    float lunas = min( lunaD, lunaT ), gv = max( dentro( vent, w ), dentro( lunas, w ) ), marco = dentro( vent - .016, w ); float pilar = dentro( abs( p.x - uC.x - .02 * ( p.y - 1. ) ) - .034, w ) + dentro( abs( p.x - uC.y ) - .010, w ); pilar *= dentro( vent, w );
    float cerco = max( marco, dentro( lunas - .006, w ) );
    // lamps
    float yl = p.x - uL.x, f1 = max( max( uD.z - .06 + .11 * yl - p.y, p.y - uD.w + .035 - .20 * yl ), max( .40 - az, yl - .50 ) ), yt = uL.y - p.x, f2 = max( max( uD.x - .035 - p.y, p.y - uD.y + .02 ), max( .50 - az, yt - .36 ) ); float faro = dentro( f1, w ), pil = dentro( f2, w );
    // openings in the bumpers and number plates with no readable text
    float nariz = step( yl, .16 ), cola = step( yt, .16 ), rej = nariz * max( dentro( caja2( vec2( az, p.y ), vec2( 0., uD.z - .010 ), vec2( .385, .045 ) ), w ), dentro( caja2( vec2( az, p.y ), vec2( 0., .375 ), vec2( .60 - .3 * ( p.y - .33 ), .065 ) ), w ) ); rej = max( rej, cola * dentro( caja2( vec2( az, p.y ), vec2( 0., .395 ), vec2( .62, .06 ) ), w ) );
    vec2 pm = vec2( p.z, p.y - ( cola > .5 ? uD.x - .10 : .515 ) ); float placa = ( nariz + cola ) * dentro( max( abs( pm.x ) - .255, abs( pm.y ) - .054 ), w ), cifra = step( abs( pm.y ), .031 ) * step( abs( pm.x ), .205 ) * step( .30, fract( pm.x * 17. ) ) * step( .36, azar21( floor( vec2( pm.x * 51., pm.y * 60. ) ) + floor( vP.x ) ) );
    // shut lines
    float sob = step( Wt - .10, az ), cz = p.y - ${CINT}, ju = 0.; float y1 = step( .30, p.y ) * step( p.y, uC.z + .02 );
    ju = max( ju, raya( p.x - uA.x - .10 + .05 * smoothstep( .7, .35, p.y ), .0032, w ) * y1 * sob ); ju = max( ju, raya( p.x - uC.x, .0032, w ) * y1 * sob ); float pz = uC.y - .10 + .10 * smoothstep( .95, .55, p.y ); pz = p.y < .72 ? min( pz, ${BAT} - sqrt( max( .168 - rw.y * rw.y, 0. ) ) ) : pz; ju = max( ju, raya( p.x - pz, .0036, w ) * y1 * sob ); ju = max( ju, raya( p.y - .305, .0030, w ) * step( uA.x + .06, p.x ) * step( p.x, uC.y - .2 ) * sob );
    float cap = step( p.x, uA.x - .03 ); ju = max( ju, cap * step( uL.x + .20, p.x ) * raya( az - .655 - .05 * ( p.x + 1.4 ), .0034, w ) * step( .75, p.y ) ); ju = max( ju, raya( p.x - uL.x - .20 - .16 * az * az, .0034, w ) * step( az, .66 ) * step( .6, p.y ) ); ju = max( ju, cap * raya( p.x + 1.70, .003, w ) * step( p.y, uD.w + .03 ) * step( .4, p.y ) * step( .6, az ) ); float por = step( uL.y - .42, p.x ); ju = max( ju, por * raya( az - .60, .0034, w ) * step( .62, p.y ) * step( p.y, uB.y ) ); ju = max( ju, cola * raya( p.y - .615, .0034, w ) * step( az, .60 ) ); ju = max( ju, raya( length( vec2( p.x - uC.y - .42, p.y - .80 ) ) - .070, .0026, w ) * step( 0., p.z ) * sob );
    float man = sob * dentro( max( min( abs( p.x - uC.x + .13 ), abs( p.x - uC.y + .26 ) ) - .085, abs( p.y - .865 ) - .0135 ), w ), man2 = sob * dentro( max( min( abs( p.x - uC.x + .13 ), abs( p.x - uC.y + .26 ) ) - .095, abs( p.y - .848 ) - .022 ), .006 );
    float lim = dentro( abs( p.y - uA.y - .006 + .018 * smoothstep( .2, .7, az ) ) - .016, w ) * step( p.x, uA.x + .10 ) * step( uA.x - .06, p.x ) * step( az, .70 );
    // put it together
    float bar = .5 + .5 * smoothstep( .35, .5, abs( fract( p.y * 34. ) - .5 ) ) * ( 1. - smoothstep( .004, .012, w ) ); float polvo = smoothstep( .75, .22, p.y ) * .30 + .10 * texture2D( uRuido, vP.xz * .7 + p.y ).b * smoothstep( .3, .9, N.y ); alb = mix( alb, vec3( .30, .265, .215 ), polvo * .42 ); capa *= 1. - polvo * .75;
    float pla = clamp( max( plast, max( rej, lim ) ), 0., 1. ); alb = mix( alb, vec3( .020 ) * mix( 1., bar, rej ), pla ); rug = mix( rug, .70, pla ); capa *= 1. - .86 * pla; metal *= 1. - pla; ao *= mix( 1., .55, rej );
    alb = mix( alb, vec3( .62, .43, .035 ) * ( 1. - .93 * cifra ), placa ); rug = mix( rug, .5, placa ); capa *= 1. - .8 * placa; metal *= 1. - placa;
    #ifdef ULTRA
    if ( faro > 0. ) { // deep lamp: two chrome bowls seen through the lens, a light strip below
      vec3 rd = normalize( p - vCam ); vec2 q = vec2( az, p.y ) + vec2( rd.z * sign( p.z ), rd.y ) * .055; float yc = uD.z + .030 + .11 * yl, base = .10 + .5 * max( rd.y, 0. ); vec3 ff = vec3( .045, .048, .052 ) * ( .6 + .9 * step( .5, fract( ( q.x - q.y ) * 34. ) ) * ( 1. - smoothstep( .003, .010, w ) ) );
      for ( int i = 0; i < 2; i ++ ) { vec2 c = q - vec2( .585 + float( i ) * .105 - .10 * yl, yc ); float l = length( c ), R = i == 0 ? .047 : .039; vec3 cu = vec3( .20, .21, .22 ) + vec3( .75, .78, .80 ) * pow( max( .5 + .5 * sin( atan( c.y, c.x ) * 2. + rd.y * 8. + rd.z * 6. ), 0. ), 3. ) * smoothstep( .008, R, l ); cu = mix( cu, vec3( .85, .88, .90 ), dentro( l - .011, w ) ); ff = mix( ff, cu, dentro( l - R, w ) ); ff = mix( ff, vec3( .55 ), raya( l - R, .0035, w ) ); }
      ff = mix( ff, vec3( .80, .82, .84 ), dentro( abs( p.y - uD.z + .020 - .10 * yl ) - .007, w ) * step( .42, az ) ); ff = mix( ff, vec3( .60, .26, .04 ), dentro( abs( az - .80 ) - .018, w ) * .8 ); alb = mix( alb, ff, faro ); capa = mix( capa, 2.4, faro ); metal *= 1. - faro; rug = mix( rug, .25, faro ); } else
    #endif
    if ( faro > 0. ) { float celda = length( vec2( az - .60 - .12 * yl, p.y - uD.z - .012 - .11 * yl ) ); vec3 ff = vec3( .085, .090, .096 ) * ( .6 + .8 * smoothstep( uD.z - .05, uD.w, p.y ) ); ff = mix( ff, vec3( .30, .315, .33 ), raya( celda - .040, .004, w ) ); ff = mix( ff, vec3( .018 ), dentro( celda - .034, w ) ); ff = mix( ff, vec3( .62, .64, .66 ), raya( f1 + .014, .0045, w ) * step( p.y, uD.z ) ); alb = mix( alb, ff, faro ); capa = mix( capa, 2.4, faro ); metal *= 1. - faro; rug = mix( rug, .25, faro ); }
    if ( pil > 0. ) { float bl = dentro( abs( p.y - uD.x - .012 ) - .011, w ) * step( az, .70 ); alb = mix( alb, mix( vec3( .24, .008, .010 ) * ( .6 + .55 * step( .5, fract( p.y * 40. ) ) ), vec3( .46, .44, .42 ), bl ), pil ); capa = mix( capa, 2.0, pil ); metal *= 1. - pil; }
    alb = mix( alb, vec3( .012 ), cerco * ( 1. - gv ) ); capa *= 1. - .7 * cerco * ( 1. - gv ); metal *= 1. - cerco;
    vidrio = gv * ( 1. - clamp( pilar, 0., 1. ) ); alb = mix( alb, vec3( .010, .011, .012 ), gv ); capa = mix( capa, 2.2, gv ); rug = mix( rug, .3, gv );
    if ( vidrio > 0. ) { float y0 = smoothstep( uC.z, uC.z + .22, p.y ), as = lat * max( dentro( length( ( vec2( p.x, p.y ) - vec2( uC.x - .16, 1.10 ) ) * vec2( 1., .72 ) ) - .085, .02 ), dentro( length( ( vec2( p.x, p.y ) - vec2( uC.y - .10, 1.09 ) ) * vec2( 1., .72 ) ) - .085, .02 ) ); alb = mix( alb, ambiente( N ) * mix( .028, .052, y0 ) * ( 1. - .75 * as ), vidrio * .9 );
      #ifdef ULTRA
      if ( lejos < 75. ) { // the cabin behind the glass: light from the far windows, seats with head rests, steering wheel
        vec3 rd = normalize( p - vCam ), inv = 1. / ( rd + vec3( 1e-5 ) ), arr = ambiente( vec3( 0., 1., 0. ) ); float tz = max( ( sign( rd.z ) * .64 - p.z ) * inv.z, 0. ), ty = max( ( ( rd.y > 0. ? uA.w - .03 : .50 ) - p.y ) * inv.y, 0. ), tx = max( ( ( rd.x > 0. ? uB.x - .20 : uA.x + .36 ) - p.x ) * inv.x, 0. ), t = min( tz, min( tx, ty ) ); vec3 e = p + rd * t;
        float sal = t == tz ? smoothstep( uC.z - .01, uC.z + .03, e.y ) * step( uA.x + .45, e.x ) * step( e.x, uB.x - .22 ) * smoothstep( .03, .05, abs( e.x - uC.x ) ) : t == tx ? smoothstep( uA.y + .01, uA.y + .05, e.y ) : 0.; vec3 fo = mix( arr * ( rd.y > 0. ? .055 : .020 ), reflejo( - V, 2.5, 1. ) * .55, sal );
        for ( int i = 0; i < 2; i ++ ) { bool del = rd.x > 0. ? i == 1 : i == 0; float ta = ( ( del ? uC.x - .05 : uC.y + .02 ) - p.x ) * inv.x; if ( ta > 0. && ta < t ) { vec2 q = vec2( abs( p.z + rd.z * ta ) - .36, p.y + rd.y * ta - ( uC.z - .955 ) ); float d = min( length( max( abs( q - vec2( 0., .78 ) ) - vec2( .16, .20 ), 0. ) ) - .06, length( max( abs( q - vec2( 0., 1.15 ) ) - vec2( .075, .045 ), 0. ) ) - .04 ); fo = mix( fo, arr * vec3( .050, .047, .044 ) * ( .35 + .75 * smoothstep( .6, 1.2, q.y ) ), 1. - smoothstep( -.006, .006, d ) ); } }
        { float ta = ( uA.x + .66 - p.x ) * inv.x; if ( ta > 0. && ta < t ) { vec2 q = vec2( p.z + rd.z * ta - .36, p.y + rd.y * ta - uA.y + .05 ); float l = length( q ), d = min( abs( l - .17 ) - .014, max( abs( q.y ) - .018, l - .17 ) ); fo = mix( fo, arr * .014, 1. - smoothstep( -.004, .004, d ) ); } }
        luz = fo * vidrio;
      }
      #endif
    }
    alb *= 1. - .40 * man2 * ( 1. - man ); ju *= 1. - gv; alb *= 1. - .88 * ju; capa *= 1. - .85 * ju; ao *= 1. - .5 * ju;
  }
  vec3 R = reflect( - V, N ); float nv = max( dot( N, V ), 0. ), lo = clamp( log2( max( length( fwidth( R ) ) * 70., 1. ) ), .6, 5. );
  col = iluminar( alb, N, V, vP, max( rug, .3 ), metal * .10, ao, 0., s ) + luzCasa( alb, N );
  col += luz * ( 1. - min( ( .04 + .96 * pow( 1. - nv, 5. ) ) * 2.2, 1. ) );
  if ( capa > .01 ) { float Fc = min( ( .040 + .96 * pow( 1. - nv, 5. ) ) * capa, 1. ); vec3 rf = reflejo( R, lo, s ); col = mix( col, rf, min( Fc * mix( .55, 1., ao ), .96 ) ); if ( metal > .01 ) col += alb * metal * .55 * reflejo( normalize( R + N * .35 ), 4., s ) * ao;
    vec3 H = normalize( uSolDir + V ); float nh = max( dot( N, H ), 0. ); col += uSolCol * s * max( dot( N, uSolDir ), 0. ) * min( ggx( nh, .010 + length( fwidth( N ) ) * .35 ), 700. ) * .035 * min( capa, 1.5 ); }`,
  });
}

/** soft dark pool under every car: without it they float */
function charco(T, U) {
  const m = material(T, U, { nombre: 'coches-apoyo', luces: false, sombra: false, sinBruma: true, decl: 'varying vec2 vU;', antes: 'vU = uv;', cuerpo: 'vec2 q = abs( vU * 2. - 1. ) * vec2( 2.65, 1.35 ) - vec2( 1.85, .62 ); float d = length( max( q, 0. ) ) + min( max( q.x, q.y ), 0. ); alfa = .80 * ( 1. - smoothstep( -.28, .52, d ) ) * exp( - length( vP - cameraPosition ) * .0012 ); col = vec3( .004, .005, .006 );', extra: { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } }); return m;
}

/** lista: { x, y, z, ry, c: [r,g,b], metal, tipo, sx, sy } */
export function crearCoches({ T, U, calidad, ultra, poner, somS, tirar }, lista) {
  const alta = ultra || calidad === 'alta', baja = calidad === 'baja', O = new T.Object3D(), radio = alta ? 46 : baja ? 0 : 34, cerca = { anillos: alta ? 34 : 26, lado: alta ? 8 : 6, arco: 4, techo: 3, rueda: alta ? 20 : 14 }, lejos = { anillos: baja ? 9 : 12, lado: 3, arco: 2, techo: 1, rueda: baja ? 6 : 8 };
  // Preserve nearby traffic on mobile. Distant vehicles cost more than the entire deck.
  if (baja) lista = lista.filter(o => Math.hypot(o.x, o.z) < 66);
  const nivel = (o) => { const d = Math.hypot(o.x - 3, o.z - 6); return ultra ? (d < 31 ? 2 : d < 60 ? 1 : 0) : Math.hypot(o.x, o.z) < radio ? 1 : 0; }, fina = { anillos: 60, lado: 12, arco: 6, techo: 5, rueda: 30, fina: true }, media = { anillos: 28, lado: 6, arco: 3, techo: 3, rueda: 14 };
  for (const tipo of ultra ? ['compacto', 'berlina', 'suv'] : ['compacto', 'berlina']) {
    const mat = pintura(T, U, PERFIL[tipo], ultra); tirar.push(mat);
    for (const n of [0, 1, 2]) {
      const l = lista.filter((o) => (ultra && o.suv ? 'suv' : o.tipo) === tipo && nivel(o) === n); if (!l.length) continue;
      const g = geometria(T, PERFIL[tipo], n > 1 ? fina : n ? (ultra ? media : cerca) : lejos), m = new T.InstancedMesh(g, mat, l.length), t = new Float32Array(l.length * 4);
      l.forEach((o, i) => { O.position.set(o.x, o.y, o.z); O.rotation.set(0, o.ry, 0); if (ultra && o.suv) O.scale.set(o.sx, o.sy * 0.92, 1); else O.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); t.set([...o.c, o.metal], i * 4); });
      g.setAttribute('aTinte', new T.InstancedBufferAttribute(t, 4)); m.name = `coches-${tipo}-${['lejos', 'cerca', 'finos'][n]}`; m.frustumCulled = false; m.receiveShadow = true; poner(m, { sombraCon: somS });
    }
  }
  const g = new T.PlaneGeometry(5.3, 2.7); g.rotateX(-Math.PI / 2); const mc = charco(T, U), m = new T.InstancedMesh(g, mc, lista.length); tirar.push(mc); lista.forEach((o, i) => { O.position.set(o.x, o.y + 0.012, o.z); O.rotation.set(0, o.ry, 0); O.scale.set(1, 1, 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.name = 'coches-apoyo'; m.frustumCulled = false; m.renderOrder = 1; poner(m);
}

/** colours seen on any Israeli street: mostly white, silver and grey. [hex, weight, metallic 0..1] */
const COLORES = [['#dcdcd8', 33, 0], ['#a9adb0', 17, 0.9], ['#54585c', 14, 0.8], ['#17191b', 12, 0.35], ['#7d8388', 9, 0.85], ['#1f3350', 6, 0.5], ['#6d1513', 4, 0.2], ['#8e8371', 3, 0.7], ['#2f4a44', 2, 0.5]];
export const elegirColor = (r) => { let q = r() * COLORES.reduce((a, b) => a + b[1], 0); for (const [c, p, m] of COLORES) if ((q -= p) < 0) return { c: lin(c), metal: m }; return { c: lin('#dcdcd8'), metal: 0 }; };
