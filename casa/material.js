// material.js · one shader for the whole house: material table + texture arrays + two baked light sets, with the real-time sun on top.
import * as T from '../vendor/three.module.js';
import { privateGarden } from './privacidad.js';

export const U = {                                              // uniforms shared by every material of the house
  uCol: { value: null }, uNr: { value: null }, uArte: { value: null }, uM1: { value: [] }, uM2: { value: [] }, uChica: { value: 1 }, uA: { value: .004 }, uMx: { value: new T.Vector2(4, 12) },
  uCielo: { value: new T.Vector3(1, 1, 1) }, uLamp: { value: 1 }, uPant: { value: 1 }, uCorte: { value: 99 }, uT: { value: 0 }, uLluvia: { value: 0 }, uSolK: { value: 1 }, uGan: { value: 5.2 }, uSat: { value: .7 }, uSolD: { value: new T.Vector3(0, 1, 0) }, uTapiz: { value: [new T.Color(1, 1, 1), new T.Color(1, 1, 1)] }, uTapa: { value: new T.Color(.80, .76, .69) },
};

const DEC = /* glsl */`
#ifdef MINERAL
uniform sampler2D uShellStone, uShellRelief, uLimewash, uTeak, uTeakRelief;
#endif
uniform sampler2DArray uCol, uNr; uniform sampler2D uArte, uLA, uLB; uniform float uChica, uA, uLamp, uPant, uCorte, uT, uLluvia, uSolK, uOcl, uGan, uSat; uniform vec2 uMx; uniform vec3 uTapiz[2]; uniform vec3 uCielo, uTapa, uSolD, uCajaA, uCajaB, uCajaP;
varying vec2 vTuv, vLuv; varying vec4 vTin; varying vec3 vWp; flat varying vec4 vM1, vM2;
float hh(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }
vec3 descod(vec3 c, float mx){ return uA * (exp2(c * log2(1. + mx / uA)) - 1.); }
float caustica(vec2 p){ float t = uT * .55, s = 0.; mat2 r = mat2(.8, -.6, .6, .8); vec2 q = p * 5.2; for (int i = 0; i < 3; i++) { q = r * q + vec2(sin(q.y * 1.3 + t), cos(q.x * 1.2 - t * 1.1)); s += abs(sin(q.x) * cos(q.y)); } return pow(1. - min(s / 2.2, 1.), 3.) * 2.6; }
`;

