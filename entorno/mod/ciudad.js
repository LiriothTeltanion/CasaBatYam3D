// ciudad.js · the neighbourhood: villas next door, seafront blocks and towers, streets behind the park and a far skyline.
// Near buildings have real balconies, pilotis, parapets and roofs; every wall shares one façade shader with recessed windows,
// shutters, air-conditioning units, sky reflections and lamps that go on and off one by one along the evening.
import { azar, lin, Malla, giro, material, SUELO, suave, mezcla } from './comun.js';
import { altura, orilla } from './terreno.js';
import { baranda } from './balcones.js';
import { edificioFino, villasFinas, cables } from './vecinos.js';

const FACHADA = /* glsl */`
uniform sampler2DArray uSueloC; uniform float uEncendidas, uCalor;
float caja( vec2 f, vec4 r, vec2 w ) { vec2 a = smoothstep( r.xy - w, r.xy + w, f ) * ( 1. - smoothstep( r.zw - w, r.zw + w, f ) ); return a.x * a.y; }
/** style: 0 window, 1 balcony door, 2 blind wall with a small window, 3 glass strip, 4 lobby or shop, 5 closed balcony */
vec4 hueco( float e, float hc ) { return e < .5 ? ( hc < .33 ? vec4( .30, .34, .70, .80 ) : hc < .7 ? vec4( .16, .32, .84, .80 ) : vec4( .22, .30, .62, .80 ) ) : e < 1.5 ? vec4( .08, .035, .92, .80 ) : e < 2.5 ? ( hc < .45 ? vec4( .38, .50, .62, .80 ) : vec4( 2., 2., 2., 2. ) ) : e < 3.5 ? vec4( .03, .12, .97, .90 ) : e < 4.5 ? vec4( .05, .03, .95, .82 ) : vec4( .02, .34, .98, .92 ); }
`;

