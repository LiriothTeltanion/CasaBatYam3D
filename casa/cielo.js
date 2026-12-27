// cielo.js · stand-in sky, sea and ground with the same interface as entorno.js. Used while the real surroundings load or if they fail.
import * as T from '../vendor/three.module.js';
const rad = Math.PI / 180, mezcla = (a, b, t) => a + (b - a) * t, suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export async function crearEntorno(_, { calidad }) {
  const grupo = new T.Group(), u = { uS: { value: new T.Vector3() }, uDia: { value: 1 }, uOro: { value: 0 }, uNub: { value: .2 }, uT: { value: 0 } };
  const mat = new T.ShaderMaterial({ uniforms: u, side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uS; uniform float uDia, uOro, uNub; float h(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.), s = max(dot(d, uS), 0.); vec3 dia = mix(vec3(.80, .90, 1.02), vec3(.13, .31, .74), pow(y, .48)), oro = mix(vec3(1.25, .62, .28), vec3(.20, .24, .46), pow(y, .42)), no = mix(vec3(.020, .032, .070), vec3(.004, .008, .024), pow(y, .5));
    vec3 c = mix(no, mix(dia, oro, uOro), uDia); c += uDia * (vec3(1., .86, .62) * pow(s, 40.) * .35 + vec3(60., 52., 40.) * smoothstep(.99955, .9998, s)); c = mix(c, vec3(dot(c, vec3(.33))) * .92, uNub * .55);
    vec3 q = floor(d * 190.); float e = step(.9975, h(q)) * (1. - uDia) * smoothstep(.02, .3, d.y); c += e * vec3(.5, .55, .7) * h(q + 3.);
    if (d.y < 0.) c = mix(c, mix(vec3(.010, .020, .035), d.z < -.1 ? vec3(.055, .22, .30) : vec3(.30, .28, .22), uDia), smoothstep(0., -.035, d.y)); gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  const cupula = new T.Mesh(new T.IcosahedronGeometry(100, 4), mat); cupula.frustumCulled = false; cupula.renderOrder = -10; grupo.add(cupula);
  const suelo = new T.Mesh(new T.PlaneGeometry(400, 130).rotateX(-Math.PI / 2).translate(0, -.47, 45), new T.MeshStandardMaterial({ color: '#8f8a7a', roughness: 1 })); suelo.receiveShadow = true; grupo.add(suelo);
  const arena = new T.Mesh(new T.PlaneGeometry(400, 34).rotateX(-Math.PI / 2).translate(0, -.9, -36), new T.MeshStandardMaterial({ color: '#cdb48a', roughness: 1 })); grupo.add(arena);
  const mar = new T.Mesh(new T.PlaneGeometry(1400, 800).rotateX(-Math.PI / 2).translate(0, -1.3, -450), new T.MeshStandardMaterial({ color: '#0e4152', roughness: .28, metalness: 0 })); grupo.add(mar);
  const cielo = { textura: null, direccionSol: new T.Vector3(0, 1, 0), colorSol: new T.Color(1, .95, .86), intensidadSol: 3.4, hemisferio: { cielo: new T.Color(.6, .75, 1), suelo: new T.Color(.5, .45, .36), intensidad: 1.2 }, niebla: { color: new T.Color('#cfdde6'), cerca: 60, lejos: 900 } };
  return {
    grupo, cielo, sustituto: true, cupula: mat,
    aplicar({ minuto, salida, puesta, nubes = .2, noche }) {
      const a = (minuto - salida) / Math.max(60, puesta - salida), alt = noche ? -20 : Math.sin(Math.PI * a) * 52, az = 90 + a * 180, dia = suave(-7, 4, alt), oro = suave(16, 1, alt) * dia, luna = dia < .05;
      const e = (luna ? 48 : Math.max(alt, 1.5)) * rad, z = (luna ? 205 : az) * rad; cielo.direccionSol.set(Math.cos(z) * Math.cos(e), Math.sin(e), Math.sin(z) * Math.cos(e)).normalize();
      cielo.intensidadSol = luna ? .10 : 3.6 * suave(-1, 14, alt) * (1 - .75 * nubes * nubes); cielo.colorSol.setRGB(luna ? .62 : 1, luna ? .74 : mezcla(.95, .56, oro), luna ? 1 : mezcla(.86, .26, oro));
      cielo.hemisferio.intensidad = mezcla(.02, 1.2, dia); cielo.hemisferio.cielo.setRGB(mezcla(.45, mezcla(.72, .86, oro), dia), mezcla(.6, mezcla(.85, .72, oro), dia), 1); u.uS.value.copy(cielo.direccionSol); u.uDia.value = dia; u.uOro.value = oro; u.uNub.value = nubes; cielo.dia = dia;
      mar.material.color.setRGB(.008, .045 + .03 * dia, .07 + .02 * dia); cielo.version = (cielo.version || 0) + 1;
    }, actualizar() { }, dispose() { grupo.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }, info: () => ({ sustituto: true, calidad }),
  };
}