const MAPA = /* glsl */`
int fl = int(vM2.w + .5); if (vWp.y > uCorte) discard;
vec2 q = vTuv / vM1.yz; if ((fl & 64) != 0) q *= uChica; vec2 qx = dFdx(q), qy = dFdy(q), qf = vec2(q.x, 1. - q.y), qfx = vec2(qx.x, -qx.y), qfy = vec2(qy.x, -qy.y);
vec3 nr = vec3(.5, .5, .55), tinte = vTin.rgb * vTin.rgb, emision = vec3(0.);
if (vM1.x < -.5) { vec4 a = textureGrad(uArte, qf, qfx, qfy); diffuseColor.rgb = a.rgb * tinte; nr.z = .6; }
else { diffuseColor.rgb = tinte; if (vM2.x > 0.) diffuseColor.rgb *= textureGrad(uCol, vec3(qf, vM1.x), qfx, qfy).rgb * vM2.x; nr = textureGrad(uNr, vec3(qf, vM1.x), qfx, qfy).rgb; }
#ifdef MINERAL
  // Tile in metres, independently of each mesh's packed lightmap chart.
  // Grain runs along each board, and masonry courses line up across seams.
  vec3 faceN = normalWorld();
  float layerId = vM1.x;
  vec2 wallUV = vec2(vWp.x+vWp.z, -vWp.y) / 2.24;
  vec2 blockUV = abs(faceN.y)>.65 ? vWp.xz*.41 : wallUV;
  vec2 texDX = dFdx(blockUV), texDY = dFdy(blockUV);
  vec2 plankUV = vec2(qf.x*.58, qf.y*.38);
  vec2 woodDX = dFdx(plankUV), woodDY = dFdy(plankUV);
  float coverage = 1.-smoothstep(11.,45.,distance(cameraPosition,vWp));
  bool stone = abs(layerId-1.)<.1;
  bool plaster = abs(layerId)<.1 || abs(layerId-23.)<.1;
  bool timber = (layerId > 2.9 && layerId < 6.1);
  bool facade = abs(faceN.y)<.15 && vWp.z>4.59 && vWp.z<4.93 && vWp.y<2.65;
  if ((stone || (plaster && facade)) && vM2.x>.0) {
    vec3 stoneColor = textureGrad(uShellStone,blockUV,texDX,texDY).rgb;
    vec2 grit = textureGrad(uShellRelief,blockUV,texDX,texDY).xy;
    float weight = (abs(faceN.y)>.65 ? .43 : .84)*coverage;
    diffuseColor.rgb = mix(diffuseColor.rgb, stoneColor*vec3(1.18,1.23,1.24)*mix(vec3(1.),tinte,.26),weight);
    nr.xy = mix(nr.xy, .5+(grit-.5)*1.4, weight);
    nr.z = mix(nr.z,.79,weight);
  } else if (plaster && vM2.x>.0) {
    vec2 lime = textureGrad(uLimewash,blockUV*1.42,texDX*1.42,texDY*1.42).rg-.5;
    nr.xy += lime*1.8*coverage;
    diffuseColor.rgb *= (1.+(.62*lime.x-.39*lime.y)*coverage)*vec3(1.062,1.038,1.015);
  } else if (timber) {
    vec3 veneer = textureGrad(uTeak,plankUV,woodDX,woodDY).rgb;
    float grain = clamp(dot(veneer,vec3(.83,1.75,.4)),.42,1.42);
    float varnish = coverage*(layerId>5.5 ? .92 : .58);
    vec2 fibres = textureGrad(uTeakRelief,plankUV,woodDX,woodDY).rg-.5;
    diffuseColor.rgb *= mix(vec3(1.), vec3(1.15,1.06,.92) * (.12+grain*1.24),varnish);
    nr.xy += fibres*varnish;
    nr.z = mix(nr.z,.41+.24*(1.-grain),varnish);
  }
  // Small glazed tesserae: pale joints, irregular cobalt tiles and a double
  // waterline border. Derivatives keep the pattern quiet at oblique angles.
  if (abs(layerId-16.)<.1) {
    vec2 tile = (abs(faceN.y)>.7 ? vWp.xz : vec2(vWp.x+vWp.z,vWp.y+.17)) * 23.;
    vec2 edge = min(fract(tile),1.-fract(tile));
    float aa = clamp(max(fwidth(tile.x),fwidth(tile.y)),.001,.85);
    float joint = (1.-smoothstep(.021,.038+aa*.6,min(edge.x,edge.y)))*(1.-smoothstep(.37,.83,aa));
    float fired = hh(floor(tile));
    vec3 glaze = mix(vec3(.009,.108,.179),vec3(.027,.47,.48),.24+.74*fired);
    if (abs(faceN.y)<.6 && abs(vWp.y+.257)<.087) {
      glaze = mod(floor(tile.x)+floor(tile.y),2.)<1. ? vec3(.03,.105,.19) : vec3(.54,.76,.7);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(glaze,vec3(.45,.60,.53),joint),.72*coverage);
    nr.z = mix(.16+.24*fired,.82,joint);
  }
#endif
if ((fl & 16) != 0) {                                           // outdoor surfaces: broad tone changes, rain marks and dust near the ground
  vec2 w = abs(normalWorld().y) > .7 ? vWp.xz : vec2(vWp.x + vWp.z, vWp.y); float m = vn(w * .55) * .6 + vn(w * 1.7 + 7.) * .4, f = smoothstep(.55, -.08, vWp.y) * (1. - abs(normalWorld().y)); diffuseColor.rgb *= (.93 + .13 * m) * mix(vec3(1.), vec3(.83, .80, .74), f * (.35 + .65 * vn(w * vec2(2.2, 5.))));
}
#ifdef COSTA
  // Wet paving catches the sky. Leave fabric, vertical walls and
  // sheltered interior surfaces at their original roughness.
  if(uLluvia>.01 && normalWorld().y>.88 && vWp.y>-.15 && vWp.y<.10 &&
     (vWp.z>4.69 || vWp.z< -5.29 || vWp.x< -7.4)){
    float film=uLluvia*smoothstep(.19,.78,vn(vWp.xz*2.1));
    nr.z*=1.-.65*film;
    diffuseColor.rgb*=1.-.18*film;
  }
  // Break up large stucco surfaces with fine aggregate, recessed joints and
  // wind-driven streaks. Sample in metres, fading the fine layer before it aliases.
  if (vM1.x < .5 && vM1.x >= 0. && abs(normalWorld().y) < .25) {
    vec2 wall = vec2(vWp.x + vWp.z,vWp.y);
    float variation = vn(wall * vec2(6.3,.78) + 12.);
    diffuseColor.rgb *= vec3(1.034,1.005,.956) * (.926 + .161*variation);
    #ifdef RELIEVE
      float detail = 1. - smoothstep(1.5, 8., distance(cameraPosition,vWp));
      float grain = (vn(wall * 95.) - .5) * detail;
      diffuseColor.rgb *= 1. + .21 * grain;
      nr.z = clamp(nr.z + grain*.18, .49, 1.);
    #endif
    if (abs(vWp.x)>9.22 && vWp.z > -5.02 && vWp.y < 1.83) {
      float top = max(0.,1.81 - vWp.y);
      float joint = abs(fract((vWp.z + 5.) / 2.62 + .5) - .5) * 2.62;
      float line = abs(vWp.y - .31);
      diffuseColor.rgb *= 1. - .39*exp(-21.*top) - .25*exp(-120.*min(joint,line));
      diffuseColor.rgb *= mix(vec3(.78,.71,.62),vec3(1.),smoothstep(.30,.315,vWp.y));
    }
  }
  // The narrow slats are sheltered just below the cap. Keep their original grain.
  if (abs(vM1.x-6.) < .1 && vWp.z > 7.42 && vWp.z < 7.46) {
    diffuseColor.rgb *= vec3(1.23,1.18,1.10) * (1. - .38*exp(-19.*abs(vWp.y-1.72)));
    nr.z *= .89;
  }
#endif
if ((fl & 256) != 0) diffuseColor.rgb *= uTapiz[vWp.x < 6.82 ? 0 : 1];      // the two benches of the terrace can be re-covered
bool agua = vWp.y < -.150 && vWp.x > -6.80 && vWp.x < -3.60 && vWp.z > 5.02 && vWp.z < 6.58; float cau = 0.;
if (agua) { float d = (-.155 - vWp.y); diffuseColor.rgb *= exp(-vec3(1.05, .22, .14) * (d * 1.5 + .12)); cau = caustica(vWp.xz + uSolD.xz * d * .6); }
if ((fl & 1) != 0) { emision = tinte * 16. * uLamp; diffuseColor.rgb = vec3(.02); }
if ((fl & 128) != 0) emision = diffuseColor.rgb * vec3(1., .78, .54) * 1.9 * uLamp;      // cloth of a lamp shade: the bulb shows through
if ((fl & 2) != 0) { emision = diffuseColor.rgb * uPant; diffuseColor.rgb = vec3(.01); nr.z = .25; }
`;

