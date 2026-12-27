// plantas.js · every plant: olives with twisted trunks, date and fan palms, bougainvillea, lavender, rosemary, hedges, street
// trees and dune grass. Trees are grown in code and dressed with thousands of twigs from an own atlas; wind moves them softly.
import { azar, lin, Malla, SUELO, material, materialSombra, mezcla, limite } from './comun.js';
import { materialSolido } from './solido.js';
import { altura, TRANSV, ESCALERAS, JARDINERAS } from './terreno.js';

import {floracion} from './floracion.js';
import {pradera,lawnMargin} from './pradera.js';

const MECER = /* glsl */`
vec3 mecer( vec3 W, vec3 o, float flex ) { float h = max( W.y - o.y, 0. ), g = .55 + .30 * sin( uTiempo * .83 + o.x * .13 + o.z * .11 ) + .22 * sin( uTiempo * 1.71 + o.x * .31 - o.z * .07 ); W.xz += uViento.xy * ( uViento.z * g * h * h * flex ); W.y -= uViento.z * g * h * h * flex * .12; return W; }
`;
const ORIGEN = /* glsl */`vec3 o = ( M * vec4( 0., 0., 0., 1. ) ).xyz;`;

let FILAS = 4; // rows of the leaf atlas in use
/** growing set of leaf cards: position, puffed normal, atlas uv, (ao, phase, flutter, tint) */
class Hojas {
  constructor() { this.p = []; this.n = []; this.u = []; this.h = []; this.i = []; this.k = 0; }
  static uv(t, w = 1) { const c = t % 4, f = Math.floor(t / 4), e = 0.004; return [c / 4 + e, 1 - (f + 1) / FILAS + e * 4 / FILAS, (c + w) / 4 - e, 1 - f / FILAS - e * 4 / FILAS]; }
  /** strip that starts at p and follows dir, bending by curva; lado is its width axis */
  carta(p, dir, lado, ancho, alto, t, nor, { ao = 1, aoB = ao, fase = 0, agita = 1, tinte = 1, segs = 1, curva = 0 } = {}) {
    const [u0, v0, u1, v1] = Hojas.uv(t); let d = [...dir], q = [...p]; const b = this.k;
    for (let s = 0; s <= segs; s++) { const f = s / segs; for (const l of [-0.5, 0.5]) { this.p.push(q[0] + lado[0] * ancho * l, q[1] + lado[1] * ancho * l, q[2] + lado[2] * ancho * l); this.n.push(...nor); this.u.push(l < 0 ? u0 : u1, mezcla(v0, v1, f)); this.h.push(mezcla(aoB, ao, f), fase, agita * f, tinte); this.k++; } if (s < segs) { q = q.map((x, j) => x + (d[j] * alto) / segs); d[1] -= curva / segs; const m = Math.hypot(...d); d = d.map((x) => x / m); this.i.push(b + s * 2, b + s * 2 + 1, b + s * 2 + 3, b + s * 2, b + s * 2 + 3, b + s * 2 + 2); } }
  }
  geometria(T) { const g = new T.BufferGeometry(), B = T.BufferAttribute; g.setAttribute('position', new B(new Float32Array(this.p), 3)); g.setAttribute('normal', new B(new Int8Array(this.n.map((x) => Math.round(limite(x, -1, 1) * 127))), 3, true)); g.setAttribute('uv', new B(new Float32Array(this.u), 2)); g.setAttribute('aH', new B(new Float32Array(this.h), 4)); g.setIndex(new B(this.k > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); return g; }
}
const nrm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], suma = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), alAzar = (r) => nrm([r.norm(), r.norm(), r.norm()]);
const perp = (d, r) => { const c = cruz(d, alAzar(r)); return nrm(c); };

/** woody tree: returns wood mesh and leaf cards. All measures in metres for a tree of height `alto` */
function arbol(r, { alto = 3.4, tronco = 0.14, altoTronco = 0.95, ramas = 3, niveles = 3, abre = 0.75, sube = 0.35, tile = [0, 1], cartas = 1200, tam = 0.42, capa = 8, retorcido = 0, copa = [1.5, 1.05, 1.5], grupo = 0.42, cae = 0.15, color = '#b9b0a2', lados = 8, fruta = null, hojaArriba = 0.35, tonos = [0.82, 1.16], ramillas = 0 }) {
  const M = new Malla(), H = new Hojas(), c = lin(color), mB = [0.93, 0, 0, capa], puntas = [], cen = [0, alto - copa[1] * 0.95, 0]; let sesgo = [0, 0, 0];
  const rama = (p, d, l, rad, n) => {
    const pts = [p], rs = [rad], N = n === niveles ? 2 : 3; let q = p, e = d; for (let i = 1; i <= N; i++) { e = nrm(suma(suma(e, alAzar(r), 0.22), [0, sube, 0], 0.12 * n)); q = suma(q, e, l / N); pts.push(q); rs.push(rad * mezcla(1, 0.58, i / N)); }
    M.tubo(pts, rs, Math.max(3, lados - n * 2), c, { m: mB, uRep: 1.2 * Math.max(1, Math.round((rad * 6.28) / 1.2)), ao: () => mezcla(0.9, 0.55, n / niveles) }); if (n >= niveles) { puntas.push(q, suma(p, suma(q, p, -1), 0.45)); return; }
    const k = n === 0 ? ramas : r() < 0.45 ? 3 : 2, a0 = r() * 6.28, s1 = perp(e, r), s2 = cruz(e, s1); for (let i = 0; i < k; i++) { const a = a0 + (i / k) * 6.28 + r.entre(-0.4, 0.4), ab = abre * r.entre(0.7, 1.25), dd = nrm(suma(suma(e, s1, Math.cos(a) * ab), s2, Math.sin(a) * ab)); rama(suma(q, e, -0.01), dd, l * r.entre(0.66, 0.86), rad * 0.58 * r.entre(0.85, 1.1), n + 1); } };
  if (retorcido) { // twisted multi-strand trunk: several ribs winding around each other, flared at the foot
    const N = 9, hebras = 5, h = altoTronco, fin = []; for (let k = 0; k < hebras; k++) { const pts = [], rs = [], a0 = (k / hebras) * 6.28; for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + retorcido * t + 0.25 * Math.sin(t * 5 + k), R = tronco * (0.62 + 0.75 * (1 - t) ** 3 + 0.5 * t ** 3); pts.push([Math.cos(a) * R + 0.10 * Math.sin(t * 2.6) * h, t * h - 0.06, Math.sin(a) * R * 0.85 + 0.05 * Math.sin(t * 4.1) * h]); rs.push(tronco * (0.60 + 0.28 * (1 - t) ** 2) * (1 + 0.16 * Math.sin(t * 9 + k * 2))); } M.tubo(pts, rs, lados, c, { m: mB, uRep: 1.2, ao: (t) => mezcla(0.5, 0.85, t) }); fin.push([pts[N], nrm(suma(pts[N], pts[N - 1], -1))]); } for (let k = 0; k < ramas; k++) { const [p, d] = fin[Math.floor((k * hebras) / ramas)], a = (k / ramas) * 6.28 + 0.5; rama(p, nrm([d[0] + Math.cos(a) * abre, 1, d[2] + Math.sin(a) * abre]), alto * 0.24, tronco * 0.62, 1); }
  } else rama([0, -0.05, 0], [0.02, 1, 0.02], altoTronco, tronco, 0);
  // keep the crown centred and inside its ellipsoid
  for (const q of puntas) sesgo = suma(sesgo, q, 1 / puntas.length); cen[0] = sesgo[0]; cen[2] = sesgo[2]; cen[1] = mezcla(cen[1], sesgo[1] + 0.1 * copa[1], 0.6);
  for (let i = 0; i < cartas; i++) {
    const g = puntas[i % puntas.length], o = suma(g, alAzar(r), grupo * Math.cbrt(r())), e = [(o[0] - cen[0]) / copa[0], (o[1] - cen[1]) / copa[1], (o[2] - cen[2]) / copa[2]], m = Math.hypot(...e), pos = m > 1 ? [cen[0] + (e[0] / m) * copa[0], cen[1] + (e[1] / m) * copa[1], cen[2] + (e[2] / m) * copa[2]] : o, fuera = nrm([pos[0] - cen[0], (pos[1] - cen[1]) * 1.2, pos[2] - cen[2]]), loc = nrm(suma(pos, g, -1)), dir = nrm(suma(suma(suma(fuera, alAzar(r), 0.75), [0, 1, 0], hojaArriba), loc, 0.35)), s = tam * r.entre(0.72, 1.22), dens = limite(m, 0, 1), ao = mezcla(0.36, 1, dens ** 1.5) * mezcla(0.72, 1, limite(e[1] * 0.5 + 0.55)), nor = nrm(suma(suma(fuera, loc, 0.45), [0, 0.28, 0]));
    H.carta(suma(pos, dir, -s * 0.45), dir, perp(dir, r), s, s, r.de(tile), nor, { ao, aoB: ao * 0.7, fase: r() * 6.28, agita: 1, tinte: r.entre(...tonos), curva: cae, segs: fruta || alto < 2 ? 2 : 1 });
  }
  // Open, finely divided crowns for the pedestrian
  // zone. Pairs of curved leaf sprays start at real forks. A separate
  // stream keeps other trees, wildlife, and the park layout deterministic.
  if (ramillas) {
    const rng=azar(retorcido ? 608 : 483);
    for (let k=0;k<7;k++) {
      const a=k*2.39996, d=tronco*rng.entre(2.7,5.1);
      const base=(t,h)=>[d*t*Math.cos(a),h,d*t*Math.sin(a)];
      M.tubo([base(.18,.39),base(.47,.09),base(1,-.035)],
        [tronco*.64,tronco*.46,.007],5,c,{m:mB,ao:t=>.74-.27*t});
    }
    for (let k=0;k<puntas.length;k+=2) {
      const origin=puntas[k], axis=nrm(suma(origin,puntas[k+1],-1));
      const cross=perp(axis,rng), vertical=cruz(axis,cross);
      for (let j=0;j<ramillas;j++) {
        const phi=k+j*2.39996, reach=rng.entre(.19,.45);
        const lateral=suma(cross.map(v=>v*Math.cos(phi)),vertical,Math.sin(phi));
        const dir=nrm(suma(axis,lateral,1.46)), side=nrm(cruz(dir,lateral));
        const mid=suma(origin,dir,reach*.6), tip=suma(suma(origin,dir,reach),[0,-1,0],rng()*.092);
        M.tubo([origin,mid,tip],[.012,.007,.0025],3,c,{m:mB,ao:t=>.62+t*.27});
        for (const sign of [-1,1]) {
          const out=nrm(suma(dir,side,.65*sign)), normal=nrm(suma(out,[0,1,0],.46));
          const length=rng.entre(.194,.33)*(retorcido?.91:1.13);
          H.carta(sign<0 ? mid : tip,out,nrm(cruz(out,lateral)),length*.85,length,rng.de(tile),normal,
            {ao:.98,aoB:.61,fase:rng()*6.28,agita:1.18,tinte:rng.entre(...tonos),curva:.48,segs:2});
        }
      }
    }
  }
  if (fruta && fruta.n > 7) {
    // Attach each fruit to its twig. Round pomes have a five-point crown,
    // while lemons taper to a rounded nipple on the lower end.
    for (let i = 0; i < fruta.n; i++) {
      const twig=r.de(puntas), side=alAzar(r), R=fruta.r*r.entre(.92,1.19);
      const x=twig[0]+side[0]*R, z=twig[2]+side[2]*R, y=twig[1]-R*1.82;
      const color=lin(r.de(fruta.c)), lemon=color[1]>.27, stem=lin(0x74753b);
      const at=t=>[x,y+t*R,z];
      M.tubo([twig,at(.86)], [.005,.0035], 4, stem);
      const profile=lemon?[-1.32,-1.04,-.66,0,.61,.93,1.18]:[-1.11,-.94,-.66,0,.61,.93,1.04];
      const widths=lemon?[.09,.26,.74,.94,.77,.46,.09]:[.19,.49,.86,1.08,.92,.52,.11];
      M.tubo(profile.map(at),widths.map(w=>w*R),10,color,{m:[.45,0,.1,-1],cierra:true,ao:t=>.68+.32*t});
      if(!lemon)for(let j=0;j<5;j++){
        const a=j*1.2566;
        M.tubo([at(-.94),[x+R*.29*Math.cos(a),y-1.31*R,z+R*.29*Math.sin(a)]],[.004,.0006],3,lin(0x7e3928));
      }
    }
  } else if (fruta) for (let i = 0; i < fruta.n; i++) { const g = r.de(puntas), p = suma(g, alAzar(r), grupo * 0.95), R = fruta.r, f = lin(r.de(fruta.c)); M.tubo([[p[0], p[1] - R, p[2]], [p[0], p[1] - R * 0.6, p[2]], [p[0], p[1], p[2]], [p[0], p[1] + R * 0.6, p[2]], [p[0], p[1] + R, p[2]]], [R * 0.1, R * 0.78, R, R * 0.78, R * 0.1], 7, f, { m: [0.45, 0, 0.1, -1], ao: () => 0.85 }); }
  return { M, H };
}

