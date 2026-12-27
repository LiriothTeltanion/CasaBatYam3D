// camara.js · two ways of looking: an orbit outside (and over the open plan) and a person walking inside at eye height.
// Between rooms the camera really walks: A* over the free floor, so it never goes through a wall.
import * as T from '../vendor/three.module.js';
const lim = T.MathUtils.clamp, lerp = T.MathUtils.lerp, suave = (t) => t * t * t * (t * (6 * t - 15) + 10), OJOS = 1.58, V = (a) => new T.Vector3(...a);
const giro = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

export class Suelo {
  constructor(i) { Object.assign(this, i); const b = atob(i.bits); this.m = new Uint8Array(this.nx * this.nz); for (let k = 0; k < this.m.length; k++) this.m[k] = (b.charCodeAt(k >> 3) >> (7 - (k & 7))) & 1; this.holgura(); }
  holgura() { const { nx, nz, m } = this, d = this.d = new Uint8Array(nx * nz); for (let k = 0; k < d.length; k++) d[k] = m[k] ? 9 : 0; for (let p = 0; p < 2; p++) for (let q = 0; q < d.length; q++) { const k = p ? d.length - 1 - q : q, x = k % nx, z = (k / nx) | 0; if (!d[k]) continue; const s = p ? 1 : -1; let v = d[k]; if (x + s >= 0 && x + s < nx) v = Math.min(v, d[k + s] + 1); if (z + s >= 0 && z + s < nz) v = Math.min(v, d[k + s * nx] + 1); d[k] = v; } }
  celda(x, z) { const i = Math.floor((x - this.x0) / this.g), j = Math.floor((z - this.z0) / this.g); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
  libre(x, z) { const c = this.celda(x, z); return c >= 0 && this.m[c] === 1; }
  centro(c) { return [this.x0 + (c % this.nx + .5) * this.g, this.z0 + (((c / this.nx) | 0) + .5) * this.g]; }
  cerca(x, z) { let c = this.celda(x, z); if (c >= 0 && this.m[c]) return c; let mejor = -1, md = 1e9; for (let k = 0; k < this.m.length; k++) if (this.m[k]) { const [a, b] = this.centro(k), d = (a - x) ** 2 + (b - z) ** 2; if (d < md) { md = d; mejor = k; } } return md < 1 ? mejor : -1; }
  recta(a, b) { const [x0, z0] = a, [x1, z1] = b, n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .05); for (let i = 0; i <= n; i++) if (!this.libre(lerp(x0, x1, i / n), lerp(z0, z1, i / n))) return false; return true; }
  /** smoothed shortest way that prefers the middle of doors and corridors */
  ruta(ax, az, bx, bz) {
    const ini = this.cerca(ax, az), fin = this.cerca(bx, bz); if (ini < 0 || fin < 0) return null; const { nx, nz, m, d } = this, G = new Float32Array(nx * nz).fill(1e9), de = new Int32Array(nx * nz).fill(-1), fx = fin % nx, fz = (fin / nx) | 0, H = (k) => Math.hypot(k % nx - fx, ((k / nx) | 0) - fz), mon = [[H(ini), ini]]; G[ini] = 0;
    const push = (e) => { let i = mon.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (mon[p][0] <= mon[i][0]) break; [mon[p], mon[i]] = [mon[i], mon[p]]; i = p; } }, pop = () => { const r = mon[0], u = mon.pop(); if (mon.length) { mon[0] = u; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= mon.length) break; if (k + 1 < mon.length && mon[k + 1][0] < mon[k][0]) k++; if (mon[i][0] <= mon[k][0]) break; [mon[i], mon[k]] = [mon[k], mon[i]]; i = k; } } return r; };
    while (mon.length) { const [, k] = pop(); if (k === fin) break; const x = k % nx, z = (k / nx) | 0; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { if (!dx && !dz) continue; const u = x + dx, w = z + dz, q = w * nx + u; if (u < 0 || w < 0 || u >= nx || w >= nz || !m[q]) continue; const c = G[k] + Math.hypot(dx, dz) * (1 + 1.6 / d[q]); if (c < G[q] - 1e-4) { G[q] = c; de[q] = k; push([c + H(q), q]); } } }
    if (G[fin] > 1e8) return null; const cel = []; for (let k = fin; k >= 0; k = de[k]) cel.push(this.centro(k)); cel.reverse(); cel[0] = [ax, az]; cel[cel.length - 1] = [bx, bz]; const r = [cel[0]]; let i = 0; while (i < cel.length - 1) { let j = Math.min(cel.length - 1, i + 40); while (j > i + 1 && !this.recta(cel[i], cel[j])) j--; r.push(cel[j]); i = j; } return r;
  }
}

