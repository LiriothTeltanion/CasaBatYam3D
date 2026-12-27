// terreno.js · the ground of the neighbourhood: streets, kerbs, seafront promenade, kurkar bluff, beach and gentle hills.
// One height function in JS (mesh) and matching bands in GLSL (materials with crisp edges at any distance).
import { NIVEL_MAR, SUELO, material, suave, mezcla, lin } from './comun.js';

export const TRANSV = [34, 112, 190, 268, 346]; // centres of the cross streets, both signs
/** z of the waterline for a given x */
export const orilla = (x) => -92 - 15 * Math.exp(-(((x + 70) / 85) ** 2)) + 5 * Math.sin(x * 0.011 + 1.3) + 2.2 * Math.sin(x * 0.031) - 900 * suave(900, 2700, x) + 25 * suave(-900, -4200, x);
export const GLSL_ORILLA = /* glsl */`float orilla( float x ) { float q = ( x + 70. ) / 85.; return -92. - 15. * exp( - q * q ) + 5. * sin( x * .011 + 1.3 ) + 2.2 * sin( x * .031 ) - 900. * smoothstep( 900., 2700., x ) + 25. * smoothstep( 900., 4200., - x ); }`;
/** the last thin sheet of water: one sum shared by the sea (its edge) and the sand (what is wet and since when) */
export const GLSL_LAMINA = /* glsl */`
uniform float uOleaje, uPeriodo;
float alin( float x ) { return sin( x * .013 + .4 ) * .5 + sin( x * .037 + 2. ) * .3 + sin( x * .0071 ) * .4; }
float lobulos( float x ) {
  #ifdef LIGERO
    return 0.;
  #else
    return .060 * abs( cos( x * .29 + .9 * sin( x * .083 ) + uTiempo * .045 ) ) + .027 * abs( cos( x * .83 + 1.3 * sin( x * .21 ) - uTiempo * .06 ) ) + .011 * abs( cos( x * 2.1 + 1.1 * sin( x * .6 ) + uTiempo * .05 ) ) - .050;
  #endif
}
float vaiven( float x ) { return uTiempo * 6.2832 / uPeriodo + alin( x ) * 5.6 + 1.2; }
float nivel( float s, float x ) { return smoothstep( 14., -2., s ) * ( .16 + .22 * uOleaje * sin( vaiven( x ) ) ) + smoothstep( 9., -2., s ) * lobulos( x ); }
`;
export const enCalle = (x, z) => (z < -10.3 && z > -19.4) || (z > 12 && z < 20) || (z > 99 && z < 107) || (Math.abs(Math.abs(x) - 34) < 4 && z > -10.3 && z < 99);

/** ways down to the beach: the bluff is cut under them, so every step shows */
/** stone planters between the seafront palms, clear of the zebra crossing and of the stairs */
export const JARDINERAS = [-110, -88, -66, -44, 0, 22, 44, 66, 88, 110];
export const ESCALERAS = [-118, -22, 48, 132];

export function altura(x, z) {
  if (z > -32) {
    let y = SUELO + (z > 74 ? (z - 74) * 0.016 + 26 * suave(300, 1900, z) : 0) + 24 * suave(1500, 2500, x) * suave(400, -100, Math.abs(z - 100));
    if (z > 24 && z < 69 && Math.abs(x) < 27) y += 0.55 * suave(0, 9, Math.min(z - 24, 69 - z, 27 - Math.abs(x))) * (0.5 + 0.5 * Math.sin(x * 0.17 + 0.6) * Math.sin(z * 0.14));
    if (enCalle(x, z)) y -= 0.12;
    return y;
  }
  const o = orilla(x), colina = 26 * suave(1700, 2600, x) * suave(0, 160, z - o);
  if (z > -43) { const t = (z + 43) / 11, r = Math.sin(x * 0.21) * Math.sin(x * 0.083 + z * 0.4) * 0.35 * Math.sin(t * Math.PI); const y = mezcla(-5.6, SUELO - 0.04, t ** 0.85) + r + colina; return z < -31.7 && ESCALERAS.some((e) => Math.abs(x - e) < 1.69) ? Math.min(y, SUELO - 0.55 - 5.12 * ((-31.7 - z) / 11.4)) : y; }
  if (z > -46) return -5.6 + colina;
  const t = (z + 46) / (o + 46);
  if (t < 1) return mezcla(-5.75, NIVEL_MAR, t ** 1.12) + 0.10 * Math.sin(x * 0.12 + z * 0.2) * Math.sin(t * Math.PI) * suave(1, 0.8, t) + colina;
  return NIVEL_MAR - (o - z) * 0.030;
}

