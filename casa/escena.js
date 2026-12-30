import { vestirCocina } from './cocina.js';
import { abrirPasos } from './enlaces.js';
// escena.js · renderer, loading of the baked house, light of the moment, reflections of the rooms.
import * as T from '../vendor/three.module.js';
import { coastalDetails } from './costa.js';
import { halos } from './halos.js';
import { traer, leerJson, leerGeo, imagen, peso } from './red.js';
import { U, ajustes, materialCasa, materialCristal, materialAgua } from './material.js';
import { raiseBoundary, fitJoinery } from './privacidad.js';

const D = './casa/datos/', INTERIOR = new Set(['pared', 'piso', 'techo', 'salon', 'cocina', 'dorm', 'bano', 'gpared', 'gpiso', 'gtecho', 'garaje']), TECHO = new Set(['techo', 'cubierta', 'gtecho']);
const CIELO_REF = .2, SOL_REF = 4.5, lum = (c) => c.r * .2126 + c.g * .7152 + c.b * .0722;
// rooms in three axes: box, height, probe position
const MUEBLES = new Set(['salon', 'cocina', 'dorm', 'bano', 'garaje']), NADA = new Set(), NIVELES = new Set([...MUEBLES, 'parcela', 'terraza']), DESDE_EL_MAR = new Set(['garaje', 'bano']), DESDE_LA_CALLE = new Set(['dorm', 'bano']), ANTE_EL_GARAJE = new Set(['dorm', 'bano', 'salon']);
const NO_SE_VE = { salon: new Set(['garaje']), dorm: new Set(['garaje', 'bano']), norte: new Set(['garaje', 'bano']), bano: new Set(['garaje']), garaje: new Set(['dorm', 'bano', 'cocina', 'salon']), bathGarden: new Set(['garaje', 'bano', 'cocina']) };
const VECINAS = { salon: new Set(['salon', 'cocina']), dorm: new Set(['dorm']), norte: new Set(['dorm']), bano: new Set(['bano']), garaje: new Set(['garaje']) }, BAJO_LA_AZOTEA = new Set(['dorm', 'bano', 'garaje']);
export const SALAS = {
  salon: { a: [-7.26, 0, -1.29], b: [4.86, 2.7, 4.56], p: [-2.6, 1.5, 2.2] }, dorm: { a: [-3.13, 0, -5.16], b: [.85, 2.7, -1.41], p: [-.6, 1.5, -3.0] },
  norte: { a: [.97, 0, -5.16], b: [4.86, 2.7, -1.41], p: [2.9, 1.5, -2.7] }, bano: { a: [2.89, 0, -1.29], b: [4.86, 2.7, .84], p: [4.0, 1.5, -.2] }, garaje: { a: [5.1, 0, -3.3], b: [8.5, 2.56, 4.5], p: [6.9, 1.7, 2.6] },
};
import { suites, wetHalf } from './suites.js';
// Each extension has its own reflection probe. Hiding the connecting rooms
// would cause their furniture to pop while an open doorway remains in sight.
for(const {x,id} of suites){
  SALAS[id]={a:[x-wetHalf,0,-7.36],b:[x+wetHalf,2.67,-5.14],p:[x,1.51,-5.86]};
  NO_SE_VE[id]??=NO_SE_VE.dorm;
  VECINAS[id]=x< -3?NADA:VECINAS.dorm;
}
const elevated={
  roomSea:{a:[-7.3,2.93,-5.18],b:[-2.9,5.69,-.35],p:[-4.28,4.42,-2.8]},
  roomGarden:{a:[-7.3,2.93,-.35],b:[-2.9,5.69,4.55],p:[-4.28,4.42,2.1]},
  banoAlto:{a:[1.58,2.93,1.30],b:[5.03,5.69,4.55],p:[3.26,4.46,2.63]},
  salaAlta:{a:[-2.9,2.93,-5.18],b:[5.03,5.69,4.55],p:[.6,4.41,-1.12]}
};
Object.assign(SALAS,elevated);
for(const key in elevated){VECINAS[key]=NADA;NO_SE_VE[key]=MUEBLES}
export const salaDe = (v) => { for (const [k, s] of Object.entries(SALAS)) if (k !== 'salon' && v.y>=s.a[1] && v.x > s.a[0] && v.x < s.b[0] && v.z > s.a[2] && v.z < s.b[2] && v.y < s.b[1]) return k; const s = SALAS.salon; return v.x > s.a[0] && v.x < s.b[0] && v.z > s.a[2] && v.z < s.b[2] && v.y < s.b[1] ? 'salon' : null; };

