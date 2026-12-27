// red.js · every download goes through one short queue with retries; decoding of geometry and images.
const MAX = 6, ESPERAS = [120, 400, 1000]; let vivos = 0; const cola = []; export const peso = { bytes: 0, archivos: 0 };
const turno = () => (vivos < MAX ? (vivos++, Promise.resolve()) : new Promise((r) => { cola.push(r); }));
const suelta = () => { const r = cola.shift(); if (r) r(); else vivos--; };
const espera = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** fetch() that waits for its turn and tries again when the connection or the server fails. A 404 is final. */
export async function traer(url) {
  for (let i = 0; ; i++) {
    let e; await turno();
    try { const r = await fetch(url); if (r.ok) { const b = await r.arrayBuffer(); peso.bytes += b.byteLength; peso.archivos++; return b; } e = new Error(`${url}: HTTP ${r.status}`); e.final = r.status === 404; } catch (x) { e = x; } finally { suelta(); }
    if (e.final || i >= ESPERAS.length) throw e; await espera(ESPERAS[i]);
  }
}
export const leerJson = async (url) => JSON.parse(new TextDecoder().decode(await traer(url)));
export async function imagen(url, o = {}) { const b = await traer(url); return createImageBitmap(new Blob([b]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...o }); }

/** Geometry file: JSON header + buffers stored as per-component zigzag deltas in byte planes. */
export async function leerGeo(url) {
  let b = new Uint8Array(await traer(url)); if (b[0] === 0x1f && b[1] === 0x8b) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const hl = new DataView(b.buffer, b.byteOffset).getUint32(0, true), mallas = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + hl))); let o = 4 + hl;
  const signo = [null, Int8Array, Int16Array], sin = { 1: Uint8Array, 2: Uint16Array, 4: Uint32Array };
  for (const m of mallas) {
    m.datos = m.b.map(([sz, comps], k) => {
      const filas = k === m.b.length - 1 ? m.i : m.n, n = filas * comps, out = new sin[sz](n), bits = sz * 8;
      for (let c = 0, q = 0; c < comps; c++) { let prev = 0; for (let r = 0, w = c; r < filas; r++, q++, w += comps) { let z = b[o + q]; if (sz > 1) z |= b[o + n + q] << 8; if (sz > 2) z = (z | (b[o + 2 * n + q] << 16) | (b[o + 3 * n + q] << 24)) >>> 0; const d = (z >>> 1) ^ -(z & 1); prev = bits === 32 ? (prev + d) >>> 0 : (prev + d) & ((1 << bits) - 1); out[w] = prev; } }
      o += n * sz; if (k === 2) { const t = new Int16Array(out.buffer), f = new Float32Array(t.length); for (let i = 0; i < t.length; i++) f[i] = t[i] * m.ku; return f; } return k === 1 ? new signo[sz](out.buffer) : out;
    });
  }
  return mallas;
}