/** one palm frond: a folded strip with the midrib in the middle of the atlas cell */
function fronda(H, r, p, dir, largo, ancho, caida, segs, o) { const A = [0.5, 0.25, 1, 0.5], vm = 1 - 2.5 / FILAS, ini = 0.02, fin = 0.94; let q = p, d = dir; const lado = nrm(cruz(d, [0, 1, 0])), b = H.k, pl = o.pl ?? 0.42; for (let s = 0; s <= segs; s++) { const f = s / segs, up = nrm(cruz(lado, d)), u = mezcla(A[0] + ini * 0.5, A[0] + fin * 0.5, f), w = ancho * 0.5, al = o.ao * mezcla(0.55, 1, limite(f * 2.2)); for (const l of [-1, 0, 1]) { const dz = Math.abs(l) * -pl * w * 0.55 * (1 + f * 0.6); H.p.push(...q.map((x, j) => x + lado[j] * l * w + up[j] * dz)); H.n.push(...nrm([up[0] * 0.8 + lado[0] * l * 0.4, up[1] * 0.8 + lado[1] * l * 0.4 + 0.3, up[2] * 0.8 + lado[2] * l * 0.4])); H.u.push(u, vm + (l * 0.484) / FILAS); H.h.push(al, o.fase, f * f * 2.4, o.tinte); H.k++; } if (s < segs) { const k = b + s * 3; H.i.push(k, k + 1, k + 4, k, k + 4, k + 3, k + 1, k + 2, k + 5, k + 1, k + 5, k + 4); q = suma(q, d, largo / segs); d = nrm(suma(d, [0, -1, 0], caida * (0.5 + f) / segs)); } } }
/** fan-palm leaf: a pleated cone cut from the photo, with drooping tips. p is the hub, d points forward, lado sideways */
function abanicoHoja(H, r, p, d, lado, R, { ao = 1, fase = 0, tinte = 1, cae = 0.3, seca = false, n = 10, cono = 0.34 }) {
  const up = cruz(lado, d), [u0, v0, u1, v1] = Hojas.uv(seca ? 21 : 12), hv = seca ? 0.10 : 0.145, A = seca ? 1.25 : 1.9, b = H.k; const pon = (q, u, v, nor, o, ag) => { H.p.push(...q); H.n.push(...nor); H.u.push(mezcla(u0, u1, u), mezcla(v0, v1, v)); H.h.push(o, fase, ag, tinte); H.k++; };
  pon(p, 0.5, hv, nrm(suma(up, [0, 0.6, 0])), ao * 0.6, 0.1);
  for (const t of [0.52, 1]) for (let i = 0; i <= n; i++) { const th = mezcla(-A, A, i / n), s = Math.sin(th), c = Math.cos(th), lim = Math.min(0.485 / Math.max(Math.abs(s), 1e-3), c > 0 ? (0.985 - hv) / c : hv / Math.max(-c, 1e-3)), ra = nrm(suma(d.map((x) => x * c), lado, s)), rw = R * t * mezcla(0.82, 1, Math.max(0, c)), pli = (i % 2 ? 1 : -1) * 0.055 * R * t, q = suma(suma(suma(p, ra, rw), up, pli - cono * R * t * s * s), [0, -1, 0], cae * R * t * t * (0.45 + 0.55 * Math.abs(s))); pon(q, 0.5 + s * lim * t, hv + c * lim * t, nrm(suma(suma(up, ra, 0.45), [0, 0.5, 0])), ao * mezcla(0.82, 1, t), t * t * 1.8); }
  for (let i = 0; i < n; i++) { const a = b + 1 + i, e = a + n + 1; H.i.push(b, a, a + 1, a, e, e + 1, a, e + 1, a + 1); }
}
function palmera(r, { pecio = 1, hoja = 1, sesgo = 0, faldon = 0.62, curva = 1, vence = 1, alto = 8, n = 46, segs = 7, largo = 3.0, abanico = false, lados = 10, tronco = 0.2, grueso = 1, fina = false }) {
  const M = new Malla(), H = new Hojas(), N = 8, pts = [], rs = [], cx = r.entre(-0.03, 0.03) * alto * curva, cz = r.entre(-0.03, 0.03) * alto * curva, viento = (d) => (sesgo ? nrm([d[0], d[1], d[2] + sesgo * (1 - Math.max(0, d[1]) * 0.45)]) : d); for (let i = 0; i <= N; i++) { const t = i / N; pts.push([cx * t * t, t * alto - 0.1, cz * t * t]); rs.push(tronco * (abanico ? mezcla(1.35, 0.72, t ** 0.5) : 1 + 0.35 * (1 - t) ** 6 + 0.14 * t ** 8)); } M.tubo(pts, rs, lados, lin(abanico ? '#a89a86' : '#a08b72'), { m: [0.95, 0, 0, 9], uRep: 1.2, ao: (t) => mezcla(0.85, 0.6, t ** 6), cierra: true }); const top = [cx, alto - 0.15, cz];
  if (!abanico) { M.tubo([[cx, alto - 0.55, cz], [cx, alto - 0.1, cz], [cx, alto + 0.25, cz]], [tronco * 1.1, tronco * 1.5, tronco * 0.5], lados, lin('#7c6a4c'), { m: [0.95, 0, 0, 9], uRep: 1.2, ao: () => 0.55, cierra: true }); for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.39996 + r.entre(-0.2, 0.2), el = mezcla(1.35, -0.55 * vence, t ** 0.85) + r.entre(-0.08, 0.08) * (fina ? 1.8 : 1), d = viento([Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]), L = largo * hoja * r.entre(0.84, 1.12) * mezcla(0.78, 1, limite(t * 4)); const of = { ao: mezcla(1, 0.62, t), fase: r() * 6.28, tinte: mezcla(1.06, 0.80, t) * r.entre(0.94, 1.06) }, cv = mezcla(0.95, 1.25, t) * vence; if (fina) { fronda(H, r, suma(top, d, 0.12), d, L, L * 0.33, cv, segs, { ...of, pl: 0.16 }); fronda(H, r, suma(top, d, 0.12), d, L * 0.97, L * 0.31, cv, segs, { ...of, pl: 1.05, ao: of.ao * 0.82, tinte: of.tinte * 0.9 }); } else fronda(H, r, suma(top, d, 0.12), d, L, L * 0.40 * grueso, cv, segs, of); }
  } else { // fan palm: long bare stalks, loose fans that nod at the tip, and a skirt of dead leaves
    for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.39996 + r.entre(-0.35, 0.35), el = mezcla(1.38, -0.62 * vence, t ** 0.85) + r.entre(-0.14, 0.14), d = viento([Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]), L = largo * hoja * r.entre(0.74, 1.12), pec = largo * pecio * mezcla(0.22, 0.74, limite(t * 1.5)) * r.entre(0.8, 1.15), l0 = nrm(cruz(d, [0, 1, 0.01])), b0 = cruz(l0, d), ro = r.entre(-0.75, 0.75), lado = nrm(suma(l0.map((x) => x * Math.cos(ro)), b0, Math.sin(ro))), d1 = nrm(suma(d, [0, -1, 0], 0.16 + 0.22 * t)), m = suma(suma(top, d, pec), [0, -1, 0], pec * 0.10), vieja = t > 0.86 && r() < 0.7, nor = nrm(suma(d, [0, 0.8, 0]));
      if (lados > 6) M.tubo([suma(top, d, 0.06), suma(top, d, pec * 0.55), suma(m, d1, L * 0.10)], [0.022, 0.016, 0.012].map((x) => x * Math.min(1, largo)), 3, lin(vieja ? '#8a7448' : '#8f9656'), { m: [0.6, 0, 0, -1], ao: () => 0.7 });
      if (fina) { abanicoHoja(H, r, m, d1, lado, L * 0.92, { ao: mezcla(1, 0.66, t), fase: r() * 6.28, tinte: vieja ? -r.entre(1.0, 1.4) : r.entre(0.80, 1.08), cae: mezcla(0.16, 0.66, t) * r.entre(0.6, 1.4), seca: vieja, cono: r.entre(0.04, 0.26) }); continue; }
      H.carta(m, d1, lado, L * 0.98, L, 12, nor, { ao: mezcla(1, 0.72, t), aoB: 0.55, fase: r() * 6.28, agita: 1.6, tinte: vieja ? -r.entre(0.85, 1.1) : r.entre(0.84, 1.14), segs: Math.max(2, Math.min(4, segs - 2)), curva: mezcla(0.55, 1.5, t) * r.entre(0.7, 1.3) }); }
    if (alto > 2) for (let i = 0; i < Math.round(n * faldon); i++) { const a = i * 2.39996 + r.entre(-0.5, 0.5), el = -r.entre(0.95, 1.42), d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)], L = largo * r.entre(0.62, 1.0), lado = nrm([-Math.sin(a) + r.entre(-0.5, 0.5), r.entre(-0.25, 0.25), Math.cos(a) + r.entre(-0.5, 0.5)]); H.carta([top[0] + Math.cos(a) * 0.15, top[1] - 0.12 - 0.85 * r() ** 1.4, top[2] + Math.sin(a) * 0.15], d, lado, L * r.entre(0.5, 0.8) * (fina ? 1.3 : 1), L, fina ? 21 : 12, nrm([d[0] * 2, 0.35, d[2] * 2]), { ao: 0.72, aoB: 0.4, fase: r() * 6.28, agita: 0.7, tinte: fina ? -r.entre(0.85, 1.35) : -r.entre(0.7, 1.15), segs: 2, curva: 0.35 }); } }
  return { M, H };
}
/** herb clump: cards leaning out of a common foot */
function mata(r, { tile, ancho, alto, n, abre = 0.35, radio = 0.4, tinte = [0.85, 1.12], curva = 0.15, agita = 1 }) { const H = new Hojas(); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r.entre(-0.3, 0.3), q = radio * Math.sqrt(r()) * ancho * 0.5, d = nrm([Math.cos(a) * abre * r.entre(0.2, 1), 1, Math.sin(a) * abre * r.entre(0.2, 1)]), l = [Math.cos(a + 1.571 + r.entre(-0.5, 0.5)), 0, Math.sin(a + 1.571 + r.entre(-0.5, 0.5))], k = r.entre(0.8, 1.12); H.carta([Math.cos(a) * q, -0.02, Math.sin(a) * q], d, l, ancho * k, alto * k, Array.isArray(tile) ? r.de(tile) : tile, nrm([d[0] * 1.2, 1, d[2] * 1.2]), { ao: 1, aoB: 0.36, fase: r() * 6.28, agita, tinte: r.entre(...tinte), curva, segs: n>5&&tile!==8&&tile!==9?3:1 }); } return { H }; }
/** shrub or climbing mass: cards over an ellipsoid or along a wall */
function masa(r, { tile, radio, n, tam, hueco = 0.55, cae = 0.2, arriba = 0.3, plano = 1, tinte = [0.84, 1.14], base = 0 }) { const H = new Hojas(); for (let i = 0; i < n; i++) { const u = alAzar(r), k = mezcla(hueco, 1, Math.cbrt(r())), y = u[1] * k, p = [u[0] * k * radio[0], (y + 1) * radio[1] + base, u[2] * k * radio[2] * plano], f = nrm([u[0] / radio[0], (u[1] * 0.9 + 0.15) / radio[1], u[2] / radio[2]]), d = nrm(suma(suma(f, alAzar(r), 0.6), [0, 1, 0], arriba)), s = tam * r.entre(0.75, 1.2), ao = mezcla(0.4, 1, (k - hueco) / (1 - hueco)) * mezcla(0.62, 1, limite(y * 0.5 + 0.6)); H.carta(suma(p, d, -s * 0.5), d, perp(d, r), s, s, r.de(tile), nrm(suma(f, [0, 0.25, 0])), { ao, aoB: ao * 0.7, fase: r() * 6.28, tinte: r.entre(...tinte), curva: cae }); } return { H }; }
/** hedge one metre long: dense faces plus loose twigs on the edges */
function seto(r, { alto, fondo, n }) { const H = new Hojas(), [u0, v0, u1, v1] = Hojas.uv(14), c = (A, B, C, D, nor, ao) => { const b = H.k; [[A, u0, v0, ao * 0.55], [B, u1, v0, ao * 0.55], [C, u1, v1, ao], [D, u0, v1, ao]].forEach(([p, u, v, o]) => { H.p.push(...p); H.n.push(...nor); H.u.push(u, v); H.h.push(o, 0, 0.2, 1); H.k++; }); H.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }, z = fondo / 2, y = alto; c([-0.5, 0, z], [0.5, 0, z], [0.5, y, z], [-0.5, y, z], [0, 0.3, 0.95], 0.95); c([0.5, 0, -z], [-0.5, 0, -z], [-0.5, y, -z], [0.5, y, -z], [0, 0.3, -0.95], 0.95); c([-0.5, y, z], [0.5, y, z], [0.5, y, -z], [-0.5, y, -z], [0, 1, 0], 1); c([0.5, 0, z], [0.5, 0, -z], [0.5, y, -z], [0.5, y, z], [0.95, 0.3, 0], 0.9); c([-0.5, 0, -z], [-0.5, 0, z], [-0.5, y, z], [-0.5, y, -z], [-0.95, 0.3, 0], 0.9); for (let i = 0; i < n; i++) { const s = r() < 0.5 ? 1 : -1, t = r(), top = r() < 0.5, p = top ? [r.entre(-0.5, 0.5), y - 0.05, r.entre(-z, z)] : [r.entre(-0.5, 0.5), t * y, s * z * 0.96], f = top ? [0, 1, 0] : [0, 0.3, s], d = nrm(suma(f, alAzar(r), 0.6)); H.carta(suma(p, d, -0.06), d, perp(d, r), 0.26, 0.26, 15, nrm(suma(f, [0, 0.3, 0])), { ao: mezcla(0.6, 1, p[1] / y), fase: r() * 6.28, tinte: r.entre(0.8, 1.1) }); } return { H }; }

