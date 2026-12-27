// cielo.js · physically based sky for any minute: Rayleigh, Mie, ozone and multiple scattering solved on the CPU into a small
// table, volumetric clouds painted little by little into a panorama, real sun path, real moon phase, stars and an equirect map.
import { GLSL_CIELO, limite, suave, mezcla } from './comun.js';

const RB = 6360, RT = 6460, BR = [5.802e-3, 13.558e-3, 33.1e-3], OZ = [0.65e-3, 1.881e-3, 0.085e-3], HR = 8, HM = 1.2, LAT = 32.02 * Math.PI / 180, LON = 34.74, G = Math.PI / 180, AN = 48, AL = 64;
const norma = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

class Atmosfera {
  constructor() { this.bruma = 0; this.A = new Float32Array(AN * AL * 3); this.B = new Float32Array(AN * AL * 3); }
  medio(h) { const r = Math.exp(-h / HR), m = Math.exp(-h / HM) * this.bruma, o = Math.max(0, 1 - Math.abs(h - 25) / 15); return [r, m, o]; }
  salida(r, mu) { return -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + RT * RT)); }
  suelo(r, mu) { const d = r * r * (mu * mu - 1) + RB * RB; return mu < 0 && d >= 0 ? -r * mu - Math.sqrt(d) : -1; }
  preparar(bruma) {
    if (Math.abs(bruma - this.bruma) < 0.02) return; this.bruma = bruma;
    const NH = 32, NM = 64, t = (this.T = new Float32Array(NH * NM * 3)); this.NH = NH; this.NM = NM;
    for (let i = 0; i < NH; i++) for (let j = 0; j < NM; j++) {
      const h = ((i / (NH - 1)) ** 2) * 100 + 1e-3, r = RB + h, mh = -Math.sqrt(Math.max(0, 1 - (RB / r) ** 2)), mu = mh + (1 - mh) * (j / (NM - 1)) ** 2 + 1e-5, D = this.salida(r, mu), N = 48; let o = [0, 0, 0], ant = 0;
      for (let k = 0; k < N; k++) { const s = D * ((k + 1) / N) ** 2, m = (s + ant) / 2, hh = Math.sqrt(r * r + m * m + 2 * r * m * mu) - RB, d = this.medio(hh), ds = s - ant; for (let c = 0; c < 3; c++) o[c] += (BR[c] * d[0] + 8.4e-3 * d[1] + OZ[c] * d[2]) * ds; ant = s; }
      for (let c = 0; c < 3; c++) t[(i * NM + j) * 3 + c] = Math.exp(-o[c]);
    }
    // multiple scattering: isotropic estimate per height and sun angle
    const MH = 8, MS = 24; this.M = new Float32Array(MH * MS * 3); this.MH = MH; this.MS = MS; const dirs = []; for (let i = 0; i < 32; i++) { const z = 1 - (2 * i + 1) / 32, p = i * 2.399963; dirs.push([Math.sqrt(1 - z * z) * Math.cos(p), z]); }
    for (let i = 0; i < MH; i++) for (let j = 0; j < MS; j++) {
      const r = RB + 0.05 + 60 * (i / (MH - 1)) ** 2, ms = -0.35 + 1.35 * (j / (MS - 1)), ss = Math.sqrt(Math.max(0, 1 - ms * ms)), L = [0, 0, 0], F = [0, 0, 0];
      for (const [dx, dy] of dirs) {
        const gs = this.suelo(r, dy), D = gs > 0 ? gs : this.salida(r, dy), N = 14, tau = [0, 0, 0]; let ant = 0;
        for (let k = 0; k < N; k++) {
          const s = D * ((k + 1) / N) ** 2, m = (s + ant) / 2, ds = s - ant, rr = Math.sqrt(r * r + m * m + 2 * r * m * dy), d = this.medio(rr - RB), mus = (r * ms + m * (dx * ss + dy * ms)) / rr, T = this.tr(rr - RB, mus); ant = s;
          for (let c = 0; c < 3; c++) { const sc = BR[c] * d[0] + 4e-3 * d[1], ex = BR[c] * d[0] + 8.4e-3 * d[1] + OZ[c] * d[2] + 1e-9, v = Math.exp(-tau[c]), q = (1 - Math.exp(-ex * ds)) / ex; L[c] += v * sc * q * T[c] / (4 * Math.PI); F[c] += v * sc * q; tau[c] += ex * ds; }
        }
        if (gs > 0) { const T = this.tr(0, ms); for (let c = 0; c < 3; c++) L[c] += Math.exp(-tau[c]) * T[c] * Math.max(0, ms) * 0.14 / Math.PI; }
      }
      for (let c = 0; c < 3; c++) this.M[(i * MS + j) * 3 + c] = (L[c] / 32) / (1 - Math.min(0.92, F[c] / 32));
    }
  }
  tr(h, mu) {
    const r = RB + Math.max(0, h), mh = -Math.sqrt(Math.max(0, 1 - (RB / r) ** 2)); if (mu < mh - 0.004) return [0, 0, 0]; const bor = limite((mu - mh + 0.004) / 0.008);
    const a = Math.sqrt(limite(h / 100)) * (this.NH - 1), b = Math.sqrt(limite((mu - mh) / (1 - mh))) * (this.NM - 1), i = Math.min(this.NH - 2, a | 0), j = Math.min(this.NM - 2, b | 0), u = a - i, v = b - j, o = [0, 0, 0], N = this.NM;
    for (let c = 0; c < 3; c++) o[c] = bor * ((this.T[(i * N + j) * 3 + c] * (1 - v) + this.T[(i * N + j + 1) * 3 + c] * v) * (1 - u) + (this.T[((i + 1) * N + j) * 3 + c] * (1 - v) + this.T[((i + 1) * N + j + 1) * 3 + c] * v) * u); return o;
  }
  ms(h, mus, o) { const a = Math.sqrt(limite((h - 0.05) / 60)) * (this.MH - 1), b = limite((mus + 0.35) / 1.35) * (this.MS - 1), i = Math.min(this.MH - 2, a | 0), j = Math.min(this.MS - 2, b | 0), u = a - i, v = b - j, N = this.MS, M = this.M; for (let c = 0; c < 3; c++) o[c] = (M[(i * N + j) * 3 + c] * (1 - v) + M[(i * N + j + 1) * 3 + c] * v) * (1 - u) + (M[((i + 1) * N + j) * 3 + c] * (1 - v) + M[((i + 1) * N + j + 1) * 3 + c] * v) * u; }
  /** sky view table for a sun elevation: A = Rayleigh and multiple, B = Mie without its phase */
  vista(elev) {
    const ms = Math.sin(elev), ss = Math.cos(elev), r = RB + 0.02, N = 22, psi = [0, 0, 0];
    for (let j = 0; j < AL; j++) {
      const el = (j / (AL - 1)) ** 2 * Math.PI / 2, dy = Math.sin(el), dh = Math.cos(el), D = this.salida(r, dy);
      for (let i = 0; i < AN; i++) {
        const cz = Math.cos(i / (AN - 1) * Math.PI), dx = dh * cz, cs = dx * ss + dy * ms, fr = 3 / (16 * Math.PI) * (1 + cs * cs), tau = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0]; let ant = 0;
        for (let k = 0; k < N; k++) {
          const s = D * ((k + 1) / N) ** 2, m = (s + ant) / 2, ds = s - ant, rr = Math.sqrt(r * r + m * m + 2 * r * m * dy), h = rr - RB, d = this.medio(h), mus = (r * ms + m * cs) / rr, T = this.tr(h, mus); this.ms(h, mus, psi); ant = s;
          for (let c = 0; c < 3; c++) { const sr = BR[c] * d[0], sm = 4e-3 * d[1], ex = sr + 8.4e-3 * d[1] + OZ[c] * d[2] + 1e-9, q = Math.exp(-tau[c]) * (1 - Math.exp(-ex * ds)) / ex; a[c] += q * (sr * fr * T[c] + (sr + sm) * psi[c]); b[c] += q * sm * T[c]; tau[c] += ex * ds; }
        }
        const p = (j * AN + i) * 3; for (let c = 0; c < 3; c++) { this.A[p + c] = a[c]; this.B[p + c] = b[c]; }
      }
    }
  }
  mirar(dir, sol) { // radiance towards dir, sun at sol
    const el = Math.asin(limite(dir[1])), v = Math.sqrt(el / (Math.PI / 2)) * (AL - 1), hs = Math.hypot(sol[0], sol[2]) || 1, hd = Math.hypot(dir[0], dir[2]) || 1, u = Math.acos(limite((dir[0] * sol[0] + dir[2] * sol[2]) / (hs * hd), -1, 1)) / Math.PI * (AN - 1), i = Math.min(AN - 2, u | 0), j = Math.min(AL - 2, v | 0), a = u - i, b = v - j, o = [0, 0, 0], c0 = dir[0] * sol[0] + dir[1] * sol[1] + dir[2] * sol[2], g = 0.76, f = 3 / (8 * Math.PI) * (1 - g * g) * (1 + c0 * c0) / ((2 + g * g) * Math.max(1 + g * g - 2 * g * c0, 1e-4) ** 1.5);
    for (let c = 0; c < 3; c++) { const q = (X) => (X[(j * AN + i) * 3 + c] * (1 - a) + X[(j * AN + i + 1) * 3 + c] * a) * (1 - b) + (X[((j + 1) * AN + i) * 3 + c] * (1 - a) + X[((j + 1) * AN + i + 1) * 3 + c] * a) * b; o[c] = q(this.A) + q(this.B) * Math.min(f, 3); } return o;
  }
}