function materialFachada(T, U, { instancias = false, extra, ultra = false }) {
  return material(T, { ...U, ...extra }, {
    nombre: instancias ? 'fachada-lejana' : 'fachada', visto: !instancias, defs: ultra ? { ULTRA: 1 } : {}, sombra: !instancias, luces: !instancias, decl: 'varying vec4 vC; flat varying vec4 vF; varying vec2 vU;', declV: `attribute vec4 aColor; attribute vec4 aMat;${instancias ? ' attribute vec4 aEdif; attribute vec3 aTinte;' : ''}`,
    antes: instancias ? /* glsl */`
  vec3 t = aEdif.xyz; vC = vec4( aTinte, aColor.a ); float cara = normal.x * 1. + normal.z * 2. + 3.; vU = abs( normal.x ) > .5 ? vec2( ( .5 - position.z * normal.x ) * t.z, position.y * t.y ) : vec2( ( .5 + position.x * normal.z ) * t.x, position.y * t.y );
  float largo = abs( normal.x ) > .5 ? t.z : t.x; float va = largo / max( floor( largo / 3.5 + .5 ), 1. ), pl = t.y / max( floor( t.y / 3.1 + .5 ), 1. ); float e = fract( aEdif.w * 7.13 ); vF = vec4( normal.y > .5 ? 9. : e < .25 ? 0. : e < .55 ? 1. : e < .75 ? 5. : mod( cara, 2. ) < 1. ? 3. : 1., va, pl, aEdif.w * 37. + cara ); p *= t;
  // Slightly cut back the top edge of distant towers, in three families.
  if (t.y>42. && aEdif.w>.62) p.y-=step(.01,position.y)*(.5+position.x)*min(t.y*.096,9.);
  ` : 'vC = vec4( aColor.rgb * aColor.rgb, aColor.a ); vF = aMat; vU = uv;',
    declF: FACHADA,
    cuerpo: /* glsl */`
  float e = vF.x, va = vF.y, pl = vF.z, se = vF.w; vec2 fw = fwidth( vU ) + 1e-4; float lejos = length( vP - cameraPosition ), s = min( sombraCasa(), sombraLejana( vP, N ) ), ao = vC.a; vec3 alb = vC.rgb;
  if ( e > 8.5 && e < 19.5 ) { // roof
    float tp = fract( se * .6180339 ), g = texture2D( uRuido, vU / 6.1 + se ).b, g2 = texture2D( uRuido, vU.yx / 1.35 + se ).b, fr = 1. - smoothstep( 40., 130., lejos ), wr = max( fw.x, fw.y );
    alb = tp < .45 ? vec3( .60, .59, .56 ) : tp < .8 ? vec3( .21, .205, .20 ) : vec3( .40, .37, .33 ); vec2 ho = vec2( vU.x, vU.y / 8. + azar21( vec2( floor( vU.x ), se ) ) ); // painted white, bitumen sheets or gravel
    float ju = max( ( 1. - smoothstep( .02, .02 + wr * 1.4, abs( fract( ho.x + .5 ) - .5 ) ) ) * min( 1., .04 / wr ), ( 1. - smoothstep( .003, .003 + wr * .2, abs( fract( ho.y + .5 ) - .5 ) ) ) * min( 1., .05 / wr ) ); alb *= 1. - .30 * ju * step( tp, .8 ) * fr; alb *= .90 + .20 * azar21( floor( ho ) + se );
    alb *= mix( vec3( 1. ), vec3( .50, .44, .36 ), smoothstep( .42, .66, g * .7 + g2 * .34 ) * .75 ); alb = mix( alb, vec3( .17, .165, .16 ), step( .5, tp ) * .0 + smoothstep( .60, .62, textureLod( uRuido, ( floor( vU / vec2( 2.1, 1.4 ) ) + .5 ) / 19. + se, 0. ).b ) * .55 ); alb *= .86 + .28 * g2; col = iluminar( alb, N, V, vP, .95, .03, ao, 0., s );
  } else {
    vec2 c = vU / vec2( va, pl ), id = floor( c ), f = fract( c ), w = clamp( fw / vec2( va, pl ) * .75, .0005, .5 ); float ds = max( fw.x / va, fw.y / pl ), media = smoothstep( .22, .70, ds );
    float hc = azar21( vec2( id.x, se ) + .37 ), h = azar21( id + se * 3.7 ), h2 = azar21( id.yx + se * 5.1 + 9. ), h3 = azar21( id + se + 41. ), hs = fract( se * .6180339 ); vec4 r = e > 19.5 ? ( e < 20.5 ? vec4( 0. ) : vec4( -1., -1., 2., 2. ) ) : hueco( e, hc ); if ( r.x > 1. ) r = vec4( 0. );
    vec3 T1 = normalize( vec3( N.z, 0., - N.x ) ); float sn = max( dot( uSolDir, N ), .04 ), hondo = e > .5 && e < 1.5 ? .12 : .17; vec2 des = clamp( vec2( dot( uSolDir, T1 ), uSolDir.y ) / sn, -6., 6. ) * hondo / vec2( va, pl );
    float m = r.z > 0. ? caja( f, r, w ) : 0., luzH = caja( f + des, r, w + .02 ), pers = e > 2.5 && ( e < 4.5 || e > 19.5 ) ? 0. : h2 < .30 ? 0. : h2 < .52 ? 1. : ( h2 - .52 ) * 1.5; float corte = mix( r.w, r.y, pers );
    // plaster or stone, streaks of weather, shadow lines of the slabs
    float cer = 1. - smoothstep( 22., 70., lejos ); vec3 pared = alb; float sucio = texture2D( uRuido, vec2( vU.x / 5.7 + se, vU.y / 31. ) ).b, sucio2 = texture2D( uRuido, vec2( vU.x / 1.9, vU.y / 14. + se ) ).b; float chorro = smoothstep( .42, .74, sucio * .62 + sucio2 * .46 ); pared *= mix( vec3( 1. ), vec3( .66, .60, .52 ), chorro * .42 ); pared *= 1. - .20 * smoothstep( .80, 1., vC.a ) * smoothstep( .48, .62, sucio2 ) * step( .5, vU.y / pl ); pared *= .92 + .16 * texture2D( uRuido, vU / 17. + se ).b;
    if ( cer > .01 ) { vec3 tx = texture( uSueloC, vec3( vU / 2.5, 10. ) ).rgb / .775; pared *= mix( vec3( 1. ), tx, cer ); }
    if ( hs > .62 ) { vec2 pz = vec2( vU.x + .3 * mod( floor( vU.y / .31 ), 2. ), vU.y ) / vec2( .62, .31 ), fp = fract( pz ), wp = fw / vec2( .62, .31 ); float j = max( 1. - smoothstep( .012, .012 + wp.x * 1.5, fp.x ), 1. - smoothstep( .02, .02 + wp.y * 1.5, fp.y ) ) * ( 1. - smoothstep( .2, .7, max( wp.x, wp.y ) ) ); pared *= ( 1. - .28 * j ) * ( .94 + .12 * azar21( floor( pz ) ) ); }
    float losa = ( 1. - smoothstep( .055 - w.y, .055 + w.y, f.y ) ) * step( .3, hs ); pared *= mix( 1., hs > .62 ? .90 : 1.10, losa * ( 1. - media ) );
    // sill, frame, shutter, glass
    vec2 bw = vec2( .055 / va, .055 / pl ); float marco = m - caja( f, r + vec4( bw, - bw ), w ), mont = 0.; float fino = step( 19.5, e ), nh = e > 2.5 && e < 3.5 ? 2. : e > .5 && e < 1.5 ? 3. : e > 3.5 ? 3. : 2.; vec2 fi = ( f - r.xy ) / max( r.zw - r.xy, vec2( .01 ) ); mont = ( 1. - smoothstep( bw.x * .5, bw.x * .5 + w.x, abs( fract( fi.x * nh + .5 ) - .5 ) * ( r.z - r.x ) / nh ) ) * m; marco = clamp( max( marco, mont ), 0., 1. ) * ( 1. - fino ); if ( e > 20.5 ) fi = f;
    float cajon = m * smoothstep( corte - w.y, corte + w.y, f.y ) * step( .001, pers ); vec3 cPers = h3 < .55 ? vec3( .70, .69, .65 ) : h3 < .8 ? vec3( .52, .46, .38 ) : vec3( .36, .37, .38 ); float lam = fract( vU.y / .055 ); cPers *= 1. - .30 * smoothstep( .6, .95, lam ) * ( 1. - smoothstep( .02, .06, fw.y ) );
    float alf = r.z > 0. ? caja( f, vec4( r.x - .03, r.y - .035, r.z + .03, r.y ), w ) : 0.; pared = mix( pared, alb * 1.08, alf ); float bajo = r.z > 0. && e < 2.5 ? caja( f, vec4( r.x, r.y - .26, r.z, r.y - .035 ), vec2( .04, .02 ) ) * smoothstep( r.y - .26, r.y - .035, f.y ) : 0.; pared *= 1. - .30 * bajo * ( .35 + 1.1 * texture2D( uRuido, vec2( vU.x / .33, vU.y / 7. + se ) ).b );
    // air-conditioning unit under or beside the window
    vec4 ra = vec4( .74, .06, .74 + .82 / va, .06 + .58 / pl ); float hayA = e < .5 || ( e > 1.5 && e < 2.5 ) ? step( .66, h3 ) : 0., ac = caja( f, ra, w ) * hayA, acS = caja( f + des * 1.9, ra, w + .015 ) * hayA * ( 1. - ac ); vec3 cA = vec3( .62, .62, .59 ); if ( ac > .01 ) { vec2 q = ( ( f - ra.xy ) / ( ra.zw - ra.xy ) - vec2( .60, .5 ) ) * vec2( 1.41, 1. ); cA *= mix( .42, 1., smoothstep( .36, .40, length( q ) ) ); vec2 bq = ( f - ra.xy ) / ( ra.zw - ra.xy ); cA *= mix( .55, 1., smoothstep( .0, .05, min( min( bq.x, 1. - bq.x ), min( bq.y, 1. - bq.y ) ) ) ); }
    float opaco = 1. - m + cajon + marco * ( 1. - cajon ); opaco = clamp( opaco, 0., 1. ); vec3 ao3 = vec3( 1. ); alb = mix( pared, vec3( .70, .70, .68 ), marco ); alb = mix( alb, cPers, cajon ); alb = mix( alb, cA, ac );
    float sv = s * mix( 1., luzH, m ) * ( 1. - acS * .9 ), aoV = ao * mix( 1., .62 + .30 * smoothstep( 0., .25, r.w - f.y ), m ) * ( e > .5 && e < 1.5 ? .86 : 1. ) * ( 1. - .25 * smoothstep( .80, 1., f.y ) * step( .5, e ) * step( e, 1.5 ) );
    float mg = ( r.z - r.x ) * ( r.w - r.y ) * mix( 1., .58, step( e, 2.5 ) ); if ( e > 19.5 ) mg = e < 20.5 ? 0. : 1.; if ( media > 0. ) { alb = mix( alb, mix( pared, cPers, .16 ), media ); opaco = mix( opaco, 1. - mg, media ); sv = mix( sv, s * ( 1. - .22 * mg ), media ); aoV = mix( aoV, ao * .9, media ); }
    vec3 opa = iluminar( alb, N, V, vP, .88, .03, aoV, 0., sv ) + luzCasa( alb, N );
    // glass: sky and city opposite, dim room behind, curtains
    vec3 nG = normalize( N + T1 * ( h - .5 ) * .035 + vec3( 0., ( h2 - .5 ) * .03, 0. ) ), R = reflect( - V, nG ); float nv = max( dot( nG, V ), .02 ), F = .045 + .955 * pow( 1. - nv, 5. ) + ( e > 2.5 ? .14 : .06 ); vec3 cr = cieloTodo( normalize( vec3( R.x, abs( R.y ) + .015, R.z ) ), 2.5 ); float ciu = ( 1. - smoothstep( .02, .20 + .12 * h, R.y ) ) * smoothstep( -.1, .5, R.z + abs( R.x ) * .6 ); cr = mix( cr, ambiente( vec3( 0., 1., 0. ) ) * vec3( .13, .12, .105 ), ciu * .8 );
    float cort = smoothstep( .30, .36, abs( fi.x - .5 ) + .10 * h ) * step( .35, h3 ); vec3 luzDentro = vec3( 1. ), dentro = ambiente( N ) * mix( vec3( .020, .019, .018 ), vec3( .12, .112, .10 ), cort ) * ( .5 + .5 * smoothstep( 1., .0, fi.y ) ); float sg = sn > .05 ? max( dot( uSolDir, N ), 0. ) * sv : 0.; dentro += uSolCol * sg * mix( .012, .06, cort ); 
    #ifdef ULTRA
    if ( e > 20.5 && lejos < 120. ) { // a room behind the glass: floor, ceiling, walls and a piece of furniture, traced per pixel
      vec3 rd = vec3( dot( - V, T1 ), - V.y, dot( V, N ) ); rd.z = max( rd.z, .03 ); float bajoV = pl < 1.9 ? pl * .75 : .05, hab = 3.2 + 1.8 * h3; vec3 lo = vec3( - .5 - h, - bajoV, 0. ), hi = vec3( va + .5 + h2, max( pl + .25, 2.55 - bajoV ), hab ), p0 = vec3( f * vec2( va, pl ), 0. ); vec3 inv = 1. / ( rd + vec3( 1e-4 ) ), tt = max( ( lo - p0 ) * inv, ( hi - p0 ) * inv ); float tm = min( tt.x, min( tt.y, tt.z ) ); vec3 q = p0 + rd * tm; vec3 cp = h < .5 ? vec3( .62, .58, .50 ) : h < .8 ? vec3( .55, .58, .57 ) : vec3( .66, .60, .56 );
      vec3 hb = tm == tt.y ? ( rd.y > 0. ? vec3( .7 ) : vec3( .30, .21, .13 ) * ( .85 + .3 * step( .5, fract( q.x * 3. ) ) ) ) : cp; if ( tm == tt.z ) { vec2 cu = abs( q.xy - vec2( va * ( .25 + .5 * h3 ), 1.45 - bajoV ) ); hb = mix( hb, vec3( .16, .20, .24 ) + .25 * vec3( h, h2, h3 ), step( cu.x, .45 ) * step( cu.y, .32 ) ); hb = mix( hb, vec3( .20, .15, .11 ), step( q.y, .75 - bajoV ) * step( abs( q.x - va * .5 ), 1.1 ) ); }
      float ld = exp( - q.z * .42 ) * .20 + .025; dentro = mix( ambiente( N ) * hb * ld, dentro, cort * .92 ); float sol = sg * exp( - q.z * 1.2 ) * step( rd.y, 0. ) * ( tm == tt.y ? 1. : .15 ); dentro += uSolCol * hb * sol * .10 * ( 1. - cort ); luzDentro = mix( hb * 2.1 * ( .55 + .6 * exp( - length( q - vec3( va * .5, hi.y, hab * .5 ) ) * .55 ) ), vec3( 1. ), cort * .9 );
    }
    #endif
    vec3 vid = dentro + cr * F;
    vec3 Hh = normalize( uSolDir + V ); vid += uSolCol * sv * min( ggx( max( dot( nG, Hh ), 0. ), .03 ), 900. ) * .03 * step( 0., dot( uSolDir, N ) );
    col = mix( vid, opa, opaco );
    #ifdef USE_INSTANCING
    // Deep horizontal loggias and a darker service bay on the urban horizon.
    float band=1.-smoothstep(.075,.085+w.y,f.y);
    float bay=step(.65,fract(se*.073))*step(.72,hc);
    col=mix(col,col*vec3(.48,.66,.76),bay*.87);
    col*=1.-.19*smoothstep(.82,.95,f.y)*(1.-media);
    col=mix(col,opa*1.32,band*(1.-media)*.71);
    #endif
    if ( uNoche > .001 ) { // lamps: each window has its own hour
      vec2 g = vec2( 1. ); if ( ds > .6 ) g = vec2( exp2( ceil( log2( ds * 1.6 ) ) ) ); vec2 ig = floor( c / g ); float hg = ds > .6 ? azar21( ig + se * 2.3 ) : h, hq = ds > .6 ? azar21( ig.yx + se ) : h3, on = smoothstep( hg - .004, hg + .004, uEncendidas * ( e > 3.5 && e < 4.5 ? 1.4 : e > 20.5 ? 1.25 : 1. ) ) * step( .01, r.z ); vec3 cl = hq < .62 ? vec3( 1., .52, .20 ) : hq < .86 ? vec3( 1., .70, .40 ) : hq < .94 ? vec3( .55, .70, 1. ) : vec3( 1., .48, .24 ); float fu = ( .35 + 1.5 * fract( hg * 13.7 + hq * 5. ) ) * ( .55 + .45 * smoothstep( 0., 1., fi.y ) ) * mix( 1., .55, cort );
      float ven = mix( m * ( 1. - cajon * .93 ) * ( 1. - marco * .85 ), mg * .72, max( media, step( .6, ds ) ) ); col += cl * luzDentro * on * ven * fu * uNoche * ( .40 + .34 * uCalor ); }
  }`,
  });
}