export function materialSuelo(T, U, calidad) {
  return material(T, U, {
    nombre: 'suelo', vecinas: true, decl: 'varying float vOc;', declV: 'attribute float aOc;', antes: 'vOc = aOc;', defs: calidad === 'baja' ? { LIGERO: 1 } : calidad === 'ultra' || calidad === 'alta' ? { ULTRA: 1 } : {},
    declF: /* glsl */`
uniform sampler2DArray uSueloC, uSueloN;
${GLSL_ORILLA}
${GLSL_LAMINA}
vec2 gx, gy; vec3 nr;
vec3 capa( vec2 p, float i, float m ) { vec3 u = vec3( p / m, i ); nr = textureGrad( uSueloN, u, gx / m, gy / m ).rgb; return textureGrad( uSueloC, u, gx / m, gy / m ).rgb; }
/** organic layers: two turned copies mixed by noise, so the repeat never shows */
vec3 capaLibre( vec2 p, float i, float m ) {
  #ifdef LIGERO
    return capa( p, i, m );
  #else
    float k = smoothstep( .40, .60, textureLod( uRuido, p / 9.7, 1. ).b ); mat2 R = mat2( .80, .60, -.60, .80 );
    vec3 a = capa( p, i, m ), na = nr; vec2 ox = gx, oy = gy; gx = R * gx * .83; gy = R * gy * .83;
    vec3 b = capa( R * p * .83 + 3.7, i, m ); gx = ox; gy = oy; vec3 nb = nr; nb.xy = ( nb.xy - .5 ) * R + .5; nr = mix( na, nb, k ); return mix( a, b, k );
  #endif
}
/** paving that has been walked on: uneven slabs, a few replaced ones, stains, gum and hairline cracks */
vec3 suciaAcera( vec3 a, vec2 p, float g1, float g2, float g3, float w ) {
  vec2 l = floor( p / .4 ); float f = 1. - smoothstep( .06, .25, w ), h = azar21( l + 3. ); a *= 1. + ( h - .5 ) * .22 * f; a *= mix( vec3( 1. ), vec3( 1.22, 1.16, 1.06 ), step( .975, azar21( floor( p / vec2( .8, .4 ) ) + 31. ) ) * f );
  a *= mix( vec3( 1. ), vec3( .60, .55, .48 ), smoothstep( .46, .66, g2 * .62 + g3 * .40 ) * .62 ); a *= 1. - .16 * smoothstep( .50, .64, g1 );
  vec2 c = p / .62, i = floor( c ), q = fract( c ) - .2 - .6 * vec2( azar21( i ), azar21( i + 7. ) ); a *= 1. - .55 * ( 1. - smoothstep( .028, .05 + w, length( q ) ) ) * step( .62, azar21( i + 19. ) ) * ( 1. - smoothstep( .01, .05, w ) );
  float gr = textureLod( uRuido, p / 5.7 + .11, 0. ).b; return a * ( 1. - .45 * ( 1. - smoothstep( .003, .007 + w * .08, abs( gr - .52 ) ) ) * step( .52, g1 ) * ( 1. - smoothstep( .01, .05, w ) ) );
}
#ifdef ULTRA
  /** one of the four pictures of layer 16, laid flat: u from 0 to 1 */
  vec3 pieza( vec2 u, vec2 q, float m ) { vec3 k = vec3( q + clamp( u, .012, .988 ) * .5, 16. ); return textureGrad( uSueloC, k, gx / m * .5, gy / m * .5 ).rgb; }
  /** relief of bare feet pressed into the sand: normal in xy, height in z */
  vec3 huellas( vec2 p ) { mat2 R = mat2( .42, .907, -.907, .42 ); vec3 a = textureGrad( uSueloN, vec3( p / 3.1, 15. ), gx / 3.1, gy / 3.1 ).rgb, b = textureGrad( uSueloN, vec3( R * p / 3.7 + .37, 15. ), R * gx / 3.7, R * gy / 3.7 ).rgb; b.xy = ( b.xy - .5 ) * R + .5; return mix( a, b, smoothstep( .44, .56, textureLod( uRuido, p / 15., 1. ).b ) ); }
#endif
float linea( float v, float c, float ancho, float w ) { return 1. - smoothstep( ancho - w, ancho + w, abs( v - c ) ); }
float tramo( float v, float a, float b, float w ) { return smoothstep( a - w, a + w, v ) * ( 1. - smoothstep( b - w, b + w, v ) ); }
`,
    cuerpo: /* glsl */`
  vec2 p = vP.xz; float x = p.x, z = p.y, ax = abs( x ); gx = dFdx( p ); gy = dFdy( p ); float w = max( length( gx ), length( gy ) ) * .6 + .004, lejos = length( vP - cameraPosition );
  float g1 = textureLod( uRuido, p / 47., max( log2( w * 10. ), 0. ) ).b, g2 = textureLod( uRuido, p.yx / 13.3, max( log2( w * 40. ), 0. ) ).b, g3 = texture2D( uRuido, p / 4.1 ).b;
  vec3 alb, n3 = vec3( .5, .5, .9 ); float f0 = .035, humedo = 0., pasa = 0., relieve = 1., mojada = 0., espejo = 0., bajoAgua = 0., pulido = 0., resto = 0.;
  float tx = abs( ax - 34. ); if ( ax > 73. ) tx = abs( mod( ax - 34. + 39., 78. ) - 39. );
  float o = orilla( x );
  if ( z < -46.05 || ( z < -43. && o < -300. ) ) { // beach
    alb = capaLibre( p, 0., 3. ) * vec3( .96, .90, .80 ) * ( .80 + .42 * g1 ); n3 = nr;
    float alto = vP.y - ( ${NIVEL_MAR.toFixed(1)} ), hz = alto + ( g2 - .5 ) * .30; humedo = 1. - smoothstep( .30, .66, hz );
    #ifndef LIGERO
    float pasado = 9.; { // how long ago the last sheet left this spot: fresh sand is dark and shines, then it dulls
      float sm = o - z, kA = max( smoothstep( 14., -2., sm ) * .22 * uOleaje, 1e-4 ), ba = smoothstep( 14., -2., sm ) * .16 + smoothstep( 9., -2., sm ) * lobulos( x ) + ( g3 - .5 ) * .010, kk = ( alto - ba ) / kA, fi = vaiven( x ), as = asin( clamp( kk, -1., 1. ) );
      if ( kk >= 1. ) mojada = .85 * exp( - ( kk - 1. ) * kA / .016 ); else if ( kk <= -1. || sin( fi ) > kk ) { mojada = 1.; espejo = 1.; bajoAgua = 1.; } else { pasado = mod( fi - ( PI - as ), 2. * PI ); mojada = mix( .34, 1., exp( - pasado * .55 ) ); espejo = exp( - pasado * .75 ); }
      float delante = alto - ba - kA * sin( fi ); if ( delante > 0. ) alb *= 1. - .30 * exp( - delante / .0030 ) * smoothstep( -.2, .5, cos( fi ) ); } // shade right under the advancing lip
    #endif
    float alga = smoothstep( .52, .72, g3 ) * tramo( hz, .60, .80, .06 ); alb = mix( alb, vec3( .10, .075, .045 ), alga * .55 );
    #ifdef ULTRA
    { // soft hummocks, raked strips, footprints along the ways people take, tractor tracks, shells on the wet strip and the lace left by the last wave
      float cerca = 1. - smoothstep( 55., 170., lejos ), dz = z - o, xe = x + 22. - 1.9 * sin( z * .085 ) - 1.1 * sin( z * .21 + 1. ), senda = exp( - xe * xe / ( 1.6 + 5. * smoothstep( -56., -84., z ) ) ), orla = tramo( dz, 8.5, 13., 1.6 ) * ( .55 + .45 * smoothstep( .35, .55, g2 ) ), muro = exp( - pow( z + 49. + .7 * sin( x * .2 ), 2. ) / 1.5 ) * .8;
      float pas = max( max( senda, max( orla, muro ) ), .85 * smoothstep( .54, .68, g1 * .62 + g2 * .34 ) ) * ( 1. - .7 * humedo ) * smoothstep( -46.2, -47.6, z );
      vec2 pm = p / 7.3 + .2; float m0 = textureLod( uRuido, pm, 2.5 ).b; vec2 gm = vec2( textureLod( uRuido, pm + vec2( .055, 0. ), 2.5 ).b, textureLod( uRuido, pm + vec2( 0., .055 ), 2.5 ).b ) - m0; n3.xy -= gm * .62 * ( 1. - humedo ); alb *= .93 + .14 * m0;
      float zra = z + .25 * sin( x * .06 ) + .10 * sin( x * .17 ), ras = ( 1. - pas ) * tramo( dz, 15.5, 40., 1. ) * smoothstep( .40, .52, textureLod( uRuido, p / 83. + .6, 1. ).b ), fi = 1. - smoothstep( .018, .06, w ); n3.y += ras * .085 * cos( zra * 52. ) * fi; alb *= 1. + ras * ( .030 * sin( zra * 52. ) * fi + .045 * ( smoothstep( .46, .54, abs( fract( zra / 5.2 ) - .5 ) * 2. ) - .5 ) ); vec3 hu = huellas( p ); n3.xy = mix( n3.xy, .5 + ( hu.xy - .5 ) * 2.0, pas ); alb *= mix( 1., clamp( .62 + .76 * hu.z, .5, 1.2 ), pas * cerca );
      for ( int i = 0; i < 2; i ++ ) { float zr = z - o - ( i == 0 ? 17. : 29. ) - 2.4 * sin( x * .041 + float( i ) * 2. ) - 1.1 * sin( x * .013 ), q = abs( abs( zr ) - .92 ) - .21, ba = 1. - smoothstep( - w, w + .02, q ), ch = sin( ( x + abs( abs( zr ) - .92 ) * 1.1 ) * 24. ); ba *= smoothstep( .30, .52, g2 ) * ( 1. - humedo ); alb *= 1. - ba * ( .10 + .16 * ch * ( 1. - smoothstep( .02, .10, w ) ) ); n3.x += ba * .10 * ch * ( 1. - smoothstep( .02, .10, w ) ); }
      { // boards laid from the steps towards the water, half buried
        float ent = ( 1. - smoothstep( .86 - w, .86 + w, abs( x + 22. ) ) ) * tramo( z, -60.4, -46., w ); if ( ent > .001 ) { float ta = z / .145, hb = azar21( vec2( floor( ta ), 8. ) ), ar = smoothstep( .50, .66, g3 * .55 + g2 * .5 + .22 * smoothstep( -56., -60.4, z ) + .12 * smoothstep( .5, .86, abs( x + 22. ) ) ); vec3 ma = capa( vec2( x, z + hb * 1.7 ), 7., 1.5 ) * ( .70 + .42 * hb ) * vec3( 1.05, .98, .90 ); ma *= 1. - .72 * linea( abs( fract( ta ) - .5 ), .5, .055, w / .145 ) * ( 1. - smoothstep( .03, .09, w ) ); float k = ent * ( 1. - ar * .92 ); alb = mix( alb, ma, k ); n3 = mix( n3, nr, k ); pas *= 1. - k; }
        alb *= 1. - .32 * linea( abs( x + 22. ), .90, .035, w ) * tramo( z, -60.4, -46., w ); }
      vec3 moj = capaLibre( p, 12., 2.3 ) * vec3( 1.75, 1.62, 1.46 ); float kh = smoothstep( .95, .45, hz ); alb = mix( alb, moj, kh * .85 ); n3 = mix( n3, nr, kh * .6 );
      vec2 pe = p / 4.6 + vec2( .13 * sin( x * .05 ), 0. ); float en = sqrt( textureGrad( uSueloC, vec3( pe, 15. ), gx / 4.6, gy / 4.6 ).g ); float que = exp( - pasado * 1.5 ) * ( 1. - bajoAgua ); resto = smoothstep( 1.22 - .33 * que, 1.32 - .33 * que, en * .72 + g3 * .50 ) * smoothstep( .02, .22, que ) * ( .30 + .5 * g3 );
    }
    #endif
    float verde = smoothstep( -56., -46., z + ( g1 - .5 ) * 14. ) * smoothstep( .50, .62, g2 ); alb = mix( alb, capaLibre( p, 4., 1.5 ) * vec3( 1.25, 1.2, .95 ), verde * .35 );
    if ( o < -300. ) { float u = smoothstep( o + 60., o + 160., z ); alb = mix( alb, vec3( .20, .19, .13 ) * ( .7 + .6 * g1 ), u ); }
  } else if ( z < -43. ) {
    alb = capa( p, 2., 2.4 ); n3 = nr; alb *= .92 + .2 * g1; float ar = smoothstep( -44.6, -46., z + ( g2 - .5 ) * 2.4 ); alb = mix( alb, capaLibre( p, 0., 3. ) * .9, ar * .85 );
  } else if ( z < -32. ) { // bluff: kurkar, dry soil and watered lawn
    float k = smoothstep( .43, .57, g1 * .75 + g2 * .30 - .02 + .10 * sin( x * .05 + 1. ) );
    vec3 cesp = capaLibre( p, 3., 1.4 ) * mix( vec3( .95, .98, .8 ), vec3( 1.25, 1.05, .62 ), g2 ), nc = nr, roc = capaLibre( p * vec2( 1., 1.3 ), 5., 4. ) * .80, nro = nr; roc = mix( roc, capaLibre( p, 4., 1.5 ) * vec3( 1.75, 1.6, 1.35 ), .35 + .5 * smoothstep( .38, .60, g3 * .6 + g2 * .4 ) );
    alb = mix( cesp, roc * ( .7 + .5 * g3 ), k ); n3 = mix( nc, nro, k ); pasa = .25 * ( 1. - k ); relieve = 1.5;
  } else if ( z < -31. ) { alb = capa( p, 11., 3. ) * .95; n3 = nr; }
  else if ( z < -21.8 ) { // promenade
  #ifdef ULTRA
    // bays of 5.5 m: the bond turns in every other bay, granite strips between them, large slabs at the wall, setts under the palms
    float bx = x / 5.5, ib = floor( bx ), fx = ( fract( bx ) - .5 ) * 5.5, jb = step( z, -26.4 ), hb = azar21( vec2( ib, jb + 5. ) ), fina = 1. - smoothstep( .05, .22, w ), muro = smoothstep( -29.0, -31.0, z ), jun = 0.; bool orla = z < -30.16, alcorque = z > -24.4; float gira = mod( ib + jb, 2. );
    float grano = .10 + .07 * step( .5, mod( ib, 2. ) ), ba = max( max( linea( z, -26.4, .15, w ), linea( z, -30.16, .07, w ) ), max( linea( z, -24.4, .07, w ), linea( abs( fx ), 2.75, grano, w ) * step( -30.2, z ) ) );
    if ( orla ) { alb = capa( p + vec2( 0., .31 ), 6., 4.95 ) * vec3( 1.36, 1.22, 1.00 ); n3 = nr; vec2 l = floor( ( p + vec2( 0., .31 ) ) / .61875 ); alb *= 1. + ( azar21( l + 11. ) - .5 ) * .22 * fina; jun = 1. - smoothstep( .16, .27, dot( alb, vec3( .333 ) ) ); }
    else if ( alcorque ) { alb = capa( p, 6., 1.2 ) * vec3( .98, .90, .80 ); n3 = nr; alb *= 1. + ( azar21( floor( p / .15 ) + 2. ) - .5 ) * .30 * ( 1. - smoothstep( .02, .09, w ) ); }
    else {
      vec2 q = p + vec2( 7.3, 3.1 ) * hb, e = gira > .5 ? q.yx : q; // the two bonds share one picture, shifted in every bay
      if ( gira > .5 ) { vec2 sx = gx, sy = gy; gx = gx.yx; gy = gy.yx; alb = capa( e, 2., 1.9 ); n3 = vec3( nr.yx, nr.z ); gx = sx; gy = sy; } else { alb = capa( e, 2., 1.9 ); n3 = nr; }
      vec2 c = fract( e / 1.9 ) * vec2( 6., 12. ); float fi = floor( c.y ), co = floor( c.x + .5 * mod( fi, 2. ) ); vec2 id = vec2( mod( co, 6. ), fi ) + floor( e / 1.9 ) * vec2( 6., 12. ) + ib * 17. + jb * 5.; float h1 = azar21( id ), h2 = azar21( id + 41. );
      jun = 1. - smoothstep( .16, .30, dot( alb, vec3( .333 ) ) );
      vec3 tono = mix( vec3( 1. ), vec3( 1.10, .93, .76 ), step( .62, h2 ) ); tono = mix( tono, vec3( .74, .75, .77 ), step( .88, h2 ) ); tono = mix( tono, vec3( 1.28, 1.24, 1.16 ), step( .985, h2 ) );
      alb *= mix( vec3( .985, .965, .93 ), mix( tono * ( .86 + .28 * h1 ), vec3( 1. ), jun ), fina ); n3.xy += ( vec2( h1, azar21( id + 9. ) ) - .5 ) * .085 * fina * ( 1. - jun ); // bricks settle each on its own
    }
    alb *= mix( vec3( .95, .97, 1.02 ), vec3( 1.05, 1.01, .93 ), hb );
    vec3 gran = capa( p, 6., .8 ) * vec3( .40, .385, .37 ) * ( .85 + .30 * g3 ); alb = mix( alb, gran, ba ); n3 = mix( n3, vec3( .5, .5, 1. ), ba * .7 );
    alb *= 1. - .62 * linea( abs( fx ), 2.75, .006, w ) * step( mod( ib, 2. ), .5 ) * ( 1. - smoothstep( .004, .05, w ) ); // expansion joint every second strip
    // feet polish the middle, dirt and sand gather against the wall, weeds take the joints there
    float pisa = exp( - pow( ( z + 27.7 + ( g1 - .5 ) * 1.6 ) / 1.15, 2. ) ); alb *= 1. + .10 * pisa; pulido = pisa * .6 * ( 1. - jun );
    alb *= .86 + .28 * g1; alb = suciaAcera( alb, p, g1, g2, g3, w );
    float junta = jun * fina; alb = mix( alb, vec3( .50, .41, .29 ), junta * smoothstep( .36, .60, g2 * .5 + g3 * .5 + muro * .18 ) * .75 ); alb = mix( alb, vec3( .085, .125, .045 ), junta * smoothstep( .52, .62, g3 * .6 + g1 * .35 + muro * .16 ) * .9 );
    float are = smoothstep( -27.5, -31., z + ( g2 - .5 ) * 5. ) * smoothstep( .40, .62, g3 * .6 + g2 * .45 ); alb = mix( alb, vec3( .50, .41, .29 ), are * .55 ); n3 = mix( n3, vec3( .5, .5, 1. ), are * .5 ); alb *= 1. - .34 * exp( - ( z + 31.09 ) / .10 ); // foot of the wall
    if ( alcorque ) { // tree pits under the palms, slotted drain along the cycle lane
      float xk = ( floor( x / 11. ) + .5 ) * 11.; vec2 q = abs( vec2( x - xk, z + 23.3 ) ); float m = max( q.x, q.y ), hay = step( .5, step( xk, -14. ) + step( 10., xk ) ) * step( abs( xk ), 335. ); vec3 sa = capa( p, 4., 1.1 ); float de = 1. - smoothstep( .74 - w, .74 + w, m ), ma = de - ( 1. - smoothstep( .66 - w, .66 + w, m ) );
      alb = mix( alb, sa * vec3( .78, .72, .66 ) * ( .7 + .5 * g3 ), de * hay ); n3 = mix( n3, nr, de * hay ); alb = mix( alb, vec3( .40, .38, .34 ), ma * hay ); alb *= 1. - hay * .38 * exp( - max( .66 - m, 0. ) / .05 ) * de * ( 1. - ma );
      float ca = linea( z, -22.02, .075, w ), ra = step( .5, fract( x / .05 ) ) * step( abs( z + 22.02 ), .055 ); alb = mix( alb, vec3( .17, .175, .18 ) * mix( 1. - .8 * ra, .6, smoothstep( .006, .03, w ) ), ca ); pulido = max( pulido, ca ); }
  #else
    alb = capa( p, 2., 2.4 ); n3 = nr; float fr = mod( x, 11. ) - 5.5, b = max( linea( z, -26.4, .16, w ), linea( abs( fr ), 5.5, .20, w ) ); alb = mix( alb, capa( p, 6., 1.6 ) * vec3( .50, .46, .42 ), b * .8 ); alb *= .86 + .28 * g1; alb = suciaAcera( alb, p, g1, g2, g3, w ); float are = smoothstep( -27.5, -31., z + ( g2 - .5 ) * 5. ) * smoothstep( .40, .62, g3 * .6 + g2 * .45 ); alb = mix( alb, vec3( .46, .38, .27 ), are * .45 );
  #endif
  } else if ( z < -19.6 ) { // cycle lane
    alb = capa( p, 1., 4. ) * vec3( 3.1, 1.35, 1.02 ) * 1.35; n3 = nr; float cl = linea( z, -20.7, .05, w ) * step( mod( x, 3. ), 1.4 ); cl = max( cl, max( linea( z, -19.72, .04, w ), linea( z, -21.68, .04, w ) ) ); alb = mix( alb, vec3( .70 ), cl * .85 );
  } else if ( z < -19.4 ) { alb = capa( p, 6., 1.6 ); n3 = nr; }
  else {
    float zt = z > 107. ? mod( z - 107., 66. ) : 0.; bool oeste = z < -10.3 && z > -19.4, este = z > 12. && z < 20., otra = ( z > 99. && z < 107. ) || zt > 58., cruz = tx < 4. && z > -10.3 && ! este && ! otra, calle = oeste || este || otra || cruz;
    bool parque = ax < 27.5 && z > 22.4 && z < 70., finca = z > -7.8 && z < 9.4 && ax < 28.;
    if ( calle ) {
      alb = capaLibre( p, 1., 2.1 ) * ( .85 + .55 * g1 ); n3 = nr; relieve = .55; float uso = 0., pint = 0.;
      // sealed cracks, oil under the parked cars, dust and dry leaves against the kerbs
      float gr = textureLod( uRuido, p / 23. + .37, max( log2( w * 20. ), 0. ) ).b, fina = 1. - smoothstep( .02, .10, w ); alb *= 1. - .55 * ( 1. - smoothstep( .004, .010 + w * .04, abs( gr - .5 ) ) ) * smoothstep( .45, .55, g1 ) * fina;
      #ifdef ULTRA
      { // saw-cut patches, a long service trench and one coat of newer asphalt: every joint with its line of tar
        vec2 cel = floor( p / vec2( 12.5, 4.8 ) ), h2 = vec2( azar21( cel + 3. ), azar21( cel + 17. ) ), tam = vec2( .9 + 2.7 * h2.x, .55 + .95 * h2.y ), dq = abs( p - ( cel + .5 ) * vec2( 12.5, 4.8 ) - ( h2.yx - .5 ) * vec2( 5., 1.7 ) ) - tam; float dp = max( dq.x, dq.y ), si = step( .52, azar21( cel + 29. ) ); float zj = oeste ? z + 13.6 : este ? z - 18.35 : cruz ? x - sign( x ) * 35.4 : 9., lar = cruz ? z : x; float dz = abs( zj ) - .34, sj = step( .38, azar21( vec2( floor( lar / 43. ), 5. + floor( z / 60. ) ) ) );
        float den = max( si * ( 1. - smoothstep( - w, w, dp ) ), sj * ( 1. - smoothstep( - w, w, dz ) ) ), jun = max( si * linea( dp, 0., .035, w ), sj * linea( dz, 0., .032, w ) ); vec3 nue = capa( p.yx * 1.17 + 5., 1., 2.1 ) * ( .52 + .25 * h2.x ); alb = mix( alb, nue, den ); alb *= 1. - .62 * jun * ( .5 + .6 * g3 );
        float ju = linea( abs( mod( lar + 3., 31. ) - 15.5 ), 15.5, .02, w ); alb *= 1. - .35 * ju; // day joints across the lane
      }
      #endif
      float za = oeste ? -11.42 : 13.15, bx = mod( x + 2.9, 5.8 ) - 2.9, bi = floor( ( x + 2.9 ) / 5.8 ); if ( oeste || este ) { vec2 ob = vec2( bx - ( azar21( vec2( bi, 3. ) ) < .5 ? -1.2 : 1.2 ), ( z - za ) * 1.2 ); alb *= 1. - .62 * smoothstep( .62, .08, length( ob ) + ( g3 - .5 ) * 1.1 ) * step( .35, azar21( vec2( bi, 9. ) ) ) * step( 8., tx ); }
      float bo = oeste ? min( - 10.3 - z, z + 19.4 ) : este ? min( z - 12., 20. - z ) : cruz ? 4. - tx : 9.; float polvo = smoothstep( .55, .02, bo + ( g3 - .5 ) * .5 ); alb = mix( alb, vec3( .27, .235, .185 ) * ( .6 + .8 * g3 ), polvo * .55 );
      if ( oeste ) {
        uso = exp( -pow( ( abs( z + 16. ) - 1.7 ) / .8, 2. ) ); pint = linea( z, -16., .06, w ) * step( mod( x, 9. ), 3.6 );
        pint = max( pint, linea( z, -12.55, .05, w ) * step( 8., tx ) ); pint = max( pint, step( -12.55, z ) * linea( mod( x + 2.9, 5.8 ) - 2.9, 0., .05, w ) * step( 8., tx ) );
      } else if ( este ) {
        pint = linea( z, 14.2, .05, w ) * step( 8., tx ); pint = max( pint, step( z, 14.2 ) * linea( mod( x + 2.9, 5.8 ) - 2.9, 0., .05, w ) * step( 8., tx ) ); uso = exp( -pow( ( abs( z - 17. ) - .8 ) / .5, 2. ) );
      } else if ( cruz ) { pint = linea( tx, 0., .06, w ) * step( mod( z, 9. ), 3.6 ); uso = exp( -pow( ( tx - 1.9 ) / .6, 2. ) ); }
      // zebra crossings next to the corners
      float cz = 0.; if ( oeste || este ) cz = tramo( tx, 5.4, 8.2, w ) * tramo( z, oeste ? -19.2 : 12.2, oeste ? -12.8 : 19.8, w ) * step( mod( z, 1. ), .5 );
      if ( cruz ) cz = ( tramo( z, 7.6, 10.4, w ) + tramo( z, 21.6, 24.4, w ) + tramo( z, -9.8, -7., w ) ) * step( mod( x, 1. ), .5 );
      pint = max( pint, cz ); alb *= 1. + .28 * uso * ( .6 + .8 * g3 );
      #ifdef ULTRA
      float parche = 0.;
      #else
      float parche = step( .665, textureLod( uRuido, ( floor( p / vec2( 3.1, 2.2 ) ) + .5 ) / 37., 0. ).b ); 
      #endif
      alb *= 1. - .30 * parche; alb *= 1. - smoothstep( .60, .75, g2 ) * .25;
      float gasta = smoothstep( .30, .62, texture2D( uRuido, p / 1.7 ).b * .6 + g2 * .45 ); alb = mix( alb, vec3( .66, .65, .61 ), pint * ( .45 + .5 * gasta ) );
      vec2 tp = vec2( mod( x, 39. ) - 19.5, z - ( oeste ? -14.3 : 18.2 ) ); float rt = length( tp ); alb = mix( alb, vec3( .075 ) * ( 1. + .6 * step( .5, fract( tp.x * 9. ) ) * step( .5, fract( tp.y * 9. ) ) ), 1. - smoothstep( .30 - w, .30 + w, rt ) );
      #ifdef ULTRA
      { float m = .86, k = 1. - smoothstep( .385 - w, .385 + w, rt ); alb = mix( alb, pieza( tp / m * vec2( 1., -1. ) + .5, vec2( 0., .5 ), m ) * .62, k ); // cast-iron cover
        vec2 tr = vec2( mod( x + 7., 26. ) - 13., z - ( oeste ? -10.66 : este ? 12.34 : 999. ) ); vec2 ar = abs( tr ) - vec2( .40, .25 ); float kr = 1. - smoothstep( - w, w, max( ar.x, ar.y ) ); alb = mix( alb, pieza( vec2( tr.x / .80, tr.y / .50 ) * .80 + .5, vec2( .5, .5 ), .7 ) * .8, kr ); } // gully against the kerb
      #endif
    } else if ( parque ) {
      float ca = 46. + 7. * sin( x * .085 ), d1 = abs( z - ca ) - 1.5, d2 = abs( x - 5. - 9. * sin( z * .07 ) ) - 1.3, d3 = length( p - vec2( -14., 34. ) ) - 6.5, d4 = length( p - vec2( 15., 58. ) ) - 4., cam = min( min( d1, d2 ), d4 );
      vec3 cesp = capaLibre( p, 3., 1.4 ) * mix( vec3( .92, 1., .82 ), vec3( 1.22, 1.08, .7 ), smoothstep( .35, .7, g1 ) ), nc = nr; float borde = smoothstep( .0, .7, min( cam, d3 ) + ( g3 - .5 ) * .5 ); alb = mix( cesp * vec3( 1.2, 1., .75 ), cesp, borde ); n3 = nc; pasa = .25;
      float k = 1. - smoothstep( -w, w, cam ); if ( k > .001 ) { vec3 q = capa( p, 2., 2.4 ) * vec3( 1., .93, .84 ); alb = mix( alb, q, k ); n3 = mix( n3, nr, k ); pasa *= 1. - k; }
      k = 1. - smoothstep( -w, w, d3 ); if ( k > .001 ) { vec3 q = capaLibre( p, 0., 3. ) * vec3( .95, .82, .62 ); alb = mix( alb, q, k ); n3 = mix( n3, nr, k ); }
      alb = mix( alb, vec3( .40, .38, .35 ), min( linea( cam, .06, .06, w ) + linea( d3, .10, .10, w ), 1. ) );
    } else if ( finca ) { // gardens next door
      float d = min( min( z + 7.8, 9.4 - z ), min( 28. - ax, ax - 9.6 ) ), k = smoothstep( -.1, .1, sin( x * .7 + sin( z * .5 ) ) * .4 + d - 2.4 ); vec3 a = capaLibre( p, 3., 1.4 ) * vec3( .95, 1., .8 ), na = nr, b = capa( p, 6., 1.6 ) * vec3( 1., .95, .86 ); alb = mix( a, b, k ); n3 = mix( na, nr, k ); pasa = .2 * ( 1. - k );
    } else {
      float patio = z < 22.5 || z < 99. && z > 94. || z > 107. && z < 111. || zt > 54. || tx < 6.5 ? 0. : smoothstep( .46, .50, textureLod( uRuido, p / 120., 0. ).b );
      alb = capa( p, 6., 1.6 ); n3 = nr; alb *= vec3( 1.02, .98, .92 ) * ( .74 + .40 * g1 ); alb = suciaAcera( alb, p, g1, g2, g3, w ); float bd = min( abs( z - 12. ), min( abs( z - 20. ), abs( z + 10.3 ) ) ); alb *= 1. - .24 * smoothstep( .9, .0, bd + ( g3 - .5 ) * .7 );
      #ifdef ULTRA
      { float dc = z > 0. ? min( abs( z - 11.62 ), abs( z - 20.38 ) ) : abs( z + 9.92 ), ta = tramo( tx, 5.2, 8.4, w ) * ( 1. - smoothstep( .30 - w, .30 + w, dc ) ); vec2 bo2 = fract( vec2( x, z ) / .065 ) - .5; float pu = ( 1. - smoothstep( .22, .34, length( bo2 ) ) ) * ( 1. - smoothstep( .008, .03, w ) ); alb = mix( alb, vec3( .56, .43, .13 ) * ( .72 + .30 * pu ) * ( .7 + .5 * g3 ), ta * .92 ); // tactile strip before each crossing
        vec2 tr = vec2( mod( x + 4., 17. ) - 8.5, z - ( z > 16. ? 21.25 : z > 0. ? 10.45 : -8.9 ) ); float q = max( abs( tr.x ), abs( tr.y ) ), k = ( 1. - smoothstep( .31 - w, .31 + w, q ) ) * step( .4, azar21( vec2( floor( ( x + 4. ) / 17. ), 2. ) ) ); alb = mix( alb, capa( p, 11., 2. ) * .62, k ); alb *= 1. - .6 * k * linea( q, .29, .012, w ); }
      #endif
      if ( patio > .001 ) alb = mix( alb, mix( capaLibre( p, 4., 1.5 ) * 1.2, capaLibre( p, 3., 1.4 ) * vec3( 1., .95, .72 ), smoothstep( .44, .56, g1 * .6 + g2 * .4 ) ), patio );
    }
  }
  float rug = n3.b; rug = mix( rug, .56, pulido ); vec3 t = vec3( n3.r - .5, 0., n3.g - .5 ) * 2. * relieve * ( 1. - smoothstep( 30., 160., lejos ) ); N = normalize( N + t - N * dot( t, N ) * .5 );
  if ( humedo > 0. ) { alb *= mix( vec3( 1. ), vec3( .70, .66, .62 ), humedo ) * mix( vec3( 1. ), vec3( .50, .46, .43 ), mojada ); alb = mix( alb, vec3( .78, .79, .78 ), resto ); rug = mix( mix( rug, .34, humedo * humedo ), .07, max( espejo, mojada * mojada * .55 ) ); N = normalize( mix( N, normalize( vN ), max( humedo * .70, max( espejo, mojada * .9 ) ) * .97 ) ); }
  float casa = smoothstep( .0, 2.2, max( ax - 9.6, max( - z - 7.8, z - 9.4 ) ) ), ao = vOc * mix( .62, 1., casa ), s = min( sombraCasa(), sombraLejana( vP, normalize( vN ) ) );
  col = iluminar( alb, N, V, vP, rug, f0, ao, pasa, s ) + luzCasa( alb, N );`,
  });
}