/** sun from sunrise, sunset and minute: the length of the day gives the declination */
export function sol(minuto, salida, puesta) {
  const med = (salida + puesta) / 2, H0 = (puesta - salida) / 8 * G; let dec = 0; const h0 = Math.sin(-0.833 * G);
  for (let k = 0; k < 24; k++) { const f = (Math.acos(limite((h0 - Math.sin(LAT) * Math.sin(dec)) / (Math.cos(LAT) * Math.cos(dec)), -1, 1)) - H0); dec = limite(dec - f * 1.3, -0.42, 0.42); }
  return hacia(dec, (minuto - med) / 4 * G);
}
function hacia(dec, H) { const el = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.cos(LAT) - Math.cos(dec) * Math.cos(H) * Math.sin(LAT)); return { el, az, dir: [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)] }; } // +X north, +Z east
/** moon of a real date: short series, good to about a degree */
export function luna(fecha) {
  const d = (fecha.getTime() - Date.UTC(2000, 0, 1, 12)) / 864e5, s = (a, b) => Math.sin((a + b * d) * G), L = 218.316 + 13.176396 * d + 6.289 * s(134.963, 13.064993) - 1.274 * s(100.737, -11.316490) * 0 + 1.274 * Math.sin((2 * (297.850 + 12.190749 * d) - (134.963 + 13.064993 * d)) * G) + 0.658 * Math.sin(2 * (297.850 + 12.190749 * d) * G) - 0.186 * s(357.529, 0.985600), B = 5.128 * s(93.272, 13.229350), e = 23.439 * G, l = L * G, b = B * G;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)), dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)), gst = (280.46062 + 360.98564737 * d + LON) * G, Ls = 280.46 + 0.9856474 * d + 1.915 * s(357.529, 0.9856), elong = l - Ls * G;
  return { ...hacia(dec, gst - ra), luz: (1 - Math.cos(elong)) / 2 };
}