/** writes one building into the façade mesh F and the solid mesh S */
function edificio(F, S, o, r, det) {
  const { x, z, w, d, n, pl = 3.05, color, tipo, frente = 1 } = o, y = o.y ?? altura(x, z), a = o.giro ?? 0, sem = Math.floor(r() * 900) + (o.piedra ? 0.71 : 0.2), H = n * pl, alto = tipo === 'torre' ? 4.2 : 3.1, base = y + alto, c = lin(color), claro = c.map((v) => Math.min(0.86, v * 1.12)), hor = lin('#b5b0a6'), g = giro(a, x, 0, z);
  F.con(g); S.con(g); const mP = [0.9, 0, 0, 10], mV = [0.08, 0, 0.6, -1], mI = [0.35, 0, 1, -1];
  const muro = (cx, cz, nx, nz, len, y0, y1, est, semilla, vano = 3.4) => { const nc = Math.max(1, Math.round(len / vano)), va = len / nc, tx = nz, tz = -nx; for (let i = 0; i < nc; i++) { const u0 = i * va, u1 = u0 + va, P = (u, yy) => [cx + tx * (u - len / 2), yy, cz + tz * (u - len / 2)], e = typeof est === 'function' ? est(i, nc) : est; F.cara(P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y1), c, { uv: [[u0, 0], [u1, 0], [u1, y1 - y0], [u0, y1 - y0]], m: [e, va, pl, semilla], ao: [0.82, 0.82, 1, 1] }); } return { nc, va }; };
  const balc = (cx, cz, nx, nz, len, i, va, semilla, estilo) => { // a stack of balconies over column i
    const tx = nz, tz = -nx, u = (i + 0.5) * va - len / 2, fondo = estilo === 'cristal' ? 1.9 : 1.35, an = va * (estilo === 'cristal' ? 1.0 : 0.96), gi = Math.atan2(nx, nz), px = cx + tx * u, pz = cz + tz * u, ox = nx * fondo / 2, oz = nz * fondo / 2;
    for (let k = 0; k < n; k++) {
      const yb = base + k * pl; S.caja(px + ox, yb - 0.02, pz + oz, an, 0.2, fondo, claro, { giro: gi, m: mP, caras: det > 1 ? 'xXyYZ' : 'yYZ' });
      if (estilo === 'cerrado') { const v = r() < 0.5; if (v) continue; }
      if(estilo!=='cerrado'&&det)baranda(S,px,pz,nx,nz,yb+.08,fondo,an,1.02);
      const fx = nx * (fondo - 0.05), fz = nz * (fondo - 0.05), cr = estilo === 'cristal', col = cr ? lin('#5d7378') : claro, m = cr ? mV : mP; S.caja(px + fx, yb + 0.58, pz + fz, an, 1.0, cr ? 0.03 : 0.1, col, { giro: gi, m, caras: 'zZYxX' });
      if (det > 1) { for (const l of [-1, 1]) S.caja(px + ox + tx * l * (an / 2 - 0.05), yb + 0.58, pz + oz + tz * l * (an / 2 - 0.05), cr ? 0.03 : 0.1, 1.0, fondo - 0.1, col, { giro: gi, m, caras: 'xXY' }); if (cr) S.caja(px + fx, yb + 1.1, pz + fz, an, 0.05, 0.06, lin('#c9cccb'), { giro: gi, m: mI }); if (!cr && r() < 0.22) S.caja(px + ox + tx * (r() - 0.5) * an * 0.5, yb + 1.25, pz + oz, 0.9, 0.35, 0.02, lin(r.de(['#c9d4dc', '#d8c8b8', '#8fa6b5', '#c7a2a0', '#e6e3da'])), { giro: gi, m: [0.95, 0, 0, -1] }); if (r() < 0.3) S.caja(px + ox * 0.6 + tx * (r() - 0.5) * an * 0.7, yb + 0.35, pz + oz * 0.6, 0.45, 0.6, 0.45, lin(r.de(['#8a5a3c', '#d7d2c6', '#55606a'])), { giro: gi, m: [0.9, 0, 0, -1], caras: 'xXzZY' }); }
    }
    if (estilo === 'cerrado') { const A = (q, f) => [cx + tx * (u + q * an / 2) + nx * f, cz + tz * (u + q * an / 2) + nz * f], [a0, a1] = [A(-1, fondo), A(1, fondo)], [b0, b1] = [A(-1, 0), A(1, 0)], Y0 = base, Y1 = base + H, q = (P, Q, l, s2) => F.cara([P[0], Y0, P[1]], [Q[0], Y0, Q[1]], [Q[0], Y1, Q[1]], [P[0], Y1, P[1]], claro, { uv: [[0, 0], [l, 0], [l, H], [0, H]], m: [5, l, pl, s2] }); q(a0, a1, an, semilla + 3); q(b0, a0, fondo, semilla + 4); q(a1, b1, fondo, semilla + 5); S.caja(px + ox, Y1 + 0.05, pz + oz, an, 0.12, fondo, claro, { giro: gi, m: mP }); }
  };
  // four walls; front and back carry the balconies
  const estB = tipo === 'torre' ? 'cristal' : r() < 0.45 ? 'cerrado' : 'obra', patron = r() < 0.5 ? (i, nc) => i % 3 === 1 || (nc < 4 && i === 0) : (i, nc) => i === 1 || i === nc - 2;
  for (const s of [1, -1]) { const est = (i, nc) => (tipo === 'torre' ? (i === 0 || i === nc - 1 || i % 3 === 1 ? 1 : 3) : patron(i, nc) ? 1 : 0), { nc, va } = muro(0, (s * d) / 2, 0, s, w, base, base + H, est, sem + s); if (det > 0) for (let i = 0; i < nc; i++) if (est(i, nc) === 1) balc(0, (s * d) / 2, 0, s, w, i, va, sem + i * 7 + s, estB); }
  for (const s of [1, -1]) { const est = (i, nc) => (tipo === 'torre' ? (i === 0 || i === nc - 1 ? 1 : 3) : nc > 3 && i === Math.floor(nc / 2) ? 0 : 2), { nc, va } = muro((s * w) / 2, 0, s, 0, d, base, base + H, est, sem + 20 + s); if (tipo === 'torre' && det > 0) for (const i of [0, nc - 1]) balc((s * w) / 2, 0, s, 0, d, i, va, sem + i * 5 + 30 + s, estB); }
  // ground floor: lobby behind pilotis
  const wi = w - (tipo === 'torre' ? 2 : 5), di = d - (tipo === 'torre' ? 2 : 4.5); for (const [cx, cz, nx, nz, l] of [[0, di / 2, 0, 1, wi], [0, -di / 2, 0, -1, wi], [wi / 2, 0, 1, 0, di], [-wi / 2, 0, -1, 0, di]]) { const nc = Math.max(1, Math.round(l / 4)); F.cara([cx - nz * l / 2, y - 0.3, cz + nx * l / 2], [cx + nz * l / 2, y - 0.3, cz - nx * l / 2], [cx + nz * l / 2, base, cz - nx * l / 2], [cx - nz * l / 2, base, cz + nx * l / 2], hor, { uv: [[0, 0], [l, 0], [l, alto], [0, alto]], m: [tipo === 'torre' || r() < 0.4 ? 4 : 2, l / nc, alto + 0.02, sem + 50 + cx], ao: [0.6, 0.6, 0.5, 0.5] }); }
  S.caja(0, base - 0.13, 0, w, 0.26, d, hor, { m: mP, caras: 'yxXzZ' }); const px = Math.max(2, Math.round(w / 6)), pz = Math.max(2, Math.round(d / 6)); for (let i = 0; i <= px; i++) for (const k of [0, pz]) S.caja(-w / 2 + 0.3 + ((w - 0.6) * i) / px, (y + base) / 2 - 0.2, -d / 2 + 0.3 + ((d - 0.6) * k) / pz, 0.42, alto, 0.42, hor, { m: mP, caras: 'xXzZ', ao: 0.8 });
  // roof: parapet, stair house, solar heaters, tanks, antennas
  const T0 = base + H; F.cara([-w / 2, T0, d / 2], [w / 2, T0, d / 2], [w / 2, T0, -d / 2], [-w / 2, T0, -d / 2], hor, { m: [9, 1, 1, sem], ao: [0.85, 0.85, 0.85, 0.85] }); for (const [cx, cz, lw, ld] of [[0, d / 2 - 0.1, w, 0.2], [0, -d / 2 + 0.1, w, 0.2], [w / 2 - 0.1, 0, 0.2, d - 0.4], [-w / 2 + 0.1, 0, 0.2, d - 0.4]]) S.caja(cx, T0 + 0.5, cz, lw, 1.1, ld, claro, { m: mP, caras: 'xXzZY' });
  const sx = (r() - 0.5) * w * 0.4; S.caja(sx, T0 + 1.5, 0, 4.2, 3, 3.6, claro, { m: mP, caras: 'xXzZY' }); S.caja(sx + 0.8, T0 + 3.5, 0, 2.2, 1.2, 2.2, hor, { m: mP, caras: 'xXzZY' });
  if (det > 0) { const nh = Math.min(tipo === 'torre' ? 4 : 14, Math.floor(w / 2.2)), gl = -a; for (let i = 0; i < nh; i++) { const hx = -w / 2 + 1.5 + (i * (w - 3)) / Math.max(1, nh - 1), hz = (i % 2 ? 1 : -1) * d * 0.28; if (Math.abs(hx - sx) < 3 && Math.abs(hz) < 3) continue; const ca = Math.cos(gl), sa = Math.sin(gl), P = (u, v, h) => [hx + u * sa + v * ca, T0 + h, hz + u * ca - v * sa]; S.cara(P(-0.5, -0.95, 0.35), P(0.5, -0.95, 0.35), P(0.5, 0.75, 1.25), P(-0.5, 0.75, 1.25), lin('#101a26'), { m: [0.08, 0, 0.5, -1] }); S.cara(P(0.5, -0.95, 0.33), P(-0.5, -0.95, 0.33), P(-0.5, 0.75, 1.23), P(0.5, 0.75, 1.23), lin('#8a8d8e'), { m: [0.6, 0, 0, -1] }); if (det > 1) S.tubo([P(-0.62, 0.95, 1.45), P(0.62, 0.95, 1.45)], 0.27, 7, lin('#e3e2dc'), { m: [0.45, 0, 0, -1], cierra: true }); else S.caja(...P(0, 0.95, 1.45), 1.2, 0.5, 0.5, lin('#e3e2dc'), { giro: gl, caras: 'xXzZY' }); } if (det > 1) for (let i = 0; i < 2; i++) S.caja(sx + (r() - 0.5) * 3, T0 + 4.4, (r() - 0.5) * 2, 0.04, 3, 0.04, hor, { m: mI, caras: 'xXzZ' }); }
  F.con(null); S.con(null);
}