const LUZ = /* glsl */`
vec3 hA = descod(texture2D(uLA, vec2(vLuv.x, 1. - vLuv.y)).rgb, uMx.x), hB = descod(texture2D(uLB, vec2(vLuv.x, 1. - vLuv.y)).rgb, uMx.y); if (vLuv.x < 0.001 && vLuv.y < 0.001) { hA = vec3(.25); hB = vec3(.1); }
#ifdef CAJA
  hA *= uGan;
#endif
hB = mix(vec3(dot(hB, vec3(.2126, .7152, .0722))), hB, uSat);
if ((fl & 1024) != 0) { float bo = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.5); hA *= 1. + .55 * bo; hB *= 1. + .55 * bo; }      // short velvet catches light at its edge
irradiance = (hA * uCielo + hB * uLamp) * PI;
// Local diffuse washes from the cove strips. Inverse-square shoulders and
// finite extents keep the warm spill on its receiving wall, even after dusk.
#ifdef CAJA
  if (vWp.z > -1.31 && vWp.z < -.54 && vWp.x < -1.31) {
    float wall = exp(-4.4 * abs(vWp.z + 1.12));
    float shelf = exp(-9. * max(0.,abs(vWp.x+2.35)-.90));
    float hi = smoothstep(.12,.51,vWp.y)*(1.-smoothstep(2.12,2.29,vWp.y));
    float led = exp(-13.*min(min(abs(vWp.y-.46),abs(vWp.y-.82)),min(min(abs(vWp.y-1.18),abs(vWp.y-1.52)),min(abs(vWp.y-1.82),abs(vWp.y-2.08)))));
    float tv = exp(-6.*max(0.,abs(vWp.x+5.65)-1.08)-3.3*abs(vWp.y-2.48));
    irradiance += vec3(.92,.48,.16)*uLamp*wall*(tv*1.7 + shelf*hi*(.34+led*1.42));
  }
#else
  #ifdef COSTA
    // Hooded brass lamps throw light on the two stone gateposts only.
    if (abs(vM1.x-1.) < .1 && vWp.z > 7.52 && vWp.z < 7.93) {
      vec3 delta = vec3(abs(vWp.x-.18)-.88, vWp.y-1.614, vWp.z-7.938);
      float falloff = max(0.,1.-smoothstep(.08,.45,length(delta)));
      float incidence = max(.0,dot(normalWorld(), -normalize(delta)));
      irradiance += vec3(1.,.53,.19) * uLamp * falloff * incidence * .042 / (.009+dot(delta,delta));
    }
  #endif
  if (agua) {
    irradiance *= vec3(.45,.86,.96)*(.70+.33*cau);
    irradiance += vec3(.012,.145,.19) * uLamp * (1.1+cau);
  }
  if ((fl & 512) != 0) irradiance += uCielo * PI * (normalWorld().y < 0. ? .95 * smoothstep(-.1, .5, uSolD.y) + .25 : .08);      // canvas against the sky
  if(vWp.z > 4.70 && vWp.z < 7.49 && vWp.x > -3.6 && vWp.x < 1.82){
    float pool = exp(-1.55*abs(vWp.z-6.8)-.42*abs(vWp.y-.65));
    irradiance += vec3(.8,.39,.10)*pool*uLamp;
  }
#endif
#if defined( USE_ENVMAP ) && defined( RELIEVE )
  if (vM1.w > 0.) { vec3 wl = vec3(.3, .55, .15); irradiance *= clamp(pow(dot(getIBLIrradiance(normal), wl) / max(dot(getIBLIrradiance(nonPerturbedNormal), wl), 1e-4), 1.7), .5, 1.6); }      // baked light has no direction: the surroundings lend one to the weave and the grain
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  float oc = clamp(dot(hA * uCielo + hB * uLamp, vec3(.3, .55, .15)) / max(uOcl, 1e-4), 0., 1.); oc = mix(oc, 1., .12) ; radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * sqrt(oc) * (1. + .26*(1. - smoothstep(.16,.62,material.roughness)));
#endif
`;