export function crearCielo(T, U, renderer, { calidad, nubes3d }) {
  const at = new Atmosfera(), dat = [0, 1].map(() => new Uint16Array(AN * AL * 4)), tab = dat.map((d) => { const t = new T.DataTexture(d, AN, AL, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; }); U.uCieloA.value = tab[0]; U.uCieloB.value = tab[1];
  const tam = { ultra: [1536, 384, 46], alta: [1536, 384, 46], media: [1024, 256, 34], baja: [640, 160, 24] }[calidad], rtN = [0, 1, 2].map(() => { const r = new T.WebGLRenderTarget(tam[0], tam[1], { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping }); return r; });
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), geo = new T.PlaneGeometry(2, 2), vs = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
  const N = { uN: { value: nubes3d }, uCob: { value: 0.3 }, uDens: { value: 1 }, uDesp: { value: new T.Vector2() }, uLuzN: { value: new T.Vector3() }, uAmbN: { value: new T.Vector3() }, uAmbB: { value: new T.Vector3() }, uDirN: { value: new T.Vector3(0, 1, 0) }, uCirro: { value: 0.3 } };
  const mNubes = new T.ShaderMaterial({ depthTest: false, depthWrite: false, defines: { PASOS: tam[2] }, vertexShader: vs, uniforms: { ...U, ...N }, fragmentShader: /* glsl */`
precision highp float; precision highp sampler3D; varying vec2 vUv; ${GLSL_CIELO}
uniform sampler3D uN; uniform float uCob, uDens, uCirro; uniform vec2 uDesp; uniform vec3 uLuzN, uAmbN, uAmbB, uDirN;
const float R0 = 6360., H0 = .95, H1 = 2.75; const mat2 GIRO = mat2( .743, .669, -.669, .743 ); // noise axes turned away from due west, or every cloud row would meet in the middle of the sea view
float dens( vec3 p, float h, bool fino ) {
  vec3 q = vec3( p.x + uDesp.x, h * 1.15, p.z + uDesp.y ); q.xz = GIRO * q.xz; float zona = texture( uN, vec3( q.xz / 61., .37 ).xzy ).b * 1.15 + texture( uN, vec3( q.xz / 23., .71 ).xzy ).b * .35 - .75;
  float t = ( h - H0 ) / ( H1 - H0 ), forma = texture( uN, q / 7.3 ).r * .72 + texture( uN, q / 2.9 + .3 ).r * .34; float alto = smoothstep( 0., .09, t ) * ( 1. - smoothstep( .28 + .5 * uCob, .55 + .45 * uCob, t ) ), cob = uCob + zona * .85 * ( 1. - uCob * .8 );
  float d = forma * alto - ( 1. - cob ) * .78; if ( d <= 0. ) return 0.; if ( fino ) d -= ( 1. - texture( uN, q / .92 ).g ) * .21 * ( 1. - uCob * .5 ); return max( d, 0. ) * ( .35 + t );
}
float hg( float c, float g ) { return ( 1. - g * g ) / ( 4. * PI * pow( 1. + g * g - 2. * g * c, 1.5 ) ); }
void main() {
  float az = ( vUv.x - .5 ) * 2. * PI, y = vUv.y * vUv.y; vec3 d = vec3( cos( az ) * sqrt( 1. - y * y ), y, sin( az ) * sqrt( 1. - y * y ) );
  float b = R0 * d.y, t0 = - b + sqrt( b * b + 2. * R0 * H0 + H0 * H0 ), t1 = - b + sqrt( b * b + 2. * R0 * H1 + H1 * H1 ); t1 = min( t1, t0 + 26. );
  vec3 L = vec3( 0. ); float tr = 1., dist = 0., peso = 0., c = dot( d, uDirN ), fase = mix( hg( c, .78 ), hg( c, -.22 ), .42 ) + .10 * hg( c, .96 );
  if ( t0 < 95. ) {
    float aire = 1. - smoothstep( 30., 80., t0 ); float ds = ( t1 - t0 ) / float( PASOS ), j = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) );
    for ( int i = 0; i < PASOS; i ++ ) {
      float t = t0 + ( float( i ) + j ) * ds; vec3 p = d * t; float h = length( p + vec3( 0., R0, 0. ) ) - R0, q = dens( p, h, true ); q = max( q - ( 1. - aire ) * .10, 0. ); if ( q <= .001 ) continue;
      float o = 0., s = .10; for ( int k = 0; k < 5; k ++ ) { vec3 pl = p + uDirN * s; o += dens( pl, h + uDirN.y * s, k < 2 ) * s * .9; s *= 1.75; }
      float k = 9.5 * uDens, ex = q * k, ab = exp( - ex * ds ), hh = ( h - H0 ) / ( H1 - H0 ), som = exp( - o * k ) + .42 * exp( - o * k * .22 ) * .5; vec3 luz = uLuzN * som * ( fase * 2.6 + .055 ) * ( 1. - .55 * exp( - q * 26. ) ) * 3.1 + mix( uAmbB, uAmbN, smoothstep( 0., .8, hh ) ) * ( .62 + .38 * hh );
      L += tr * ( 1. - ab ) * luz; dist += t * tr * ( 1. - ab ); peso += tr * ( 1. - ab ); tr *= ab; if ( tr < .012 ) { tr = 0.; break; }
    }
  }
  // thin high clouds
  float tc = min( 8.2 / max( d.y + .035, .01 ), 120. ); vec2 q = GIRO * ( d.xz * tc + uDesp * 1.6 ); float w = texture( uN, vec3( q.x / 46., .15, q.y / 21. ) ).b, f = texture( uN, vec3( q.x / 9. + w * .5, .6, q.y / 31. ) ).b * .65 + texture( uN, vec3( q.x / 2.7, .3, q.y / 9. ) ).b * .35, cir = smoothstep( .56 - .16 * uCirro, .86, w * .62 + f * .5 ) * uCirro * smoothstep( .03, .30, d.y ) * .5;
  vec3 colC = uLuzN * ( hg( c, .7 ) * 1.5 + .07 ) * 1.25 + uAmbN * .55; L += tr * cir * colC; tr *= 1. - cir;
  float a = 1. - tr, lu = dot( L, vec3( .2126, .7152, .0722 ) ) / max( a, .05 ); L /= 1. + max( lu - 1.05, 0. ) * .48; // bright rims roll off, as in a well exposed photo
  if ( peso > .001 ) { float dm = dist / peso, ve = exp( - dm * .026 ); L = L * ve + cieloClaro( normalize( vec3( d.x, max( d.y, .02 ), d.z ) ) ) * a * ( 1. - ve ); }
  gl_FragColor = vec4( L, a * smoothstep( .0, .0006, d.y ) );
}` });
  const escN = new T.Scene(), qN = new T.Mesh(geo, mNubes); qN.frustumCulled = false; escN.add(qN);
  // equirectangular map that the house uses for reflections and ambient light
  const eq = calidad === 'baja' ? [256, 128] : [512, 256], rtE = new T.WebGLRenderTarget(eq[0], eq[1], { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping }); rtE.texture.mapping = T.EquirectangularReflectionMapping; rtE.texture.name = 'cielo-bat-yam';
  const E = { uSolE: { value: new T.Vector3() }, uSolD: U.uSolDir, uTierra: { value: new T.Vector3() }, uMarC: { value: new T.Vector3() }, uLuzCiudad: U.uNoche, uKS: { value: 1 } };
  const mEq = new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: vs, uniforms: { ...U, ...E }, fragmentShader: /* glsl */`
precision highp float; varying vec2 vUv; ${GLSL_CIELO}
uniform vec3 uSolE, uSolD, uTierra, uMarC; uniform float uLuzCiudad, uKS;
float h1( float n ) { return fract( sin( n * 91.17 ) * 4375.5453 ); }
void main() {
  float az = ( vUv.x - .5 ) * 2. * PI, el = ( vUv.y - .5 ) * PI; vec3 d = vec3( cos( az ) * cos( el ), sin( el ), sin( az ) * cos( el ) ), c = cieloTodo( normalize( vec3( d.x, max( d.y, .004 ), d.z ) ), 1. ) / uKS;
  float tierra = smoothstep( -.32, -.18, d.z ), id = floor( vUv.x * 150. ), alto = ( .035 + .17 * h1( id ) * step( .35, h1( id + 7. ) ) ) * smoothstep( -.22, .05, d.z );
  if ( d.y < 0. ) { float f = pow( 1. - abs( d.y ), 5. ); c = mix( mix( uMarC, uTierra, tierra ), c, ( 1. - tierra ) * ( .03 + .9 * f ) ); }
  else if ( d.y < alto ) { vec3 m = uTierra * ( .7 + .7 * h1( id + 3. ) ) * ( d.y / alto * .5 + .6 ); vec2 w = vec2( fract( vUv.x * 600. ), fract( d.y * 130. ) ); m += vec3( 1., .62, .3 ) * .35 * uLuzCiudad * step( .6, h1( floor( vUv.x * 600. ) + floor( d.y * 130. ) * 31. ) ); c = mix( m, c, .18 ); }
  float s = dot( d, uSolD ); c += uSolE * exp( ( s - 1. ) * 900. ) * step( 0., d.y );
  c += vec3( 1., .72, .43 ) * uLuzCiudad * ( .46 * pow( max( dot( d, vec3( 0., .27, .963 ) ), 0. ), 6. ) + .30 * pow( max( dot( d, vec3( 0., .25, -.968 ) ), 0. ), 6. ) ) + vec3( .025, .028, .036 ) * uLuzCiudad * .6; // rows of street lamps on both sides of the house
  gl_FragColor = vec4( min( c, vec3( 90. ) ), 1. );
}` });
  const escE = new T.Scene(), qE = new T.Mesh(geo, mEq); qE.frustumCulled = false; escE.add(qE);
  // dome
  const mDomo = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...U, uSolRad: { value: new T.Vector3() }, uSolHalo: { value: new T.Vector3() }, uSolRadio: { value: new T.Vector2(0.0085, 1) }, uLunaFase: { value: new T.Vector3(0, 0, 1) }, uEstrellas: { value: 0 }, uLunaRad: { value: 1 } }, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position, 1. ); gl_Position = p.xyww; gl_Position.z = p.w * .999999; }', fragmentShader: /* glsl */`