/** modern low villas on both sides, with garden walls; they never reach the height of the main house */
function villas(F, S, visto) {
  const blanco = lin('#e9e6dd'), piedra = lin('#cdbd9f'), gris = lin('#8f8c86'), mad = lin('#a5764c'), mP = [0.88, 0, 0, 10], mW = [0.7, 0, 0, 7], vid = [0.06, 0, 0.6, -1];
  const muro = (c, cx, cz, nx, nz, len, y0, y1, est, se, va, pl) => { const tx = nz, tz = -nx; F.cara([cx - (tx * len) / 2, y0, cz - (tz * len) / 2], [cx + (tx * len) / 2, y0, cz + (tz * len) / 2], [cx + (tx * len) / 2, y1, cz + (tz * len) / 2], [cx - (tx * len) / 2, y1, cz - (tz * len) / 2], c, { uv: [[0, 0], [len, 0], [len, y1 - y0], [0, y1 - y0]], m: [est, va ?? len / Math.max(1, Math.round(len / 3.2)), pl ?? y1 - y0 + 0.01, se], ao: [0.8, 0.8, 1, 1] }); };
  const vol = (x0, x1, z0, z1, y0, y1, c, est, se) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; muro(c, cx, z1, 0, 1, x1 - x0, y0, y1, est[0], se + 0.1); muro(c, cx, z0, 0, -1, x1 - x0, y0, y1, est[1], se + 0.2); muro(c, x1, cz, 1, 0, z1 - z0, y0, y1, est[2], se + 0.3); muro(c, x0, cz, -1, 0, z1 - z0, y0, y1, est[3], se + 0.4); S.caja(cx, y1 + 0.14, cz, x1 - x0 + 0.7, 0.28, z1 - z0 + 0.7, blanco, { m: mP }); S.caja(cx, y1 + 0.36, cz, x1 - x0, 0.2, z1 - z0, gris, { m: [0.95, 0, 0, 11], caras: 'xXzZY' }); };
  for (const s of [1, -1]) {
    const X = (a, b) => (s > 0 ? [a, b] : [-b, -a]), y = SUELO, e = (l) => (s > 0 ? l : [l[0], l[1], l[3], l[2]]);
    F.id = S.id = visto.nuevo(s > 0 ? 13 : -26, SUELO, -5, s > 0 ? 26 : -13, SUELO + 6.6, 5, 255);
    vol(...X(13.4, 25.6), -4.6, 4.6, y, y + 3.2, blanco, e([1, 3, 0, 2]), 11 * s + 40.2); if (s > 0) vol(...X(17.6, 25.6), -4.0, 2.6, y + 3.48, y + 6.2, blanco, e([0, 3, 2, 0]), 63.2); else vol(...X(16.5, 23.5), -4.0, 1.2, y + 3.48, y + 6.1, piedra, e([0, 3, 0, 2]), 77.7);
    const [a, b] = X(13.4, 17.6); S.caja((a + b) / 2, y + 3.95, 4.4, b - a, 0.9, 0.04, lin('#68808a'), { m: vid }); S.caja(s * 19, y + 2.62, 6.1, 7.5, 0.16, 3, mad, { m: mW }); for (const q of [-3.5, 3.5]) S.caja(s * 19 + q, y + 1.3, 7.4, 0.14, 2.6, 0.14, gris, { m: [0.5, 0, 0.5, -1], caras: 'xXzZ' });
    F.id = S.id = 0;
    // pool and deck towards the sea
    S.caja(s * 20, y + 0.05, -6.1, 9, 0.12, 2.6, lin('#d8cdb8'), { m: [0.85, 0, 0, 6] }); S.caja(s * 20, y + 0.10, -6.1, 7, 0.06, 1.8, lin('#2a8d9c'), { m: [0.05, 0, 0.5, -1], caras: 'Y' });
    // garden walls: street, sides
    const m = (x0, x1, z0, z1, h, c = blanco, cc = mP) => S.caja((x0 + x1) / 2, y + h / 2 - 0.1, (z0 + z1) / 2, x1 - x0, h + 0.2, z1 - z0, c, { m: cc, caras: 'xXzZY' });
    m(...X(10.3, 22.2), 9.12, 9.34, 1.5); m(...X(25.6, 28), 9.12, 9.34, 1.5); m(...X(22.4, 25.4), 9.18, 9.26, 1.7, mad, mW); m(...X(27.8, 28), -7.8, 9.12, 1.6, piedra); m(...X(10.3, 28), -7.8, -7.6, 0.6); S.caja(s * 19.2, y + 0.9, -7.7, 17.6, 0.75, 0.03, lin('#7f979c'), { m: vid }); m(...X(10.3, 10.5), -7.6, 9.12, 1.35);
  }
}

