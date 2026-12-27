// halos.js · soft warm glow around the small bulbs of the terrace string. One draw call; it follows the house lamps and fades by day.
import { leerJson } from './red.js';

export async function halos(T, U, estado, url) {
  const L = await leerJson(url); if (!L.length) return null;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(L.flatMap((h) => h.slice(0, 3)), 3)); g.setAttribute('radio', new T.Float32BufferAttribute(L.map((h) => h[3]), 1));
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uLamp: U.uLamp, uCorte: U.uCorte, uNoche: { value: 1 }, uAlto: { value: 900 } },
    vertexShader: 'attribute float radio; uniform float uAlto, uCorte; varying float vVer; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vVer = step(position.y, uCorte); p.z += .03; gl_Position = projectionMatrix * p; gl_PointSize = min(radio * uAlto * projectionMatrix[1][1] / max(-p.z, .2), 256.); }',
    fragmentShader: 'uniform float uLamp, uNoche; varying float vVer; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1. || vVer < .5) discard; float f = pow(1. - d, 2.4) * .50 + pow(max(0., 1. - d * 2.6), 2.) * .40; gl_FragColor = vec4(vec3(1., .46, .13) * f * uLamp * uNoche, 1.); }',
  });
  const p = new T.Points(g, m); p.name = 'halos'; p.renderOrder = 6; p.frustumCulled = false; const v = new T.Vector2();
  p.onBeforeRender = (r) => { r.getDrawingBufferSize(v); m.uniforms.uAlto.value = v.y; m.uniforms.uNoche.value = 1 - .9 * Math.min(1, estado.dia * 2.2); };
  return p;
}
