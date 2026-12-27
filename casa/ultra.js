// ultra.js · second step of the Ultra quality: fine geometry, 2K materials, 4K baked light and atlas, finer sun shadow.
// Everything loads in the background while the picture of 'alta' is already on screen; each step fits between two frames.
import { leerGeo, leerJson, peso } from './red.js';

const cuadro = () => new Promise((r) => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r, 0); }); });

/** geometry through a worker; if the browser refuses it, on the page itself */
function geometria(url) {
  return new Promise((ok, mal) => {
    let w; const aMano = () => leerGeo(url).then(ok, mal); try { w = new Worker(new URL('./decod.js', import.meta.url), { type: 'module' }); } catch { aMano(); return; }
    w.onmessage = ({ data }) => { w.terminate(); if (data.fallo) { aMano(); return; } peso.bytes += data.bytes; peso.archivos++; ok(data.mallas); }; w.onerror = () => { w.terminate(); aMano(); }; w.postMessage(new URL(url, document.baseURI).href);
  });
}

export async function ampliar(c) {
  const { T, D, N, U, mat, renderer, casa, mats, paginas, hay, zonas, NIVELES, CH, SC, matriz, poner, reducir, plana, crearMalla, imagen, sol, estado } = c, an = Math.min(16, renderer.capabilities.getMaxAnisotropy()), S = 2048;
  if (renderer.capabilities.maxTextureSize < 8192) throw new Error('the graphics card does not support textures this large');
  const fina = new Set(await leerJson(`${D}ultra.json`)); let hechos = 0; const total = hay.size * 2 + mat.capas.length * 2 - SC.size + 1 + 8, paso = () => { c.avisa(++hechos / total); return cuadro(); };
  const geo = geometria(`${D}ultra.geo.gz`); geo.catch(() => { });

  // 1 · baked light at full size, rooms first. The charts are the same, so each page changes on its own
  const orden = [3, 4, 2, 6, 0, 1, 5].filter((i) => hay.has(i)); for (const i of orden) {
    const [a, b] = await Promise.all(['a', 'b'].map((s) => plana(`${D}luz/${s}${i}-u.avif`, false, 8))); for (const [t, s, u] of [[a, 'a', 'uLA'], [b, 'b', 'uLB']]) { renderer.initTexture(t); await paso(); const v = paginas[i][s]; paginas[i][s] = t; for (const m of Object.values(mats)) if (m.userData.pag === i) m.userData.u[u].value = t; v.dispose(); v.image?.close?.(); }
  }
  // 2 · materials. The ones never seen from close by keep their 1K picture, enlarged to share the array
  const col = matriz(S, true, an); await cuadro(); const nr = matriz(S, false, an); await cuadro();
  const trae = (n, suf, ext) => (CH.has(n) || !fina.has(n) ? imagen(`${D}tex/${n}_${suf}.${ext}`, CH.has(n) ? {} : { resizeWidth: S, resizeHeight: S, resizeQuality: 'high' }) : imagen(`${D}tex/${n}_${suf}-u.${ext}`));
  const lista = mat.capas.flatMap((n, i) => [...(SC.has(n) ? [] : [[col, i, n, 'c', 'webp']]), [nr, i, n, 'nr', 'avif']]); let k = 0; const uno = async () => { while (k < lista.length) { const [dst, i, n, suf, ext] = lista[k++], bm = await trae(n, suf, ext); poner(dst, i, bm, S); await paso(); } }; await Promise.all([uno(), uno(), uno()]);
  reducir(col); await cuadro(); reducir(nr); await cuadro(); U.uCol.value = col; U.uNr.value = nr; U.uChica.value = .5; c.col.dispose(); c.nr.dispose();
  const arte = await plana(`${D}tex/arte-u.webp`, true, an); renderer.initTexture(arte); U.uArte.value = arte; c.arte.dispose(); c.arte.image?.close?.(); await paso();

  // 3 · geometry: buffers travel to the card one by one, drawn once into a tiny target, and then every zone changes at the same time
  const mallas = await geo, rt = new T.WebGLRenderTarget(2, 2), cam = new T.PerspectiveCamera(), liso = new T.MeshBasicMaterial(), esc = new T.Scene(), nuevas = []; let q = 0;
  for (const m of mallas) {
    m.lod = 3; const o = crearMalla(m); o.visible = false; nuevas.push(o); const t = new T.Mesh(o.geometry, liso); t.frustumCulled = false; esc.add(t); const pr = renderer.getRenderTarget(), au = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; renderer.setRenderTarget(rt); renderer.render(esc, cam); renderer.setRenderTarget(pr); renderer.shadowMap.needsUpdate = au; esc.clear();
    if (++q % 3 === 0) await paso(); else await cuadro();
  }
  rt.dispose(); liso.dispose();
  for (const o of nuevas) { const z = o.userData.zona, e = zonas.get(z); if (NIVELES.has(z)) e.malla[3].push(o); else { for (const v of casa.children.filter((x) => x.userData.zona === z && x.userData.clase === o.userData.clase && x !== o)) c.quitar(v); o.visible = true; } }
  estado.ultra = true; if (renderer.capabilities.maxTextureSize >= 8192) { sol.shadow.mapSize.setScalar(8192); sol.shadow.map?.dispose(); sol.shadow.map = null; sol.shadow.normalBias = .012; sol.shadow.bias = -.0003; }
  c.listo(); c.avisa(1); await cuadro();
}
