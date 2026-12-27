// comun.js · shared uniforms, light model, haze, far shadow map and geometry builders for the Bat Yam surroundings.
// All surrounding materials light themselves from the same sky, so land, sea, city and plants always agree.

export const NIVEL_MAR = -7.6, SUELO = -0.46;
export const FAROLAS = [[-22.6, 22, 11, 6.2, 66, -1, 125], [21.2, 26, 0, 5.6, 235, -1, 0], [98, 26, 5, 6.4, 150, 1, 0]]; // z, spacing, offset, height, power, side of the arm, power of a second arm
export const MASTILES = { z: -42.7, paso: 44, alto: 6.2 }; // floodlights of the beach, at the foot of the bluff
/** lamps of the two houses next door: x, y, z, power */
export const VECINAS = [[18.2, 2.02, 5.55, 9], [17.7, 1.86, 6.5, 7], [24.95, 1.75, 4.95, 8], [17.15, 4.55, -0.4, 8], [13.0, 1.75, 2.2, 7], [16.1, 2.1, -5.2, 8], [22.1, 2.1, -5.2, 8], [-21.9, 1.95, 4.65, 8], [-19.35, 1.72, 5.9, 8], [-23.2, 4.9, 4.6, 6], [-13.75, 2.2, 0.95, 9], [-17.0, 7.9, 1.6, 6], [-16.4, 2.2, -4.8, 7]];