export async function crearPlantas({ T, U, renderer, calidad, grupo, sombra, poner, tirar, visto, paso, ultra, macetas }, { lado, lista }) {
  const alta = ultra || calidad === 'alta', baja = calidad === 'baja', q = { ultra: 1.5, alta: 1, media: 0.6, baja: 0.28 }[calidad], r = azar(515), msaa = !!renderer.getContext().getContextAttributes()?.antialias;
  FILAS = ultra ? 8 : 4;
  const mover = ORIGEN + 'W = mecer( W, o, aFlex );', moverH = `${ORIGEN} W = mecer( W, o, aFlex ); float vz = uViento.z, ft = sin( uTiempo * ( 3.2 + 1.3 * fract( aH.y ) ) + aH.y * 5. + o.x ) * .6 + sin( uTiempo * 7.3 + aH.y * 11. ) * .35; W += ( n * .6 + vec3( uViento.x, .25, uViento.y ) ) * ( ft * aH.z * vz * .085 );`;
  const mH = material(T, U, { nombre: 'hojas', vecinas: true, visto: true, lado: T.DoubleSide, decl: 'varying vec2 vU; varying vec4 vH; varying vec3 vT;', declV: `attribute vec4 aH; attribute vec3 aTinte; attribute float aFlex; ${MECER}`, antes: 'vU = uv; vH = aH; vT = aTinte;', mover: moverH, declF: 'uniform sampler2D uHojas, uHojasN;', cuerpo: /* glsl */`
  vec2 tp = vU * ${lado.toFixed(1)}, dx = dFdx( tp ), dy = dFdy( tp ); float mip = max( .5 * log2( max( dot( dx, dx ), dot( dy, dy ) ) ), 0. ); vec4 t = texture2D( uHojas, vU ); float a = t.a * ( 1. + mip * .26 );
  ${msaa ? 'a = ( a - .45 ) / max( fwidth( a ), 1e-3 ) + .5; if ( a < .08 ) discard; alfa = clamp( a, 0., 1. );' : 'if ( a < .45 ) discard;'}
  // Warm light passing through a fine blade, with a cooler silvery underside.
  vec3 alb = t.rgb * vT * abs( vH.w );
  float leafGreen = smoothstep(.005,.16,alb.g-alb.r*.82);
  float sunRim = pow( max(.0,dot(-V,uSolDir)),3.) * smoothstep(.04,.41,uSolDir.y);
  alb *= mix(vec3(1.), mix(vec3(.94,1.095,.96),vec3(1.27,1.29,.91),sunRim),leafGreen);
  if(!gl_FrontFacing) alb = mix(alb,alb*vec3(1.045,1.045,1.13),leafGreen);
   float lum = dot( alb, vec3( .3, .59, .11 ) ); alb = vH.w < 0. ? lum * vec3( 1.62, 1.16, .70 ) : mix( vec3( lum ), alb, 1.04 ); float alto = smoothstep( .05, .34, uSolDir.y );
  vec3 nt = texture2D( uHojasN, vU ).rgb * 2. - 1.; vec3 gn = normalize( cross( dFdx( vP ), dFdy( vP ) ) ); gn *= sign( dot( gn, V ) ); vec3 T1 = normalize( cross( vec3( 0., 1., .01 ), gn ) ), T2 = cross( gn, T1 ); N = normalize( N * 1.05 + gn * .42 + ( T1 * nt.x + T2 * nt.y ) * .55 );
  float s = min( sombraCasa(), sombraLejana( vP, normalize( vN ) * 1.6 ) ); s *= mix( .30, 1., smoothstep( .30, .95, vH.x ) ); col = iluminar( alb, N, V, vP, .80 - .23*uHumedad*leafGreen, .022, vH.x, mix( .26, .85, alto ), s * mix( .72, 1., alto ) ); col = mix( mix( vec3( dot( col, vec3( .3, .59, .11 ) ) ), col, .66 ), col, alto ) + luzCasa( alb, N ) * vH.x;` });
  const mM = materialSolido(T, U, { instancias: true, nombre: 'madera', vecinas: true, declV: `attribute float aFlex; ${MECER}`, mover });
  const dH = materialSombra(T, U, { decl: 'varying vec2 vU;', declV: `attribute vec4 aH; attribute float aFlex; ${MECER}`, antes: 'vU = uv;', mover: moverH, corte: 'if ( texture2D( uHojas, vU ).a < .40 ) discard;' }), dM = materialSombra(T, U, { declV: `attribute float aFlex; ${MECER}`, mover, lado: T.FrontSide });

  const O = new T.Object3D(); let nPlantas = 0, nHojas = 0;
  const ident = (g, o) => { if (Math.hypot(o.x, o.z) > 74) return 0; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, s = o.s ?? 1, h = b.max.y * (o.sy ?? s); if (h < 2.2) return 0; const R = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) * s * 0.8; return visto.nuevo(o.x - R, o.y + h * 0.35, o.z - R, o.x + R, o.y + h, o.z + R); };
  /** instances of one prototype; `parcela` ones also cast the house's own dynamic shadow */
  const planta = (proto, l, nombre, { flex = 0.004, parcela = false, sombras = true } = {}) => {
    if (!l.length) return undefined; nPlantas += l.length; const trozos = []; if (proto.H) { nHojas += (proto.H.i.length / 6) * l.length; trozos.push([proto.gH ??= proto.H.geometria(T), mH, dH, 'hojas']); } if (proto.M) trozos.push([proto.gM ??= proto.M.geometria(T), mM, dM, 'madera']);
    for (const [g0, m, d, s] of trozos) { const g = g0.clone(), n = l.length, im = new T.InstancedMesh(g, m, n), t = new Float32Array(n * 3), f = new Float32Array(n).fill(flex), id = new Float32Array(n); l.forEach((o, i) => { O.position.set(o.x, o.y, o.z); O.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0); O.scale.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1); O.updateMatrix(); im.setMatrixAt(i, O.matrix); t.set(s === 'madera' ? [1, 1, 1] : o.c ?? [1, 1, 1], i * 3); id[i] = parcela ? 0 : (o.id ??= ident(g0, o)); }); g.setAttribute('aId', new T.InstancedBufferAttribute(id, 1)); g.setAttribute('aTinte', new T.InstancedBufferAttribute(t, 3)); g.setAttribute('aFlex', new T.InstancedBufferAttribute(f, 1)); im.name = `${nombre}-${s}`; im.frustumCulled = false; im.receiveShadow = true; im.castShadow = parcela; im.customDepthMaterial = d; if (s === 'hojas') im.renderOrder = 3; poner(im, { sombraCon: sombras ? d : null }); }
    return paso(); // one species, one breath
  };
  const tono = (a = 0.10) => { const k = r.entre(1 - a, 1 + a); return [k * r.entre(0.95, 1.06), k, k * r.entre(0.92, 1.04)]; }, en = (x, z, o = {}) => ({ x, y: altura(x, z) - 0.02, z, ry: r() * 6.28, c: tono(), ...o });

  // prototypes
  const P = {}; const nC = (n) => Math.max(26, Math.round(n * q));
  const proto = { olivo: () => arbol(azar(31), { cartas: nC(1500), tam: alta ? 0.40 : 0.52, retorcido: 2.6, tronco: 0.115, altoTronco: 0.95, ramas: 3, niveles: 3, abre: 0.72, copa: [1.45, 1.1, 1.45], lados: baja ? 5 : 8 }), olivo2: () => arbol(azar(77), { cartas: nC(1350), tam: alta ? 0.40 : 0.52, retorcido: -3.1, tronco: 0.13, altoTronco: 0.8, ramas: 4, niveles: 3, abre: 0.8, copa: [1.55, 1.0, 1.5], lados: baja ? 5 : 8 }), olivito: () => arbol(azar(12), { alto: 1.6, cartas: nC(420), tam: 0.25, tronco: 0.022, altoTronco: 0.62, ramas: 4, niveles: 2, abre: 0.6, copa: [0.42, 0.42, 0.42], grupo: 0.2, lados: 5 }), granado: () => arbol(azar(45), { alto: 2.6, cartas: nC(900), tam: 0.30, tronco: 0.05, altoTronco: 0.5, ramas: 4, niveles: 3, abre: 0.62, tile: [15], copa: [1.05, 0.95, 1.05], grupo: 0.34, lados: 6, color: '#a08a70', fruta: { n: baja ? 5 : 13, r: 0.042, c: ['#a8322a', '#c0492f', '#8e2a2c'] } }), limonero: () => arbol(azar(46), { alto: 2.7, cartas: nC(1050), tam: 0.31, tronco: 0.05, altoTronco: 0.75, ramas: 4, niveles: 3, abre: 0.6, tile: [2], copa: [1.0, 0.95, 1.0], grupo: 0.34, lados: 6, color: '#9a927f', fruta: { n: baja ? 7 : 24, r: 0.036, c: ['#e8c23a', '#f0cf52', '#dcb52e'] } }), ficus: () => arbol(azar(52), { alto: 6.4, cartas: nC(1250), tam: 0.62, tronco: 0.16, altoTronco: 2.3, ramas: 4, niveles: 3, abre: 0.62, tile: [2], copa: [2.4, 1.9, 2.4], grupo: 0.85, lados: baja ? 5 : 7, color: '#b3aca0' }), tipuana: () => arbol(azar(53), { alto: 7.6, cartas: nC(1500), tam: 0.56, tronco: 0.15, altoTronco: 2.7, ramas: 3, niveles: 3, abre: 0.85, tile: [15], copa: [3.1, 1.7, 3.1], grupo: 1.0, lados: 7, color: '#8f8475' }), ficusL: () => arbol(azar(62), { alto: 6.2, cartas: baja ? 26 : alta ? 50 : 64, tam: baja ? 2.6 : alta ? 2.08 : 1.9, tronco: 0.16, altoTronco: 2.1, ramas: 3, niveles: 1, tile: [2], copa: [2.3, 1.8, 2.3], grupo: 1.1, lados: alta || baja ? 4 : 5, color: '#a39b8c' }), tipuL: () => arbol(azar(63), { alto: 7.2, cartas: baja ? 26 : alta ? 50 : 64, tam: baja ? 2.7 : alta ? 2.18 : 2.0, tronco: 0.15, altoTronco: 2.5, ramas: 3, niveles: 1, tile: [15], copa: [2.8, 1.7, 2.8], grupo: 1.2, lados: alta || baja ? 4 : 5, color: '#8f8475' }), datil: () => palmera(azar(21), { n: baja ? 20 : alta ? 52 : 38, segs: baja ? 3 : alta ? 8 : 6, grueso: baja ? 1.5 : 1, lados: baja ? 6 : 12 }), datilL: () => palmera(azar(21), { n: 22, segs: 4, grueso: 1.5, lados: 6 }), wash: () => palmera(azar(22), { abanico: true, alto: 10.5, n: baja ? 22 : 40, largo: 1.5, tronco: 0.17, segs: baja ? 4 : 6, lados: baja ? 6 : 10 }), ...(alta && !ultra ? { washB: () => palmera(azar(222), { abanico: true, alto: 11.8, n: 27, largo: 1.5, pecio: 1.5, hoja: 0.92, faldon: 0.4, tronco: 0.16, segs: 6, lados: 9, curva: 2.8, sesgo: 0.34, vence: 1.2 }), datilB: () => palmera(azar(121), { n: 36, segs: 7, lados: 10, alto: 9.2, curva: 2.6, vence: 1.35, hoja: 1.1, sesgo: 0.22 }) } : {}), enana: () => palmera(azar(23), { abanico: true, alto: 0.45, n: baja ? 14 : 24, largo: 0.62, tronco: 0.09, segs: 6, lados: 8 }), cipres: () => { const H = new Hojas(), k = azar(24), n = nC(330); for (let i = 0; i < n; i++) { const t = k() ** 0.85, R = 0.62 * Math.sin(Math.min(1, t * 1.25 + 0.16) * 2.6) ** 0.8 * (1 - t * 0.55), a = k() * 6.28, d = nrm([Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35]), p = [Math.cos(a) * R * 0.72, t * 6.6 + 0.1, Math.sin(a) * R * 0.72], s = k.entre(0.75, 1.15); H.carta(p, d, [-Math.sin(a), 0, Math.cos(a)], s * 0.8, s * 1.15, 3, nrm([Math.cos(a), 0.3, Math.sin(a)]), { ao: 1, aoB: 0.45, fase: k() * 6, agita: 0.5, tinte: k.entre(0.8, 1.1) }); } return { H }; }, lavanda: () => mata(azar(1), { tile: 6, ancho: 0.52, alto: 0.46, n: baja ? 3 : 7, abre: 0.5 }), romero: () => mata(azar(2), { tile: 7, ancho: 0.50, alto: 0.46, n: baja ? 3 : 8, abre: 0.6, agita: 0.5 }), geranio: () => mata(azar(3), { tile: 13, ancho: 0.42, alto: 0.40, n: baja ? 3 : 7, abre: 0.5, agita: 0.5 }), tomillo: () => masa(azar(4), { tile: [7, 15], radio: [0.17, 0.10, 0.17], n: baja ? 14 : 60, tam: 0.12 }), hierba: () => mata(azar(5), { tile: 8, ancho: 0.50, alto: 0.34, n: baja ? 2 : 4, abre: 0.4, agita: 1.4 }), seca: () => mata(azar(6), { tile: 9, ancho: 0.8, alto: 0.6, n: baja ? 2 : 4, abre: 0.45, agita: 1.6 }), jazmin: () => masa(azar(7), { tile: [15, 5], radio: [0.30, 0.5, 0.30], n: nC(240), tam: 0.2 }), bugan: () => masa(azar(8), { tile: [4, 4, 4, 5], radio: [0.62, 0.62, 0.62], n: nC(430), tam: 0.34, cae: 0.45 }), buganB: () => masa(azar(9), { tile: [4, 4, 5], radio: [0.5, 0.62, 0.17], n: nC(300), tam: 0.32, cae: 0.5, hueco: 0.35 }), arbusto: () => masa(azar(10), { tile: [15, 2], radio: [0.62, 0.45, 0.62], n: baja ? 22 : alta ? 78 : nC(110), tam: alta ? 0.50 : 0.42 }), seto: () => seto(azar(11), { alto: 1, fondo: 0.62, n: baja ? 4 : 26 }) };
  if (ultra) Object.assign(proto, { // finer near the house, lighter far away, and every species with its own leaf
    datil: () => palmera(azar(21), { n: 54, segs: 8, lados: 12, fina: true, hoja: 1.08 }), datilB: () => palmera(azar(121), { n: 42, segs: 8, lados: 12, fina: true, alto: 9.2, curva: 2.6, vence: 1.35, hoja: 1.12, sesgo: 0.22 }),
    wash: () => palmera(azar(22), { abanico: true, alto: 10.5, n: 28, largo: 1.35, pecio: 1.75, hoja: 0.88, faldon: 0.9, tronco: 0.17, segs: 6, lados: 12, fina: true }), washB: () => palmera(azar(222), { abanico: true, alto: 11.8, n: 22, largo: 1.35, pecio: 2.0, hoja: 0.86, faldon: 0.35, tronco: 0.16, segs: 6, lados: 12, fina: true, curva: 2.8, sesgo: 0.34, vence: 1.25 }), washC: () => palmera(azar(322), { abanico: true, alto: 8.6, n: 25, largo: 1.35, pecio: 1.5, hoja: 0.98, faldon: 2.0, tronco: 0.20, segs: 6, lados: 12, fina: true, curva: 1.4, vence: 0.7 }), enana: () => palmera(azar(23), { abanico: true, alto: 0.45, n: 26, largo: 0.6, tronco: 0.09, segs: 6, lados: 8, fina: true }),
    granado: () => arbol(azar(45), { alto: 2.6, cartas: 1100, tam: 0.32, tronco: 0.05, altoTronco: 0.5, ramas: 4, niveles: 3, abre: 0.62, tile: [17], copa: [1.05, 0.95, 1.05], grupo: 0.34, lados: 7, color: '#a08a70', tonos: [0.8, 1.2], fruta: { n: 9, r: 0.042, c: ['#a8322a', '#c0492f', '#8e2a2c'] } }), limonero: () => arbol(azar(46), { alto: 2.7, cartas: 1250, tam: 0.33, tronco: 0.05, altoTronco: 0.75, ramas: 4, niveles: 3, abre: 0.6, tile: [16], copa: [1.0, 0.95, 1.0], grupo: 0.34, lados: 7, color: '#9a927f', tonos: [0.68, 1.02], fruta: { n: 30, r: 0.036, c: ['#e8c23a', '#f0cf52', '#dcb52e'] } }),
    ficus: () => arbol(azar(52), { alto: 6.4, cartas: 1750, tam: 0.54, tronco: 0.16, altoTronco: 2.3, ramas: 4, niveles: 3, abre: 0.62, tile: [2], copa: [2.4, 1.9, 2.4], grupo: 0.85, lados: 8, color: '#b3aca0' }), ficusM: () => arbol(azar(54), { alto: 6.3, cartas: 620, tam: 0.86, tronco: 0.16, altoTronco: 2.2, ramas: 4, niveles: 2, abre: 0.62, tile: [2], copa: [2.4, 1.9, 2.4], grupo: 0.95, lados: 6, color: '#b3aca0' }),
    tipuana: () => arbol(azar(53), { alto: 7.6, cartas: 2000, tam: 0.50, tronco: 0.15, altoTronco: 2.7, ramas: 3, niveles: 3, abre: 0.85, tile: [15], copa: [3.1, 1.7, 3.1], grupo: 1.0, lados: 8, color: '#8f8475', tonos: [0.56, 0.84] }), tipuanaM: () => arbol(azar(55), { alto: 7.4, cartas: 700, tam: 0.84, tronco: 0.15, altoTronco: 2.6, ramas: 4, niveles: 2, abre: 0.85, tile: [15], copa: [3.0, 1.7, 3.0], grupo: 1.1, lados: 6, color: '#8f8475', tonos: [0.56, 0.84] }), ficusL: () => arbol(azar(62), { alto: 6.2, cartas: 44, tam: 2.2, tronco: 0.16, altoTronco: 2.1, ramas: 3, niveles: 1, tile: [2], copa: [2.3, 1.8, 2.3], grupo: 1.1, lados: 3, color: '#a39b8c' }), tipuL: () => arbol(azar(63), { alto: 7.2, cartas: 44, tam: 2.3, tronco: 0.15, altoTronco: 2.5, ramas: 3, niveles: 1, tile: [15], copa: [2.8, 1.7, 2.8], grupo: 1.2, lados: 3, color: '#8f8475', tonos: [0.56, 0.84] }),
    olivoM: () => arbol(azar(32), { cartas: 1000, tam: 0.47, retorcido: 2.4, tronco: 0.12, altoTronco: 0.95, ramas: 3, niveles: 3, abre: 0.72, copa: [1.45, 1.1, 1.45], lados: 7 }), tamarisco: () => arbol(azar(64), { alto: 2.9, cartas: 420, tam: 0.78, tronco: 0.09, altoTronco: 0.5, ramas: 4, niveles: 2, abre: 0.85, tile: [20], copa: [1.5, 1.0, 1.4], grupo: 0.6, lados: 6, color: '#7a6a58', tonos: [0.85, 1.35], cae: 0.35 }),
    lavanda: () => mata(azar(1), { tile: 6, ancho: 0.46, alto: 0.46, n: 12, abre: 0.62 }), romero: () => mata(azar(2), { tile: 7, ancho: 0.48, alto: 0.46, n: 12, abre: 0.7, agita: 0.5 }), geranio: () => mata(azar(3), { tile: 13, ancho: 0.36, alto: 0.40, n: 11, abre: 0.75, agita: 0.5 }), jazmin: () => masa(azar(7), { tile: [22], radio: [0.30, 0.5, 0.30], n: 260, tam: 0.24 }), bugan: () => masa(azar(8), { tile: [4, 18, 4, 5], radio: [0.62, 0.62, 0.62], n: 620, tam: 0.30, cae: 0.45 }), buganB: () => masa(azar(9), { tile: [4, 18, 4, 5], radio: [0.5, 0.62, 0.17], n: 460, tam: 0.28, cae: 0.5, hueco: 0.35 }),
    arbusto: () => masa(azar(10), { tile: [15, 2, 16], radio: [0.62, 0.45, 0.62], n: 170, tam: 0.40, tinte: [0.6, 1.0] }), hibisco: () => masa(azar(13), { tile: [19, 16, 19, 16], radio: [0.55, 0.6, 0.55], n: 190, tam: 0.36, tinte: [0.7, 1.05] }), arbustoL: () => masa(azar(14), { tile: [20, 20, 16], radio: [0.62, 0.45, 0.62], n: 42, tam: 0.74, tinte: [0.8, 1.25] }), balcon: () => masa(azar(15), { tile: [23, 22, 16], radio: [0.15, 0.13, 0.15], n: 13, tam: 0.27 }), parra: () => masa(azar(16), { tile: [5, 16, 5], radio: [0.75, 0.16, 0.62], n: 120, tam: 0.30, cae: 0.4, tinte: [0.6, 0.95] }), cubre: () => masa(azar(17), { tile: [23], radio: [0.5, 0.09, 0.5], n: 9, tam: 0.62, arriba: 0.9, tinte: [0.8, 1.1] }),
  });
  else Object.assign(proto, { balcon: () => masa(azar(15), { tile: [2], radio: [0.15, 0.13, 0.15], n: 10, tam: 0.26 }), parra: () => masa(azar(16), { tile: [5, 2], radio: [0.75, 0.16, 0.62], n: 60, tam: 0.36, cae: 0.4, tinte: [0.6, 0.95] }) }); // the neighbours' pots, with the leaves of the common sheet
  const p = (n) => (P[n] ??= proto[n]()), ALTO = { olivo: 3.4, olivito: 1.6, granado: 2.6, limonero: 2.7, enana: 1.3, lavanda: 0.46, romero: 0.46, geranio: 0.40, tomillo: 0.2, jazmin: 1.0, bugan: 1.24, buganB: 1.24, hierba: 0.34, seca: 0.6 };

  // inside the plot: places given by the house
  const L = {}, mete = (n, o) => (L[n] ??= []).push({ ry: r() * 6.28, c: tono(0.08), ...o }), limpio = (s) => (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  for (const h of lista) {
    if (h.detalle && baja) continue; // extra planting that the light version leaves out
    const t = limpio(h.tipo), nota = limpio(h.nota), esp = limpio(h.especie);
    if (t === 'franja') { const lx = h.x1 - h.x0, lz = h.z1 - h.z0, gr = esp.includes('gram'), paso = (gr ? 0.30 : 0.36) * (baja ? 1.9 : 1), nx = Math.max(1, Math.round(lx / paso)), nz = Math.max(1, Math.round(lz / paso)), mix = esp.includes('romero') && esp.includes('lavanda'); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = h.x0 + ((i + 0.5 + r.entre(-0.28, 0.28)) / nx) * lx, z = h.z0 + ((j + 0.5 + r.entre(-0.28, 0.28)) / nz) * lz, e = gr ? (r() < 0.8 ? 'hierba' : 'seca') : mix ? (Math.sin(x * 1.9 + j * 0.8) > 0.1 ? 'romero' : 'lavanda') : esp.includes('geranio') ? 'geranio' : esp.includes('romero') ? 'romero' : 'lavanda', k = r.entre(0.78, 1.15) * (gr ? (e === 'seca' ? 0.62 : 1) : 1) * (baja ? 1.35 : 1) * Math.min(1, 0.55 + Math.min(lx, lz)); mete(e, { x, y: h.y, z, s: k }); } continue; }
    if (t === 'seto') { const n = Math.max(1, Math.round(h.x1 - h.x0)); for (let i = 0; i < n; i++) mete('seto', { x: h.x0 + i + 0.5, y: h.y, z: h.z0, sy: h.alto ?? 1, ry: 0 }); continue; }
    if (t === 'buganvilla-muro') { const lx = h.x1 - h.x0, lz = h.z1 - h.z0, n = Math.max(2, Math.round(Math.max(lx, lz) / 0.62)), eje = lz > lx; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) mete('buganB', { x: mezcla(h.x0, h.x1, (i + 0.5) / n), z: mezcla(h.z0, h.z1, (i + 0.5) / n), y: h.y + j * 1.0, s: r.entre(0.9, 1.15), ry: (eje ? Math.PI / 2 : 0) + (r() < 0.5 ? Math.PI : 0) }); continue; }
    const e = t === 'arbol' ? (nota.includes('granado') ? 'granado' : nota.includes('limon') ? 'limonero' : r() < 0.5 ? 'olivo' : 'olivo2') : t === 'olivo' ? 'olivito' : t.startsWith('palmera') ? 'enana' : t === 'jazmin' ? 'jazmin' : t.startsWith('bugan') ? (nota.includes('muro') ? 'buganB' : 'bugan') : ALTO[t] ? t : 'geranio', a = ALTO[e === 'olivo2' ? 'olivo' : e] ?? 1, s = (h.alto ?? a) / a, o = { x: h.x, y: h.y, z: h.z, s }; if (e === 'buganB') o.ry = Math.PI / 2; if (['geranio', 'romero', 'lavanda', 'tomillo'].includes(e)) { const k = Math.max(s, (h.radio ?? 0.15) / 0.24); mete(e, { ...o, sx: k, sz: k, sy: s }); } else mete(e, o);
  }
  const FLEX = { olivo: 0.006, olivo2: 0.006, granado: 0.008, limonero: 0.006, olivito: 0.02, bugan: 0.02, buganB: 0.015, lavanda: 0.35, romero: 0.12, geranio: 0.15, hierba: 0.5, seca: 0.35, enana: 0.01, jazmin: 0.02, tomillo: 0.05, seto: 0.004 }; for (const [n, l] of Object.entries(L)) await planta(p(n), l, `parcela-${n}`, { parcela: true, flex: FLEX[n] ?? 0.01 });

  // pots on the neighbours' balconies and along their entrances
  if (macetas.length) { const g = [], j = [], b = []; for (const m of macetas) { const o = { x: m.x, y: m.y, z: m.z, ry: r() * 6.28, s: m.s, c: tono(0.1) }; (m.vid ? b : r() < 0.6 ? g : j).push(o); } await planta(p('geranio'), g, 'macetas-geranio', { flex: 0.1, sombras: false }); await planta(p('balcon'), j, 'macetas-verde', { flex: 0.03, sombras: false }); await planta(p('parra'), b.map((o) => ({ ...o, s: o.s * 0.5 })), 'parra', { flex: 0.01 }); }

  // planters of the promenade, and weeds that live in the joint at the foot of the wall
  if (alta) {
    const ro = [], la = [], hi = [], ma = []; for (const x of JARDINERAS) if (Math.abs(x) < (ultra ? 120 : 70)) for (let i = 0; i < 15; i++) { const u = (i + 0.5) / 15, e = r(), o = { x: x - 1.12 + u * 2.24 + r.entre(-0.05, 0.05), y: SUELO + 0.35, z: -23.3 + r.entre(-0.2, 0.2), ry: r() * 6.28, c: tono(0.12) }; if (e < 0.42) la.push({ ...o, s: r.entre(0.85, 1.2) }); else if (e < 0.8) ro.push({ ...o, s: r.entre(0.8, 1.25) }); else hi.push({ ...o, s: r.entre(0.8, 1.2) }); }
    for (let i = 0; i < (ultra ? 110 : 70); i++) { const x = r.entre(-60, 60); if ([-22, 48].some((e) => Math.abs(x - e) < 2)) continue; ma.push({ x, y: SUELO - 0.01, z: -31.05 + r() ** 2 * 0.10, ry: r() * 6.28, s: r.entre(0.22, 0.62), c: tono(0.2) }); }
    await planta(p('lavanda'), la, 'paseo-lavanda', { flex: 0.35 }); await planta(p('romero'), ro, 'paseo-romero', { flex: 0.12 }); await planta(p('hierba'), [...hi, ...ma.filter((_, i) => i % 3)], 'paseo-hierba', { flex: 0.5 }); await planta(p('seca'), ma.filter((_, i) => !(i % 3)), 'paseo-seca', { flex: 0.4 });
  }
  // seafront palms, leaving the sea view of the house free
  const alcance = baja ? 150 : alta ? 330 : 240, cruces = TRANSV.flatMap((c) => [-c, c]), cerca = (x) => Math.min(...cruces.map((c) => Math.abs(x - c))), da = [], wa = []; for (let x = -alcance + 5.5; x < alcance; x += 11) { const g = Math.round((x - 5.5) / 11) * 11 + 5.5; if (g > -14 && g < 10) continue; (Math.floor(g / 55) % 2 ? wa : da).push(en(g + r.entre(-0.3, 0.3), -23.3, { s: r.entre(0.84, 1.1), rx: 0.022 + 0.055 * Math.sin(g * 1.7), rz: 0.060 * Math.sin(g * 2.9 + 1) })); }
  const ocupa = [], libre = (x, z, d) => { if (ocupa.some(([a, b, c]) => Math.hypot(a - x, b - z) < d + c)) return false; ocupa.push([x, z, d * 0.5]); return true; }, camino = (x, z) => Math.min(Math.abs(z - (46 + 7 * Math.sin(x * 0.085))) - 1.5, Math.abs(x - 5 - 9 * Math.sin(z * 0.07)) - 1.3, Math.hypot(x + 14, z - 34) - 6.5, Math.hypot(x - 15, z - 58) - 4);
  const cer = { ficus: [], tipuana: [], olivo: [], olivo2: [], cipres: [] }, lej = { ficusL: [], tipuL: [] }; ocupa.push([15, 24, 5], [-7.3,67.4,4.3], [.3,67.4,4.3]); // clear the two market entrances
  // park
  for (let i = 0; i < 900 && ocupa.length < (baja ? 18 : 36); i++) { const x = r.entre(-25.5, 25.5), z = r.entre(25.5, 67), d = camino(x, z); if (d < 1.2 || !libre(x, z, 3.0)) continue; const e = r(); if (e < 0.18) da.push(en(x, z, { s: r.entre(0.6, 0.95) })); else if (e < 0.5) cer.ficus.push(en(x, z, { s: r.entre(0.62, 0.95) })); else if (e < 0.74) cer.tipuana.push(en(x, z, { s: r.entre(0.6, 0.85) })); else cer[r() < 0.5 ? 'olivo' : 'olivo2'].push(en(x, z, { s: r.entre(1.05, 1.45) })); }
  // Avenue openings and sightlines from the market stay clear. The
  // additions have their own placement RNG so the existing park is intact.
  const groveRand=azar(7129), grove=[[],[]], reservations=ocupa.slice();
  const stations=[
    [11.5,46.75,1],[5.98,59.52,0],[19.18,47.92,0],[7.88,45.38,0],[-3.14,40.58,1],
    [13,63.38,1],[6.17,27.69,0],
    [-8.34,55.18,0],[9.37,32.22,1],[-11.65,45.87,0],[-19.49,57.68,1],
    [-3.88,27.48,0],[18.06,37.95,1],[24.16,48.88,0],[14.54,30.83,1],
    [-21.71,33.06,0],[19.56,41.39,1],[-8.05,28.92,0],[23.09,26.39,1]
  ];
  // Ultra uses a different seed sequence for the pre-existing
  // trees. Try extra gaps there only, without moving the established grove.
  if(ultra){
    const fill=azar(12318);
    const seats=[[-8,43],[-21,40],[9,49],[14,53],[18,60],[-4,36],[1,60]];
    for(let i=0;i<520;i++){
      const x=fill.entre(-24.6,24.6),z=fill.entre(26.2,64.3);
      if(camino(x,z)<2.42 || (z>58&&x>-14&&x<6) ||
        seats.some(([a,b])=>Math.hypot(a-x,b-z)<3.1))continue;
      stations.push([x,z,i%2]);
    }
  }
  for(const [x,z,species] of stations){
    if(grove[0].length+grove[1].length >= (baja?4:ultra?16:alta?12:8))break;
    if(camino(x,z)<1.48 || reservations.some(([a,b])=>Math.hypot(a-x,b-z)<3.61))continue;
    const k=groveRand.entre(.82,1.06);
    reservations.push([x,z]);
    grove[species].push({x,z,y:altura(x,z)-.044,ry:groveRand()*6.28,s:k,
      c:species?[.83,.94,.79]:[.95,1.03,1.14]});
  }
  const fineForks=baja?0:ultra?4:alta?3:2;
  for(const [i,list] of grove.entries()){
    if(!list.length)continue;
    const growth={niveles:baja?2:alta?4:3,ramillas:fineForks,lados:baja?5:9};
    const tree=i===0 ? arbol(azar(1163),{...growth,alto:3.85,tronco:.124,altoTronco:1.18,
      retorcido:2.83,ramas:4,abre:.9,copa:[1.78,1.21,1.7],grupo:.48,
      cartas:baja?238:ultra?2090:alta?1420:760,tam:baja?.57:.35,tile:[0,1],
      cae:.31,tonos:[.68,.98],color:'#978778'}) :
      arbol(azar(1325),{...growth,alto:4.84,tronco:.18,altoTronco:1.62,
        ramas:5,abre:1.27,sube:.14,copa:[2.31,1.38,2.12],grupo:.58,
        cartas:baja?315:ultra?2430:alta?1680:915,tam:baja?.71:.47,tile:[2,15],
        tonos:[.58,.81],hojaArriba:.19,cae:.38,color:'#735445'});
    await planta(tree,list,i===0?'bosque-olivos':'bosque-algarrobos',{flex:.0031});
    tree.gM?.dispose();tree.gH?.dispose();
  }
  const grass=pradera({T,U,grupo,poner,tirar,calidad},camino);
  // street trees
  const calle = (x, z, s) => { const d = Math.hypot(x, z); if (d < (baja ? 40 : alta ? 64 : 52)) (r() < 0.5 ? cer.ficus : cer.tipuana).push(en(x, z, { s })); else lej[r() < 0.5 ? 'ficusL' : 'tipuL'].push(en(x, z, { s })); };
  for (let x = -alcance; x < alcance; x += 8.5) { if (cerca(x) < 9) continue; if (Math.abs(x) > 26) calle(x, 10.9, r.entre(0.6, 0.85)); if (Math.abs(x) > 30 || Math.abs(x - 15) > 8) calle(x + 2, 21.9, r.entre(0.62, 0.9)); if (Math.abs(x) > 44 && r() < 0.7) calle(x + 4, -9.2, r.entre(0.55, 0.75)); }
  for (const c of cruces) if (Math.abs(c) < (baja ? 60 : 300)) for (const s of [-1, 1]) for (let z = 27; z < 96; z += 9.5) if (r() < 0.85) calle(c + s * 5.4, z + r.entre(-0.5, 0.5), r.entre(0.6, 0.9));
  const nl = { ultra: 900, alta: 900, media: 480, baja: 16 }[calidad]; for (let i = 0; i < nl; i++) { const x = r.entre(-1, 1) * r.entre(60, 700), z = r() < 0.2 ? r.entre(-8.5, 11) : r.entre(112, 560), d = Math.abs(((Math.abs(x) - 34 + 39) % 78) - 39); const px = d < 4.4 ? x + 7 : x; if (Math.hypot(px, z) < 112) continue; lej[r() < 0.5 ? 'ficusL' : 'tipuL'].push(en(px, z, { s: r.entre(0.6, 1.05) })); }
  // gardens next door
  for (const s of [1, -1]) { cer.olivo.push(en(s * 11.9, 6.6, { s: 0.95 })); cer.ficus.push(en(s * 26.6, 5.6, { s: 0.62 })); da.push(en(s * 26.3, -6.0, { s: 0.62 })); if (s > 0) for (const z of [-2.6, -0.9, 0.8]) cer.cipres.push(en(26.9, z, { s: r.entre(0.6, 0.72) })); const st = []; for (let z = -6.6; z < 8.6; z += 0.98) st.push({ x: s * 10.95, y: SUELO - 0.02, z, ry: Math.PI / 2, sy: 1.55 + r.entre(-0.05, 0.05), c: tono(0.06) }); await planta(p('seto'), st, 'vecinos-seto', { flex: 0.002 }); const bu = []; for (const x of s > 0 ? [13.2, 14.1, 15.2] : [13.4, 20.2, 21.0]) bu.push({ x: s * x, y: SUELO + 0.72, z: 9.2, s: r.entre(0.85, 1.1), ry: r() < 0.5 ? 0 : Math.PI, c: tono(0.05) }); await planta(p('buganB'), bu, 'vecinos-buganvilla', { flex: 0.01 }); const ar = []; for (let i = 0; i < 9; i++) ar.push(en(s * r.entre(12, 27), r() < 0.5 ? r.entre(7.2, 8.6) : r.entre(-7.2, -6.8), { s: r.entre(0.5, 0.95) })); if (ultra) { await planta(p('arbusto'), ar.filter((_, i) => i % 2), 'vecinos-arbustos', { flex: 0.01 }); await planta(p('hibisco'), ar.filter((_, i) => !(i % 2)), 'vecinos-hibiscos', { flex: 0.01 }); } else await planta(p('arbusto'), ar, 'vecinos-arbustos', { flex: 0.01 }); }
  { const lejos = (o) => Math.hypot(o.x, o.z) > (alta ? 88 : 60), c1 = da.filter((o) => !lejos(o)), c2 = da.filter(lejos); if (proto.datilB) { const dos = (o) => Math.abs(Math.round(o.x / 11)) % 2 === 1; await planta(p('datil'), c1.filter((o) => !dos(o)), 'palmeras-datileras', { flex: 0.0032 }); await planta(p('datilB'), c1.filter(dos), 'palmeras-datileras2', { flex: 0.0036 }); } else await planta(p('datil'), c1, 'palmeras-datileras', { flex: 0.0032 }); if (c2.length) await planta(p(baja ? 'datil' : 'datilL'), c2, 'palmeras-lejos', { flex: 0.0032 }); } { const q = proto.washC ? ['wash', 'washB', 'washC'] : proto.washB ? ['wash', 'washB'] : ['wash']; for (const [k, n] of q.entries()) await planta(p(n), wa.filter((_, i) => (i * 2 + (i >> 1)) % q.length === k), k ? `palmeras-abanico${k + 1}` : 'palmeras-abanico', { flex: 0.0024 }); } for (const [n, l] of Object.entries(cer)) { const lejos = (o) => ultra && n !== 'cipres' && Math.hypot(o.x - 5, o.z - 10) > 34; await planta(p(n), l.filter((o) => !lejos(o)), `arboles-${n}`, { flex: 0.0028 }); const m = l.filter(lejos); if (m.length) await planta(p(n.startsWith('olivo') ? 'olivoM' : `${n}M`), m, `arboles-${n}-medios`, { flex: 0.0028 }); await paso(); } for (const [n, l] of Object.entries(lej)) await planta(p(n), l, `arboles-${n}`, { flex: 0.0022 });
  // bluff and dune plants
  { const h = [], s = [], a = [], ro = [], n = { ultra: 6500, alta: 3600, media: 1700, baja: 370 }[calidad]; for (let i = 0; i < n; i++) { const x = r.norm() * 62 + r.entre(-40, 40), z = r.entre(-43, -32.3); if (cruces && [-118, -22, 48, 132].some((e) => Math.abs(x - e) < 2.2)) continue; const e = r(), y = altura(x, z) - 0.04, o = { x, y, z, ry: r() * 6.28, c: tono(0.16) }; if (e < 0.46) h.push({ ...o, s: r.entre(0.6, 1.25) }); else if (e < 0.86) s.push({ ...o, s: r.entre(0.5, 1.15) }); else if (e < 0.93) ro.push({ ...o, s: r.entre(0.9, 1.7) }); else a.push({ ...o, s: r.entre(0.45, 1.1) }); } for (let i = 0; i < n * 0.026; i++) { const x0 = r.norm() * 90, z0 = -46.5 - Math.abs(r.norm()) * 1.7, k = 1 + Math.floor(r() * 5); for (let j = 0; j < k; j++) { const x = x0 + r.norm() * 0.7, z = Math.min(-46.45, z0 + r.norm() * 0.45); if (ESCALERAS.some((e) => Math.abs(x - e) < 3.4)) continue; s.push({ x, y: altura(x, z) - 0.05, z, ry: r() * 6.28, s: r.entre(0.35, 0.95), c: [1.02, 1, 0.9] }); } } /* clumps in the lee of the wall, the open sand stays bare */ for (let i = 0; i < n * 0.10; i++) { const x = r.entre(-26, 26), z = r.entre(23, 69.5); if (camino(x, z) < 0.2) continue; h.push({ x, y: altura(x, z) - 0.03, z, ry: r() * 6.28, s: r.entre(0.35, 0.7), c: tono() }); } // Cull tufts only after sampling so the seeds of the other gardens are unchanged.
  const grassClumps=h.filter(({x,z})=>z<0||Math.min(lawnMargin(x,z),camino(x,z))>.39);
  await planta(p('hierba'), grassClumps, 'talud-hierba', { flex: 0.5, sombras: false }); await planta(p('seca'), s, 'talud-seca', { flex: 0.35, sombras: false }); if (ultra) { await planta(p('arbustoL'), a.filter((_, i) => i % 5 < 3), 'talud-arbustos', { flex: 0.02 }); await planta(p('cubre'), a.filter((_, i) => i % 5 > 2).flatMap((o) => [o, { ...o, x: o.x + 0.8 * o.s, z: o.z + 0.2, y: altura(o.x + 0.8 * o.s, o.z + 0.2) - 0.04, ry: o.ry + 2 }]), 'talud-flor', { flex: 0.004, sombras: false }); const ta = []; for (const [x, z, k] of [[-31, -35, 1], [-37, -38.5, 0.8], [25, -36.5, 0.9], [38, -34.5, 1.1], [43, -38, 0.85], [-64, -35, 1.1], [-72, -38, 0.9], [70, -36, 1], [88, -34.8, 0.9], [-96, -36, 1.05]]) ta.push({ x, y: altura(x, z) - 0.1, z, s: k, ry: x, c: tono(0.1) }); await planta(p('tamarisco'), ta, 'talud-tamariscos', { flex: 0.008 }); } else await planta(p('arbusto'), a, 'talud-arbustos', { flex: 0.02 }); await planta(p('romero'), ro, 'talud-romero', { flex: 0.1, sombras: false }); }
  // hedges around the park
  { const l = []; for (let x = -27; x < 27; x += 0.98) if (Math.abs(x - 5) > 2.4 && Math.abs(x - 15) > 5 && Math.abs(x + 20) > 2) l.push({ x, y: SUELO - 0.02, z: 23.0, ry: 0, sy: 0.62 + r.entre(-0.03, 0.03), c: tono(0.06) }); await planta(p('seto'), l, 'parque-seto', { flex: 0.002 }); }
  for (const k of Object.values(P)) { k.gH?.dispose(); k.gM?.dispose(); }
  if (sombra) { const g = new T.BoxGeometry(12, 6.4, 9.6), m = new T.Mesh(g, materialSombra(T, U, { lado: T.FrontSide })), g2 = new T.BoxGeometry(3.3, 3.2, 7.2), m2 = new T.Mesh(g2, m.material); m.position.set(-1.2, 2.75, -0.3); m2.position.set(6.8, 1.1, 0.5); for (const a of [m, m2]) sombra.escena.add(a); tirar.push(g, g2, m.material); } // the house itself, slightly smaller, for shadows beyond the plot
  void grupo;
  const flor = floracion({ T, U, calidad, poner, tirar, lista, grupo });
  return { aplicar(q) { flor.aplicar(q); }, info: () => ({ plantas: nPlantas, hojas: Math.round(nHojas), floracion: flor.info(), pradera: grass(), olivosParque: grove[0].length, algarrobosParque: grove[1].length }), dispose() { [mH, mM, dH, dM].forEach((m) => m.dispose()); } };
}
