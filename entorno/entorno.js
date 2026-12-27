// entorno.js · everything around the Bat Yam house: sky, sea, beach, seafront, streets, city and all the plants.
// Contract: crearEntorno(T, { renderer, calidad, base }) -> { grupo, cielo, aplicar, actualizar, ampliar, dispose, info }.
// Ultra arrives in two steps: the first picture is the one of 'alta'; ampliar() then brings the fine geometry and textures.
// Own work, made from code and own textures. Inspired by the Bat Yam seafront; no real building or address is copied.
import { crearUniformes, crearSombra, crearVisto, Malla } from './mod/comun.js';
import { crearCielo } from './mod/cielo.js';
import { crearTerreno, obraFija } from './mod/terreno.js';
import { playaFija } from './mod/playa.js';
import { materialSolido, sombraSolido } from './mod/solido.js';
import { crearLaguna } from './mod/laguna.js';
import { crearCosta } from './mod/costa.js';
import { crearMar } from './mod/mar.js';
import { crearCiudad } from './mod/ciudad.js';
import { crearMobiliario } from './mod/mobiliario.js';
import { crearPlantas } from './mod/plantas.js';
import { crearBarrio } from './mod/barrio.js';
import { crearVida } from './mod/vida.js';

export const VERSION = 'entorno 2', CALIDADES = ['ultra', 'alta', 'media', 'baja'];

