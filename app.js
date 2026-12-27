import { crearCortinas } from './casa/cortinas.js';
import {crearEstudio} from './casa/estudio.js';
import { sealPrivateRoom, keepOut } from './casa/private-room.js';
import { demoWeather } from './casa/demo-weather.js';
import { luzLocal, meteoLocal, instanteLocal } from './entorno/mod/clima.js';
import { pintarLaguna } from './entorno/mod/laguna.js';
import { crearGaraje } from './casa/garaje.js';
// app.js · Casa Bat Yam: clock of Israel, demo weather, house lights, spaces and drawing loop.
import { crearObjetos } from './casa/objetos.js';
import { crearPaseo } from './casa/paseo.js';
import { crearEscena, salaDe } from './casa/escena.js';
import { ahora as horaDeIsrael, crearRelojes } from './casa/relojes.js';
import { updateSuites } from './casa/suites.js';
import { crearCamara, Suelo } from './casa/camara.js';
import { crearEntorno as cieloPropio } from './casa/cielo.js';

const $ = (s) => document.querySelector(s), q = new URLSearchParams(location.search), raiz = document.documentElement, lienzo = $('canvas'), errores = (window.__casaErrores = []);
const menos = matchMedia('(prefers-reduced-motion: reduce)'), quieto = () => menos.matches, movil = () => innerWidth < 820, guardar = (k, v) => { try { localStorage.setItem(`casa-${k}`, v); } catch { /* private mode */ } }, leer = (k) => { try { return localStorage.getItem(`casa-${k}`); } catch { return null; } };

const VISTAS = {
  exterior: { nombre: 'Exterior', titulo: 'Arrival', nota: 'Pale stone, teak shade and the sea behind.', modo: 'orbita', cam: [15, 10.8, 23], mira: [-.4, .8, 0], lim: { r0: 9, r1: 60, phi1: 1.50 } },
  garden: { nombre: 'Garden', titulo: 'The garden', nota: 'Still water, lavender and coffee under the pergola.', modo: 'orbita', cam: [-2.2, 5.4, 10.8], mira: [-4.4, 0, 5.4], lejosMovil: 1.28, lim: { r0: 3, r1: 40, phi1: 1.50 } },
  interior: { nombre: 'Open plan', titulo: 'Inside the house', nota: 'The ground floor, without its roof.', modo: 'orbita', corte: 1.56, cam: [-.8, 19, 13], mira: [-.8, .4, .8], lim: { r0: 7, r1: 40, phi1: 1.15 } },
  living: { nombre: 'Living room', titulo: 'A living room to share', nota: 'Linen, walnut and records, with the pool beyond the glass.', modo: 'pie', cam: [-2.4, 1.58, 4.2], mira: [-5.2, 1.02, -.6] },
  cocina: { nombre: 'Kitchen', titulo: 'Tea by the sea', nota: 'Black coffee and Ceylon tea under wicker lamps.', modo: 'pie', cam:[-.87,1.57,3.49], mira:[2.03,1.15,2.07], fov:58, fovMovil:86 },
  bedrooms: { nombre: 'Bedrooms', titulo: 'Rest at home', nota: 'A bed open to the Mediterranean.', modo: 'pie', fov: 56, fovMovil: 68, cam: [-.75, 1.5, -1.75], mira: [-1.42, 1.2, -4.6], miraMovil: [-1.28, 1.2, -4.6] },
  garage: { nombre: 'Garage', titulo: 'Everything in its place', nota: 'The car on charge and the board ready.', modo: 'pie', cam: [8.1, 1.58, 6.6], mira: [6.5, .85, .6] },
  azotea: { nombre: 'Terrace', titulo: 'The teak terrace', nota: 'Under the canopy, with the Mediterranean behind.', modo: 'pie', fijo: true, fov: 61, fovMovil: 72, cam: [6.97, 4.53, 2.25], mira: [6.60, 4.02, -1.5], miraMovil: [6.67, 4.02, -1.5] },
  salaAlta: { nombre: 'Upstairs', titulo: 'The lounge upstairs', nota: 'A sea-facing studio, a pantry with a guest bed and a bathroom by the terrace. Press Walk to explore.', modo:'pie', fijo:true, cam:[1.67,4.53,.68], mira:[.37,4.07,-3.43], fov:65, fovMovil:88 },
  plantaAlta: { nombre: 'Upper plan', titulo: 'The second floor', nota: 'Sea and Garden rooms, a glazed lounge and the upstairs bathroom.', modo:'orbita', corte:4.39, cam:[-.7,21,12.1], mira:[-.7,3.24,-.32], lim:{r0:8,r1:40,phi1:1.15} },
  costa: { nombre:'Coast', titulo:'The Bat Yam coast', nota:'The promenade, the marina masts and the towers by the sea.', modo:'pie', fijo:true, cam:[-104,31,-157], mira:[108,7,-44], fov:43, fovMovil:65 },
  bahia: { nombre:'Bay', titulo:'Behind the breakwater', nota:'The fishing boat rocks beside the stones of the bay.', modo:'pie', fijo:true, cam:[-11,11,-62],mira:[-54,-2.5,-162], miraMovil:[-38,-2.5,-162], fov:40, fovMovil:51 },
  gaviota: { nombre:'Gulls', titulo:'Above the promenade', nota:'Gulls rest on the street lamps when the weather allows.', modo:'pie', fijo:true,cam:[-10,6.73,-27], mira:[-11,6,-23.75],fov:33,fovMovil:38 },
  laguna: { nombre:'Lagoon', titulo:'Below the surface', nota:'Look around to follow the fish over the sandy bottom.', modo:'pie', fijo:true, cam:[-11,-8.02,-122],mira:[-12,-8.12,-127], miraMovil:[-11.03,-8.22,-127], fov:66, fovMovil:72 },
  mar: { nombre: 'The sea', titulo: 'The Mediterranean, every evening', nota: 'The whole sunset, seen from the roof.', modo: 'pie', fijo: true, fov: 40, fovMovil: 52, cam: [-3.4, 4.95, -5.76], mira: [-13.0, 5.6, -16.9], miraMovil: [-13.1, 5.5, -21.6] },
};