// box-projected reflections for the rooms, so that floors and tables mirror what is really there
const ENV = T.ShaderChunk.envmap_physical_pars_fragment.replace(/(vec3 getIBLRadiance[\s\S]*?)(vec4 envMapColor)/, `$1
      #ifdef CAJA
        if (uCajaA.x > -999.) { vec3 ra = (uCajaB - vWp) / reflectVec, rb = (uCajaA - vWp) / reflectVec, rm = max(ra, rb); vec3 rp = vWp + reflectVec * max(min(min(rm.x, rm.y), rm.z), .01) - uCajaP; reflectVec = normalize(mix(normalize(rp), reflectVec, roughness * roughness)); }
      #endif
      $2`);
if (!ENV.includes('CAJA')) console.warn('house: no box projection');

const vertice = (s) => s.replace('#include <common>', `#include <common>
attribute vec4 nm, tin; attribute vec2 tuv; ${'\n'}#ifdef CASA\nattribute vec2 luv; varying vec2 vLuv;\n#endif
uniform vec4 uM1[${U.uM1.value.length}], uM2[${U.uM2.value.length}]; varying vec2 vTuv; varying vec4 vTin; varying vec3 vWp; flat varying vec4 vM1, vM2;`)
  .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = nm.xyz; int mi = int(nm.w * 127. + .5); vM1 = uM1[mi]; vM2 = uM2[mi]; vTuv = tuv; vTin = tin;\n#ifdef CASA\nvLuv = luv;\n#endif')
  .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(position, 1.)).xyz;');

export const ajustes = { relieve: true, mineral: false };                      // relief lit by the surroundings (not on phones)