// The low, sandy headland curves north. Follow the same beach sampler used
// by the water. Keep the staggered streets on land even where the coastline
// changes direction and do not substitute a repeated line of high-rises.
function headland(lejos,baja) {
  const r=azar(3583);
  for(let x=1120;x<3350;x+=baja?74:39) {
    const z=orilla(x),angle=Math.atan2(orilla(x-10)-orilla(x+10),20);
    for(const offset of [91,147,218,292,372,465,568,672,796,864]){
      if (z+offset>-44 || r()<.12 || (baja && offset>372)) continue;
      const w=r.entre(21,37),d=r.entre(19,38),h=r.entre(7,22)+22*suave(210,450,offset);
      lejos(x,z+offset,w,d,h,r.de(['#bc996b','#f5e2bf','#ab9577','#efe4c8','#c3a478']),angle);
    }
  }
}

// Break up the repeating curtain walls using shallow shadow lines, angular
// balcony returns, a split limestone core and a stepped mechanical penthouse.
// Every piece is batched into the existing city draw, no new shadow camera.
function frontage(S,o,detail) {
  const {x,z,n,w,d,tipo}=o;
  if (tipo!=='torre' || Math.abs(z)>9) return;
  S.con(giro(o.giro??0,x,0,z));
  const r=azar(n*711+Math.abs(x)),base=altura(x,z)+4.2,pl=3.05,h=n*pl,top=base+h;
  const pale=lin('#f6f2de'),sail=lin('#d8d7cb'),glazing=lin(n%3===1?'#366676':'#364f6a'),trim=lin(n%3===1?'#ba7948':'#f4efe2');
  const mat=[.21,0,.36,-1], paleMat=[.74,0,.04,-1];
  const box=(x,y,z,a,b,c,color,material=paleMat)=>S.caja(x,y,z,a,b,c,color,{m:material,caras:'xXzZY'});
  if (n%3===1 && n>20) {
    // The tallest pair has a stepped crown and alternating rounded terraces.
    for (let i=0;i<3;i++){
      box(0,top+1.73+i*3.1,0,w-3.7-i*4.2,3.28,d-3.2-i*3,glazing,mat);
      box(0,top+3.21+i*3.1,0,w-1.8-i*4.2,.43,d-1.2-i*3,pale);
    }
    for(let k=0;k<n;k++){
      const y=base+k*pl,over=.3*Math.cos(k*.44);
      box(0,y-.04,-d/2-1.11,w+2.8+over,.31,2.51+over,pale);
      box(0,y+.58,-d/2-2.29-over/2,w+2.55+over,1.02,.11,glazing,mat);
      for(const side of [-1,1])box(side*(w/2+1.24+over/2),y+.59,-d/2-.9,.09,1,2.71,glazing,mat);
    }
  }else{
    // White blades, recessed blue glass spine and illuminated rooftop pergola.
    box(0,base+h*.5,-d/2-1.05,4.25,h,2.26,glazing,mat);
    for(const s of [-1,1]){
      box(s*2.23,base+h*.5+1.26,-d/2-1.15,.32,h+2.6,2.45,pale);
      box(s*(w/2+.3),base+h*.5,0,.82,h+1,3.18,trim);
      box(s*(w/2+.77),base+h*.5,.3,.18,h+1.1,1.7,glazing,mat);
      for(let k=0;k<n;k+=2)box(s*(w/2+.83),base+k*pl,.04,.25,.31,3.1,pale);
    }
    for(let k=0;k<n;k++)box(0,base+k*pl,-d/2-2.2,4.2,.14,.12,sail);
    for(const s of [-1,1])for(const z of [-1,1])box(s*(w/2-.85),top+1.65,z*(d/2-1.4),.36,3.5,.36,pale);
    box(0,top+3.62,0,w+.12,.36,d-.7,pale);
    box(0,top+3.39,-d/2+.54,w-.32,.12,.31,lin('#ffd293'),[.49,.37,0,-1]);
  }
  for(const s of [-1,1]){
    box(s*w*.36,top+1.5,0,1.24,2.7,3.4,sail);
    if(!detail)continue;
    for(let k=1;k<n;k+=3){
      const cx=s*(w/2-1.54),y=base+k*pl;
      box(cx,y+1.17,-d/2-1.44,1.14,.43,.49,lin('#b6784b'));
      box(cx,y+1.49,-d/2-1.41,1.32,.37,.58,lin(r.de(['#587041','#6e803c','#676326'])));
    }
  }
  S.con(null);
}