// Insert controls before binding the existing keyboard and pointer navigation.
for(const [id,path] of [
  ['costa','M2 21h20M4 17V7h5v10m2 0V2h5v15m2 0v-7h3v7'],
  ['bahia','M4 14l3 5h10l3-5H4zm7 0V2L5 11h6m3-6 4 6h-4'],
  ['gaviota','M2 8q6-2 10 6Q15 6 22 8q-6 2-10 9Q8 10 2 8Z'],
  ['laguna','M3 12q7-10 15-2l4-4v12l-4-4Q10 22 3 12zM8 11h.4']
]) {
  const button=document.createElement('button');
  button.dataset.vista=id;
  button.setAttribute('aria-pressed','false');
  button.innerHTML='<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
  button.append(VISTAS[id].nombre);
  $('#espacios').append(button);
}
// The raised slats frame a view from inside the garden. Keep the old orbit available.
if(q.get('clasico')!=='1')Object.assign(VISTAS.garden,{cam:[-6.50,2.17,6.79],mira:[-3.07,.88,5.69],fov:69,fovMovil:76,lejosMovil:1});
// ---- quality
const pedida = q.get('calidad') || leer('calidad') || 'auto';
/** Ultra chooses itself only on a desktop graphics card with memory to spare; anywhere else it is a manual choice. */
function potente(n) { return !/Laptop|Mobile|Max-Q/i.test(n) && /RTX\s?(3080|3090|4070|4080|4090|50[789]0)|RX\s?(6[89][05]0|7[89]00|90[67]0)|Apple M\d+ (Max|Ultra)/i.test(n) && (navigator.deviceMemory || 8) >= 8 && (navigator.hardwareConcurrency || 4) >= 12 && !navigator.connection?.saveData; }
function automatica() { const m = navigator.deviceMemory || 8, h = navigator.hardwareConcurrency || 8; if (matchMedia('(pointer: coarse)').matches || movil() || m <= 4) return 'baja'; try { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'), n = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; g?.getExtension('WEBGL_lose_context')?.loseContext(); if (/Intel|UHD|Iris|Vega|Radeon\(TM\) Graphics|SwiftShader|Basic Render/i.test(n)) return h >= 8 && !/SwiftShader|Basic/i.test(n) ? 'media' : 'baja'; if (potente(n)) return 'ultra'; } catch { return 'media'; } return 'alta'; }
const CALIDADES = ['ultra', 'alta', 'media', 'baja'], calidad = CALIDADES.includes(pedida) ? pedida : automatica(); $('#calidad').value = CALIDADES.includes(pedida) ? pedida : 'auto';

// ---- clock and weather (same rules as the first version)
let clima = null, prueba = q.get('noche') === '1' ? 'noche' : q.get('noche') === '0' ? 'dia' : null, minutoFijo = q.has('minuto') && Number.isFinite(+q.get('minuto')) ? Math.min(1439,Math.max(0,Math.round(+q.get('minuto')))) : null;
const ahora = () => { const { h, m } = horaDeIsrael(); return h * 60 + m; };      // one source for the light, the label and every clock of the house
// The fallback changes with the local date, even after a night on standby.
const sol = () => luzLocal(clima), num = (v, r) => (Number.isFinite(+v) && v !== null && v !== '' ? +v : r);
let solarPreset = ['alba','ocaso','noche'].includes(q.get('luz')) ? q.get('luz') : null;
if(solarPreset){prueba=null;minutoFijo=null}
const solarTime = ({salida,puesta}) => ({alba:salida+8,ocaso:puesta-9,noche:Math.min(1439,puesta+125)})[solarPreset];
const momento = () => { const { salida, puesta } = sol(), real = solarTime({salida,puesta}) ?? minutoFijo ?? ahora(), dia = real >= salida && real < puesta; if (prueba === 'noche') return { minuto: puesta + 105, noche: true, salida, puesta }; if (prueba === 'dia') return { minuto: 640, noche: false, salida, puesta }; return { minuto: real, noche: !dia && !(real > salida - 40 && real < puesta + 40), salida, puesta }; };
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;

let paseo, objetos, relojes, ocultarMensaje;
function avisar(t) {
  const el = $('#mensaje');
  el.textContent = t; el.hidden = false; clearTimeout(ocultarMensaje);
  ocultarMensaje = setTimeout(() => el.hidden = true, 2300);
}
const redibujar = () => { sucio = true; };
let E = null, cam = null, ent = null, sucio = true, lamp = 1, claveLuz = '';
const decir = (t) => { $('#aviso').textContent = t; };
// The weather is a labelled demo derived from the calendar month. Nothing is requested from another host.
function leerClima() { clima = demoWeather(); pintarClima(); luz(); }
function pintarClima() {
  const t = num(clima?.temp, null), v = num(clima?.wind, null), { salida, puesta } = sol();
  $('#viento').textContent = v === null ? 'Wind —' : `Wind ${Math.round(v)} km/h`; $('#sol').textContent = 'Estimated sun times · ' + hhmm(salida) + ' – ' + hhmm(puesta);
  if (t === null) return;
  const nubes = num(clima.cloud, 0), cielo = nubes > 70 ? 'overcast' : nubes > 35 ? 'some clouds' : 'clear';
  $('#tiempo').textContent = `· demo ${Math.round(t)} °C, ${cielo}`; $('#grados').textContent = `Demo ${Math.round(t)} °C`; $('#frescura').textContent = 'Demo weather based on the month. This is not live data.';
}
function tic() { const { texto } = horaDeIsrael(); $('#hora').textContent = texto; $('#hora').dateTime = texto; pintarClima(); luz(); }
// These controls affect environmental light only. The live wall clocks and
// weather readings remain independent from a simulated coastal hour.
const minuteInput=$('#sol-minuto');
const simulated=()=>prueba!==null||solarPreset!==null||minutoFijo!==null;
function dial(m){
  const time=hhmm(m.minuto);
  minuteInput.value=String(m.minuto);
  minuteInput.style.setProperty('--alba',m.salida/14.4+'%');
  minuteInput.style.setProperty('--ocaso',m.puesta/14.4+'%');
  minuteInput.setAttribute('aria-valuetext',time);
  $('#sol-lectura').textContent=(simulated()?'Simulated · ':'Israel · ')+time;
  document.querySelectorAll('[data-sol]').forEach(button=>{
    const current=simulated()?solarPreset || prueba:'ahora';
    button.setAttribute('aria-pressed',String(button.dataset.sol===current));
  });
  if(simulated()){
    $('#noche').textContent='Back to the real time';
    $('#noche').setAttribute('aria-pressed','true');
    $('#nota-hora').textContent='Simulated light at '+time+'. The clocks stay on Israel time.';
  }
}
function rememberLight(){
  const u=new URL(location.href);
  for(const k of ['luz','noche','minuto'])u.searchParams.delete(k);
  if(solarPreset)u.searchParams.set('luz',solarPreset);
  else if(minutoFijo!==null)u.searchParams.set('minuto',String(minutoFijo));
  else if(prueba)u.searchParams.set('noche',prueba==='dia'?'0':'1');
  history.replaceState(null,'',u);
}
for(const b of document.querySelectorAll('[data-sol]'))b.addEventListener('click',()=>{
  solarPreset=b.dataset.sol==='ahora'?null:b.dataset.sol;
  minutoFijo=null;prueba=null;rememberLight();luz(true);decir($('#nota-hora').textContent);
});
let scheduledLight;
minuteInput.addEventListener('input',()=>{
  minutoFijo=minuteInput.valueAsNumber;prueba=solarPreset=null;
  if(!scheduledLight)scheduledLight=requestAnimationFrame(()=>{scheduledLight=0;luz(true)});
});
minuteInput.addEventListener('change',()=>{rememberLight();luz(true)});

function luz(forzar = false) {
  const m = momento(); raiz.classList.toggle('noche', m.noche); const b = $('#noche'), dia = !m.noche; b.setAttribute('aria-pressed', String(prueba !== null)); b.textContent = prueba ? 'Back to the real time' : dia ? 'Try the night' : 'Try the day'; $('#nota-hora').textContent = prueba === 'noche' ? 'You are seeing the house at night.' : prueba === 'dia' ? 'You are seeing the house by day.' : 'The light follows Israel time.';
  dial(m);
  if (!E) return; const weather=meteoLocal(clima);
  const e = { minuto: m.minuto, salida: m.salida, puesta: m.puesta, noche: m.noche, nubes: num(q.get('nubes') ?? clima?.cloud, 18), viento: Math.min(220,Math.max(0,num(clima?.wind, 12))), ...weather }, k = JSON.stringify(weather)+`${Math.floor(e.minuto / 2)}|${e.salida}|${e.puesta}|${e.noche}|${e.nubes}|${e.viento}`; if (!forzar && k === claveLuz) return; claveLuz = k; e.fecha=instanteLocal(e.minuto); E.aplicar(e); refrescar(); }
function refrescar() { if (!E || !cam) return; const s = salaDe(E.camera.position); E.reflejos(E.estado.corte < 90 ? null : s); sucio = true; }

// ---- spaces
let vista = 'exterior';
function marcar(id) { vista = id; $('#solario').hidden = !$('#panel').hidden || !['mar','azotea','costa','bahia','laguna'].includes(id); const v = VISTAS[id]; document.querySelectorAll('#espacios button').forEach((b) => { const a = b.dataset.vista === id; b.setAttribute('aria-pressed', String(a)); if (a && $('#espacios').scrollWidth > $('#espacios').clientWidth) $('#espacios').scrollTo({ left: b.offsetLeft - ($('#espacios').clientWidth - b.offsetWidth) / 2, behavior: quieto() ? 'auto' : 'smooth' }); }); $('#titulo').textContent = v.titulo; $('#nota').textContent = v.nota; }
function ir(id, corto = false) { if (paseo?.activo) paseo.leave(false); if (!Object.hasOwn(VISTAS, id)) id = 'exterior'; marcar(id); cam.ir(VISTAS[id], corto); if (location.hash !== `#${id}`) history.replaceState(null, '', `${location.pathname}${location.search}#${id}`); if (!corto) decir(`${VISTAS[id].nombre}. ${VISTAS[id].titulo}.`); sucio = true; }
document.querySelectorAll('#espacios button').forEach((b) => b.addEventListener('click', () => cam && ir(b.dataset.vista)));
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (cam && Object.hasOwn(VISTAS,h) && (h !== vista || paseo?.activo)) ir(h); });
$('#volver').addEventListener('click', () => { if (paseo?.activo) { mostrar(false); paseo.go(paseo.locate().id); } else if (cam) ir(vista); }); $('#calidad').addEventListener('change', (e) => { guardar('calidad', e.target.value); const u = new URL(location.href); u.searchParams.delete('calidad'); if(paseo?.activo)u.searchParams.set('paseo',paseo.locate().id); history.replaceState(null, '', u); location.reload(); });
$('#noche').addEventListener('click', () => { prueba = (prueba || solarPreset || minutoFijo!==null) ? null : momento().noche ? 'dia' : 'noche'; solarPreset=null; minutoFijo=null; rememberLight(); luz(); decir($('#nota-hora').textContent); });
$('#lamparas').addEventListener('input', (e) => { lamp = +e.target.value; $('#lampara-valor').textContent = `${Math.round(lamp * 100)} %`; e.target.setAttribute('aria-valuetext', `${Math.round(lamp * 100)} percent`); E?.lampara(lamp); sucio = true; clearTimeout(luz.t); luz.t = setTimeout(refrescar, 160); });
const panel = $('#panel'), abrir = $('#abrir'), mostrar = (v) => { panel.hidden = !v; $('#solario').hidden = v || !['mar','azotea','costa','bahia','laguna'].includes(vista); abrir.setAttribute('aria-expanded', String(v)); }; abrir.addEventListener('click', () => mostrar(panel.hidden)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { mostrar(false); abrir.focus(); } }); lienzo.addEventListener('pointerdown', () => { mostrar(false); $('#pista').classList.add('fuera'); }); lienzo.addEventListener('keydown', () => $('#pista').classList.add('fuera'));