/** deterministic random numbers */
export function azar(semilla) {
  let s = semilla >>> 0 || 1;
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.entre = (a, b) => a + (b - a) * r(); r.de = (l) => l[Math.floor(r() * l.length)]; r.norm = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());
  return r;
}
export const mezcla = (a, b, t) => a + (b - a) * t, limite = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { const t = limite((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** sRGB hex -> linear rgb */
export const lin = (hex) => { const n = typeof hex === 'string' ? parseInt(hex.slice(1), 16) : hex; return [16, 8, 0].map((b) => { const v = ((n >> b) & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); };

export function crearUniformes(T) {
  const v3 = (x = 0, y = 0, z = 0) => ({ value: new T.Vector3(x, y, z) }), n = (x) => ({ value: x });
  return {
    uTiempo: n(0), uViento: { value: new T.Vector4(0.35, 0.94, 0.3, 8) }, // xz direction, strength 0..1, km/h
    uSolDir: v3(0, 1, 0), uSolCol: v3(3, 3, 3), uAstro: v3(0, 1, 0), uLuna: v3(0, -1, 0), uLunaLuz: v3(),
    uAmb: { value: Array.from({ length: 6 }, () => new T.Vector3(1, 1, 1)) },
    uCieloA: n(null), uCieloB: n(null), uBruma: v3(1.1e-4, 1.35e-4, 1.9e-4), uNoche: n(0), uBase: v3(), uResplandor: v3(), uRosa: v3(),
    uNubesA: n(null), uNubesB: n(null), uNubesMix: n(0), uNubesSol: n(1),
    uSombra: n(null), uSombraM: { value: new T.Matrix4() }, uSombraOn: n(0),
    uVisto: n(null), uVecinas: n(0), uMinuto: n(720), uHumedad: n(0), uSueloC: n(null), uSueloN: n(null), uRuido: n(null), uHojas: n(null), uHojasN: n(null),
  };
}

export const GLSL_CIELO = /* glsl */`
#ifndef PI
#define PI 3.141592653589793
#endif
uniform vec3 uAstro, uBase, uResplandor, uLuna, uLunaLuz, uRosa;
uniform sampler2D uCieloA, uCieloB;
uniform sampler2D uNubesA, uNubesB;
uniform float uNubesMix;
float faseMie( float c ) { const float g = .76; float g2 = g * g; return 3. / ( 8. * PI ) * ( 1. - g2 ) * ( 1. + c * c ) / ( ( 2. + g2 ) * pow( max( 1. + g2 - 2. * g * c, 1e-4 ), 1.5 ) ); }
vec2 cieloUV( vec3 d ) {
  float el = asin( clamp( d.y, 0., 1. ) ), v = sqrt( el / ( PI * .5 ) ), c = dot( normalize( d.xz + vec2( 1e-5, 0. ) ), normalize( uAstro.xz + vec2( 1e-5, 0. ) ) );
  return vec2( ( acos( clamp( c, -1., 1. ) ) / PI * 47. + .5 ) / 48., ( v * 63. + .5 ) / 64. );
}
/** clear sky radiance, already exposed; d must be normalized */
vec3 cieloClaro( vec3 d ) {
  vec2 uv = cieloUV( d ); vec3 s = texture2D( uCieloA, uv ).rgb + texture2D( uCieloB, uv ).rgb * faseMie( dot( d, uAstro ) );
  float e = max( d.y, 0. ), tierra = smoothstep( -.75, .65, d.z + .55 * abs( d.x ) );
  s += uBase * ( .55 + .9 * exp( -e * 5. ) ) + uResplandor * exp( -e * 7.5 ) * ( .16 + .84 * tierra );
  float q = ( e - .15 ) / .13; s += uRosa * exp( - q * q ) * ( .68 - .32 * dot( normalize( d.xz + vec2( 1e-5, 0. ) ), normalize( uAstro.xz + vec2( 1e-5, 0. ) ) ) );
  s += uLunaLuz * ( pow( max( dot( d, uLuna ), 0. ), 60. ) * .03 + pow( max( dot( d, uLuna ), 0. ), 900. ) * .10 );
  return s;
}
vec2 nubesUV( vec3 d ) { return vec2( atan( d.z, d.x ) / ( 2. * PI ) + .5, sqrt( max( d.y, 0. ) ) ); }
vec4 nubesEn( vec3 d, float lod ) { vec2 uv = nubesUV( d ); return mix( textureLod( uNubesA, uv, lod ), textureLod( uNubesB, uv, lod ), uNubesMix ); }
vec3 cieloTodo( vec3 d, float lod ) { vec4 n = nubesEn( d, lod ); return cieloClaro( d ) * ( 1. - n.a ) + n.rgb; }
`;

export const GLSL_NIEBLA = /* glsl */`
uniform vec3 uBruma;
vec3 ponerBruma( vec3 col, vec3 P ) {
  vec3 v = P - cameraPosition; float d = length( v ); vec3 dir = v / max( d, 1e-3 ), ext = exp( -d * uBruma );
  dir.y = max( dir.y, 0. ) + .010; return col * ext + cieloTodo( normalize( dir ), 5. ) * ( 1. - ext );
}
`;

export const GLSL_LUZ = /* glsl */`
uniform float uTiempo, uNoche, uSombraOn, uMinuto, uHumedad, uVecinas; uniform vec4 uViento; uniform vec3 uSolDir, uSolCol, uAmb[ 6 ];
uniform sampler2D uRuido;
#ifdef SOMBRA_LEJANA
uniform highp sampler2DShadow uSombra; uniform mat4 uSombraM;
float sombraLejana( vec3 P, vec3 N ) {
  if ( uSombraOn < .5 ) return 1.;
  vec4 c = uSombraM * vec4( P + N * .16, 1. ); vec3 q = c.xyz * .5 + .5; vec2 b = abs( q.xy - .5 ); if ( max( b.x, b.y ) > .498 || q.z > 1. ) return 1.;
  float t = 1. / float( textureSize( uSombra, 0 ).x ); q.z -= .00035;
  float s = texture( uSombra, q + vec3( -.6, -.2, 0. ) * t ) + texture( uSombra, q + vec3( .2, -.6, 0. ) * t ) + texture( uSombra, q + vec3( .6, .2, 0. ) * t ) + texture( uSombra, q + vec3( -.2, .6, 0. ) * t );
  return mix( s * .25, 1., smoothstep( .44, .498, max( b.x, b.y ) ) );
}
#else
float sombraLejana( vec3 P, vec3 N ) { return 1.; }
#endif
vec3 ambiente( vec3 N ) { vec3 n = N * N; return n.x * ( N.x > 0. ? uAmb[ 0 ] : uAmb[ 1 ] ) + n.y * ( N.y > 0. ? uAmb[ 2 ] : uAmb[ 3 ] ) + n.z * ( N.z > 0. ? uAmb[ 4 ] : uAmb[ 5 ] ); }
/** street lamps in regular rows, evaluated in closed form: no light objects needed */
vec3 luzFarolas( vec3 P, vec3 N, float envuelve ) {
  if ( uNoche < .01 ) return vec3( 0. );
  vec3 s = vec3( 0. ); float fin = 1. - smoothstep( 330., 420., abs( P.x ) );
  FAROLAS_GLSL
  // Local pools of light. Evaluate only the nearest lamp, with no additional
  // Three.js light, shadow target or pass. The bulbs follow the same timetable.
  if (P.z > 23. && P.z < 79. && abs(P.x) < 30. && P.y < 7.) {
    float px = clamp(floor((P.x + 27.) / 8.) * 8. - 23., -23., 25.);
    vec3 d = vec3(px, 3.0, 48.06 + 7. * sin(px * .085)) - P;
    float ds = dot(d,d);
    s += vec3(1., .63, .31) * 32. / (1. + ds) * (1. - smoothstep(14.,65.,ds)) * (.3 + .7 * max(0., dot(N,normalize(d))));
    float toys = length(P.xz - vec2(-14.,34.));
    s += vec3(1.,.62,.33) * .65 * (1. - smoothstep(4.,9.,toys));
    float basin = length(P.xz - vec2(15.,58.));
    s += vec3(.20,.73,1.) * 1.4 * (1. - smoothstep(1.,4.8,basin));
    if (P.z > 61. && abs(P.x + 3.5) < 12.) {
      vec3 shop = vec3(P.x < -3.5 ? -7.3 : .3, 2.2, 71.6) - P;
      float openHour = step(360.,uMinuto)*(1.-step(P.x < -3.5 ? 1380. : 1200.,uMinuto));
      s += vec3(1.,.72,.4) * (.42 + .58 * max(0.,dot(N,normalize(shop)))) * (5. + 21.*openHour)/(5. + dot(shop,shop)) * (1.-smoothstep(4.,8.,length(shop)));
    }
  }
  if (P.z < -82. && P.z > -134. && abs(P.x - 7.) < 12.) {
    vec3 d = vec3(abs(P.x - 7.) - 1.76, P.y + 5.79, mod(P.z + 85.91,3.82) - 1.91);
    s += vec3(1., .53, .19) * 2.5 / (1. + dot(d,d));
  }
  // tall masts of the promenade wash the sand, the breakwater and the first water, fading out to sea
  // the light arrives low, so ripples, footprints and foam throw relief
  float mar = - P.z - 30.; if ( mar > -6. ) { float charco = .74 + .26 * cos( P.x * .1428 ); vec3 L = normalize( vec3( - ( mod( P.x + 22., 44. ) - 22. ) * .6, 6.2 - P.y, -42.7 - P.z ) ); float rel = clamp( dot( N, L ) / max( L.y, .16 ), 0., 2.2 ); s += vec3( .95, .88, .76 ) * smoothstep( -6., 14., mar ) * exp( - max( mar, 0. ) / 112. ) * charco * ( .26 + .74 * mix( max( N.y, 0. ), rel, .75 ) ) * 1.35; }
  #ifdef CON_VECINAS // only the ground, solid things and plants carry these lamps: every copy costs compile time
  if ( uVecinas > .5 ) {
    if ( P.z > -31.12 && P.z < -27.2 && P.y < .6 && abs( P.x ) < 54. && min( abs( P.x + 22. ), abs( P.x - 48. ) ) > 1.8 ) { vec3 L = vec3( 0., -.10 - P.y, -31.06 - P.z ); float d2 = dot( L, L ); s += vec3( 1., .74, .45 ) * .42 * ( max( dot( N, L ) / sqrt( d2 + .002 ), 0. ) * .8 + .2 ) / ( sqrt( d2 ) + .16 ) * smoothstep( -27.2, -30.2, P.z ); } // no light source in the gap of the stairs
    float dz = P.z + 23.0, xk = ( floor( P.x / 11. ) + .5 ) * 11.; if ( abs( dz ) < 4.5 && P.y > -.2 && ( xk < -14. || xk > 10. ) ) { vec3 L = vec3( xk + .5, -.42, -22.9 ) - P; float d2 = dot( L, L ); s += vec3( 1., .66, .38 ) * 40. * ( abs( dot( N, L ) ) / sqrt( d2 + .02 ) * .55 + .45 ) / ( d2 + 13. ) * smoothstep( .84, .992, - L.y / sqrt( d2 + .01 ) ); }
  }
  if ( uVecinas > .5 && abs( P.x ) < 33. && P.z > -17. && P.z < 15. ) { const vec4 F[ VECINAS_N ] = vec4[ VECINAS_N ]( VECINAS_GLSL ); for ( int i = 0; i < VECINAS_N; i ++ ) { vec3 L = F[ i ].xyz - P; float d2 = dot( L, L ); if ( d2 < 90. ) s += vec3( 1., .73, .46 ) * F[ i ].w * ( max( dot( N, L ) / sqrt( d2 + .01 ), 0. ) * .86 + .14 ) / ( d2 + .9 ) * ( 1. - smoothstep( 30., 90., d2 ) ); } }
  #endif
  return s * uNoche * fin;
}
/** the film look shared by every surrounding material: AgX alone is a little grey */
vec3 aspecto( vec3 c ) { return max( mix( vec3( dot( c, vec3( .2126, .7152, .0722 ) ) ), c, 1.16 ), 0. ); }
float azar21( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float ggx( float nh, float a ) { float a2 = a * a, d = nh * nh * ( a2 - 1. ) + 1.; return a2 / ( PI * d * d ); }
/** shared light: sun or moon, sky by direction, street lamps and a soft sky reflection */
vec3 iluminar( vec3 alb, vec3 N, vec3 V, vec3 P, float rug, float f0, float ao, float pasa, float sombra ) {
  float nl = dot( N, uSolDir ), dif = max( nl, 0. ), tras = max( -nl * .75 + .25, 0. ) * pasa; vec3 H = normalize( uSolDir + V ); float nh = max( dot( N, H ), 0. ), vh = max( dot( V, H ), 0. ), nv = max( dot( N, V ), .03 ), a = rug * rug;
  vec3 amb = ambiente( N ) * ao * ( .55 + .45 * ao ); if ( pasa > 0. ) amb = mix( amb, ambiente( -N ) * ao, pasa * .4 );
  vec3 col = alb * ( uSolCol * sombra * ( dif + tras ) + amb + luzFarolas( P, N, pasa ) ) / PI;
  if ( f0 > .001 ) { float F = f0 + ( 1. - f0 ) * pow( 1. - vh, 5. ), G = .25 / mix( dif * nv * 4., 1., .5 + .5 * a ); col += uSolCol * sombra * dif * min( ggx( nh, max( a, .02 ) ), 60. ) * F * G; float Fe = f0 + ( max( 1. - rug, f0 ) - f0 ) * pow( 1. - nv, 5. ); vec3 R = reflect( -V, N ); float oc = mix( .38, 1., smoothstep( .05, .60, R.y ) ) * smoothstep( -.5, .1, R.y ); R.y = abs( R.y ) + .02; col += min( cieloTodo( normalize( R ), 1. + rug * 6. ), vec3( 2.4 ) ) * Fe * ( 1. - .6 * rug ) * ao * oc; }
  return col;
}
`;
const foco = (z, s, o, h, w) => `{ float dx = mod( P.x - ${o.toFixed(1)} + ${(s / 2).toFixed(1)}, ${s.toFixed(1)} ) - ${(s / 2).toFixed(1)}; vec3 L = vec3( -dx, ${(h + SUELO).toFixed(2)} - P.y, ${z.toFixed(2)} - P.z ); float d2 = dot( L, L ) + .6; L /= sqrt( d2 ); s += vec3( 1., .79, .55 ) * ${w.toFixed(1)} * ( max( dot( N, L ), 0. ) * ( 1. - .4 * envuelve ) + .3 * envuelve ) * mix( .17, 1., smoothstep( -.12, .55, L.y ) ) / ( d2 + 24. ); }`;
const farolasGLSL = FAROLAS.flatMap(([z, s, o, h, w, dir, w2]) => [foco(z + 1.15 * dir, s, o, h + 0.1, w), ...(w2 ? [foco(z - 1.15 * dir, s, o, h + 0.1, w2)] : [])]).join('\n  '), vecinasGLSL = VECINAS.map((v) => `vec4( ${v.map((x) => x.toFixed(2)).join(', ')} )`).join(', ');

const SOMBRA_CASA = /* glsl */`
float sombraCasa() {
  float s = 1.;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow d = directionalLightShadows[ 0 ];
    if ( receiveShadow ) s = getShadow( directionalShadowMap[ 0 ], d.shadowMapSize, d.shadowIntensity, d.shadowBias, d.shadowRadius, vDirectionalShadowCoord[ 0 ] );
  #elif defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
    SunLightShadow d = sunLightShadows[ 0 ]; if ( receiveShadow ) s = getSunShadow( sunShadowMap[ 0 ], d, 0 );
  #endif
  return s;
}
vec3 luzCasa( vec3 alb, vec3 N ) {
  vec3 s = vec3( 0. );
  #if NUM_POINT_LIGHTS > 0
    PointLight pl; IncidentLight il; vec3 nv = normalize( mat3( viewMatrix ) * N );
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) { pl = pointLights[ i ]; getPointLightInfo( pl, - vVista, il ); s += il.color * max( dot( nv, il.direction ) * .7 + .3, 0. ); }
    #pragma unroll_loop_end
  #endif
  return s * alb / PI;
}
`;

/** soft edges through multisample coverage; the canvas itself stays opaque */
export const cubierta = (T) => ({ alphaToCoverage: true, transparent: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendEquation: T.AddEquation, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor, blendEquationAlpha: T.MaxEquation });

/**
 * Whole objects step aside when they stand between the camera and the house. One number per object, kept in a small texture:
 * 1 in sight, 0 out of the way. Vertices (merged buildings) or instances (trees) carry the number of their object.
 */
export function crearVisto(T, U) {
  const N = 1024, d = new Float32Array(N).fill(1), t = new T.DataTexture(d, N, 1, T.RedFormat, T.FloatType), L = []; t.needsUpdate = true; U.uVisto.value = t;
  const blanco = []; for (const x of [-6.5, 0, 6.5]) for (const z of [-5, 5]) for (const y of [1.2, 5.2]) blanco.push([x, y, z]); let ultimo = 0, primera = true;
  const corta = (o, a, b) => { let t0 = 0, t1 = 1; for (let i = 0; i < 3; i++) { const v = b[i] - a[i], p = o[i] - a[i], q = o[i + 3] - a[i]; if (Math.abs(v) < 1e-6) { if (p > 0 || q < 0) return false; continue; } let u = p / v, w = q / v; if (u > w) [u, w] = [w, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, w); if (t0 > t1) return false; } return true; };
  return {
    /** box of a new object; returns its number, 0 when it can never be in the way */
    nuevo(x0, y0, z0, x1, y1, z1, max = N) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, k = L.length + 1; if (Math.hypot(cx, cz) > 74 || k >= max || k >= N) return 0; L.push({ c: [x0, y0, z0, x1, y1, z1], k, v: 1, m: 1 }); return k; },
    actualizar(camara, ya) {
      const e = camara.matrixWorld.elements, a = [e[12], e[13], e[14]], h = performance.now(), dt = Math.min(0.1, (h - ultimo) / 1000); ultimo = h; let cambia = false;
      for (const o of L) { let n = 0; for (const b of blanco) if (corta(o.c, a, b)) n++; if (n >= 3) o.m = 0; else if (n === 0) o.m = 1; const v = ya || primera ? o.m : o.m > o.v ? Math.min(1, o.v + dt / 0.35) : Math.max(0, o.v - dt / 0.25); if (v !== o.v) { o.v = v; d[o.k] = v * v * (3 - 2 * v); cambia = true; } }
      primera = false; if (cambia) t.needsUpdate = true;
    },
    dispose() { t.dispose(); },
  };
}

/**
 * Builds a ShaderMaterial of the family.
 * mover: GLSL run on world position `W` and world normal `n` before projecting; cuerpo: GLSL that must set `vec3 col; float alfa;`
 */
export function material(T, U, { nombre, decl = '', declV = '', declF = '', antes = '', mover = '', final = '', cuerpo, luces = true, sombra = true, defs = {}, lado, extra = {}, uniformes = {}, sinBruma = false, visto = false, vecinas = false }) {
  const base = luces ? T.UniformsUtils.clone(T.UniformsLib.lights) : {};
  const m = new T.ShaderMaterial({
    name: nombre, lights: luces, side: lado ?? T.FrontSide, defines: { ...(sombra ? { SOMBRA_LEJANA: 1 } : {}), ...(visto ? { CON_VISTO: 1 } : {}), ...(luces ? { CON_CASA: 1 } : {}), ...(vecinas && U.uVecinas?.value > 0.5 ? { CON_VECINAS: 1 } : {}), ...defs }, uniforms: base,
    vertexShader: /* glsl */`
#include <common>
#ifdef CON_CASA
#include <shadowmap_pars_vertex>
#endif
uniform float uTiempo; uniform vec4 uViento;
varying vec3 vP, vN, vVista;
#ifdef CON_VISTO
attribute float aId; uniform highp sampler2D uVisto; varying float vVer;
#endif
${decl}
${declV}
void main() {
  vec3 p = position, n = normal; mat4 M = modelMatrix;
  #ifdef USE_INSTANCING
    M = modelMatrix * instanceMatrix;
  #endif
  ${antes}
  vec4 worldPosition = M * vec4( p, 1. ); vec3 W = worldPosition.xyz; n = normalize( mat3( M ) * n );
  ${mover}
  worldPosition.xyz = W; vP = W; vN = n;
  vec4 mvPosition = viewMatrix * worldPosition; vVista = - mvPosition.xyz; gl_Position = projectionMatrix * mvPosition; ${final}
  gl_Position.z = min( gl_Position.z, gl_Position.w * .999995 );
  #ifdef CON_VISTO
    vVer = aId < .5 ? 1. : texelFetch( uVisto, ivec2( int( aId + .5 ), 0 ), 0 ).r; if ( vVer < .004 ) gl_Position = vec4( 2., 2., 2., 1. );
  #endif
  #ifdef CON_CASA
    vec3 transformedNormal = mat3( viewMatrix ) * n;
    #include <shadowmap_vertex>
  #endif
}`,
    fragmentShader: /* glsl */`
precision highp float; precision highp sampler2DArray;
#include <common>
#ifdef CON_CASA
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#endif
varying vec3 vP, vN, vVista;
#ifdef CON_VISTO
varying float vVer;
#endif
${GLSL_CIELO}${GLSL_NIEBLA}${GLSL_LUZ.replace('FAROLAS_GLSL', farolasGLSL).replaceAll('VECINAS_N', `${VECINAS.length}`).replace('VECINAS_GLSL', vecinasGLSL)}
#ifdef CON_CASA
${SOMBRA_CASA}
#else
float sombraCasa() { return 1.; } vec3 luzCasa( vec3 a, vec3 n ) { return vec3( 0. ); }
#endif
${decl}
${declF}
void main() {
  vec3 col = vec3( 0. ); float alfa = 1.; vec3 V = normalize( cameraPosition - vP ), N = normalize( vN );
  ${cuerpo}
  #ifdef CON_VISTO
    alfa *= vVer;
  #endif
  ${sinBruma ? '' : 'col = ponerBruma( col, vP );'}
  gl_FragColor = vec4( aspecto( col ), alfa );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    ...(visto ? cubierta(T) : {}), ...extra,
  });
  Object.assign(m.uniforms, U, uniformes); return m;
}

/** growing typed mesh: position, normal, colour+ao, uv and a free vec4 */
export class Malla {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.a = []; this.i = []; this.nv = 0; this.id = 0; this.d = []; this.ao = 1; this.mat = [0.85, 0, 0, -1]; this.M = null; }
  con(matriz) { this.M = matriz; return this; }
  v(x, y, z, nx, ny, nz, col, u = 0, v = 0, ao = this.ao, m = this.mat) {
    if (this.M) { const e = this.M; [x, y, z] = [e[0] * x + e[2] * z + e[3], y + e[4], -e[2] * x + e[0] * z + e[5]]; [nx, nz] = [e[0] * nx + e[2] * nz, -e[2] * nx + e[0] * nz]; }
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(col[0], col[1], col[2], ao); this.u.push(u, v); this.a.push(m[0], m[1], m[2], m[3]); this.d.push(this.id); return this.nv++;
  }
  t(a, b, c) { this.i.push(a, b, c); }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  /** quad from 4 corners (counter clockwise seen from the front) */
  cara(A, B, C, D, col, { uv = null, ao = null, m = this.mat } = {}) {
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const lu = Math.hypot(ux, uy, uz), lv = Math.hypot(vx, vy, vz), t = uv || [[0, 0], [lu, 0], [lu, lv], [0, lv]], o = ao || [this.ao, this.ao, this.ao, this.ao];
    const k = [A, B, C, D].map((P, j) => this.v(P[0], P[1], P[2], nx, ny, nz, col, t[j][0], t[j][1], o[j], m)); this.q(...k);
  }
  /** axis box by centre and size, optional turn around Y; faces: subset of 'xXyYzZ' */
  caja(x, y, z, w, h, d, col, { giro = 0, caras = 'xXyYzZ', m = this.mat, ao = null, abajo = 1 } = {}) {
    const c = Math.cos(giro), s = Math.sin(giro), P = (a, b, e) => [x + c * a * w / 2 + s * e * d / 2, y + b * h / 2, z - s * a * w / 2 + c * e * d / 2], o = ao ?? this.ao, A = [o * abajo, o * abajo, o, o], T4 = [o, o, o, o];
    if (caras.includes('Z')) this.cara(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), col, { m, ao: A });
    if (caras.includes('z')) this.cara(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), col, { m, ao: A });
    if (caras.includes('X')) this.cara(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), col, { m, ao: A });
    if (caras.includes('x')) this.cara(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), col, { m, ao: A });
    if (caras.includes('Y')) this.cara(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), col, { m, ao: T4 });
    if (caras.includes('y')) this.cara(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), col, { m, ao: [o * .5, o * .5, o * .5, o * .5] });
  }
  /** tube along points; radios: number or list */
  tubo(pts, radios, lados, col, { m = this.mat, ao = null, vEsc = 1, uRep = 1, cierra = false, ondula = null } = {}) {
    const N = pts.length, R = (i) => (Array.isArray(radios) ? radios[i] : radios), filas = []; let len = 0, up = null;
    for (let i = 0; i < N; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...t) || 1; t = t.map((x) => x / l);
      if (!up) up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; const d = up[0] * t[0] + up[1] * t[1] + up[2] * t[2]; let e1 = up.map((x, j) => x - t[j] * d); const l1 = Math.hypot(...e1) || 1; e1 = e1.map((x) => x / l1); up = e1; const e2 = [t[1] * e1[2] - t[2] * e1[1], t[2] * e1[0] - t[0] * e1[2], t[0] * e1[1] - t[1] * e1[0]];
      if (i) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); const f = [];
      for (let j = 0; j <= lados; j++) { const g = (j / lados) * Math.PI * 2, r = R(i) * (ondula ? ondula(i / (N - 1), g) : 1), cx = Math.cos(g), sx = Math.sin(g), nx = e1[0] * cx + e2[0] * sx, ny = e1[1] * cx + e2[1] * sx, nz = e1[2] * cx + e2[2] * sx; f.push(this.v(pts[i][0] + nx * r, pts[i][1] + ny * r, pts[i][2] + nz * r, nx, ny, nz, col, (j / lados) * uRep, len * vEsc, ao ? ao(i / (N - 1)) : this.ao, m)); }
      filas.push(f);
    }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < lados; j++) this.q(filas[i][j], filas[i][j + 1], filas[i + 1][j + 1], filas[i + 1][j]);
    if (cierra) { const k = this.v(...pts[N - 1], ...[0, 1, 0], col, 0, 0, 1, m); for (let j = 0; j < lados; j++) this.t(filas[N - 1][j], filas[N - 1][j + 1], k); }
  }
  geometria(T) {
    const g = new T.BufferGeometry(), B = T.BufferAttribute; g.setAttribute('position', new B(new Float32Array(this.p), 3)); g.setAttribute('normal', new B(new Int8Array(this.n.map((x) => Math.round(limite(x, -1, 1) * 127))), 3, true));
    g.setAttribute('aColor', new B(new Uint8Array(this.c.map((x) => Math.round(Math.sqrt(limite(x)) * 255))), 4, true)); g.setAttribute('uv', new B(new Float32Array(this.u), 2)); g.setAttribute('aMat', new B(new Float32Array(this.a), 4)); g.setAttribute('aId', new B(new Uint8Array(this.d), 1));
    g.setIndex(new B(this.nv > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); this.p = this.n = this.c = this.u = this.a = this.i = this.d = null; return g;
  }
}
/** [cos, , sin, tx, ty, tz] used by Malla.con */
export const giro = (a, x = 0, y = 0, z = 0) => [Math.cos(a), 0, Math.sin(a), x, y, z];

/** static shadow map of the neighbourhood, redrawn only when the sun moves */
export function crearSombra(T, U, renderer, lado, { medio = 270, centro = [0, 40] } = {}) {
  const rt = new T.WebGLRenderTarget(lado, lado, { format: T.RedFormat, depthBuffer: true, stencilBuffer: false, generateMipmaps: false }); rt.depthTexture = new T.DepthTexture(lado, lado, T.UnsignedIntType); rt.depthTexture.compareFunction = T.LessEqualCompare; rt.depthTexture.minFilter = rt.depthTexture.magFilter = T.LinearFilter;
  const cam = new T.OrthographicCamera(-medio, medio, medio, -medio, 1, 1400), esc = new T.Scene(); esc.matrixWorldAutoUpdate = true; U.uSombra.value = rt.depthTexture;
  let lista = false; // a shadow sampler needs a real depth texture, so the first call always paints
  return {
    escena: esc,
    pintar(dir) {
      const baja = dir.y < 0.015; if (baja && lista) { U.uSombraOn.value = 0; return; } if (baja) dir = new T.Vector3(dir.x, 0.3, dir.z).normalize(); lista = true;
      const c = new T.Vector3(centro[0], 0, centro[1]); cam.position.copy(c).addScaledVector(dir, 700); cam.up.set(0, 1, 0); if (dir.y > 0.99) cam.up.set(1, 0, 0); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      U.uSombraM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const previo = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, ac = renderer.autoClear; renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(esc, cam); renderer.setRenderTarget(previo); renderer.shadowMap.autoUpdate = auto; renderer.autoClear = ac; U.uSombraOn.value = baja ? 0 : 1;
    },
    dispose() { rt.depthTexture.dispose(); rt.dispose(); },
  };
}
/** depth-only material with the same movement as the visible one */
export function materialSombra(T, U, { decl = '', declV = '', antes = '', mover = '', corte = '', lado, uniformes = {} }) {
  const m = new T.ShaderMaterial({ side: lado ?? T.DoubleSide, vertexShader: `#include <common>\nuniform float uTiempo; uniform vec4 uViento;\n${decl}\n${declV}\nvoid main() { vec3 p = position, n = normal; mat4 M = modelMatrix;\n#ifdef USE_INSTANCING\nM = modelMatrix * instanceMatrix;\n#endif\n${antes}\nvec4 w = M * vec4( p, 1. ); vec3 W = w.xyz; n = normalize( mat3( M ) * n );\n${mover}\ngl_Position = projectionMatrix * viewMatrix * vec4( W, 1. ); }`, fragmentShader: `precision highp float;\n${decl}\n${corte ? 'uniform sampler2D uHojas;' : ''}\nvoid main() { ${corte} gl_FragColor = vec4( 1. ); }` });
  Object.assign(m.uniforms, U, uniformes); return m;
}