// Small silhouettes beyond the loaded stretch of promenade. Date palms have
// arched, two-section fronds at the front, one section after 500 metres.
function coastBands(S,baja) {
  const r=azar(741);
  for(const side of [-1,1]){
    for(let i=0;i<(baja?41:75);i++){
      const x=side*((baja?148:254)+i*(baja?22:15)),z=-27+r.entre(-1.3,1.3),y=altura(x,z),h=r.entre(5.9,10.6);
      const near=Math.abs(x)<520&&!baja;
      S.con(giro(0,x,y,z));
      S.tubo([[0,-.2,0],[.3,h,0]],[.25,.18],4,lin('#866444'));
      const count=near?11:7;
      for(let k=0;k<count;k++){
        const a=k*2.4+r()*.22,len=r.entre(1.6,3.25),drop=r.entre(-1.33,1.08);
        const leaf=lin(r.de(['#6a833e','#516029','#687635','#9a9d54']));
        const point=(t,d,w)=>[.3+len*t*Math.cos(a)-w*Math.sin(a), h+d,len*t*Math.sin(a)+w*Math.cos(a)];
        const A=point(0,0,0),B=point(.52,.61+.36*drop,.40),C=point(1,drop,.01),D=point(.52,.61+.36*drop,-.4);
        S.cara(A,B,C,D,leaf); S.cara(D,C,B,A,leaf);
      }
      if(i%2===1){
        S.caja(0,3.1,4.4,.13,6.4,.13,lin('#565d5f'));
        S.caja(0,6.25,4.2,.45,.24,1.11,lin('#ffcd80'),{m:[.6,.79,0,-1]});
      }
      if(i%8===1){
        S.con(giro(.024,x,altura(x,-57),-57));
        for(let j=-1;j<=1;j++){
          const col=lin(j? '#e1c79d':'#87989c');
          S.caja(j*6.1,2.65,0,5.74,.22,5.7,col);
          for(const s of [-1,1])for(const q of [-1,1])S.caja(j*6.1+s*2.48,1.22,q*2.42,.14,2.74,.14,lin('#81633e'));
        }
      }
    }
  }
  S.con(null);
}