// ---- start
async function entorno() {
  if (q.get('entorno') !== 'no') { try { const m = await import('./entorno/entorno.js'); const plantas = await fetch('./casa/datos/plantas.json').then((r) => (r.ok ? r.json() : null)).catch(() => null); return await m.crearEntorno(E.T, { renderer: E.renderer, calidad: calidad !== 'ultra' || m.CALIDADES?.includes('ultra') ? calidad : 'alta', base: './entorno/', plantas }); } catch (x) { console.info('House: simple sky.', x?.message || x); } } const c = await cieloPropio(E.T, { renderer: E.renderer, calidad }), ap = c.aplicar.bind(c); c.aplicar = (o) => ap({ ...o, nubes: (o.nubes ?? 20) / 100 }); return c;
}
let dpr = 1, exp = 1.3;
function tam() { if (!E) return; const w = lienzo.clientWidth, h = lienzo.clientHeight; E.tam(w, h, dpr); cam?.recolocar(); sucio = true; }
const dprMax = () => Math.min(devicePixelRatio || 1, q.has('dpr') ? +q.get('dpr') : calidad === 'baja' ? 1.35 : calidad === 'media' ? 1.4 : calidad === 'ultra' ? 2 : 1.75);
async function empezar() {
  dpr = dprMax(); const barra = $('#carga b'); E = await crearEscena({ canvas: lienzo, calidad, avance: (p) => { barra.style.transform = `scaleX(${p * .8})`; } }); ent = await entorno();
  if (!ent?.grupo?.getObjectByName('Lagoon')) {
    for (const id of ['laguna','costa','bahia','gaviota']) {
      delete VISTAS[id];
      document.querySelector('[data-vista="'+id+'"]')?.remove();
    }
  }
  barra.style.transform = 'scaleX(.92)'; E.ponerEntorno(ent);
  let salaAnt = null, corteAnt = 99; const velo = (v) => $('#velo').classList.toggle('on', v);
  const recorrido = new Suelo(E.infoPaso); updateSuites(recorrido);
  cam = crearCamara({ camera: E.camera, lienzo, suelo: recorrido, quieto, velo, alSala: (v) => { const c = v.corte || 99; if (c !== corteAnt) { corteAnt = c; E.corte(c); } }, limite: (p) => keepOut(p), alMover: (c) => { const s = E.estado.corte < 90 ? null : salaDe(c.position); if (s !== salaAnt) { salaAnt = s; if (claveLuz) E.reflejos(s); } if (E.detalle(c.position, s)) E.renderer.shadowMap.needsUpdate = true; } });
  tam(); const h = location.hash.slice(1); ir(VISTAS[h] ? h : 'exterior', true); luz(true);
  if (q.has('foto')) raiz.classList.add('foto');
  sealPrivateRoom(E);
  objetos = crearObjetos({ T:E.T, scene:E.scene, camera:E.camera, canvas:lienzo, solicitarDibujo:redibujar, refrescar, avisar, calidad, U:E.U, E });
  objetos.registrar('salon', [-3.875, 1.08, -1.29], [.80, 2.14, .10], 'Private room', () => avisar('This room is private and is not part of this edition'), 4.2);
  relojes = crearRelojes({ T: E.T, E, quieto });
  E.garaje = crearGaraje({ E, cam, quieto, redibujar, vista: () => vista });
  paseo = await crearPaseo({ E, cam, canvas:lienzo, quieto, avisar, redraw:redibujar, objetos, vista:()=>vista, volver:()=>ir(vista,true) });
  window.cortinasBat=crearCortinas({E,redibujar,salaDe,avisar});
  E.estudio=crearEstudio({E,cam,paseo,objetos,redibujar,salaDe,avisar});
  if(q.has('paseo')) { const lugar=q.get('paseo'); if(lugar && lugar!=='1')paseo.go(lugar);else paseo.enter(); }
   if(q.has('mueble'))objetos.decoracion.preview(q.get('mueble'));
  await E.renderer.compileAsync(E.scene, E.camera).catch(() => { }); requestAnimationFrame(pintar);
}
// exposure follows the eye: slower to open inside, faster outside
function exposicion(dt) { const dentro = E.estado.corte < 90 ? .6 : E.sala() ? 1 : 0, L = Math.max(E.luzDe(E.sala()), .004), fuera = 1 + .5 * (1 - Math.min(1, Math.max(0, E.estado.dia - .2) / .4)), obj = 1.3 * (fuera + dentro * (Math.min(3.4, Math.max(.75, ((.165 + .035 * Math.min(1, E.estado.dia)) / L) ** .72)) - fuera)), k = quieto() || !dt ? 1 : 1 - Math.exp(-dt * 3.2), a = exp; exp += (obj - exp) * k; if (Math.abs(exp - obj) < .002) exp = obj; E.renderer.toneMappingExposure = exp; return a !== exp; }
let previo = 0, primero = true, suma = 0, cuenta = 0, espera = 0; const lapsos = [], t0 = performance.now();
function pintar(t) {
  requestAnimationFrame(pintar); if (document.hidden) return; const dt = Math.min(.1, (t - previo) / 1000 || .016); previo = t; const animacion = paseo.update(dt);
  E.estudio?.actualizar();
  if(window.cortinasBat?.actualizar(dt))sucio=true;
  const cosas = objetos.actualizar(dt,paseo.activo);
  if(E.garaje.actualizar(dt,paseo.activo)) sucio = true;
  if (relojes.actualizar()) { sucio = true; tic(); }      // the minute has changed (or the page was asleep): all the clocks at once
  const mueve = (paseo.activo ? false : cam.actualizar(dt)) || animacion || cosas, ex = exposicion(primero ? 0 : dt);
  if (!quieto()) { const s = (performance.now() - t0) / 1000; E.U.uT.value = s; ent.actualizar(s); } else if (!mueve && !sucio && !ex && !cam.sucio()) return;
  sucio = false; if (!pintarLaguna(E)) E.renderer.render(E.scene, E.camera); lapsos.push(dt * 1000); if (lapsos.length > 240) lapsos.shift();
  if (primero) { primero = false; $('#carga').classList.add('fuera'); setTimeout(() => { $('#carga').hidden = true; }, quieto() ? 0 : 750); window.__casaReady = true; window.dispatchEvent(new Event('house-ready')); raiz.dataset.casa = 'lista'; setTimeout(() => $('#pista').classList.add('fuera'), 9000); setTimeout(afinar, 250); }
  // resolution that adapts itself when the machine falls behind
  if (!q.has('dpr') && !quieto() && !ampliando && t - t0 > 4000) { suma += dt; if (++cuenta >= 50) { const m = suma / cuenta * 1000; suma = cuenta = 0; if (m > 24 && dpr > .7) { dpr = Math.max(.7, dpr * .86); tam(); espera = 12; } else if (m < 14.5 && dpr < dprMax() && --espera < 0) { dpr = Math.min(dprMax(), dpr * 1.08); tam(); espera = 4; } } }
}
// after the first picture the card prepares the rooms and, in Ultra, the fine detail
function afinar() { if (calidad === 'ultra' && q.get('ampliar') !== 'no') ampliar(); else calentar(); }
// the card prepares the rooms while the first picture is already on screen
const calentar = () => E.calentar().then((n) => { if (n) raiz.dataset.salas = 'listas'; }).catch((x) => console.info('House: rooms will be prepared on entry.', x?.message || x));
// Ultra: what is heavy comes in after the first picture, with a small notice
let ampliando = false;
async function ampliar() {
  const a = $('#afinar'), dice = (p) => { a.firstElementChild.textContent = `${Math.round(p * 100)} %`; sucio = true; }; ampliando = true; a.hidden = false; dice(0);
  try { await E.ampliar((p) => dice(p * .6)); refrescar(); await ent.ampliar?.(); E.corte(E.estado.corte); dice(1); refrescar(); raiz.dataset.ultra = 'lista'; calentar(); } catch (x) { console.info('House: staying in High quality.', x?.message || x); raiz.dataset.ultra = 'no'; }
  a.classList.add('fuera'); setTimeout(() => { a.hidden = true; }, 900); suma = cuenta = 0; setTimeout(() => { suma = cuenta = 0; lapsos.length = 0; ampliando = false; }, 1500);
}
window.__casaInfo = () => { const o = [...lapsos].sort((a, b) => a - b); return { calidad, vista, dpr, exp: +exp.toFixed(3), ms: o.length ? +o[o.length >> 1].toFixed(1) : null, ...E.info(), entorno: ent?.info?.() }; };
window.casa = { get paseo() { return paseo; }, get objetos() { return objetos; }, get relojes() { return relojes; }, get escena() { return E; }, get camara() { return cam; }, get entorno() { return ent; }, VISTAS, ir: (v, corto) => ir(v, corto), luz, refrescar };
addEventListener('resize', tam); menos.addEventListener('change', () => { sucio = true; }); addEventListener('error', (e) => errores.push(e.message)); addEventListener('unhandledrejection', (e) => errores.push(String(e.reason?.message || e.reason)));
lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); $('#carga').hidden = false; $('#carga').classList.remove('fuera'); $('#carga-texto').textContent = 'The graphics device was reset. Please reload the page.'; });
tic(); setInterval(tic, 15000); leerClima(); document.addEventListener('visibilitychange', () => { if (!document.hidden) { previo = performance.now(); tic(); } });
empezar().catch((x) => { errores.push(x?.stack || String(x)); console.error(x); $('#carga-texto').textContent = 'This browser cannot open the 3D house. Try an up to date Chrome or Edge with hardware acceleration on.'; $('#carga i').hidden = true; window.__casaReady = false; raiz.dataset.casa = 'error'; });