precision highp float; varying vec3 vD; ${GLSL_CIELO}
uniform vec3 uSolRad, uSolHalo, uLunaFase; uniform vec2 uSolRadio; uniform float uEstrellas, uLunaRad, uTiempo;
vec3 h3( vec3 p ) { p = fract( p * vec3( .1031, .1030, .0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.xxy + p.yxx ) * p.zyx ); }
float vr( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); float s = 0.; for ( int k = 0; k < 8; k ++ ) { vec3 o = vec3( float( k & 1 ), float( ( k >> 1 ) & 1 ), float( k >> 2 ) ); vec3 w = mix( 1. - f, f, o ); s += h3( i + o ).x * w.x * w.y * w.z; } return s; }
void main() {
  vec3 d = normalize( vD ); float px = length( fwidth( d ) ) * .75; vec3 q = d; q.y = max( q.y, .0012 ); q = normalize( q ); vec3 c = cieloClaro( q ); vec2 uq = nubesUV( q ), tq = vec2( 1. ) / vec2( textureSize( uNubesA, 0 ) ); vec4 nb = vec4( 0. ); for ( int k = 0; k < 9; k ++ ) { vec2 o = vec2( float( k % 3 ) - 1., float( k / 3 ) - 1. ), g = 1. - abs( o ) * .5; vec2 v = uq + o * tq * vec2( .48, .68 ); nb += mix( textureLod( uNubesA, v, 0. ), textureLod( uNubesB, v, 0. ), uNubesMix ) * g.x * g.y * .25; } float sobre = smoothstep( -.0015, .0015, d.y );
  if ( uEstrellas > .003 ) {
    vec3 e = vec3( 0. ); for ( int k = 0; k < 2; k ++ ) { float esc = k == 0 ? 62. : 118.; vec3 g = d * esc, id = floor( g ), r = h3( id + float( k ) * 71. ), cen = id + .25 + .5 * r; float di = length( normalize( cen ) - d ), br = ( .10 + pow( h3( id + 11. ).y, k == 0 ? 9. : 6. ) ) * ( k == 0 ? 1.5 : .34 ), tam = max( px * .62, .00062 ); e += mix( vec3( 1., .82, .62 ), vec3( .72, .84, 1. ), r.z ) * br * exp( - di * di / ( tam * tam ) ) * ( .82 + .18 * sin( uTiempo * ( 2. + 3. * r.x ) + r.y * 40. ) ) * step( .87, r.x * .72 + r.y * .42 ); }
    // A painterly dust lane with a faint warm core. Same cloud occlusion as the stars.
    vec3 skyAxis = vec3(.68, .38, .627);
    float dust = vr(d * 8. + 3.) * .58 + vr(d * 25. + 1.) * .29 + vr(d * 74.) * .13;
    float band = dot(d,skyAxis) + (dust - .5) * .14;
    float mist = exp(-34. * band * band) * smoothstep(.22, .86, dust);
    float core = exp(-130. * band * band) * max(0.,dot(d,vec3(-.05,.85,-.52)));
    vec3 galaxy = vec3(.021,.034,.073) * mist + vec3(.036,.024,.016) * core * dust;
    c += (e * (1. + mist) + galaxy) * uEstrellas * smoothstep( .015, .30, d.y ) * sobre;
  }
  float cl = dot( d, uLuna ); if ( cl > .9996 ) { vec3 u = normalize( cross( uLuna, vec3( 0., 1., 0. ) ) ), v = cross( u, uLuna ); vec2 m = vec2( dot( d, u ), dot( d, v ) ) / .0074; float r2 = dot( m, m ), af = 1. - smoothstep( 1. - px / .0037, 1., sqrt( r2 ) ); if ( r2 < 1. ) { vec3 n = normalize( u * m.x + v * m.y - uLuna * sqrt( 1. - r2 ) ); float l = smoothstep( -.04, .22, dot( n, uAstro ) ), s = .62 + .5 * vr( n * 3.1 + 4. ) - .28 * vr( n * 9. ) ; c = mix( c, c * .25 + vec3( 1., .965, .90 ) * ( l * s * uLunaRad + .006 * uEstrellas ) + c * .7, af ); } }
  { // the sun: a soft-edged disc, darker and redder at the rim, flattened by the air near the horizon, inside its aureole
    vec3 us = normalize( cross( uAstro, vec3( 0., 1., 0. ) ) ), vs = cross( us, uAstro ); float ch = smoothstep( .13, .0, uAstro.y ), R = uSolRadio.x, a = sqrt( max( 2. - 2. * dot( d, uAstro ), 0. ) ), m = length( vec2( dot( d, us ), dot( d, vs ) / mix( 1., .87, ch ) ) ) / R, delante = step( 0., dot( d, uAstro ) );
    float b0 = ( px * .9 + mix( .0004, .0011, ch ) ) / R, disc = ( 1. - smoothstep( 1. - b0, 1. + b0, m ) ) * delante, borde = sqrt( max( 1. - min( m, 1. ) * min( m, 1. ), 0. ) ); vec3 cara = uSolRad * mix( mix( vec3( .58 ), vec3( .50, .30, .16 ), ch ), vec3( 1. ), pow( borde, .55 ) );
    float fu = max( a - R * .9, 0. ); vec3 aur = uSolHalo * ( .34 * exp( - fu / .0065 ) + .24 * exp( - fu / .030 ) + .115 * exp( - fu / .085 ) + .045 * exp( - fu / .24 ) ) * delante; c += aur * ( 1. - disc ) * smoothstep( -.004, .004, d.y ); c = mix( c, max( c, cara ), disc * sobre * uSolRadio.y ); }
  c = c * ( 1. - nb.a ) + nb.rgb; c = max( mix( vec3( dot( c, vec3( .2126, .7152, .0722 ) ) ), c, 1.16 ), 0. ); c += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) - .5 ) / 500.;
  gl_FragColor = vec4( max( c, 0. ), 1. );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const domo = new T.Mesh(new T.SphereGeometry(1, 48, 24), mDomo); domo.frustumCulled = false; domo.renderOrder = -1000; domo.name = 'cielo';

  const cielo = { textura: rtE.texture, direccionSol: new T.Vector3(0, 1, 0), colorSol: new T.Color(1, 1, 1), intensidadSol: 3, hemisferio: { cielo: new T.Color(), suelo: new T.Color(), intensidad: 1 }, niebla: { color: new T.Color(), cerca: 1500, lejos: 26000 }, exposicion: 1, elevacionSol: 0, esNoche: false, farolas: 0, luna: { direccion: new T.Vector3(0, -1, 0), fase: 0 } };
  let previo = null, hecho = 0, trozo = -1, deriva = [0, 0], mix = 1, estado = null; const TROZOS = { ultra: 24, alta: 24, media: 32, baja: 32 }[calidad];
  const limpio = (f) => { const rt = renderer.getRenderTarget(), ac = renderer.autoClear, tm = renderer.toneMapping; renderer.autoClear = false; f(); renderer.setRenderTarget(rt); renderer.autoClear = ac; renderer.toneMapping = tm; };
  function pintarNubes(i) { // one vertical slice, or all of them when i < 0
    limpio(() => { const rt = rtN[2], w = tam[0] / TROZOS; rt.scissorTest = i >= 0; if (i >= 0) rt.scissor.set(Math.floor(i * w), 0, Math.ceil(w) + 1, tam[1]); else rt.scissor.set(0, 0, tam[0], tam[1]); rt.texture.generateMipmaps = i < 0 || i === TROZOS - 1; renderer.setRenderTarget(rt); renderer.render(escN, cam); });
  }
  function girar() { rtN.unshift(rtN.pop()); U.uNubesA.value = rtN[1].texture; U.uNubesB.value = rtN[0].texture; mix = 0; U.uNubesMix.value = 0; rtN.push(...rtN.splice(2)); }
  function pintarMapa() { limpio(() => { renderer.setRenderTarget(rtE); renderer.render(escE, cam); }); rtE.texture.needsPMREMUpdate = true; }

  return {
    domo, cielo,
    aplicar({ minuto, salida, puesta, nubes = 20, lluvia = 0, niebla = false, visibilidad = null, noche = false, fecha = new Date() }, { animado }) {
      const r = limite(Math.max(nubes / 100,Math.sqrt(lluvia)*.86)), min = noche && minuto > salida - 40 && minuto < puesta + 40 ? (puesta + 190) % 1440 : minuto, s = sol(min, salida, puesta), el = s.el, base = new Date(fecha); base.setTime(fecha.getTime() + (min - minuto) * 6e4); const lu = luna(fecha.hora === undefined ? base : fecha);
      at.preparar(2.1 + 2.4 * r); at.vista(el); const T0 = at.tr(0.02, Math.sin(el)), nubSol = 1 - 0.90 * suave(0.45, 1, r), lum = (c) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
      // ambient by six directions, and exposure
      const ejes = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], amb = ejes.map(() => [0, 0, 0]), nd = 96; let alto = [0, 0, 0];
      for (let i = 0; i < nd; i++) { const y = (i + 0.5) / nd, p = i * 2.399963, h = Math.sqrt(1 - y * y), d = [h * Math.cos(p), y, h * Math.sin(p)], L = at.mirar(d, s.dir), w = 2 * Math.PI / nd; for (let c = 0; c < 3; c++) { alto[c] += L[c] * y * w; ejes.forEach((e, k) => { const q = d[0] * e[0] + d[1] * e[1] + d[2] * e[2]; if (q > 0) amb[k][c] += L[c] * q * w; }); } }
      const dirE = Math.max(Math.sin(el), 0), Eh = T0.map((t, c) => t * dirE * nubSol + alto[c]), Lm = lum(Eh) * 0.16 / Math.PI + lum(alto) / Math.PI * 0.5 + 1e-9, Lref = 0.062, expo = Math.min(0.205 * (Lm / Lref) ** 0.16 / Lm, 9e4) * mezcla(1, 0.86, r) * (1 - 0.24 * suave(0.24, 0.05, el) * suave(-0.10, 0.0, el));
      // low sun: expose for the sky, as a graduated filter would, and keep its colours rich
      const bajo = suave(-0.10, -0.015, el) * suave(0.34, 0.09, el), kS = 1 - 0.66 * bajo, sat = 1 + 0.55 * bajo, bR = suave(-0.125, -0.03, el) * suave(0.16, 0.03, el) * (1 - 0.8 * r); U.uRosa.value.set(0.150 * bR, 0.040 * bR, 0.080 * bR); E.uKS.value = kS;
      // overcast: the clouds return most of the light as an even grey
      const gris = lum(T0) * dirE * 0.30 + lum(alto) * 0.7, k = suave(0.3, 1, r), poco = Math.min(1, r * 2.2) * 0.24 + 0.10, sueloAlb = [0.30, 0.26, 0.20], sub = Eh.map((e, c) => e * sueloAlb[c]);
      amb.forEach((a, i) => { for (let c = 0; c < 3; c++) { const cubre = [0.98, 1, 1.03][c] * gris * (i === 2 ? 1 : i === 3 ? 0 : 0.5); a[c] = mezcla(mezcla(a[c], lum(a), 0.28), cubre, k * 0.85) + cubre * poco * (1 - k) + sub[c] * (i === 3 ? 1 : i === 2 ? 0 : 0.5); } });
      const nocheN = suave(-0.035, -0.20, el), lamp = suave(0.012, -0.075, el), bN = [0.0030, 0.0048, 0.0100], res = [0.052, 0.034, 0.022], lunaK = suave(-0.02, 0.12, lu.el) * lu.luz * (1 - 0.9 * r), ln = [0.80, 0.92, 1.12].map((x) => x * 0.16 * lunaK * nocheN);
      const solI = T0.map((t) => t * nubSol * expo * suave(-0.016, 0.012, el)), usaLuna = el < -0.06 && lu.el > 0.01, dirL = usaLuna ? lu.dir : el > -0.05 ? s.dir : norma([s.dir[0], Math.max(0.12, s.dir[1]), s.dir[2]]), luz = usaLuna ? ln : solI;
      U.uAstro.value.set(...s.dir); U.uSolDir.value.set(...dirL); U.uSolCol.value.set(...luz); U.uLuna.value.set(...lu.dir); U.uLunaLuz.value.set(...[1, 0.97, 0.9].map((x) => x * nocheN * lu.luz * suave(-0.02, 0.05, lu.el))); U.uNoche.value = lamp; U.uBase.value.set(...bN.map((x) => x * nocheN * 1.6)); U.uResplandor.value.set(...res.map((x, c) => x * lamp * (0.55 + 0.45 * nocheN) * (1 + 0.8 * r))); U.uMinuto.value = min;
      amb.forEach((a, i) => U.uAmb.value[i].set(...a.map((x, c) => x * expo + nocheN * [0.078, 0.088, 0.122][c] * (i === 3 ? 0.5 : 1) + lamp * [0.052, 0.039, 0.028][c] * (i === 2 ? 0.7 : 1) * (1 + 1.9 * r) + ln[c] * 0.25)));
      dat.forEach((d, q) => { const X = q ? at.B : at.A; for (let i = 0; i < AN * AL; i++) { const lu = X[i * 3] * 0.2126 + X[i * 3 + 1] * 0.7152 + X[i * 3 + 2] * 0.0722; for (let c = 0; c < 3; c++) d[i * 4 + c] = T.DataUtils.toHalfFloat(limite((lu + (X[i * 3 + c] - lu) * sat) * expo * kS, 0, 6e4)); d[i * 4 + 3] = 15360; } tab[q].needsUpdate = true; });
      // Keep the coastal relief legible in clear air. Visibility is in metres.
      const vis = visibilidad>0 ? limite(23000/visibilidad,.56,48) : niebla ? 22 : .66 + r*r*.9 + 6.2*lluvia; U.uBruma.value.set(1.0e-4 * vis, 1.22e-4 * vis, 1.62e-4 * vis);
      // clouds: same light as everything else
      N.uCob.value = 0.025 + 0.89 * r ** 1.10; N.uDens.value = 0.53 + 0.63 * r + .34*lluvia; N.uCirro.value = limite(0.25 + r * 1.1) * (r < 0.04 ? 0.35 : 1); N.uDirN.value.set(...(usaLuna ? lu.dir : norma([s.dir[0], Math.max(s.dir[1], 0.015), s.dir[2]]))); const Tn = at.tr(1.8, Math.max(Math.sin(el), -0.022)); N.uLuzN.value.set(...(usaLuna ? ln.map((x) => x * 1.4) : Tn.map((t) => t * expo * kS * mezcla(1, 0.55, bajo) * suave(-0.075, 0.0, el)))); const aN = amb[2].map((x, c) => x * expo * mezcla(1, kS, 0.75) / Math.PI); N.uAmbN.value.set(...aN.map((x, c) => x * 1.05 + lamp * [0.020, 0.014, 0.011][c] * nocheN + bN[c])); N.uAmbB.value.set(...aN.map((x, c) => x * 0.62 + sub[c] * expo / Math.PI * 0.35 + lamp * [0.037, 0.029, 0.023][c] * (0.4 + 0.6 * nocheN)));
      const mT = Math.max(...T0, 1e-6), cT = T0.map((t) => t / mT), cerca = suave(0.30, 0.05, el), vela = suave(0.95, 0.5, r), raso = suave(0.10, 0.0, el), fz = mezcla(42, 17, cerca ** 0.6) * mezcla(1, 0.80, raso) * suave(-0.05, -0.02, el); // the film keeps the colour of a low sun only while its face stays near white
      mDomo.uniforms.uSolRad.value.set(...cT.map((x) => x ** mezcla(1, 1.30, cerca) * fz)); mDomo.uniforms.uSolHalo.value.set(...cT.map((x, c) => x ** 0.9 * [1, 0.90, 0.74][c] * mezcla(5.5, 2.5, cerca) * mezcla(1, 0.7, raso) * vela * suave(-0.05, 0.01, el))); mDomo.uniforms.uSolRadio.value.set(mezcla(0.0085, 0.0150, cerca), vela); mDomo.uniforms.uEstrellas.value = nocheN * 0.46; mDomo.uniforms.uLunaRad.value = mezcla(0.22, 1.25, nocheN); E.uSolE.value.set(...solI.map((x) => x * 14)); const uE = Eh.map((x, c) => x * expo + lamp * 0.05); E.uTierra.value.set(...uE.map((x, c) => x * [0.26, 0.235, 0.19][c] / Math.PI + nocheN * 0.004)); E.uMarC.value.set(...uE.map((x, c) => x * [0.012, 0.050, 0.066][c] / Math.PI));
      const salto = !previo || Math.abs(previo[0] - min) > 4 || Math.abs(previo[1] - nubes) > 12; previo = [min, nubes]; // a jump in time must not cross-fade with clouds lit by another sun
      estado = { deriva: 0 }; pintarNubes(-1); trozo = -1; if (!hecho || !animado || salto) { girar(); girar2(); } else girar(); pintarMapa(); hecho++;
      const maxL = Math.max(...luz, 1e-6); cielo.direccionSol.set(...dirL); cielo.colorSol.setRGB(...luz.map((x) => x / maxL)); cielo.intensidadSol = maxL; const A = U.uAmb.value, cA = [A[2].x, A[2].y, A[2].z].map((x, c) => x + lamp * [0.22, 0.160, 0.100][c]), iA = Math.max(...cA, 1e-6); cielo.hemisferio.cielo.setRGB(...cA.map((x) => x / iA)); cielo.hemisferio.suelo.setRGB(A[3].x / iA, A[3].y / iA, A[3].z / iA); cielo.hemisferio.intensidad = iA;
      const hz = at.mirar(norma([-0.55, 0.02, -0.8]), s.dir).map((x, c) => x * expo * kS + U.uBase.value.getComponent(c)); cielo.niebla.color.setRGB(...hz.map((x) => Math.min(x, 4))); cielo.niebla.cerca = Math.min(1500,3800/vis); cielo.niebla.lejos = 26000 / vis; cielo.elevacionSol = el / G; cielo.esNoche = el < -0.06; cielo.farolas = lamp; cielo.luna.direccion.set(...lu.dir); cielo.luna.fase = lu.luz; cielo.exposicion = 1;
      return { el, lamp, nocheN };
    },
    /** clouds drift: a new panorama is painted slice by slice and then blended in */
    actualizar(dt, viento) {
      if (!hecho) return; deriva[0] += U.uViento.value.x * viento * dt * 3e-4; deriva[1] += U.uViento.value.y * viento * dt * 3e-4; if (mix < 1) { mix = Math.min(1, mix + dt / 4); U.uNubesMix.value = mix * mix * (3 - 2 * mix); return; }
      if (trozo < 0) { trozo = 0; N.uDesp.value.set(-deriva[0], -deriva[1]); } pintarNubes(trozo++); if (trozo >= TROZOS) { trozo = -1; girar(); }
    },
    dispose() { rtN.forEach((r) => r.dispose()); rtE.dispose(); tab.forEach((t) => t.dispose()); geo.dispose(); domo.geometry.dispose(); [mNubes, mEq, mDomo].forEach((m) => m.dispose()); },
  };
  function girar2() { U.uNubesA.value = U.uNubesB.value; mix = 1; U.uNubesMix.value = 1; }
}