/** Material of one lightmap page. caja = {a, b, p, env} for rooms. */
export function materialCasa({ la, lb, env = null, caja = null, ocl = .5, doble = false }) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, side: doble ? T.DoubleSide : T.FrontSide }); m.shadowSide = T.DoubleSide; m.envMap = env; m.defines = { ...m.defines, CASA: '' }; if (caja) m.defines.CAJA = ''; else if (privateGarden) m.defines.COSTA = ''; if (ajustes.relieve) m.defines.RELIEVE = ''; if (ajustes.mineral) m.defines.MINERAL = ''; m.extensions = {};
  const v = (a) => ({ value: new T.Vector3(...(a || [0, 0, 0])) }); m.userData.u = { uLA: { value: la }, uLB: { value: lb }, uOcl: { value: ocl }, uCajaA: v(caja?.a), uCajaB: v(caja?.b), uCajaP: v(caja?.p) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, m.userData.u); s.vertexShader = vertice(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${DEC}`).replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\nvec3 normalWorld(){ return normalize((vec4(vNormal, 0.) * viewMatrix).xyz); }')
      .replace('#include <envmap_physical_pars_fragment>', ENV).replace('#include <map_fragment>', MAPA)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(nr.z * vTin.a * vM2.z, .02, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM2.y;')
      .replace('#include <normal_fragment_maps>', `if (vM1.w > 0.) { vec3 ep = -vViewPosition, q0 = dFdx(ep), q1 = dFdy(ep), N = normal, q1p = cross(q1, N), q0p = cross(N, q0); vec3 tt = q1p * qx.x + q0p * qy.x, bb = q1p * qx.y + q0p * qy.y; float dd = max(dot(tt, tt), dot(bb, bb)), sc = dd == 0. ? 0. : inversesqrt(dd); vec2 mn = (nr.xy * 2. - 1.) * vM1.w; normal = normalize(tt * sc * mn.x + bb * sc * mn.y + N * sqrt(max(1. - dot(mn, mn), .04))); }`)
      .replace('#include <lights_fragment_maps>', LUZ)
      .replace('#include <aomap_fragment>', `if (agua) reflectedLight.directDiffuse *= .55 + cau; if ((fl & 1) != 0) emision *= .55 + .45 * saturate(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance += emision;`)
      .replace('#include <opaque_fragment>', `${doble ? `if (uCorte < 90. && !gl_FrontFacing) outgoingLight = ${doble === 'mueble' ? 'mix(diffuseColor.rgb, uTapa, .45)' : 'uTapa'} * (.25 + .5 * dot(uCielo, vec3(.33)));` : ''}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `casa${doble ? (doble === 'mueble' ? 'M' : 'D') : ''}${caja ? 'C' : ''}${ajustes.relieve ? 'R' : ''}`; return m;
}

// World-space drops stay on the pane when the camera moves. One seeded
// bead per cell with a tapered trail. Only run this on the external glazing.
const cristal = /* glsl */`
varying vec3 vWp;
uniform float uCorte,uLluvia,uT;
uniform vec3 uCielo;
float dropHash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
vec3 beads(vec2 m,float speed){
  vec2 grid=m*vec2(19.,11.);
  float col=floor(grid.x),k=dropHash(vec2(col,11.2));
  grid.y+=3.1*k+uT*speed*(.22+k*k*1.42);
  vec2 id=floor(grid);
  float a=dropHash(id),b=dropHash(id+11.7);
  vec2 local=fract(grid)-vec2(.26+.48*b,.19+.41*a);
  local.x+=.019*sin(11.*local.y+29.*a);
  float r=.047+.097*a;
  vec2 n=local*vec2(1.,1.48-.51*a)/r;
  float body=1.-smoothstep(.70,1.15,dot(n,n));
  float trail=(1.-smoothstep(.007,.026,abs(local.x)))*smoothstep(.02,.095,local.y)*(1.-smoothstep(.1,.39,local.y));
  float activeDrop=smoothstep(.01,.16,uLluvia)*step(a,.19+.75*uLluvia);
  return vec3(body*n,body+trail*.28)*activeDrop;
}
`;
const brilloCristal = /* glsl */`
float fv=pow(1.-saturate(dot(normal,normalize(vViewPosition))),5.);
vec3 es=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
vec3 worldNormal=(vec4(normal,0.)*viewMatrix).xyz;
float distanceToEye=distance(cameraPosition,vWp);
float alpha=.048+.77*fv;
es*=1.29+.12*fv;
if(uLluvia>.01 && distanceToEye<8. && abs(worldNormal.y)<.22 &&
 (abs(vWp.z)>4.48 || vWp.x< -7.17 || (vWp.x>6.47 && vWp.z< -3.34))){
  vec2 uv=vec2(abs(worldNormal.x)>.7?vWp.z:vWp.x,vWp.y);
  vec3 bead=beads(uv,.25);
  #ifdef GOTAS_FINAS
    bead+=.54*beads(uv*2.14+3.,.047);
  #endif
  bead*=1.-smoothstep(3.2,8.,distanceToEye);
  float sparkle=max(.0,dot(bead.xy,vec2(-.54,.84)));
  es+=(.042*bead.z+.51*sparkle*sparkle)*(uCielo+vec3(.045,.073,.091));
  alpha+=.30*bead.z;
}
gl_FragColor=vec4(es,clamp(alpha,0.,1.));
`;
/** Reflection and transmission are composited over the scene in one pass. */
export function materialCristal(env) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .04, metalness: 0, transparent: true, depthWrite: false, envMap: env }); m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.blendEquation = T.AddEquation;
  if(ajustes.relieve)m.defines.GOTAS_FINAS='';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {uCorte:U.uCorte,uM1:U.uM1,uM2:U.uM2,uLluvia:U.uLluvia,uT:U.uT,uCielo:U.uCielo});
    s.vertexShader=vertice(s.vertexShader);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+cristal)
      .replace('#include <map_fragment>','if (vWp.y > uCorte) discard;')
      .replace('#include <opaque_fragment>',brilloCristal)
    // the sum happens on the finished picture: faint light would turn into a veil, so only what really shines is kept
    .replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\ngl_FragColor.rgb = min(gl_FragColor.rgb * gl_FragColor.rgb * 1.57, vec3(1.)); gl_FragColor.a = max(gl_FragColor.a, .85 * max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)));'); };
  m.customProgramCacheKey = () => 'cristal3'; return m;
}

