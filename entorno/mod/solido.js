// solido.js · one material for every solid object: painted parts, concrete, steel, glass, lights at night.
import { material, materialSombra } from './comun.js';

/** aMat = roughness, emission (>0 lit at night, <0 always lit), gloss (1 = metal), texture layer (-1 none). aTinte (instances) repaints faces whose emission is 2 */
export function materialSolido(T, U, { instancias = false, nombre = 'solido', corte = true, declV = '', mover = '', ultra = false } = {}) {
  return material(T, U, { vecinas: true,
    nombre, visto: corte, defs: ultra ? { ULTRA: 1 } : {}, decl: 'varying vec4 vC; varying vec4 vM; varying vec2 vU;', declV: `attribute vec4 aColor; attribute vec4 aMat;${instancias ? ' attribute vec3 aTinte;' : ''}\n${declV}`, mover,
    antes: `vC = vec4( aColor.rgb * aColor.rgb, aColor.a ); vM = aMat; vU = uv; ${instancias ? 'if ( aMat.y > 1.5 ) { vC.rgb *= aTinte; vM.y = 0.; }' : ''}`, declF: 'uniform sampler2DArray uSueloC, uSueloN;',
    cuerpo: /* glsl */`
  vec3 alb = vC.rgb; float rug = vM.x, f0 = .04;
  if ( vM.w > -.5 ) {
    float i = floor( vM.w + .5 ), m = i > 18.5 ? 2.4 : i > 17.5 ? 1.5 : i > 16.5 ? 2.2 : i > 13.5 ? 4. : i > 12.5 ? 3.4 : i > 11.5 ? 2.4 : i > 10.5 ? 3. : i > 9.5 ? 2.5 : i > 6.5 ? 1.2 : 1.6; vec3 a = abs( N ); vec2 q = a.y > .7 ? vP.xz : a.x > a.z ? vP.zy : vP.xy; if ( i > 7.5 && i < 9.5 ) q = vU; if ( i > 15.5 && i < 16.5 ) { q = vU; m = 1.; }
    vec3 k = vec3( q / m, i ), c = texture( uSueloC, k ).rgb, nr = texture( uSueloN, k ).rgb; alb *= i > 15.5 && i < 16.5 ? c : c / max( textureLod( uSueloC, k, 9. ).rgb, .02 ); rug = mix( rug, nr.b, .5 );
    vec3 T1 = normalize( cross( abs( N.y ) > .9 ? vec3( 0., 0., 1. ) : vec3( 0., 1., 0. ), N ) ), T2 = cross( N, T1 ); N = normalize( N + ( T1 * ( nr.r - .5 ) + T2 * ( nr.g - .5 ) ) * 1.3 );
  }
  #ifdef ULTRA
  if ( abs( vM.w - 13. ) < .3 ) { // breakwater stone: weed under the swell, a wet band, salt and droppings on the crest
    float h = vP.y + 7.6 + ( texture2D( uRuido, vP.xz / 6.3 ).b - .5 ) * .9, g = texture2D( uRuido, ( vP.xz + vP.y ) / 2.1 ).b; alb *= .62 + .75 * texture2D( uRuido, vP.xy / 4.7 + vP.z * .13 ).b; float al = smoothstep( .75, .15, h ), mo = smoothstep( 1.25, .55, h ); alb = mix( alb, alb * vec3( .40, .39, .36 ), mo ); alb = mix( alb, vec3( .050, .070, .026 ) * ( .6 + g ), al * .85 ); rug = mix( rug, .22, mo * .8 ); alb = mix( alb, vec3( .70, .69, .65 ), smoothstep( .60, .78, g ) * smoothstep( .6, .9, N.y ) * ( 1. - mo ) * .45 );
  }
  #endif
  if ( vM.w > 1.5 && ( vM.w < 11.5 || vM.w > 16.5 ) && abs( vM.w - 3. ) > .5 && abs( vM.w - 7. ) > 1.6 ) { // weather on masonry: ponds on flat tops, streaks and splash on walls
    vec3 a = abs( normalize( vN ) ); float sucio;
    if ( a.y > .7 ) { float g = texture2D( uRuido, vP.xz / 5.3 + .21 ).b, h = texture2D( uRuido, vP.zx / 1.15 ).b; sucio = .34 * smoothstep( .40, .66, g * .68 + h * .36 ) + .12 * smoothstep( .52, .70, h ) + .16 * smoothstep( .012, .0, abs( g - .47 ) ); }
    else { float hx = a.x > a.z ? vP.z : vP.x, g = texture2D( uRuido, vec2( hx / 1.45 + .1, vP.y / 15. ) ).b, h = texture2D( uRuido, vec2( hx / .41, vP.y / 6. ) ).b, al = vP.y + .46; sucio = .19 * smoothstep( .44, .74, g * .70 + h * .30 ) + .26 * smoothstep( .50, .0, al ) * step( -.3, al ) * ( .45 + .9 * h ); }
    alb *= mix( vec3( 1. ), vec3( .36, .30, .235 ), clamp( sucio, 0., .6 ) );
  }
  if ( ! gl_FrontFacing ) N = - N;
  if ( vM.z > .5 ) { f0 = .55; alb *= .55; } else f0 = .04 + vM.z * .05;
  float s = vM.z > .95 ? sombraCasa() : min( sombraCasa(), sombraLejana( vP, N ) );
  col = iluminar( alb, N, V, vP, rug, f0, vC.a, 0., s ) + luzCasa( alb, N );
  if( vP.z > 68. && vP.z < 75.7 && abs(vP.x+3.5) < 7.5 ){
    // Warm pendants and cool bounce from the open street.
    float side = vP.x < -3.5 ? -7.3 : .3;
    vec3 lamp=vec3(side+sign(vP.x-side)*1.47,2.32,vP.z<72.4?71.2:73.55)-vP;
    float shade = .18 + .82 * max(0., dot(N,normalize(lamp)));
    col += alb * vec3(1.,.79,.48) * (1.-uNoche) * shade * 2. / (1. + dot(lamp,lamp));
    col += alb * (1.-uNoche) * vec3(.148,.154,.166) * max(0.,-N.z);
  }
  if ( vM.y > .01 ) col = mix( col, vC.rgb * vM.y * 5., uNoche ); else if ( vM.y < -.01 ) col += vC.rgb * - vM.y;`,
  });
}
export const sombraSolido = (T, U) => materialSombra(T, U, { lado: T.FrontSide });