export async function crearEntorno(T, { renderer, calidad = 'alta', base = new URL('.', import.meta.url).href, plantas = null } = {}) {
  if (!CALIDADES.includes(calidad)) calidad = 'media';
  const raiz = new URL(base.endsWith('/') ? base : `${base}/`, document.baseURI).href, baja = calidad === 'baja', plena = calidad === 'ultra', U = crearUniformes(T), maxA = renderer.capabilities.getMaxAnisotropy();
  const directo = async () => { }; // the first build never waits between steps
  /** gives the page a chance to draw whenever a step has lasted long enough */
  const porPasos = (ms = 7) => { let t = performance.now(); return async (ya = false) => { if (ya || performance.now() - t > ms) { await new Promise((r) => setTimeout(r, 6)); t = performance.now(); } }; };
  const imagen = (n) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error(`No se pudo cargar ${n}`)); i.src = raiz + n; });
  const mapaBits = async (n) => { const r = await fetch(raiz + n, { credentials: 'same-origin' }); if (!r.ok) throw new Error(`No se pudo cargar ${n}`); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); };
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); };

  /** resources of one quality; `tirar` collects what has to be released with it */
  function taller(aniso, tirar, paso) {
    const lento = paso !== directo, trae = lento ? mapaBits : imagen;
    return {
      /** tall strips of square tiles become one texture array */
      async capas(nombres, srgb) {
        const I = await Promise.all([nombres].flat().map(trae)), l = I[0].width, K = I.map((i) => Math.round(i.height / i.width)), k = K.reduce((a, b) => a + b, 0), d = new Uint8Array(l * l * 4 * k), c = lienzo(l, l); let o = 0;
        for (let j = 0; j < I.length; j++) { for (let q = 0; q < K[j]; q++) { const e = I[j].width; c.drawImage(I[j], 0, q * e, e, e, 0, 0, l, l); d.set(c.getImageData(0, 0, l, l).data, o++ * l * l * 4); await paso(); } I[j].close?.(); }
        const t = new T.DataArrayTexture(d, l, l, k); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; tirar.push(t);
        if (lento) for (let q = 0; q < k; q += 2) { t.addLayerUpdate(q); if (q + 1 < k) t.addLayerUpdate(q + 1); t.needsUpdate = true; renderer.initTexture(t); await paso(true); } else t.needsUpdate = true; return t;
      },
      async plana(n, srgb, repetir) { const i = await trae(n), t = new T.Texture(i); if (lento) { const c = lienzo(i.width, i.height); c.drawImage(i, 0, 0); t.image = c.canvas; i.close?.(); } t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = repetir ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = aniso; t.needsUpdate = true; tirar.push(t); if (lento) { renderer.initTexture(t); await paso(true); } return t; },
    };
  }
  async function volumen(n, tirar) { const i = await imagen(n), c = lienzo(512, 512); c.drawImage(i, 0, 0); const s = c.getImageData(0, 0, 512, 512).data, d = new Uint8Array(64 ** 3 * 4); for (let k = 0; k < 64; k++) for (let y = 0; y < 64; y++) { const o = (((k >> 3) * 64 + y) * 512 + (k & 7) * 64) * 4; d.set(s.subarray(o, o + 256), (k * 4096 + y * 64) * 4); } const t = new T.Data3DTexture(d, 64, 64, 64); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; tirar.push(t); return t; }

  const comunes = [], T0 = taller(Math.min(maxA, baja ? 2 : 8), comunes, directo), [ru, n3, lista] = await Promise.all([T0.plana('tex/ruido.webp', false, true), volumen('tex/nubes3d.png', comunes), plantas ?? fetch(`${raiz}plantas.json`).then((r) => r.json())]);
  U.uRuido.value = ru; const grupo = new T.Group(), cielo = crearCielo(T, U, renderer, { calidad, nubes3d: n3 }), reducido = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null, quieto = () => !!reducido?.matches; grupo.name = 'entorno'; grupo.add(cielo.domo);

  /** builds land, sea, city, furniture and plants of one quality in a group of their own */
  async function montar(cal, paso) {
    const b = cal === 'baja', u = cal === 'ultra', tirar = [], R = taller(Math.min(maxA, b ? 2 : u ? 16 : 8), tirar, paso), s = b ? '_512' : '', ho = b ? ['hojas_1k', 'hojas_n_1k'] : u ? ['hojas_u', 'hojas_u_n'] : ['hojas', 'hojas_n'];
    const trozos = [R.capas(u ? ['tex/suelo.webp', 'tex/suelo2.webp'] : cal === 'alta' ? ['tex/suelo.webp', 'tex/suelo2_512.webp'] : `tex/suelo${s}.webp`, true), R.capas(u ? ['tex/suelo_n.webp', 'tex/suelo2_n.webp'] : cal === 'alta' ? ['tex/suelo_n.webp', 'tex/suelo2_n_512.webp'] : `tex/suelo_n${s}.webp`, false), R.plana(`tex/${ho[0]}.webp`, true, false), R.plana(`tex/${ho[1]}.webp`, false, false)], [sc, sn, hc, hn] = await Promise.all(trozos);
    const g = new T.Group(); g.name = `entorno-${cal}`; const V = { ...U, uSueloC: { value: sc }, uSueloN: { value: sn }, uHojas: { value: hc }, uHojasN: { value: hn }, uSombra: { value: null }, uSombraM: { value: new T.Matrix4() }, uSombraOn: { value: 0 }, uVisto: { value: null }, uVecinas: { value: u || cal === 'alta' ? 1 : 0 }, uOleaje: { value: 0.35 }, uPeriodo: { value: 6.2 } }; // what belongs to this quality hangs from its own uniforms
    const sombra = b ? null : crearSombra(T, V, renderer, u ? 6144 : cal === 'alta' ? 4096 : 2048), visto = crearVisto(T, V), solido = materialSolido(T, V, { corte: false, ultra: u }), solidoC = materialSolido(T, V, { nombre: 'solido-corte', ultra: u }), solidoI = materialSolido(T, V, { instancias: true, corte: false, nombre: 'solido-instancias', ultra: u }), somS = sombra && sombraSolido(T, V);
    const ctx = { T, U: V, renderer, calidad: cal, grupo: g, sombra, visto, solido, solidoC, solidoI, somS, tirar, paso, ultra: u, macetas: [] };
    /** adds a mesh and, when asked, its copy in the shadow scene */
    ctx.poner = (m, { sombraCon = null } = {}) => { g.add(m); tirar.push(m.geometry); if (sombra && sombraCon) { const c = m.isInstancedMesh ? new T.InstancedMesh(m.geometry, sombraCon, 1) : new T.Mesh(m.geometry, sombraCon); if (m.isInstancedMesh) { c.instanceMatrix = m.instanceMatrix; c.count = m.count; } c.matrixAutoUpdate = false; m.updateMatrix(); c.matrix.copy(m.matrix); c.frustumCulled = false; sombra.escena.add(c); } return m; };
    crearLaguna(ctx);
    const costa=crearCosta(ctx);
    const mar = crearMar(T, V, renderer, cal); await paso(); const terreno = crearTerreno(T, V, cal); g.add(terreno, mar.malla); await paso();
    const M = new Malla(); obraFija(M, cal); playaFija(M, cal); const obra = new T.Mesh(M.geometria(T), solido); obra.name = 'obra'; obra.receiveShadow = true; obra.frustumCulled = false; ctx.poner(obra, { sombraCon: somS }); await paso();
    const ciudad = await crearCiudad(ctx), muebles = await crearMobiliario(ctx), verde = await crearPlantas(ctx, { lado: hc.image.naturalWidth || hc.image.width, lista }); await paso(); const vida = b ? null : crearVida({ ...ctx, bancos: muebles.bancos }); vida?.actualizar(reloj); const barrio=crearBarrio(ctx); barrio.actualizar(reloj); mar.viento(14, 0.35, 0.94); mar.pintar(0);
    return {
      cal, g, mar, muebles, verde, vida, barrio, visto,
      aplicar(q, r) { costa.aplicar(q); mar.viento(q.viento, U.uViento.value.x, U.uViento.value.y); sombra?.pintar(cielo.cielo.direccionSol); ciudad.aplicar(q, r); muebles.aplicar(q, r); verde.aplicar(q, r); vida?.aplicar(q, r); barrio.aplicar(q, r); mar.pintar(reloj); },
      dispose() { g.removeFromParent(); mar.dispose(); sombra?.dispose(); visto.dispose(); terreno.geometry.dispose(); terreno.material.dispose(); solido.dispose(); solidoC.dispose(); solidoI.dispose(); somS?.dispose(); ciudad.dispose(); muebles.dispose(); verde.dispose(); tirar.forEach((t) => t.dispose?.()); },
    };
  }

  let ultimo = null, reloj = 0, estado = null, luz = null, fotograma = 0, cerrado = false, ampliando = null, vivo = await montar(plena ? 'alta' : calidad, directo); grupo.add(vivo.g);
  // whatever stands between the camera and the house steps aside as a whole object; decided once per picture, before anything is drawn
  cielo.domo.onBeforeRender = (r, e, camara) => { if (camara.isPerspectiveCamera && !r.getRenderTarget()) vivo.visto.actualizar(camara, quieto()); };

  async function ampliar() {
    const paso = porPasos(), n = await montar('ultra', paso); if (cerrado) { n.dispose(); return false; }
    // compile in the background, then draw every mesh once out of sight with the same lights, tone and colour space as the page:
    // geometry, textures and drivers are warm one by one, and the swap itself costs an ordinary picture
    const rt = new T.WebGLRenderTarget(4, 4), rs = new T.WebGLRenderTarget(4, 4), cam = new T.PerspectiveCamera(48, 1, 0.1, 9000), esc = new T.Scene(), raizE = () => { let r = grupo; while (r.parent) r = r.parent; return r; };
    rt.isXRRenderTarget = true; rt.texture.colorSpace = renderer.outputColorSpace; cam.position.set(0, 3, -16); cam.lookAt(0, 0, -60); cam.updateMatrixWorld();
    try { await renderer.compileAsync(n.g, cam, raizE()); } catch { /* the first drawing will compile */ } await paso(true); if (estado && !cerrado) { n.aplicar(estado, luz); await paso(true); } // draws the far shadow, still out of sight
    const focos = []; raizE().traverseVisible((o) => { if (o.isLight) focos.push(o); }); for (const o of focos) { const c = o.clone(false); if (o.target) { c.target = o.target.clone(false); esc.add(c.target); } if (c.shadow && o.shadow) { c.shadow.map = o.shadow.map; c.shadow.matrix.copy(o.shadow.matrix); } esc.add(c); }
    esc.environment = raizE().environment ?? null; esc.fog = raizE().fog ?? null; esc.add(n.g); const mallas = []; n.g.traverse((o) => { if (o.isMesh) { mallas.push([o, o.visible]); o.visible = false; } });
    const pinta = (destino) => { const pr = renderer.getRenderTarget(), ac = renderer.shadowMap.autoUpdate, nu = renderer.shadowMap.needsUpdate, al = renderer.autoClear; renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false; renderer.setRenderTarget(destino); try { renderer.render(esc, cam); } finally { renderer.setRenderTarget(pr); renderer.shadowMap.autoUpdate = ac; renderer.shadowMap.needsUpdate = nu; renderer.autoClear = al; } };
    for (const [m] of mallas) { if (cerrado) break; m.visible = true; pinta(rt); await paso(); if (m.castShadow && m.customDepthMaterial) { const q = m.material; m.material = m.customDepthMaterial; pinta(rs); m.material = q; await paso(); } m.visible = false; }
    mallas.forEach(([m, v]) => { m.visible = v; }); esc.traverse((o) => { if (o.isLight && o.shadow) o.shadow.map = null; }); n.g.removeFromParent(); await paso(true);
    rt.dispose(); rs.dispose(); if (cerrado) { n.dispose(); return false; }
    const v = vivo; vivo = n; grupo.add(n.g); v.g.removeFromParent(); renderer.shadowMap.needsUpdate = true; await paso(true); if (estado) n.aplicar(estado, luz); await paso(true); v.dispose(); return true;
  }

  return {
    grupo, cielo: cielo.cielo, version: VERSION,
    /** Ultra only: brings the heavy part after the first picture; resolves true when it is on screen. Calling it again is harmless */
    ampliar: () => (plena ? (ampliando ??= ampliar()) : Promise.resolve(false)),
    /** minuto 0..1439 local; salida and puesta in minutes; nubes 0..100 %; viento km/h; noche forces night; fecha (optional Date) sets the moon */
    aplicar(e = {}) {
      const q = { minuto: 720, salida: 395, puesta: 997, nubes: 20, viento: 12, noche: false, ...Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined && v !== null && !Number.isNaN(v))) };
      // Meteorological bearing points FROM the source. Scene north is +X and east is +Z.
      const f = Math.min(1, Math.max(0.025, (q.viento + .22*Math.max(0,(q.rafaga??0)-q.viento)) / 45));
      const a = Number.isFinite(q.direccion) ? q.direccion*Math.PI/180 : Math.PI*1.5-.36;
      U.uViento.value.set(-Math.cos(a), -Math.sin(a), f, q.viento);
      U.uHumedad.value = Math.min(1,Math.max(0,q.lluvia??0)); estado = q; luz = cielo.aplicar(q, { animado: fotograma > 0 && !quieto() }); vivo.aplicar(q, luz); return cielo.cielo;
    },
    /** seconds since the start, like the house update(); with reduced motion everything stands still */
    actualizar(segundos) {
      if (!Number.isFinite(segundos)) return; const dt = ultimo === null ? 0 : Math.min(0.1, Math.max(0, segundos - ultimo)); ultimo = segundos; fotograma++;
      if (quieto() || !estado) return; reloj = (reloj + dt) % 3600; U.uTiempo.value = reloj; vivo.mar.pintar(reloj); cielo.actualizar(dt, estado.viento); vivo.muebles.actualizar(reloj, dt); vivo.vida?.actualizar(reloj); vivo.barrio.actualizar(reloj);
    },
    info() { let tri = 0, llamadas = 0; grupo.traverse((o) => { if (!o.isMesh || !o.visible) return; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; tri += n * (o.isInstancedMesh ? o.count : 1); llamadas++; }); return { version: VERSION, calidad, nivel: vivo.cal, triangulos: Math.round(tri), llamadas, elevacionSol: cielo.cielo.elevacionSol, plantas: vivo.verde.info(), barrio: vivo.barrio.info() }; },
    dispose() { cerrado = true; grupo.removeFromParent(); cielo.dispose(); vivo.dispose(); comunes.forEach((t) => t.dispose?.()); },
  };
}