export function materialAgua(env) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .03, metalness: 0, transparent: true, depthWrite: false, envMap: env }); m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.blendEquation = T.AddEquation;
  if (ajustes.mineral) m.defines.MINERAL = '';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uCorte: U.uCorte, uM1: U.uM1, uM2: U.uM2, uT: U.uT, uCielo: U.uCielo, uLluvia: U.uLluvia }); s.vertexShader = vertice(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp; uniform float uT, uLluvia; uniform vec3 uCielo;
      // A growing annulus changes the surface normal, so each impact
      // bends an existing reflection instead of painting a white ring.
      vec2 impact(vec2 p){
        vec2 id=floor(p),f=fract(p)-.5;
        float seed=fract(52.982*fract(dot(id,vec2(.06711,.005837))));
        float t=fract(uT*(1.27+.62*seed)+seed);
        f+=.077*sin(id.yx+seed*37.);
        float r=length(f),d=(r-.39*t)*28.;
        return f/max(r,.001)*cos(d*1.85)*exp(-.62*d*d)*(.16*(1.-t))*smoothstep(0.,.11,t);
      }
      vec2 ond(vec2 p){ vec2 g = vec2(0.); float a = .049, f = 8.; for (int i = 0; i < 4; i++) { float an = float(i) * 1.9 + .4; vec2 d = vec2(cos(an), sin(an)); g += d * a * cos(dot(p, d) * f + uT * (1.1 + .5 * float(i)) + sin(dot(p, d.yx) * f * .6)); a *= .74; f *= 1.75; }
        if(uLluvia>.015)g+=sqrt(uLluvia)*(impact(p*4.1)+.72*impact(p.yx*5.3+.47));
        return g; }`)
      .replace('#include <normal_fragment_maps>', 'vec2 og = ond(vWp.xz); normal = normalize((viewMatrix * vec4(normalize(vec3(-og.x, 1., -og.y)), 0.)).xyz);')
      .replace('#include <opaque_fragment>', `float fv = .02 + .98 * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 5.); vec3 es = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
        #ifdef MINERAL
        vec3 ray = reflect(normalize(vWp-cameraPosition),normalize(vec3(-og.x,1.,-og.y)));
        float skyPatch = smoothstep(.22,.69,ray.y)*smoothstep(-.13,.43,ray.x+.23*ray.z);
        vec2 hit = vWp.xz + ray.xz*((2.72-vWp.y)/max(.05,ray.y));
        vec2 edge = smoothstep(vec2(0.),vec2(.12),min(hit-vec2(-3.38,4.85),vec2(1.60,7.1)-hit));
        float ribs = smoothstep(.68,.95,cos((hit.x+.21)*21.));
        es += skyPatch*(.04+.35*fv)*(1.-.85*edge.x*edge.y*ribs)*vec3(.38,.76,.89)*uCielo;
        #endif
        gl_FragColor = vec4(es * (2.17+.71*fv) + vec3(.003,.065,.071) * (uCielo + vec3(.08)) + vec3(.14,.52,.56)*pow(smoothstep(.055,.099,length(og)),3.)*.16, clamp(.235 + fv, 0., 1.));`);
  };
  m.customProgramCacheKey = () => 'agua'; return m;
}
