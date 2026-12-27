// Bat Yam · metres. Shared by the renderer, the map and walking.
// Upper rooms use the roof terrace's height, including its original stair landing.
export const floorY=2.96;
export const upstairs={
  salaAlta:['Upstairs lounge',1.67,.68,.37,-3.43,'azotea'],
  roomSea:['Sea · Studio',-3.34,-1.19,-6.32,-3.20,'azotea'],
  roomGarden:['Garden · Guests',-3.34,.58,-6.32,2.61,'azotea'],
  banoAlto:['Upstairs bathroom',3.19,1.64,3.36,4.43,'azotea']
};
export const upperZone=(x,z)=>x>5.03?'azotea':x< -2.9?(z<-.35?'roomSea':'roomGarden'):
   x>1.58&&z>1.30?'banoAlto':'salaAlta';
export const spots=[
  ['salaAlta',.31,4.90,-3.12,'Lounge lamp'],
  ['salaAlta',-.92,4.88,3.08,'Garden table'],
  ['roomSea',-6.77,4.30,-4.11,'Reading by the sea'],
  ['roomSea',-6.77,4.30,-1.48,'Night lamp'],
  ['roomGarden',-6.77,4.30,.78,'Night lamp'],
  ['roomGarden',-6.77,4.30,3.41,'Reading in the garden'],
  ['banoAlto',3.29,5.57,3.05,'Bathroom light']
];
export function upperCell(x,z){
  if(x>4.73&&x<6.58&&z>=-2.89&&z<=-2.49)return true;
  if(x>5.03){
    const a=Math.abs(x-6.82);
    if(a>1.34||z< -2.88||z>3.84)return false;
    if(z> -2.41&&z<.45&&a>.55)return false;
    if(z> -1.71&&z<-.29&&a<.465)return false;
    if(z>1.17&&z<3.6&&a>.27)return false;
    return z<=3.41||a<=.75;
  }
  if(x< -7.01||x>4.75||z< -4.93||z>4.29)return false;
  if(Math.abs(x+2.90)<.27)return Math.abs(z+1.48)<.36||Math.abs(z-.88)<.36;
  if(x< -2.90){
    const sign=z<-.35?-1:1,center=sign===-1?-2.795:2.095;
    if(Math.abs(z+.35)<.28)return false;
    // The three interchangeable bench models and books now sit by the
    // studio's acoustic wall. Keep the doorway and sea-facing aisle free.
    if(sign<0&&x> -5.86&&x< -4.09&&z> -1.088)return false;
    // All three storage benches have the same clear walking envelope.
    if(x< -4.155&&Math.abs(z-center)<.884)return false;
    if(x< -4.77&&Math.abs(z-center)<1.05)return false;
    if(x< -6.28&&Math.abs(z-center)<1.94)return false;
    if(x> -4.01&&(z-center)*sign>.21)return false;
    if(x> -5.73&&x< -3.85&&(z-center)*sign>1.10)return false;
    if(x< -6.47&&(z-center)*sign>1.7)return false;
    return true;
  }
  if(x>1.31&&z>1.03){
    if(x<1.85||x<2.05&&z>1.63)return false;
    if(z<1.57)return Math.abs(x-3.25)<.40;
    if(z>3.75&&x>2.56&&x<4.06)return false;
    if(z>3.63&&x<2.9)return false;
    if(z>2.41&&x>3.55&&x<3.96)return false;
    if(z>3.96||x>4.42||x<2.19&&z>2.15)return false;
    return true;
  }
  if(x< -2.42&&z>-.98&&z<.38)return false;
  if(x<-.62&&x> -2.02&&z> -4.70&&z< -1.59)return false;
  if(x>1.19&&x<2.56&&z> -4.70&&z< -1.59)return false;
  if(Math.hypot(x-.31,z+3.12)<.79)return false;
  if(x>3.91&&z> -1.88&&z<.92)return false;
  if(x>3.71&&z< -3.50)return false;
  if(x< -2.06&&z< -4.04)return false;
  if(Math.hypot(x+.92,z-3.08)<1.18)return false;
  if(x< -2.04&&z>3.61||x>.51&&z>3.63)return false;
  return true;
}
export function roofWork(m,subtract){
  // Relocate the existing chimney, skylight, hot-water unit and panels as a
  // single roof. The deck, benches, sail and planters still sit on the garage.
  if(m.zona==='cubierta'){
    subtract(m,[5.08,9,2.62,5.7,-5.65,4.83]);
    m.lo[1]+=floorY;
  }
  if(['salon','techo','edif'].includes(m.zona))subtract(m,[-7.62,5.12,2.932,4.75,-5.55,4.89]);
  if(['edif','terraza'].includes(m.zona))subtract(m,[4.77,5.38,2.944,5.19,-3.18,-2.145]);
}