export function crearCamara({ camera, lienzo, suelo, quieto, limite = () => { }, alMover = () => { }, alSala = () => { }, velo = () => { } }) {
  const c = { modo: 'orbita', mira: new T.Vector3(), esf: new T.Spherical(20, 1, 0), pos: new T.Vector3(0, OJOS, 0), yaw: 0, pit: 0, fov: 48, lim: {}, vista: null }, vel = { x: 0, z: 0, g: 0, v: 0, zoom: 0 }, teclas = new Set(); let tr = null, sucio = true; const tmp = new T.Vector3(), obj = new T.Vector3();
  const dirDe = (yaw, pit, o = new T.Vector3()) => o.set(-Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)), movil = () => lienzo.clientWidth < 800;
  const angulos = (p, m) => { const d = V(m).sub(V(p)); return [Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))]; };
  function pintar() {
    if (c.modo === 'orbita') { camera.position.setFromSpherical(c.esf).add(c.mira); if (camera.position.y < .35) camera.position.y = .35; camera.lookAt(c.mira); } else { camera.position.copy(c.pos); camera.lookAt(dirDe(c.yaw, c.pit, tmp).add(c.pos)); }
    limite(camera.position);                                   // no view ever stands inside the closed room
    const f = c.fov; if (camera.fov !== f) { camera.fov = f; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); alMover(camera, c); sucio = true;
  }
  const fovDe = (v) => (movil() ? (v.fovMovil ?? (v.modo === 'pie' ? 74 : 60)) : v.fov ?? (v.modo === 'pie' ? 62 : 48));
  function destino(v) {
    if (v.modo === 'pie') { const p = movil() && v.camMovil ? v.camMovil : v.cam, m = movil() && v.miraMovil ? v.miraMovil : v.mira, [y, q] = angulos(p, m); return { pos: V(p), yaw: y, pit: q, fov: fovDe(v) }; }
    const d = V(v.cam).sub(V(v.mira)); if (movil()) d.multiplyScalar(v.lejosMovil ?? 1.7); return { mira: V(v.mira), esf: new T.Spherical().setFromVector3(d), fov: fovDe(v) };
  }
  function poner(v) { const d = destino(v); c.vista = v; c.modo = v.modo; c.lim = v.lim || {}; c.fov = d.fov; if (v.modo === 'pie') { c.pos.copy(d.pos); c.yaw = d.yaw; c.pit = d.pit; } else { c.mira.copy(d.mira); c.esf.copy(d.esf); } tr = null; alSala(v); pintar(); }
  function ir(v, corto = false) {
    Object.assign(vel, { x: 0, z: 0, g: 0, v: 0, zoom: 0 }); const d = destino(v), ant = c.vista; if (corto || quieto() || !ant) { if (ant && !corto) velo(true); poner(v); if (ant && !corto) setTimeout(() => velo(false), 60); return; }
    if (c.modo === 'orbita' && v.modo === 'orbita' && (ant.corte || 0) === (v.corte || 0)) { const a = { mira: c.mira.clone(), esf: c.esf.clone(), fov: c.fov }, dt = giro(a.esf.theta, d.esf.theta); tr = { t: 0, dur: 1.5 + Math.abs(dt) * .5, fn: (k) => { c.mira.lerpVectors(a.mira, d.mira, k); c.esf.set(lerp(a.esf.radius, d.esf.radius, k) + Math.sin(Math.PI * k) * Math.abs(dt) * 1.6, lerp(a.esf.phi, d.esf.phi, k), a.esf.theta + dt * k); c.fov = lerp(a.fov, d.fov, k); } }; c.vista = v; c.lim = v.lim || {}; alSala(v); return; }
    if (c.modo === 'pie' && v.modo === 'pie' && !v.fijo && !ant.fijo) {
      const r = suelo.ruta(c.pos.x, c.pos.z, d.pos.x, d.pos.z), largo = r ? r.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) : 0), 0) : 99;
      if (largo < 24) {
        const pts = r.length > 2 ? new T.CatmullRomCurve3(r.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal', .5) : new T.LineCurve3(new T.Vector3(r[0][0], 0, r[0][1]), new T.Vector3(r[1][0], 0, r[1][1])), y0 = c.pos.y, yaw0 = c.yaw, pit0 = c.pit, f0 = c.fov, dur = lim(largo / 2.6 + .9, 1.2, 6.5); let yv = yaw0;
        tr = { t: 0, dur, fn: (k, dt) => { const p = pts.getPointAt(k), q = pts.getPointAt(Math.min(1, k + .9 / Math.max(largo, 1))); c.pos.set(p.x, lerp(y0, d.pos.y, k), p.z); const ad = Math.hypot(q.x - p.x, q.z - p.z) > .12 && largo > 1.2 ? Math.atan2(-(q.x - p.x), -(q.z - p.z)) : d.yaw, fin = suave(lim((k - .62) / .38, 0, 1)), ob = ad + giro(ad, d.yaw) * fin; yv += giro(yv, ob) * (1 - Math.exp(-dt * lerp(3.2, 9, fin))); c.yaw = k >= 1 ? d.yaw : yv; c.pit = lerp(pit0, d.pit, k); c.fov = lerp(f0, d.fov, k); } }; c.vista = v; c.lim = v.lim || {}; alSala(v); return;
      }
    }
    // outside <-> inside: a short move forward, a soft veil, and the new place already settling
    const p0 = camera.position.clone(), q0 = dirDe(0, 0).copy(camera.getWorldDirection(tmp)), f0 = c.fov; let cambiado = false; velo(true);
    tr = { t: 0, dur: 1.5, lineal: true, fn: (k) => { if (k < .36) { const s = suave(k / .36) * .5; camera.position.copy(p0).addScaledVector(q0, s * Math.min(6, p0.distanceTo(c.mira) * .3)); limite(camera.position); camera.updateMatrixWorld(); sucio = true; return 'propia'; } if (!cambiado) { cambiado = true; const t = tr; poner(v); tr = t; velo(false); } const s = 1 - suave(lim((k - .36) / .64, 0, 1)); if (v.modo === 'pie') { c.pos.copy(d.pos); c.yaw = d.yaw + s * .16; c.pit = d.pit; c.fov = d.fov + s * 5; } else { c.esf.copy(d.esf); c.esf.radius *= 1 + s * .14; c.esf.theta += s * .12; c.fov = d.fov; } } }; void f0;
  }
  const andar = (dx, dz) => { const { x, z } = c.pos; if (suelo.libre(x + dx, z + dz)) { c.pos.x += dx; c.pos.z += dz; } else if (suelo.libre(x + dx, z)) c.pos.x += dx; else if (suelo.libre(x, z + dz)) c.pos.z += dz; else return false; return true; };
  const marcha = (m, lado = 0) => { if (c.vista?.fijo) return; const s = Math.sin(c.yaw), k = Math.cos(c.yaw); if (!suelo.libre(c.pos.x, c.pos.z)) { const q = suelo.cerca(c.pos.x, c.pos.z); if (q >= 0) { const [a, b] = suelo.centro(q); c.pos.x = lerp(c.pos.x, a, .2); c.pos.z = lerp(c.pos.z, b, .2); } else return; } const n = Math.max(1, Math.ceil((Math.abs(m) + Math.abs(lado)) / .06)); for (let i = 0; i < n; i++) if (!andar((-s * m + k * lado) / n, (-k * m - s * lado) / n)) break; };
  const girar = (a, b) => { if (c.modo === 'orbita') { c.esf.theta -= a; c.esf.phi = lim(c.esf.phi - b, c.lim.phi0 ?? .12, c.lim.phi1 ?? 1.53); } else { c.yaw += a; c.pit = lim(c.pit + b, -1.1, 1.0); } };
  const zoom = (k) => { if (c.modo === 'orbita') c.esf.radius = lim(c.esf.radius * k, c.lim.r0 ?? 4, (c.lim.r1 ?? 46) * (movil() ? 1.5 : 1)); else if (c.vista?.fijo) c.fov = lim(c.fov * k, 18, 70); else marcha((1 - k) * 4.2); };
  // pointer: one finger looks, two fingers zoom
  const dedos = new Map(); let pin = 0, arr = 0;
  lienzo.addEventListener('pointerdown', (e) => { lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); Object.assign(vel, { g: 0, v: 0 }); if (tr) saltar(); pin = 0; arr = 0; });
  lienzo.addEventListener('pointermove', (e) => { const p = dedos.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 1) { const s = c.modo === 'orbita' ? .0048 : .0032; girar(dx * s, dy * s); vel.g = dx * s; vel.v = dy * s; arr = performance.now(); pintar(); } else { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) zoom(pin / d); pin = d; pintar(); } });
  const suelta = (e) => { dedos.delete(e.pointerId); pin = 0; if (performance.now() - arr > 60 || quieto()) vel.g = vel.v = 0; }; lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);
  lienzo.addEventListener('wheel', (e) => { e.preventDefault(); if (tr) saltar(); const k = Math.exp(lim(e.deltaY, -120, 120) * .0011); if (quieto()) { zoom(k); pintar(); } else vel.zoom += Math.log(k) * .32; }, { passive: false });
  const VALE = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '-', '=', '_', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D', 'PageUp', 'PageDown', 'Home']);
  lienzo.addEventListener('keydown', (e) => { if (!VALE.has(e.key) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (tr) saltar(); if (e.key === 'Home') { ir(c.vista, quieto()); return; } if (quieto()) { golpe(e.key, 1); pintar(); } else teclas.add(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
  addEventListener('keyup', (e) => teclas.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => teclas.clear());
  function golpe(k, f) {                                       // one key for a fraction f of a step
    const o = c.modo === 'orbita', t = k.length === 1 ? k.toLowerCase() : k;
    if (t === 'ArrowLeft') girar(o ? -.09 * f : .10 * f, 0); else if (t === 'ArrowRight') girar(o ? .09 * f : -.10 * f, 0); else if (t === 'ArrowUp') (o || c.vista?.fijo ? girar(0, .06 * f) : marcha(.22 * f)); else if (t === 'ArrowDown') (o || c.vista?.fijo ? girar(0, -.06 * f) : marcha(-.22 * f));
    else if (t === '+' || t === '=') (o || c.vista?.fijo ? zoom(1 - .07 * f) : marcha(.22 * f)); else if (t === '-' || t === '_') (o || c.vista?.fijo ? zoom(1 + .07 * f) : marcha(-.22 * f)); else if (t === 'PageUp') girar(0, o ? .06 * f : .07 * f); else if (t === 'PageDown') girar(0, o ? -.06 * f : -.07 * f);
    else if (!o) { if (t === 'w') marcha(.22 * f); if (t === 's') marcha(-.22 * f); if (t === 'a') marcha(0, -.18 * f); if (t === 'd') marcha(0, .18 * f); } else { if (t === 'w') zoom(1 - .07 * f); if (t === 's') zoom(1 + .07 * f); if (t === 'a') girar(-.09 * f, 0); if (t === 'd') girar(.09 * f, 0); }
  }
  function saltar() { const t = tr; if (!t) return; tr = null; t.fn(1, 1); velo(false); if (c.vista) pintar(); }
  function actualizar(dt) {
    if (tr) { tr.t = Math.min(1, tr.t + dt / tr.dur); const t = tr, r = t.fn(t.lineal ? t.t : suave(t.t), dt); if (t.t >= 1 && tr === t) tr = null; if (r !== 'propia') pintar(); return true; }
    let m = false; if (teclas.size) { for (const k of teclas) golpe(k, dt * 8); m = true; } if (Math.abs(vel.zoom) > .0004) { const k = vel.zoom * Math.min(1, dt * 14); vel.zoom -= k; zoom(Math.exp(k * 3)); m = true; }
    if (!dedos.size && Math.abs(vel.g) + Math.abs(vel.v) > .0002) { girar(vel.g, vel.v); const f = Math.exp(-dt * 6.5); vel.g *= f; vel.v *= f; m = true; } if (m) pintar(); return m;
  }
  return { c, ir, poner, actualizar, pintar, saltar, enMarcha: () => !!tr, sucio: () => { const s = sucio; sucio = false; return s; }, recolocar() { if (c.vista) { c.fov = fovDe(c.vista); pintar(); } } };
}