export async function crearEscena({ canvas, calidad, avance = () => { } }) {
  const baja = calidad === 'baja', plena = calidad === 'ultra', alta = calidad === 'alta' || plena, renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.AgXToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(48, 1, .12, 9000), sol = new T.DirectionalLight(0xffffff, 1), S = alta ? 1024 : 512, sx = alta ? '' : '-m';
  ajustes.relieve = !baja; sol.castShadow = true; sol.shadow.mapSize.setScalar(alta ? 4096 : 2048); Object.assign(sol.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = alta ? .018 : .035; sol.shadow.radius = 1.6; sol.target.position.set(-.4, 0, .6); scene.add(sol, sol.target);

  let hechos = 0, total = 1; const paso = (p) => p.then((v) => { hechos++; avance(hechos / total); return v; });
  const [mat, luzInfo, infoPaso] = await Promise.all([leerJson(`${D}materiales.json`), leerJson(`${D}luz.json`), leerJson(`${D}paso.json`)]), CH = new Set(mat.chicas), SC = new Set(mat.sinColor), N = mat.capas.length;
  U.uM1.value = mat.mats.map((m) => new T.Vector4(m[0], m[1], m[2], m[3])); U.uM2.value = mat.mats.map((m) => new T.Vector4(m[4], m[5], m[6], m[7])); U.uA.value = luzInfo.A; U.uMx.value.set(luzInfo.max.a, luzInfo.max.b); U.uChica.value = alta ? .5 : 1; const an = Math.min(renderer.capabilities.getMaxAnisotropy(), baja ? 4 : 8);

  // texture arrays, filled layer by layer straight on the graphics card: no copy of them stays in memory
  function matriz(S, srgb, an) { const t = new T.DataArrayTexture(null, S, S, N); t.format = T.RGBAFormat; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.mipmapsAutoUpdate = false; t.anisotropy = an; t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t); return t; }
  function poner(dst, i, bm, S) {                               // one picture into its layer; small ones repeat 2 x 2
    const o = new T.Texture(bm), n = S / bm.width, p = new T.Vector3(); for (let k = 0; k < n * n; k++) renderer.copyTextureToTexture(o, dst, null, p.set((k % n) * bm.width, Math.floor(k / n) * bm.width, i)); bm.close();
  }
  function reducir(t) { const gl = renderer.getContext(); renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, renderer.properties.get(t).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); renderer.state.unbindTexture(); }
  const col = matriz(S, true, an), nr = matriz(S, false, an), capa = async (dst, i, nombre, suf, ext) => poner(dst, i, await imagen(`${D}tex/${nombre}_${suf}${CH.has(nombre) ? '-m' : sx}.${ext}`), S);
  const tareas = []; mat.capas.forEach((c, i) => { if (!SC.has(c)) tareas.push(capa(col, i, c, 'c', 'webp')); tareas.push(capa(nr, i, c, 'nr', 'avif')); });
  const plana = async (url, srgb, an) => { const t = new T.Texture(await imagen(url)); t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = an; t.needsUpdate = true; return t; };
  // Optional local surface set. Only High and Ultra fetch the originals.
  // Do not compile a half-loaded material if a server is missing a file.
  ajustes.mineral = false;
  if (alta && renderer.capabilities.maxTextures >= 16 && renderer.capabilities.maxTextureSize >= 4096) {
    const sources = [
      ['uShellStone', 'white_sandstone_blocks_02_diff_2k', true],
      ['uShellRelief', 'white_sandstone_blocks_02_nor_gl_2k', false],
      ['uLimewash', 'white_plaster_rough_01_nor_gl_2k', false],
      ['uTeak', 'teak_veneer_diff_4k', true],
      ['uTeakRelief', 'teak_veneer_nor_gl_2k', false],
    ];
    const load = async ([key, file, color]) => {
      const map = await plana(D + 'mineral/' + file + '.jpg', color, an);
      map.name = file;
      map.wrapS = map.wrapT = T.RepeatWrapping;
      return [key, map];
    };
    tareas.push(Promise.allSettled(sources.map(load)).then(results => {
      const complete = results.every(item => item.status === 'fulfilled');
      for (const item of results) {
        if (item.status !== 'fulfilled') continue;
        const [key, map] = item.value;
        if (complete) U[key] = { value: map };
        else { map.image.close?.(); map.dispose(); }
      }
      ajustes.mineral = complete;
    }));
  }
  const paginas = Array.from({ length: 7 }, () => ({})), hay = new Set(Object.keys(luzInfo.media).map((k) => +k.slice(1)));
  for (const i of hay) for (const s of ['a', 'b']) tareas.push(plana(`${D}luz/${s}${i}${baja ? '-m' : ''}.avif`, false, 4).then((t) => { paginas[i][s] = t; }));
  let arte; tareas.push(plana(`${D}tex/arte${sx}.webp`, true, an).then((t) => { arte = t; })); const archivos = (baja ? [1, 2] : [0, 1, 2]).map((l) => [l, leerGeo(`${D}${['alta', 'baja', 'lejos'][l]}.geo.gz`)]); for (const a of archivos) tareas.push(a[1]); total = tareas.length; await Promise.all(tareas.map(paso));
  reducir(col); reducir(nr); U.uCol.value = col; U.uNr.value = nr; U.uArte.value = arte;

  // meshes
  const casa = new T.Group(), vistas = [], dentro = [], mCristal = materialCristal(null), mAgua = materialAgua(null), mats = {}; casa.name = 'casa'; scene.add(casa);
  const caja = { uCajaA: { value: new T.Vector3(-99, -99, -99) }, uCajaB: { value: new T.Vector3(99, 99, 99) }, uCajaP: { value: new T.Vector3() } };
  const base = archivos[0][0], todas = []; for (const [l, a] of archivos) for (const m of await a) if (l === base || NIVELES.has(m.zona)) { m.lod = l; todas.push(m); }
  function crearMalla(m) {
    raiseBoundary(m, mat.nombres); abrirPasos(m);
    const g = new T.BufferGeometry(), [p, n, t, c, ...r] = m.datos, at = (a, k, norm) => new T.BufferAttribute(a, k, norm), l = r.length === 2 ? r[0] : null;
    g.setAttribute('position', at(p, 4, true)); const no = at(n, 4, true); g.setAttribute('normal', no); g.setAttribute('nm', no); g.setAttribute('tuv', at(t, 2, false)); g.setAttribute('tin', at(c, 4, true)); if (l) g.setAttribute('luv', at(l, 2, true)); g.setIndex(at(r[r.length - 1], 1, false));
    const b = m.caja.map((x) => x / m.k); g.boundingBox = new T.Box3(new T.Vector3(0, 0, 0), new T.Vector3(...b)); g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
    const int = INTERIOR.has(m.zona), doble = m.zona === 'pared' || m.zona === 'edif' || m.zona === 'gpared', clave = `${m.pag}${int ? 'i' : 'e'}${doble ? 'd' : ''}`; let mt;
    if (m.clase === 'casa') { mt = mats[clave] ??= materialCasa({ la: paginas[m.pag].a, lb: paginas[m.pag].b, caja: int ? {} : null, doble }); if (int) Object.assign(mt.userData.u, caja); mt.userData.pag = m.pag; mt.userData.int = int; } else mt = m.clase === 'cristal' ? mCristal : mAgua;
    const o = new T.Mesh(g, mt); o.name = `${m.zona}-${m.clase}-${m.lod}`; o.userData = m; o.position.fromArray(m.lo); o.scale.setScalar(m.k); o.matrixAutoUpdate = false; o.updateMatrix(); o.castShadow = o.receiveShadow = m.clase === 'casa'; if (m.clase !== 'casa') o.renderOrder = m.clase === 'agua' ? 2 : 4; m.datos = null; casa.add(o); (int ? dentro : vistas).push(o); o.userData.mat = o.material; return o;
  }
  for (const m of todas) crearMalla(m); const techos = () => casa.children.filter((o) => TECHO.has(o.userData.zona));
  fitJoinery(T, scene, vistas.find(o => o.userData.zona === 'parcela' && o.userData.clase === 'casa')?.material, mat.nombres, baja);
  const invisible = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); invisible.shadowSide = T.DoubleSide;

  // ---- light of the moment
  const pm = new T.PMREMGenerator(renderer), sondas = new Map(); let ent = null, estado = { lamp: 1, dia: 1, interior: null, corte: 99 }, solAnt = new T.Vector3();
  const decor = coastalDetails(T, scene, U, calidad, todas.some((m) => m.zona === 'terraza') ? new Set(['roof-solid', 'roof-fabric', 'room-solid']) : undefined);
  const cocina=vestirCocina(T, scene, U, calidad);
  halos(T, U, estado, `${D}halos.json`).then((p) => { if (p) scene.add(p); }).catch(() => { });
  const Lref = new T.Color(.17, .195, .24);
  function luz() {
    const c = ent.cielo, h = c.hemisferio, k = h.intensidad / Math.PI, cr = h.cielo.r * k, cg = h.cielo.g * k, cb = h.cielo.b * k, s = c.intensidadSol * Math.max(0, c.direccionSol.y) / (SOL_REF * .574), w = .5;
    U.uCielo.value.set((w * cr / Lref.r + (1 - w) * s * c.colorSol.r) * CIELO_REF, (w * cg / Lref.g + (1 - w) * s * c.colorSol.g) * CIELO_REF, (w * cb / Lref.b + (1 - w) * s * c.colorSol.b) * CIELO_REF);
    const L = U.uCielo.value.dot(new T.Vector3(.2126, .7152, .0722)); estado.dia = L / CIELO_REF; U.uLamp.value = estado.lamp * (estado.ganLamp = T.MathUtils.lerp(1.5, .34, Math.min(1, estado.dia * 1.6))); U.uSat.value = T.MathUtils.lerp(.80, .58, Math.min(1, estado.dia)); U.uPant.value = T.MathUtils.lerp(.45, 1.1, Math.min(1, estado.dia));
    decor.light(); cocina.light(); sol.color.copy(c.colorSol); sol.intensity = c.intensidadSol; sol.position.copy(sol.target.position).addScaledVector(c.direccionSol, 36); U.uSolD.value.copy(c.direccionSol); if (solAnt.distanceToSquared(c.direccionSol) > 1e-6) { solAnt.copy(c.direccionSol); renderer.shadowMap.needsUpdate = true; }
    if (c.textura) scene.environment = c.textura; for (const m of Object.values(mats)) { const { pag, int } = m.userData, md = luzInfo.media; m.userData.u.uOcl.value = int ? (md[`a${pag}`] * L * U.uGan.value + md[`b${pag}`] * U.uLamp.value) * 1.1 : Math.max(L * .55, .004); }
    estado.brillo = L * U.uGan.value; sondas.forEach((s) => { s.vieja = true; }); estado.luzInt = (luzInfo.media.a2 || .05) * L * U.uGan.value + (luzInfo.media.b2 || .05) * U.uLamp.value;
  }
  function sonda(n) {                                          // reflections of one room, drawn only when they are needed
    let s = sondas.get(n); if (s && !s.vieja) return s; const q = SALAS[n], ant = [scene.environment, U.uCorte.value], pos = new T.Vector3(...q.p), env = dentro.map((o) => o.material.envMap); for (const o of dentro) o.material.envMap = null; mCristal.envMap = null; U.uCorte.value = 99; const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; const ve = ent.grupo.visible; ent.grupo.visible = true;
    const rt = (zonas.forEach((e) => { e.listo = false; for (const l of [0, 1, 2, 3]) for (const o of e.malla[l]) o.visible = l === 1; }), pm).fromScene(scene, 0, .05, 3000, { size: baja ? 128 : estado.ultra ? 512 : 256, position: pos }); s?.rt.dispose(); ent.grupo.visible = ve; renderer.toneMapping = tm; [scene.environment, U.uCorte.value] = ant; dentro.forEach((o, i) => { o.material.envMap = env[i]; }); detalle(camera.position, n); s = { rt, vieja: false }; sondas.set(n, s); return s;
  }
  // ---- furniture far away uses the light geometry; rooms that cannot be seen from here are not drawn at all
  const zonas = new Map(); for (const o of casa.children) { const z = o.userData.zona; if (!NIVELES.has(z)) continue; let e = zonas.get(z); if (!e) zonas.set(z, e = { caja: new T.Box3(), nivel: -1, ve: true, malla: [[], [], [], []] }); e.malla[o.userData.lod].push(o); e.caja.union(new T.Box3(o.position.clone(), o.position.clone().add(new T.Vector3(...o.userData.caja)))); }
  const cam = camera.position, nivel = (z, d, sl, todo, azotea, x) => { const n = nivel0(z, d, sl, todo, azotea, x); return n === 0 && estado.ultra ? 3 : n; };      // 3 = Ultra
  function nivel0(z, d, sl, todo, azotea, x) {                    // 0 = every stitch, 1 = light, 2 = far away
    if (z === 'terraza') { if (todo) return 2; const cerca = azotea && x > 3; return baja ? (cerca ? 1 : 2) : cerca ? 0 : d < (estado.ultra ? 14 : 7) && !sl ? (estado.ultra ? 0 : 1) : estado.ultra ? 1 : 2; }
    if (z === 'parcela') return baja ? (sl || todo || azotea || d > 9 || estado.aPie && (cam.z > 9 || cam.z < 6.4 && Math.abs(cam.x - .3) < 1.2) ? 2 : 1) : alta || !sl ? 0 : 1; const mia = sl && VECINAS[sl].has(z);
    if (baja) return todo || azotea ? 2 : sl ? (mia && d < 3.2 && !(sl === 'salon' && z === (x > -1.2 ? 'salon' : 'cocina')) ? 1 : 2) : d < 3.2 ? 1 : 2; if (azotea) return 2; if (todo) return d < (alta ? 9 : 6) ? 0 : 1;
    if (sl) return d < (mia ? (alta ? 5.2 : 3.2) : 1.2) ? 0 : 1; return d < (alta ? 3.4 : 2.6) ? 0 : d < (alta ? 16 : 9) ? 1 : 2;
  }
  function detalle(p, sl) {                                    // returns true when something changed
    let cambia = false; const todo = estado.corte < 90, azotea = !sl && !todo && p.y > 3.1 && p.x > -7.6 && p.x < 8.8 && p.z > -5.5 && p.z < 5; for (const [z, e] of zonas) {
      const d = e.caja.distanceToPoint(p);
      // At ground level an outside observer cannot see the bedrooms behind the front rooms.
      // Keep one detailed interior near the threshold instead of loading two behind a wall.
      const walking = estado.aPie && !todo;
      const farSide = walking && !sl && p.z > 4.54 && p.y < 2.5;
      const secondary = farSide && (z === 'cocina' && p.x < 1.2 || z === 'salon' && p.x > 1.2);
      const n1 = secondary && !plena ? (baja ? 2 : 1) : nivel(z, d, sl, todo, azotea, p.x), n = !secondary && e.nivel >= 0 && e.nivel % 3 < n1 % 3 && nivel(z, d / 1.12, sl, todo, azotea, p.x - .3) === e.nivel ? e.nivel : n1;
      const hidden = walking && (z === 'dorm' && sl === 'bano' || farSide && DESDE_LA_CALLE.has(z));
      const ve = z === 'terraza' ? (!todo&&(!sl||sl==='salaAlta')||todo&&estado.corte>3) : z === 'parcela' || todo || estado.puertaInterior && (z==='garaje'||z==='cocina'||z==='salon') || !hidden && !(azotea ? BAJO_LA_AZOTEA : sl ? NO_SE_VE[sl] : p.y < 4 && p.z < -5.2 && p.x < 5 ? DESDE_EL_MAR : baja && p.z > 4.6 ? (p.x > 6 && p.z < 9 ? ANTE_EL_GARAJE : DESDE_LA_CALLE) : NADA).has(z); if (n === e.nivel && ve === e.ve && e.listo) continue;
      e.nivel = n; e.ve = ve; e.listo = cambia = true; for (const l of [0, 1, 2, 3]) for (const o of e.malla[l]) o.visible = ve && l === n;
    }
    if (baja && ent) for (const [n, v] of [['ciudad-detalle', !sl && !todo], ['ciudad-lejana', !todo]]) { const o = ent.grupo.getObjectByName(n); if (o && o.visible !== v) { o.visible = v; cambia = true; } } return cambia;      // balconies of the far blocks: not from inside, on phones
  }
  let sala = null;
  function reflejos(n) {                                       // n = room where the camera is, or null outside
    const s = n ? sonda(n) : null; if (sala === n && (!n || dentro[0].material.envMap === s.rt.texture)) return; sala = n;
    for (const o of dentro) if (o.material.userData.u) o.material.envMap = s ? s.rt.texture : null; mCristal.envMap = s ? s.rt.texture : null; const q = n && SALAS[n]; caja.uCajaA.value.set(...(q ? q.a : [-1e4, -1e4, -1e4])); caja.uCajaB.value.set(...(q ? q.b : [1e4, 1e4, 1e4])); caja.uCajaP.value.set(...(q ? q.p : [0, 0, 0]));
  }
  // The first visit to a room needs nearly every material in two more versions (inside the room probe, and lit by it). Asked for one by one
  // while the first picture is already on screen: the card prepares them on its own and the walk never stops at a door.
  let turnoCal = 0; const cuadro = () => new Promise((r) => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r, 0); }); });
  async function calentar() {
    const turno = ++turnoCal, tam = baja ? 128 : estado.ultra ? 512 : 256, falso = new T.Texture({ width: 3 * Math.max(tam, 112), height: 4 * tam }), mini = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }), vistos = new Set(), piezas = [], deSala = new Set([mCristal, ...dentro.map((o) => o.userData.mat ?? o.material)]);
    falso.mapping = T.CubeUVReflectionMapping; for (const o of enteros()) tapa(o.userData.pag);
    const apunta = (o, m) => { const k = `${[m].flat().map((x) => x.uuid)}|${!!o.isInstancedMesh}|${!!o.instanceColor}|${o.type}|${Object.keys(o.geometry.attributes)}`; if (!vistos.has(k)) { vistos.add(k); piezas.push([o, m]); } };
    scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material) apunta(o, o.material); }); for (const o of enteros()) apunta(o, mats[`${o.userData.pag}im`]);
    for (const [o, m] of piezas) {
      if (turno !== turnoCal) break; const l = [m].flat(), env = l.map((x) => x.envMap), mio = l.some((x) => deSala.has(x)), suyo = o.material, rt = renderer.getRenderTarget(), hijos = o.children; o.material = m; o.children = [];
      try { for (const x of l) if (mio) x.envMap = null; renderer.setRenderTarget(mini); renderer.compile(o, camera, scene); renderer.setRenderTarget(rt); if (mio) for (const x of l) x.envMap = falso; renderer.compile(o, camera, scene); } finally { renderer.setRenderTarget(rt); l.forEach((x, i) => { x.envMap = env[i]; }); o.material = suyo; o.children = hijos; }
      await cuadro();
    }
    mini.dispose(); falso.dispose(); return piezas.length;
  }
  const tapa = (p) => { const k = `${p}im`; if (!mats[k]) { const m = mats[k] = materialCasa({ la: paginas[p].a, lb: paginas[p].b, caja: {}, doble: 'mueble' }); Object.assign(m.userData.u, caja); m.userData.pag = p; m.userData.int = true; } return mats[k]; };
  // open plan: furniture cut by the plane shows a solid cap instead of its hollow inside
  const enteros = () => casa.children.filter((o) => MUEBLES.has(o.userData.zona) && o.userData.clase === 'casa');
  const NULA = new T.Matrix4().makeScale(0, 0, 0);
  function altas(ver) {                                        // plants that stand on the terrace leave together with it when the plan is cut open
    ent?.grupo.traverse((o) => { if (!o.isInstancedMesh || !o.name.startsWith('parcela-')) return; const l = o.userData.altas ??= (() => { const r = [], m = new T.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); if (m.elements[13] > 2.8) r.push([i, m.clone()]); } return r; })(); if (!l.length || o.userData.ver === ver) return; o.userData.ver = ver; for (const [i, m] of l) o.setMatrixAt(i, ver ? m : NULA); o.instanceMatrix.needsUpdate = true; });
  }
  function corte(h) {
    decor.cut(h); cocina.cut(h); altas(h >= 90); estado.corte = h; U.uCorte.value = h; renderer.shadowMap.needsUpdate = true; const c = h < 90; for (const o of techos()) o.material = c ? invisible : o.userData.mat;
    for (const o of enteros()) o.material = c ? tapa(o.userData.pag) : o.userData.mat; if (c && ent) luz();
  }

  // ---- Ultra: the heavy part arrives after the first picture and is swapped in piece by piece
  let ampliando = null; const contexto = (avisa) => ({
    T, D, N, U, mat, calidad, luzInfo, renderer, casa, mats, paginas, hay, zonas, dentro, NIVELES, CH, SC, matriz, poner, reducir, plana, crearMalla, col, nr, arte, imagen, avisa, sol, estado,
    quitar(o) { casa.remove(o); const i = dentro.indexOf(o); if (i >= 0) dentro.splice(i, 1); const j = vistas.indexOf(o); if (j >= 0) vistas.splice(j, 1); o.geometry.dispose(); },
    listo() { zonas.forEach((e) => { e.listo = false; }); corte(estado.corte); detalle(camera.position, estado.corte < 90 ? null : salaDe(camera.position)); sondas.forEach((s) => { s.vieja = true; }); const s = sala; sala = undefined; if (ent) reflejos(s ?? null); renderer.shadowMap.needsUpdate = true; },
  });
  const ampliar = (avisa) => (ampliando ??= import('./ultra.js').then((m) => m.ampliar(contexto(avisa))));

  return {
    T, renderer, scene, ampliar, plena, camera, sol, casa, estado, peso, luzInfo, infoPaso, U, calidad,
    ponerEntorno(e) { if (ent) { scene.remove(ent.grupo); ent.dispose(); } ent = e; scene.add(e.grupo); renderer.shadowMap.needsUpdate = true; }, entorno: () => ent,
    aplicar(q) { ent.aplicar(q); if(U.uLluvia) U.uLluvia.value = Math.max(0, Math.min(1, Number(q?.lluvia) || 0)); luz(); }, lampara(v) { estado.lamp = v; luz(); }, luzDe(n) { const q = luzInfo.salas, s = n && q?.[n], m = (a) => a[0] * estado.brillo + a[1] * U.uLamp.value; return s ? estado.luzInt * (m(s) / Math.max(m(q.salon), 1e-4)) ** (.8 * Math.min(1, estado.dia * 1.6)) : estado.luzInt; },      // how bright each room is, for the exposure
    corte, detalle, reflejos, calentar, sala: () => sala,
    tam(w, h, dpr) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    info() { const i = renderer.info; return { triangulos: i.render.triangles, llamadas: i.render.calls, texturas: i.memory.textures, geometrias: i.memory.geometries, descarga: peso.bytes }; },
  };
}