export function crearTerreno(T, U, calidad) {
  const fino = { ultra: 0.6, alta: 1, media: 1.6, baja: 3 }[calidad], X = new Set(), Z = new Set(), e = 0.012, ad = (S, ...v) => v.forEach((x) => S.add(+x.toFixed(3)));
  for (let x = 0; x < 150; x += x < 60 ? 2.2 * fino : 6 * fino) ad(X, x, -x);
  for (const x of [165, 200, 250, 320, 400, 520, 700, 900, 1150, 1400, 1650, 1900, 2150, 2400, 2650, 2900, 3300, 4200, 6000]) ad(X, x, -x);
  ad(X, 9.5, -9.5); ad(Z, 65.81, 66.7, 67.5, 68.31, 69); ad(X, -8.5, -4, -2, 2.2); ad(Z, -7.7, 9.3); // edge of the plot: the house brings its own ground, so the mesh has a hole there
  for (const e1 of calidad === 'baja' ? [-22] : ESCALERAS) ad(X, e1 - 1.76, e1 - 1.63, e1 + 1.63, e1 + 1.76);
  for (const x of [30, 38]) ad(X, x - e, x + e, -x - e, -x + e);
  ad(Z, -43, -31, -32, -21.8, -19.6, 22.4, 70, 74, 85, 92, 115, 130, 165, 220, 300, 420, 600, 850, 1200, 1700, 2400, 3500, 6000);
  for (const z of [-10.3, -19.4, 12, 20, 99, 107]) ad(Z, z - e, z + e);
  for (let z = -42.5; z < -32; z += 1.05 * fino) ad(Z, z);
  for (let z = 24; z < 70; z += 2.6 * fino) ad(Z, z);
  for (let z = -5; z < 9; z += 4) ad(Z, z);
  const xs = [...X].sort((a, b) => a - b), zs = [...Z].sort((a, b) => a - b), NP = Math.round(30 / fino), filas = [];
  for (let j = NP; j >= 0; j--) filas.push((x) => mezcla(-46, orilla(x) - 26, (j / NP) ** 0.92)); // beach rows follow the curved waterline
  for (const z of zs) filas.push(() => z);
  const nx = xs.length, nz = filas.length, pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), oc = new Float32Array(nx * nz), idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = xs[i], z = filas[j](x), d = 0.35; pos.set([x, altura(x, z), z], k * 3);
    let gx = altura(x + d, z) - altura(x - d, z), gz = altura(x, z + d) - altura(x, z - d); if (z > -31.9 && !(z > 24 && z < 69)) { gx = 0; gz = z > 80 ? 0.016 * 2 * d : 0; }
    const l = Math.hypot(gx, 2 * d, gz); nor.set([-gx / l, (2 * d) / l, -gz / l], k * 3); oc[k] = (z < -31 && z > -32.4) || (z < -42 && z > -44) ? 0.8 : enCalle(x, z) ? 0.97 : 1;
    if (i < nx - 1 && j < nz - 1) { const mx = (x + xs[i + 1]) / 2, mz = (z + filas[j + 1](x)) / 2; if (Math.abs(mx) < 9.5 && mz > -7.7 && mz < 9.3) continue; }
    if (i < nx - 1 && j < nz - 1) idx.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('aOc', new T.BufferAttribute(oc, 1)); g.setIndex(new T.BufferAttribute(new Uint32Array(idx), 1));
  const malla = new T.Mesh(g, materialSuelo(T, U, calidad)); malla.name = 'suelo'; malla.receiveShadow = true; malla.frustumCulled = false; malla.renderOrder = -20; return malla;
}

