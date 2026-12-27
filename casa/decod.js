// decod.js · worker: downloads and unpacks one geometry file without holding up the page.
import { leerGeo, peso } from './red.js';

onmessage = async ({ data }) => {
  try { const mallas = await leerGeo(data); postMessage({ mallas, bytes: peso.bytes }, mallas.flatMap((m) => m.datos.map((d) => d.buffer))); } catch (x) { postMessage({ fallo: String(x?.message || x) }); }
};
