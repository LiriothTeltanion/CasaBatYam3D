// mar.js · the Mediterranean: waves summed into two small textures with real dispersion, depth colour, breakers that follow
// the beach slope, foam, sun and moon glitter, and the lights of the city at night.
import { NIVEL_MAR, azar, material, mezcla, suave, limite } from './comun.js';
import { orilla, GLSL_ORILLA, GLSL_LAMINA } from './terreno.js';

export const ROMPEOLAS = { z: -227, x0: -260, x1: 120 };
/** harbour lights on both heads of the breakwater and three fishing boats at work: x, y, z, colour, strength on the water */
export const FAROS = [[-255, -2.4, -227, 1.0, 0.10, 0.06, 0.050], [115, -2.4, -227, 0.10, 1.0, 0.42, 0.050], [-760, -4.2, -1650, 1.0, 0.86, 0.62, 0.036], [-1750, -4.0, -2500, 1.0, 0.80, 0.52, 0.030], [380, -4.0, -2300, 0.95, 0.92, 0.84, 0.030]];
const L = [97, 11.3], R0 = ROMPEOLAS.x0.toFixed(1), R1 = ROMPEOLAS.x1.toFixed(1), RZ = ROMPEOLAS.z.toFixed(1), NM = NIVEL_MAR.toFixed(1);

const ROMPIENTE = /* glsl */`
uniform float uCapas;
/** shelter of the breakwater: 1 open sea, about .4 calm */
float abierto( vec2 p ) { float d = smoothstep( ${R0} - 60., ${R0} + 70., p.x ) * ( 1. - smoothstep( ${R1} - 30., ${R1} + 90., p.x ) ); return 1. - ABRIGO * d * smoothstep( ${RZ} - 4., ${RZ} + 18., p.y ); }
/** breakers: x phase (0 at the crest, grows behind it), y id, z wave height */
vec3 rompiente( float s, float x, float ab, float t ) {
  float tv = 2. * sqrt( max( s, .05 ) / ( 9.81 * .030 ) ), f = ( t + tv ) / uPeriodo + alin( x ) * .9 + ( .060 * sin( x * .33 + 1.1 ) * sin( x * .071 ) + .030 * sin( x * .77 + .4 ) ) * ( 1. + 2.4 * smoothstep( 34., 6., s ) ), id = floor( f ), q = fract( f ), lado = fract( sin( id * 12.9898 ) * 43758.5453 );
  float ox = smoothstep( -.45, .55, sin( x * ( .021 + .012 * lado ) + id * 2.4 ) + .55 * sin( x * .057 + id * 5.1 ) ); return vec3( q, id, uOleaje * ab * ( .45 + .75 * lado ) * ( .35 + .75 * ox ) * smoothstep( 1.5, 13., s ) );
}
`;

/** height of the sand under the water, over the mean level */
const FONDO = /* glsl */`
float fondo( float s, vec2 p, float o ) { if ( s >= 0. ) return - s * .030; float t = ( p.y + 46. ) / ( o + 46. ); return 1.85 * ( 1. - pow( clamp( t, 0., 1. ), 1.12 ) ) + .10 * sin( p.x * .12 + p.y * .2 ) * sin( t * PI ) * ( 1. - smoothstep( .8, 1., t ) ); }
`;