/** kerbs, steps down to the beach, walls and railings: everything solid that belongs to the ground */
export function obraFija(M, calidad) {
  const gris = lin('#b9b4a8'), claro = lin('#d9d4c7'), hormigon = lin('#a9a69d'), inox = lin('#9aa0a2'), mG = [0.9, 0, 0, 6], mH = [0.88, 0, 0, 10], mI = [0.35, 0, 1, -1], baja = calidad === 'baja', largo = baja ? 190 : 330, paso = baja ? 8 : 2;
  const azul = lin('#3f74a8'), rojo = lin('#b23b34'), blanco = lin('#dcdad2');
  const bordillo = (x0, x1, z, dir, tipo) => { for (let x = x0; x < x1 - 0.01; x += paso) { const b = Math.min(x1, x + paso), t = tipo((x + b) / 2), k = Math.floor((x - x0) / paso) % 2, c = t === 0 || baja ? gris : k ? blanco : t === 1 ? azul : rojo; M.caja((x + b) / 2, SUELO - 0.055, z + dir * 0.07, b - x - 0.012, 0.125, 0.15, c, { m: mG, caras: dir > 0 ? 'YZ' : 'Yz' }); } };
  const cruces = TRANSV.flatMap((c) => [-c, c]), cerca = (x) => Math.min(...cruces.map((c) => Math.abs(x - c))), tipoO = (x) => (cerca(x) < 12 ? 2 : Math.floor(x / 40) % 3 === 0 ? 0 : 1);
  let x0 = -largo;
  for (const c of [...cruces.filter((q) => Math.abs(q) < largo).sort((a, b) => a - b), largo + 4]) { const x1 = c - 4; bordillo(x0, x1, -10.3, -1, tipoO); bordillo(x0, x1, 12, 1, (x) => (Math.abs(x - 6.9) < 2 ? 0 : tipoO(x))); bordillo(x0, x1, 20, -1, (x) => (cerca(x) < 12 ? 2 : 0)); x0 = c + 4; }
  bordillo(-largo, largo, -19.4, 1, () => 0);
  for (const s of [-1, 1]) for (const lado of [-1, 1]) for (const [a, b] of [[-10.3, 12], [20, 99]]) for (let z = a; z < b; z += paso) { const c = Math.min(b, z + paso); M.caja(s * 34 + lado * 3.93, SUELO - 0.055, (z + c) / 2, 0.15, 0.125, c - z - 0.012, gris, { m: mG, caras: lado > 0 ? 'Yx' : 'YX' }); }
  // low wall and railing over the bluff
  const esc = ESCALERAS, tira = lin('#6f6b62');
  for (let a = -largo, i = 0; i <= esc.length; i++) {
    const b = i < esc.length ? esc[i] - 1.8 : largo;
    for (let x = a; x < b - 0.1; x += 12) {
      const c = Math.min(b, x + 12), rica = (calidad === 'ultra' || calidad === 'alta') && Math.abs((x + c) / 2) < (calidad === 'ultra' ? 78 : 54);
      if (rica) { // stone courses under a coping laid in pieces, round handrail on flat posts, a line of light tucked under the coping
        const np = Math.max(1, Math.round((c - x) / 1.2)), lp = (c - x) / np, pie = lin('#e9dfc8'), alba = lin('#d6cfbf'); M.caja((x + c) / 2, SUELO + 0.155, -31.3, c - x - 0.012, 0.43, 0.40, pie, { m: [0.92, 0, 0, 17], caras: 'zZxX' });
        for (let q = 0; q < np; q++) { const k = 0.93 + 0.12 * Math.abs(Math.sin((x + q * 1.2) * 12.9898) * 43.7 % 1); M.caja(x + (q + 0.5) * lp, SUELO + 0.405 + 0.004 * (k - 1), -31.3, lp - 0.011, 0.07, 0.52, alba.map((v) => v * k), { m: [0.80, 0, 0, 10], caras: 'YyzZxX' }); }
        M.caja((x + c) / 2, SUELO + 0.358, -31.085, c - x - 0.05, 0.018, 0.022, [1, 0.78, 0.50], { m: [0.4, 1.5, 0, -1], caras: 'Zy' });
        M.tubo([[x, SUELO + 1.0, -31.3], [(x + c) / 2, SUELO + 1.0, -31.3], [c, SUELO + 1.0, -31.3]], 0.027, 8, inox, { m: mI }); for (const h of [0.60, 0.74, 0.87]) M.caja((x + c) / 2, SUELO + h, -31.3, c - x, 0.010, 0.010, inox, { m: mI, caras: 'YzZ' });
        for (let q = x + 0.75; q < c; q += 1.5) { M.caja(q, SUELO + 0.70, -31.3, 0.014, 0.54, 0.060, inox, { m: mI, caras: 'xXzZ' }); M.caja(q, SUELO + 0.446, -31.3, 0.10, 0.012, 0.13, inox, { m: mI, caras: 'YxXzZ' }); }
        continue;
      }
      M.caja((x + c) / 2, SUELO + 0.19, -31.3, c - x - 0.015, 0.48, 0.42, claro, { m: mH, caras: 'YzZxX' });
      if (!baja) { M.caja((x + c) / 2, SUELO + 1.0, -31.3, c - x, 0.05, 0.06, inox, { m: mI }); M.caja((x + c) / 2, SUELO + 0.74, -31.3, c - x, 0.018, 0.018, inox, { m: mI, caras: 'YzZ' }); for (let q = x + 0.75; q < c; q += 1.5) M.caja(q, SUELO + 0.72, -31.3, 0.045, 0.6, 0.045, inox, { m: mI, caras: 'xXzZ' }); }
    }
    a = esc[i] + 1.8;
  }
  for (const x of esc) {
    if (!baja) M.caja(x, SUELO - 0.295, -31.32, 3.2, 0.6, 0.76, claro, { m: mG, caras: 'YzxX' }); // landing at the top
    const n = baja ? 15 : 30, dz = 11.4 / n, dy = 5.12 / n; if (baja) for (let i = 0; i < n; i++) M.caja(x, SUELO - (i + 1) * dy - 0.5, -31.7 - (i + 0.5) * dz, 3.2, 1, dz + 0.005, claro, { m: mG, caras: 'Yz', ao: 0.95 });
    else for (let i = 0; i < n; i++) { const y = SUELO - (i + 1) * dy, a = -31.7 - i * dz, b = a - dz, l = x - 1.6, d = x + 1.6, c = i % 7 === 3 ? claro.map((v) => v * 0.93) : claro; M.cara([l, y, a], [d, y, a], [d, y, b], [l, y, b], c, { m: mG, ao: [0.5, 0.5, 1, 1] }); M.cara([d, y - dy, b], [l, y - dy, b], [l, y, b], [d, y, b], c, { m: mH, ao: [0.55, 0.55, 0.9, 0.9] }); M.caja(x, y + 0.002, b + 0.030, 3.1, 0.010, 0.034, tira, { m: [0.95, 0, 0, -1], caras: 'YZz' }); } // dark strip on every edge
    for (const s of [-1, 1]) {
      const X = [x + s * 1.6, x + s * 1.78].sort((a, b) => a - b), P = (q, y, z) => [q, y, z];
      M.cara(P(X[0], SUELO + 0.35, -31.5), P(X[1], SUELO + 0.35, -31.5), P(X[1], -5.25, -43.3), P(X[0], -5.25, -43.3), claro, { m: mH });
      M.cara(P(X[1], -1.8, -31.5), P(X[1], -6.6, -43.3), P(X[1], -5.25, -43.3), P(X[1], SUELO + 0.35, -31.5), claro, { m: mH });
      M.cara(P(X[0], -6.6, -43.3), P(X[0], -1.8, -31.5), P(X[0], SUELO + 0.35, -31.5), P(X[0], -5.25, -43.3), claro, { m: mH });
      M.cara(P(X[1], -6.6, -43.3), P(X[0], -6.6, -43.3), P(X[0], -5.25, -43.3), P(X[1], -5.25, -43.3), claro, { m: mH });
      if (!baja) M.tubo([[x + s * 1.69, SUELO + 1.25, -31.5], [x + s * 1.69, -4.35, -43.3]], 0.025, 5, inox, { m: mI });
    }
  }
  for (let x = -largo; x < largo; x += 14) { const cortes = esc.filter((e) => e + 2.4 > x && e - 2.4 < x + 14); let a = x; for (const e of [...cortes, null]) { const b = e === null ? x + 13.98 : Math.min(x + 13.98, e - 2.4); if (b - a > 0.1) M.caja((a + b) / 2, -5.62, -46.05, b - a, 0.55, 0.5, hormigon, { m: mH, caras: 'YzZxX' }); if (e !== null) a = Math.max(a, e + 2.4); } } // seat wall towards the sand, open in front of every stair
}
