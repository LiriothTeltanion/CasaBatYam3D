// relojes.js · every clock of the house shows the real time of Israel: screens are redrawn when the minute changes.
// The light, the corner label and the clocks read the same source. Tests: ?hora=09:05 stops the time there, ?hora=23:59:50 starts there and runs.
const ISRAEL = new Intl.DateTimeFormat('es', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }), PIDE = /^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(new URLSearchParams(location.search).get('hora') || ''), T0 = Date.now();
let claveMin = NaN, h0 = 0, m0 = 0;

/** {h, m, s, texto} in Israel, summer time included; s carries the fraction of the second */
export function ahora() {
  let h, m, s;
  if (PIDE) { const t = (+PIDE[1] * 3600 + +PIDE[2] * 60 + +(PIDE[3] || 0) + (PIDE[3] ? (Date.now() - T0) / 1000 : 0)) % 86400; h = Math.floor(t / 3600); m = Math.floor(t / 60) % 60; s = t % 60; }
  else { const t = Date.now(), k = Math.floor(t / 6e4); if (k !== claveMin) { claveMin = k; [h0, m0] = ISRAEL.format(t).split(':').map(Number); } h = h0; m = m0; s = (t % 6e4) / 1000; }
  return { h, m, s, texto: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` };
}

const LETRA = 'Bahnschrift, "DIN Alternate", "Roboto Condensed", Roboto, "Segoe UI", system-ui, sans-serif', SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];

/** four seven-segment digits inside w x h, with the resting segments faintly visible */
function segmentos(g, texto, x, y, w, h, on, off) {
  const d = w * .19, t = h * .115, e = t * .16, xs = [0, .235 * w, .575 * w, .81 * w], med = h / 2, n = texto.replace(':', '');
  const barra = (a, b, l, v) => { const q = t / 2; g.beginPath(); for (const [i, j] of v ? [[0, 0], [q, q], [q, l - q], [0, l], [-q, l - q], [-q, q]] : [[0, 0], [q, -q], [l - q, -q], [l, 0], [l - q, q], [q, q]]) g.lineTo(a + i, b + j); g.fill(); };
  xs.forEach((dx, i) => { const a = x + dx + t / 2, b = x + dx + d - t / 2, c = y + t / 2, f = y + h - t / 2, S = { a: [a + e, c, b - a - 2 * e, 0], g: [a + e, y + med, b - a - 2 * e, 0], d: [a + e, f, b - a - 2 * e, 0], f: [a, c + e, med - t / 2 - 2 * e, 1], b: [b, c + e, med - t / 2 - 2 * e, 1], e: [a, y + med + e, med - t / 2 - 2 * e, 1], c: [b, y + med + e, med - t / 2 - 2 * e, 1] }; for (const k in S) { g.fillStyle = SEG[+n[i]].includes(k) ? on : off; barra(...S[k]); } });
  g.fillStyle = on; const px = x + w / 2; for (const q of [.31, .69]) g.fillRect(px - t * .5, y + h * q - t * .5, t, t);
}

// each screen: its four corners (top left, top right, bottom right, bottom left) as they are in the model, in metres
const PANTALLAS = [
  ...[1.165, 1.64].map((y) => ({ zona: 'cocina', px: [320, 100], q: [[3.35, y, 1.4622], [3.51, y, 1.4622], [3.51, y - .05, 1.4622], [3.35, y - .05, 1.4622]], brillo: .75, pinta(g, t) { g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, 320, 100); segmentos(g, t, 82, 24, 156, 52, '#9fd8ff', '#12181d'); } })),
  { zona: 'dorm', px: [800, 500], q: [[1.0409, .965, -2.1455], [1.0409, .965, -2.4545], [1.0982, .7886, -2.4545], [1.0982, .7886, -2.1455]], brillo: 1, base: ['uArte', 816, 1454, 560, 350, 2048],
    limpia(g) { g.drawImage(g.canvas, 435, 55, 2, 115, 50, 55, 290, 115); }, pinta(g, t) { g.fillStyle = '#fff4e8'; g.textAlign = 'left'; g.textBaseline = 'top'; g.font = `93px ${LETRA}`; g.fillText(t, 64, 72); } },
];

export function crearRelojes({ T, E }) {
  const { scene, camera, casa, estado, U, renderer } = E, raiz = new T.Group(), an = Math.min(8, renderer.capabilities.getMaxAnisotropy()); raiz.name = 'House · clocks'; scene.add(raiz);
  const lado = (z) => casa.children.find((o) => o.visible && o.userData.zona === z && o.userData.clase === 'casa'), lista = [];
  let clave = '';

  for (const p of PANTALLAS) {
    const c = document.createElement('canvas'); [c.width, c.height] = p.px; const g = c.getContext('2d'), map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = an; map.minFilter = T.LinearMipmapLinearFilter;
    const [a, b, d, e] = p.q.map((v) => new T.Vector3(...v)), n = b.clone().sub(a).cross(d.clone().sub(a)).normalize().negate(), geo = new T.BufferGeometry().setFromPoints([a, b, d, e]); geo.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); geo.setIndex([0, 3, 2, 0, 2, 1]);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); m.visible = false; raiz.add(m); lista.push({ ...p, m, g, map, n, alto: a.y, fondo: null, de: null });
  }

  /** picture behind the time of a laptop: taken once from the house's own image, with the printed time painted out */
  function fondo(p) {
    const [u, x, y, w, h, W] = p.base, t = U[u].value, im = t?.image; if (!im?.width) return !!p.fondo; if (p.de === t) return true;
    const c = p.fondo ?? document.createElement('canvas'), k = im.width / W; [c.width, c.height] = p.px; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, (x + 1.5) * k, (y + 1.5) * k, (w - 3) * k, (h - 3) * k, 0, 0, ...p.px); p.limpia(g); p.fondo = c; p.de = t; return true;
  }
  function pintar(p, texto) { if (p.base) { if (!fondo(p)) return; p.g.drawImage(p.fondo, 0, 0); } p.pinta(p.g, texto); p.map.needsUpdate = true; p.texto = texto; }

  /** once per picture; true when a still picture has to be drawn again because the minute has changed */
  function actualizar() {
    const a = ahora(), nueva = a.texto !== clave, plano = estado.corte; clave = a.texto;
    for (const p of lista) {
      const de = lado(p.zona); p.m.visible = !!de && p.alto < plano; if (!p.m.visible) continue;
      if (nueva || p.texto !== a.texto || (p.base && p.de !== U[p.base[0]].value && U[p.base[0]].value?.image?.width)) pintar(p, a.texto); if (!p.texto) { p.m.visible = false; continue; }
      p.m.material.color.setScalar(p.brillo * U.uPant.value); p.m.position.copy(p.n).multiplyScalar(.0003);
    }
    return nueva;
  }
  return { actualizar, ahora, info: () => ({ hora: clave, pantallas: lista.filter((p) => p.m.visible).map((p) => `${p.zona} ${p.texto}`) }) };
}