export function crearMar(T, U, renderer, calidad) {
  const n = { ultra: 512, alta: 256, media: 256, baja: 128 }[calidad], N = { ultra: 44, alta: 36, media: 26, baja: 16 }[calidad], r = azar(19), G = 9.81;
  const ondas = L.map((l, c) => { const o = [], max = c ? 16 : 11; for (let k = 0; o.length < N && k < 6000; k++) { const a = r() * 6.2832, m = Math.exp(r.entre(0, Math.log(max))), x = Math.round(m * Math.cos(a)), z = Math.round(m * Math.sin(a)); if ((!x && !z) || o.some((q) => q.x === x && q.z === z)) continue; o.push({ x, z, f: r() * 6.2832, j: 0.6 + 0.8 * r() }); } return o; });
  const rt = L.map(() => new T.WebGLRenderTarget(n, n, { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: calidad === 'baja' ? 2 : 8 }));
  const K = L.map(() => Array.from({ length: N }, () => new T.Vector4())), W = L.map(() => new Float32Array(N));
  const mO = L.map((l, c) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, defines: { N }, uniforms: { uK: { value: K[c] }, uW: { value: W[c] }, uT: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: /* glsl */`
precision highp float; varying vec2 vUv; uniform vec4 uK[ N ]; uniform float uW[ N ], uT;
void main() { vec2 s = vec2( 0. ); float h = 0., j = 0.; for ( int i = 0; i < N; i ++ ) { float f = 6.2831853 * dot( uK[ i ].xy, vUv ) - uW[ i ] * uT + uK[ i ].w, a = uK[ i ].z, q = length( uK[ i ].xy ); s += uK[ i ].xy / q * a * cos( f ); h += a * sin( f ) / q; j += a * sin( f ); } gl_FragColor = vec4( s, h, j ); }` }));
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), pl = new T.PlaneGeometry(2, 2), esc = mO.map((m) => { const s = new T.Scene(), q = new T.Mesh(pl, m); q.frustumCulled = false; s.add(q); return s; });
  const V = { uO0: { value: rt[0].texture }, uO1: { value: rt[1].texture }, uVar: { value: new T.Vector2(0.01, 0.01) }, uOleaje: U.uOleaje, uCapas: { value: 0.1 }, uPeriodo: U.uPeriodo, uT2: U.uTiempo };

  // mesh: dense near the beach, geometric towards the horizon
  const D = { ultra: [210, 118, 62], alta: [150, 64, 70], media: [100, 44, 48], baja: [56, 24, 28] }[calidad], us = [], ss = [];
  for (let i = 0; i <= D[0]; i++) { const u = (i / D[0]) * 2 - 1, a = Math.abs(u); us.push(Math.sign(u) * (170 * a + 800 * a ** 4 + 52000 * a ** 11)); }
  for (let i = 0; i <= D[1]; i++) ss.push(-9 + 99 * (i / D[1]) ** 1.15);
  for (let i = 1; i <= D[2]; i++) ss.push(90 * (52000 / 90) ** (i / D[2]));
  const nx = us.length, ns = ss.length, p = new Float32Array(nx * ns * 3), s = new Float32Array(nx * ns), idx = [];
  ss.forEach((q, j) => us.forEach((x, i) => { const k = j * nx + i; p.set([x, NIVEL_MAR, orilla(x) - q], k * 3); s[k] = q; if (i < nx - 1 && j < ns - 1) idx.push(k, k + 1, k + nx, k + 1, k + nx + 1, k + nx); }));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(p.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aS', new T.BufferAttribute(s, 1)); g.setIndex(new T.BufferAttribute(new Uint32Array(idx), 1));

  const mat = material(T, { ...U, ...V }, {
    nombre: 'mar', sombra: calidad !== 'baja', decl: 'varying float vS;' + GLSL_LAMINA + ROMPIENTE + FONDO, declV: 'attribute float aS;',
    // near the shore the depth is the one of a sheet a hand higher along the same line of sight: the two coarse grids never cut each other and the edge is the one drawn per pixel
    final: 'float hm = .24 * smoothstep( 26., 8., aS ); if ( hm > 0. ) { float al = max( cameraPosition.y - W.y, .5 ); vec4 pc = projectionMatrix * viewMatrix * vec4( cameraPosition + ( W - cameraPosition ) * ( 1. - min( hm / al, .5 ) ), 1. ); gl_Position.z = pc.z / pc.w * gl_Position.w; }',
    mover: /* glsl */`
  vS = aS; float ab = abierto( W.xz ); vec3 b = rompiente( max( aS, 0. ), W.x, ab, uTiempo ); float dentro = smoothstep( 130., 30., aS ), sube = smoothstep( -2., 12., aS );
  float per = exp( - b.x * 7. ) + exp( - ( 1. - b.x ) * 16. ); W.y += b.z * dentro * sube * ( per - .22 ) * .95;
  W.y += nivel( aS, W.x ) + .02 * smoothstep( 22., 6., aS );
`,
    defs: { ...(calidad === 'ultra' || calidad === 'alta' ? { ULTRA: 1 } : {}), ...(calidad === 'baja' ? { LIGERO: 1 } : {}), ABRIGO: calidad === 'ultra' || calidad === 'alta' ? '.32' : '.62' }, declF: `${calidad === 'ultra' || calidad === 'alta' ? 'uniform sampler2DArray uSueloC; float encaje( vec2 p ) { return sqrt( texture( uSueloC, vec3( p, 15. ) ).g ); }' : ''} uniform sampler2D uO0, uO1; uniform vec2 uVar;\n${GLSL_ORILLA}`,
    cuerpo: /* glsl */`
  vec2 p = vP.xz; vec3 v = cameraPosition - vP; float d = length( v ), s = orilla( p.x ) - p.y, ab = abierto( p );
  // calm and rough patches, wind streaks
  float ra = textureLod( uRuido, vec2( p.x / 900., p.y / 420. ) + uTiempo * .00035, 0. ).b, rb = textureLod( uRuido, p / 190. + vec2( .3, uTiempo * .0012 ), 0. ).b, vien = mix( .62, 1.30, smoothstep( .32, .68, ra * .6 + rb * .4 ) ) * mix( .72, 1., ab );
  vec4 o0 = texture2D( uO0, p / ${L[0].toFixed(1)} ), o1 = texture2D( uO1, p / ${L[1].toFixed(1)} ), o2 = texture2D( uO1, mat2( .8, .6, -.6, .8 ) * p / 2.9 );
  float bajo = smoothstep( 0., 26., s ); vec2 pen = ( o0.xy * mix( .3, 1., bajo ) + o1.xy * mix( .55, 1., bajo ) + o2.xy * .55 ) * vien; float calma = mix( .42, 1., exp( - d / 240. ) ); pen *= calma;
  float vis = exp( - d * .0012 ), var = uVar.x * vien * vien * ( 1. - vis * .86 * calma * calma ) + 2e-5;
  vec3 b = rompiente( max( s, 0. ), p.x, ab, uTiempo ); float H = b.z, rompe = smoothstep( 78. * ( .35 + H ), 34. * ( .35 + H ), s ) * smoothstep( -3., 2., s );
  float cre = exp( - b.x * 7. ) * 7. - exp( - ( 1. - b.x ) * 16. ) * 16., ds = 1. / ( uPeriodo * sqrt( max( s, 1. ) * 9.81 * .030 ) ); pen.y += clamp( H * cre * ds * smoothstep( 130., 30., s ) * -.95, -.75, .75 ) * ( 1. - smoothstep( 260., 700., d ) );
  vec2 q = p / 5.3 + o0.xy * .25; vec3 e1 = texture2D( uRuido, q + vec2( 0., uTiempo * .010 ) ).rgb, e2 = texture2D( uRuido, p / 1.45 + o1.xy * .12 ).rgb; float red = e1.r * .65 + e2.r * .35, fino = e2.g * .6 + e1.g * .4;
  float lam = nivel( s, p.x ) + H * smoothstep( 130., 30., s ) * smoothstep( -2., 12., s ) * ( exp( - b.x * 7. ) + exp( - ( 1. - b.x ) * 16. ) - .22 ) * .95 - fondo( s, p, orilla( p.x ) ) + ( e1.b - .5 ) * .016 + ( e2.b - .5 ) * .006;
  float tv = vaiven( p.x ), fa = mod( tv + PI * .5, 2. * PI ) / PI, edad = smoothstep( .70, 1.75, fa ), nace = smoothstep( .02, .35, fa ), de = max( lam, 0. ) / .034; // fa: 0 lowest, 1 top of the run, 2 lowest again
  #ifdef ULTRA
    float labio = step( s, 9. ) * exp( - de / .085 ) * ( .06 + .94 * nace * ( 1. - edad ) ); pen += normalize( vec2( ( nivel( s, p.x + .06 ) - nivel( s, p.x ) ) / .06, -.034 ) ) * labio * .85; // rounded lip of the sheet
  #endif
  N = normalize( vec3( - pen.x, 1., - pen.y ) ); vec3 V0 = v / d; float nv = dot( N, V0 ); if ( nv < .02 ) { N = normalize( N + V0 * ( .03 - nv ) ); nv = max( dot( N, V0 ), .02 ); }
  // Fresnel averaged over the unseen waves (after Bruneton)
  float sv = sqrt( var ), Fr = min( .02 + .98 * pow( 1. - nv, 5. * exp( -2.69 * sv ) ) / ( 1. + 22.7 * pow( sv, 1.5 ) ), 1. );
  vec3 R = reflect( - V0, N ); R.y = abs( R.y ) + sv * 2.1 + .004; R = normalize( R ); vec3 cie = cieloTodo( R, 1.5 + 4. * smoothstep( 0., .15, sv ) );
  // glitter of the sun or the moon: unseen facets as one lobe
  float so = min( sombraCasa(), sombraLejana( vP, vec3( 0., 1., 0. ) ) ); vec3 Hh = normalize( uSolDir + V0 ), Ng = normalize( mix( N, vec3( 0., 1., 0. ), ( 1. - vis ) * .6 ) );
  float nh = max( dot( Ng, Hh ), .001 ), m2 = max( var * 2., .0012 ), t2 = ( 1. - nh * nh ) / ( nh * nh * m2 ), DD = exp( - t2 ) / ( PI * m2 * nh * nh * nh * nh ), vh = max( dot( V0, Hh ), 0. ), Fs = .02 + .98 * pow( 1. - vh, 5. ), nl = max( dot( N, uSolDir ), .02 );
  vec3 bri = min( uSolCol * so * DD * Fs * .4 * nl / max( nl + nv, .10 ), uSolCol / max( max( uSolCol.r, uSolCol.g ), max( uSolCol.b, 1e-4 ) ) * mix( 3.8, 60., smoothstep( .07, .42, uSolDir.y ) ) );
  // water body: depth, sand below, light scattered back
  float prof = s < 130. ? max( s * .030, .0 ) + .55 * smoothstep( 30., 75., s ) - .45 * smoothstep( 52., 70., s ) * ( 1. - smoothstep( 80., 112., s ) ) : 4.4 + ( s - 130. ) * .014; prof = max( prof + ( rb - .5 ) * 1.4 * smoothstep( 25., 90., s ), .02 );
  float roca = smoothstep( .56, .66, textureLod( uRuido, p / 74. + .17, 0. ).b ) * smoothstep( 34., 60., s ) * ( 1. - smoothstep( 190., 330., s ) );
  vec3 E = ( ambiente( vec3( 0., 1., 0. ) ) + uSolCol * max( uSolDir.y, 0. ) * so + ( uNoche > .01 && s < 320. ? luzFarolas( vP, vec3( 0., 1., 0. ), .3 ) * .85 : vec3( 0. ) ) ) / PI, ida = exp( - prof * vec3( .46, .085, .060 ) * ( 1. + 1. / max( .35 + nv * .65, .3 ) ) );
  vec3 arena = mix( vec3( .46, .36, .235 ) * ( .85 + .3 * rb ), vec3( .07, .085, .05 ), roca * .75 ); float cau = pow( max( 1. - abs( o1.z * 9. + o2.z * 5. )
  #ifdef ULTRA
    * 3.4
  #endif
    , 0. ), 3. ) * exp( - prof * .9 ) * smoothstep( .1, .5, prof );
  vec3 disp = mix( vec3( .012, .090, .105 ), vec3( .0045, .032, .064 ), smoothstep( 2., 16., prof ) ) * ( .87 + .28 * rb );
  vec3 agua = E * ( arena * ( 1. + cau * 1.4 ) * ida + disp * ( 1. - exp( - prof * vec3( .9, .36, .33 ) ) ) );
  // foam
  float cola = exp( - b.x * ( 2.6 + 1.6 * e1.b ) ), frente = smoothstep( .945, 1., b.x ) + exp( - b.x * 22. ), esp = rompe * smoothstep( .10, .42, H ) * ( frente * ( .55 + .45 * fino ) * 1.2 + cola * smoothstep( .82 - .70 * cola, 1.1 - .55 * cola, red + .25 * fino ) );
  esp += smoothstep( 13., 1., s ) * smoothstep( .48, .9, red + .32 * e1.b - s * .018 ) * .55 * ( .4 + uOleaje );
  #ifdef ULTRA
  { // lace torn by the bore: solid at the front, then strands, then a few floating islands; it slides with every wave
    float va = sin( tv ) * .55, bu = texture2D( uRuido, p / .46 + o1.xy * .10 ).g * .65 + fino * .35; vec2 u = p + vec2( o0.x * 2., va * 2.2 * smoothstep( 60., 5., s ) ) + o1.xy * .35; float l1 = encaje( u / 8.3 ), l2 = encaje( mat2( .6, .8, -.8, .6 ) * u / 3.4 + .3 ), la = mix( l1, l2, .42 ) * .75 + red * .38;
    float lab = exp( - b.x * 30. ) + smoothstep( .965, 1., b.x ), cob = rompe * smoothstep( .08, .30, H ) * ( .25 + .95 * exp( - b.x * 1.9 ) ), vue = smoothstep( 1.02 - cob * .92, 1.16 - cob * .62, la ) * smoothstep( .02, .2, cob ); esp = max( rompe * smoothstep( .08, .30, H ) * lab * ( .72 + .5 * fino ), vue * ( .62 + .4 * fino ) * mix( 1., smoothstep( .36, .62, bu ), .30 + .60 * smoothstep( .05, .55, b.x ) ) );
    // the sheet close to the sand: a solid band behind the front while it runs up, holes that open as it stops, loose islands while it drains
    float masa = ( 1. - edad ) * nace * ( .80 * exp( - de / .50 ) + .58 * exp( - de / 2.4 ) ) + mix( .34, .06, edad ) * exp( - de / 6. ), umb = 1.03 - masa, f1 = smoothstep( umb, umb + .09 + .26 * edad, la ) * mix( 1., smoothstep( .40, .62, bu ), .28 + .68 * edad ); esp = max( esp, f1 * ( .50 + .50 * smoothstep( .3, .7, bu ) ) * smoothstep( 17., 8., s ) * mix( 1., .55, edad ) );
    float cara = exp( - ( 1. - b.x ) * 9. ) * rompe * smoothstep( .10, .40, H ); agua += E * vec3( .020, .115, .105 ) * cara * ( 1. - esp ); } // light through the thin lip
  #endif
  float cap = uCapas < .02 ? 0. : smoothstep( 1. - uCapas * .55, 1.35 - uCapas * .5, o0.w / max( uVar.y, .02 ) * .5 + ( ra - .5 ) * .8 + ( e1.b - .5 ) * .5 ) * ab * smoothstep( 90., 190., s ); esp += cap * mix( .75 * red + .35, .42, smoothstep( 120., 900., d ) ) * .85;
  float zr = p.y - ( ${RZ} ), dr = length( vec2( max( max( ${R0} - p.x, p.x - ${R1} ), 0. ), zr ) ) - 7., gol = .5 + .5 * sin( uTiempo * .9 + p.x * .11 + sin( p.x * .37 ) * 1.4 ); esp += ( 1. - smoothstep( 0., zr < 0. ? 3. + 7. * gol * ( .4 + uOleaje ) : 2.2, dr + ( e1.b - .5 ) * 4. ) ) * ( .45 + .5 * red ) * ( zr < 0. ? 1. : .55 );
  esp = clamp( esp, 0., 1. ); vec3 colE = vec3( .80, .82, .82 ) * ( ambiente( vec3( 0., 1., 0. ) ) + uSolCol * so * max( dot( normalize( N + vec3( 0., .6, 0. ) ), uSolDir ), 0. ) + luzFarolas( vP, vec3( 0., 1., 0. ), .3 ) ) / PI;
  // Near-shore scattering and foam at impeded crests.
  float shallowLight=(1.-smoothstep(3.,13.,prof))*smoothstep(.3,1.6,prof);
  // Open-water colour and increasing suspended sediment after rain.
  agua += E*vec3(.001,.058,.068)*shallowLight;
  agua *= mix(vec3(.86,1.01,1.10),vec3(.95,.87,.85),uHumedad);
  // Local water contact follows the exact motion and orientation of the hull.
  vec2 hp=p-vec2(-33.+.67*sin(uTiempo*.122),-152.+.42*sin(uTiempo*.091));
  vec2 deck=mat2(.928665,.37092,-.37092,.928665)*hp;
  float hull=length(vec2(max(abs(deck.x)-3.86,0.),deck.y))+.16*deck.x*.2;
  float wake=abs(hull-1.86+.18*(e1.r-.5));
  float ring=(1.-smoothstep(.06,.63,wake))*(.15+.59*fino);
  esp=max(esp,ring);
  float shelter=1.-smoothstep(.8,3.6,hull);
  agua*=1.-.73*shelter;
  cie*=1.-.68*shelter;
  bri*=1.-.97*shelter;
  float reflection=(1.-smoothstep(1.,5.1,abs(deck.x+pen.x*6.)))*smoothstep(-.8,.1,deck.y)*(1.-smoothstep(2.,9.,deck.y));
  cie=mix(cie,vec3(.044,.113,.154),reflection*.72);
  if (uHumedad>.01) {
    vec2 cell=p*4.9;
    vec2 off=fract(cell)-.5;
    float phase=fract(uTiempo*2.12+azar21(floor(cell)));
    float rainRing=1.-smoothstep(.021,.064,abs(length(off)-phase*.44));
    agua+=E*uHumedad*rainRing*.081*(1.-phase)*(1.-smoothstep(13.,79.,d));
  }
  col = mix( agua * ( 1. - Fr ) + cie * Fr + bri, colE, min(1.,esp * ( .74 + .45 * fino )) );
  // lights of the seafront trembling on the water
  if ( uNoche > .01 ) { float co = exp( - max( s, 0. ) / 60. ) * .5 + exp( - max( s, 0. ) / 420. ) * .25; col += vec3( 1., .70, .40 ) * uNoche * Fr * co * ( .25 + 1.3 * smoothstep( .35, .9, e1.g * .8 + rb * .3 ) ) * .045; }
  // night sea: a faint cold sheen on the wave faces, so the water never falls to black
  if ( uNoche > .01 ) { float br = .45 + .9 * smoothstep( .30, .85, e1.r * .7 + rb * .4 ); col += vec3( .30, .48, .72 ) * uNoche * br * ( .085 * Fr + .008 ) * ( .35 + .65 * exp( - max( s, 0. ) / 700. ) ); }
  #ifndef LIGERO
  // each far lamp draws its own trembling path across the water
  if ( uNoche > .01 ) { const vec3 FP[ 5 ] = vec3[ 5 ]( FAROS_P ); const vec3 FC[ 5 ] = vec3[ 5 ]( FAROS_C ); for ( int i = 0; i < 5; i ++ ) { vec3 l = FP[ i ] - vP; float q = length( l ); l /= q; vec3 h2 = normalize( l + V0 ); float nq = max( dot( Ng, h2 ), .001 ), e3 = ( 1. - nq * nq ) / ( nq * nq * m2 ), d3 = exp( - e3 ) / ( PI * m2 * nq * nq * nq * nq ), v3 = max( dot( V0, h2 ), 0. ), n3 = max( dot( N, l ), .02 ); col += FC[ i ] * uNoche * min( d3 * ( .02 + .98 * pow( 1. - v3, 5. ) ) * .4 * n3 / max( n3 + nv, .10 ), 30. ); } }
  #endif
  // thin film at the edge
  float filo = smoothstep( .0, .025, lam ) * ( 1. - smoothstep( .03, .10, lam ) ) * step( s, 9. );
  #ifdef ULTRA
    { // rim of bubbles: a broken cord while the sheet runs up, almost nothing while it drains
      float an = ( .002 + .011 * smoothstep( .40, .66, red ) ) * mix( .5, 1.4, nace * ( 1. - edad ) ); filo = smoothstep( .0003, .0020, lam ) * ( 1. - smoothstep( an * .5, an * 1.5, lam ) ) * step( s, 9. ) * smoothstep( .34, .58, fino * .6 + red * .4 ) * mix( .85, .22, edad ); col = mix( col, colE, filo ); }
  #else
    col = mix( col, colE, filo * .75 * ( .4 + .6 * red ) );
  #endif
  alfa = smoothstep( .0, .010, lam ) * smoothstep( -8.6, -6., vS ) *
  #ifdef ULTRA
    mix( .07, 1., smoothstep( .015, .62, lam ) );
  #else
    mix( .42, 1., smoothstep( .05, .45, lam ) );
  #endif
  alfa = max( alfa, smoothstep( .0, .006, lam ) * smoothstep( -8.6, -6., vS ) * Fr * .85 );
   alfa = max( max( alfa, filo * .9 ), esp * smoothstep( .0, .03, lam ) ); if ( alfa < .004 ) discard;`.replace('FAROS_P', FAROS.map((q) => `vec3( ${q.slice(0, 3).map((x) => x.toFixed(1)).join(', ')} )`).join(', ')).replace('FAROS_C', FAROS.map((q) => `vec3( ${q.slice(3, 6).map((x) => (x * q[6]).toFixed(5)).join(', ')} )`).join(', ')),
    extra: { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor },
  });
  const malla = new T.Mesh(g, mat); malla.name = 'mar'; malla.frustumCulled = false; malla.receiveShadow = true; malla.renderOrder = 5;
  return {
    malla,
    viento(kmh, dirX, dirZ) {
      const u = limite(kmh / 3.6, 0.5, 16), tot = 0.0022 + 0.0030 * u, lp = Math.max(5, 0.75 * u * u); // mean square slope after Cox and Munk
      L.forEach((l, c) => {
        const w = ondas[c].map((o) => { const k = Math.hypot(o.x, o.z), ang = (o.x * dirX + o.z * dirZ) / k; return o.j * (Math.max(0.10, ang) ** 1.3 + 0.05) * Math.min(1, ((lp * 1.6 * k) / l) ** 0.9); }), e = w.reduce((a, b) => a + b * b, 0) / 2, esc = Math.sqrt((tot * (c ? 0.48 : 0.26)) / e);
        ondas[c].forEach((o, i) => { const k = Math.hypot(o.x, o.z); K[c][i].set(o.x, o.z, w[i] * esc, o.f); W[c][i] = Math.sqrt((G * 2 * Math.PI * k) / l); });
      });
      V.uVar.value.set(tot * 1.05, Math.sqrt(tot * 0.26)); V.uOleaje.value = mezcla(0.30, 1.15, suave(4, 42, kmh)); V.uCapas.value = suave(13, 45, kmh); V.uPeriodo.value = mezcla(5.6, 7.4, suave(5, 40, kmh));
    },
    pintar(t) { const prev = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false; rt.forEach((q, c) => { mO[c].uniforms.uT.value = t; renderer.setRenderTarget(q); renderer.render(esc[c], cam); }); renderer.setRenderTarget(prev); renderer.autoClear = ac; },
    dispose() { rt.forEach((q) => q.dispose()); g.dispose(); mat.dispose(); pl.dispose(); mO.forEach((m) => m.dispose()); },
  };
}