export async function crearCiudad({ T, U, calidad, grupo, poner, somS, solidoC, tirar, visto, paso, ultra, macetas }) {
  const r = azar(2026), F = new Malla(), S = new Malla(), alta = ultra || calidad === 'alta', baja = calidad === 'baja', extra = { uEncendidas: { value: 0.5 }, uCalor: { value: 1 } }, usados = [];
  S.balcones=macetas.balcones=[];
  const CREMA = ['#e6dcc8', '#ded3bd', '#e9e4d8', '#d8cbb3', '#dcd7cc', '#cfc3ad', '#e3d6bf', '#d5cfc4', '#e0cfae', '#cbc4b8'], TORRE = ['#eceae4', '#e2ddd2', '#d9d6cf', '#e8e0d0'];
  const pon = (o) => { const dist = Math.hypot(o.x, o.z - 5), det = baja ? (dist < 130 ? 1 : 0) : ultra && dist < 106 ? 3 : dist < (ultra ? 200 : alta ? 92 : 62) ? 2 : dist < (alta ? 330 : 200) ? 1 : 0; usados.push([o.x, o.z, Math.max(o.w, o.d) / 2 + 6]); const g90 = Math.abs(Math.sin(o.giro ?? 0)) > 0.5, hw = (g90 ? o.d : o.w) / 2 + 1.6, hd = (g90 ? o.w : o.d) / 2 + 1.6; F.id = S.id = visto.nuevo(o.x - hw, SUELO, o.z - hd, o.x + hw, SUELO + 4 + o.n * 3.05, o.z + hd, 255); if (det > 2) edificioFino(F, S, o, rf, macetas, dist); else edificio(F, S, o, r, det); frontage(S,o,!baja); F.id = S.id = 0;  return paso(); };
  const rf = azar(77); if (alta) { villasFinas(F, S, rf, visto, macetas); await paso(); cables(S); await paso(); } else villas(F, S, visto);
  // seafront line: lots between cross streets
  const lotes = [[42, 64], [68, 104], [120, 150], [156, 184], [198, 226], [232, 262], [276, 302], [308, 340]], plantas = [[5, 8], [18, 7], [9, 24], [16, 8], [28, 9], [12, 20], [8, 17], [22, 10]];
  for (const s of [1, -1]) for (const [i, [a, b]] of lotes.entries()) { if (baja && i > 5) continue; const n = plantas[i][s > 0 ? 0 : 1], tor = n > 13, w = tor ? Math.min(24, b - a - 4) : Math.min(30, b - a - 2); await pon({ x: s * (a + b) / 2, z: tor ? 0.2 : 0.8, w, d: tor ? 15.5 : 13.2, n, tipo: tor ? 'torre' : 'bloque', color: r.de(tor ? TORRE : CREMA), piedra: r() < 0.5, giro: 0 }); }
  // behind the park and on both sides of it
  await pon({ x: -14, z: 84, w: 23, d: 13, n: 8, tipo: 'bloque', color: CREMA[0] }); await pon({ x: 15, z: 85, w: 22, d: 14, n: 6, tipo: 'bloque', color: CREMA[3], piedra: true });
  for (const s of [1, -1]) for (const [i, cx] of [[0, 56], [1, 88], [2, 134], [3, 166], [4, 212], [5, 245]]) for (const [j, cz] of [[0, 35], [1, 60], [2, 85]]) { if (baja && i > 2) continue; if (r() < 0.06) continue; const t = r() < (i > 1 ? 0.22 : 0.10); await pon({ x: s * (cx + r.entre(-1.5, 1.5)), z: cz + r.entre(-1.5, 1.5), w: t ? 18 : r.entre(20, 25), d: t ? 17 : r.entre(11.5, 14), n: t ? Math.round(r.entre(15, 22)) : Math.round(r.entre(4, 9)), tipo: t ? 'torre' : 'bloque', color: r.de(t ? TORRE : CREMA), piedra: r() < 0.4, giro: !t && r() < 0.3 ? Math.PI / 2 : 0 }); }
  const filas = baja ? 1 : alta ? 3 : 2; for (let q = 0; q < filas; q++) for (let i = -3; i <= 3; i++) for (const [dx, dz] of [[-17, 17], [17, 17], [-17, 41], [17, 41]]) { if (r() < 0.12) continue; const t = r() < 0.16; await pon({ x: i * 78 + dx - (i > 0 ? 5 : i < 0 ? -5 : 0), z: 107 + q * 66 + dz, w: t ? 18 : r.entre(20, 26), d: t ? 17 : r.entre(11.5, 14), n: t ? Math.round(r.entre(14, 24)) : Math.round(r.entre(4, 9)), tipo: t ? 'torre' : 'bloque', color: r.de(t ? TORRE : CREMA), piedra: r() < 0.4, giro: !t && r() < 0.25 ? Math.PI / 2 : 0 }); }
  coastBands(S,baja); await paso();
  const mF = materialFachada(T, U, { extra, ultra: alta }), fa = new T.Mesh(F.geometria(T), mF); await paso(); const so = new T.Mesh(S.geometria(T), solidoC); await paso(); fa.name = 'fachadas'; so.name = 'ciudad-detalle'; for (const m of [fa, so]) { m.receiveShadow = true; m.frustumCulled = false; poner(m, { sombraCon: somS }); }

  // far city: instanced volumes with the same façade, up to Jaffa and the Tel Aviv towers in the haze
  const N = { ultra: 3000, alta: 2600, media: 1500, baja: 560 }[calidad], B = new Malla(); B.caja(0, 0.5, 0, 1, 1, 1, [1, 1, 1], { caras: 'xXzZY', abajo: 0.75 }); const g = B.geometria(T), im = new T.InstancedMesh(g, materialFachada(T, U, { instancias: true, extra }), N), ed = new Float32Array(N * 4), ti = new Float32Array(N * 3), M4 = new T.Matrix4(); let k = 0;
  const lejos = (x, z, w, d, h, c, a = 0) => { if (k >= N) return; M4.makeRotationY(a).setPosition(x, altura(x, z) - (z<-44?2:.5), z); im.setMatrixAt(k, M4); ed.set([w, h, d, r()], k * 4); ti.set(lin(c).map((v) => v * r.entre(0.86, 1.04)), k * 3); k++; };
  headland(lejos,baja);
  const limZ = 107 + filas * 66, dens = { ultra: 0.95, alta: 1, media: 1.35, baja: 2.1 }[calidad];
  for (let x = -3900; x < 3600 && k < N * 0.88; x += 39 * dens * (Math.abs(x) > 1200 ? 1.7 : 1)) for (let z = -4; z < 1500; z += (z < 100 ? 29 : 33) * dens * (z > 500 ? 2.2 : 1) * (Math.abs(x) > 1200 ? 1.7 : 1)) {
    const cerca = Math.abs(x) < (baja ? 232 : 345) && z < 107 ? true : Math.abs(x) < 262 && z < limZ; if (cerca || (z > 8 && z < 22) || (Math.abs(x) < 1300 && Math.abs(((Math.abs(x) - 34 + 39) % 78) - 39) < 11 && z < 700) || r() < 0.14) continue; const px = x + r.entre(-4, 4), pz = z + r.entre(-3, 3); if (x > 1500 && r() < 0.25) continue;
    const linea1 = z < 12, t = r() < (linea1 ? 0.30 : 0.09), jaffa = x > 1900 && x < 3100, h = jaffa ? r.entre(7, 16) : t ? r.entre(45, linea1 ? 110 : 80) : r.entre(12, 30); lejos(px, pz, t ? r.entre(17, 24) : r.entre(16, 27), t ? r.entre(15, 20) : r.entre(11, 16), h, r.de(t ? TORRE : jaffa ? ['#d9c7a3', '#cdb88f', '#dfd2b6'] : CREMA), r() < 0.3 ? Math.PI / 2 : r.entre(-0.06, 0.06) * (z > 250 ? 3 : 1));
  }
  for (let i = 0; i < 130 && k < N; i++) { const q = r(), h = 60 + 190 * r() ** 2.2; lejos(mezcla(3900, 8200, q), -300 + 2600 * r(), r.entre(26, 44), r.entre(24, 40), h, r.de(['#b9c2c8', '#d5d6d3', '#a9b4bb', '#c9c6bd']), r() * 0.6); }
  im.count = k; g.setAttribute('aEdif', new T.InstancedBufferAttribute(ed, 4)); g.setAttribute('aTinte', new T.InstancedBufferAttribute(ti, 3)); im.frustumCulled = false; im.name = 'ciudad-lejana'; im.renderOrder = 2; grupo.add(im); tirar.push(g);

  // share of lit windows along the day, always continuous
  const CURVA = [[0, 0.20], [60, 0.11], [180, 0.05], [300, 0.07], [390, 0.26], [450, 0.22], [540, 0.10], [960, 0.14], [1030, 0.42], [1140, 0.62], [1290, 0.60], [1380, 0.40], [1440, 0.20]];
  return {
    usados,
    aplicar() { const m = U.uMinuto.value; let i = 1; while (CURVA[i][0] < m) i++; const [a, b] = [CURVA[i - 1], CURVA[i]]; extra.uEncendidas.value = mezcla(a[1], b[1], suave(a[0], b[0], m)); },
    dispose() { fa.material.dispose(); im.material.dispose(); im.dispose(); },
  };
}
