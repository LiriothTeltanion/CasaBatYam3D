// Bat Yam · En-suite extensions. Everything here uses metres.
// There is only one copy of the survey for clipping, collisions and interaction.
export const suites = [
  {id:'bathGarden',name:'Garden bathroom',x:-6.08,wall:[69,118,142],linen:[66,100,145]},
  {id:'bathMain',name:'Main bathroom',x:-1.90,wall:[104,143,125],linen:[200,116,73]},
  {id:'bathOffice',name:'Office bathroom',x:3.66,wall:[226,139,88],linen:[64,111,108]}
];
// The returns widen only behind the
// original façade. The 2.22 m depth leaves the seaward fence undisturbed.
export const courtOlive=[6.32,-7.08];
export const wetHalf=1.48, showerOffset=.90, screenOffset=.466, wcOffset=.89;
export const jambOffset=.604, wetBack=-7.36, wetFront=-5.14;
export const suiteAt=(x,z)=>z<wetFront&&z>wetBack&&suites.find(s=>Math.abs(x-s.x)<wetHalf);
export const destinations=Object.fromEntries(suites.map(s=>[s.id,[s.name,s.x+.06,-5.245,s.x-.025,-7.13]]));

// The jasmine court fills the gap between the garden bath and the main bath.
// World coordinates below include the 54 cm extension.
export const gardenGate={x:suites[0].x+wetHalf-.06,z:-5.94,half:.45};
export const inJasmine=(x,z)=>x>gardenGate.x+.06&&x<suites[1].x-wetHalf&&z< -5.40&&z> -7.52;
destinations.jazmin=['Jasmine court',-4.105,-5.765,-3.95,-7.32];
// Detail meshes use the original coordinates and expand on upload.
export const towelCentre=-6.255;
export const beforeStretch=z=>-5.359+(z+5.359)*.645/1.185;

// Patch each source mesh before upload, including the streamed Ultra geometry.
export function cutSuites(m,subtract) {
  widenGuest(m);
  if(m.zona==='parcela') {
    // Keep the continuous paving slab. The old lounge chairs and low trough
    // are now inside the new wet rooms. Rebuild the trough to fit the courtyard.
    subtract(m,[-7.64,5.36,-.024,1.09,-7.567,-5.41]);
    return;
  }
  if(m.zona==='dorm'){
    // Retain the original clock/table at the entrance. Remove the complete
    // bed, both lamps and the wardrobe without disturbing the main suite.
    subtract(m,[.976,4.91,-.03,2.65,-5.19,-2.60]);
    subtract(m,[1.39,4.91,-.03,2.65,-2.61,-1.415]);
    // Clear only the old window dressing at the new west jamb.
    subtract(m,[-2.554,-2.298,-.02,2.35,-5.19,-4.96]);
  }
  if(m.zona==='edif'||m.zona==='pared'){
    for(const {x} of suites)subtract(m,[x-1.269,x+1.269,-.03,2.42,-5.53,-5.125]);
  }
}

// Walkable centres on the 8 cm grid. Round off the end of the glass and
// each sanitary fixture, so a diagonal approach slides around the corner.
// The rain head is at z=-6.69. The old back stop blocked that position.
function wetCell(dx,z,garden){
  if(Math.abs(dx)>1.141 || z<=-6.925)return 0;
  if(dx>1.035 && (garden?z< -6.35:z> -6.71))return 0; // wall-mounted towel rail
  if(z> -6.34)return 1;
  const distanceToGlass=Math.hypot(dx+screenOffset,Math.max(0,z+6.565));
  if(distanceToGlass<.203)return 0;
  if(dx< -screenOffset)return 1;
  if(Math.hypot(Math.max(0,Math.abs(dx)-.403),Math.max(0,z+6.753))<.187)return 0;
  const wc=Math.hypot((dx-wcOffset)/.39,(z+6.928)/.473);
  return +(wc>=1);
}

// Apply also to the guided tour bitmap. The threshold is narrower than the
// finished opening to allow shoulders past each side of the moving panels.
export function cell(x,z,old) {
  // The private room, its doorway and its bathroom threshold are never walkable.
  if(x> -7.5&&x< -3.19&&z> -5.40&&z< -1.13)return 0;
  if(x>2.394&&x<2.64&&z<-.56&&z> -1.279)return 0;
  // The approach from the office and the west leaf share the same jambs.
  if(z> -1.30&&z<.944&&x>2.54&&x<3.89){
    if(x<3.16)return +(z>-.322&&z<-.022);
    if(z<-.36)return +(z> -1.08);
    if(z<-.076)return 1;
    if(x<3.64&&z<.32)return 0;
  }
  if(z> -1.62||z< -7.49)return old;
  if(x>5.84&&z< -6.6&&Math.hypot(x-courtOlive[0],z-courtOlive[1])<.45)return 0;
  if(x>1.50&&x<2.165&&z> -2.48&&z< -1.65)return 0;
  // The guide can plan across the sliding door. Actual movement waits
  // for its clear opening in buildSuites(). Keep the flower beds, screen,
  // jambs, WC return and the entire adjoining wet room out of this lane.
  if(x> -5.08&&x< -3.39&&z< -5.42){
    if(x< -4.36)return +(Math.abs(z-gardenGate.z)<.239);
    return +(x< -3.82&&z> -6.825&&z< -5.73);
  }
  // Extended walls leave no lane between the wet rooms and the back fence.
  if(z<=-5.54)for(const {x:centre} of suites){
    const dx=x-centre;
    if(Math.abs(dx)<wetHalf+.13)return wetCell(dx,z,centre===suites[0].x);
  }
  if(z<=-5.54&&x> -7.71&&x<5.19){
    if(z< -6.89&&x>4.97&&z> -7.29)return 1;
    if(x>1.78&&x<2.12&&z> -7.28)return 1;
    if(x>-.39&&x<-.09&&z> -7.28)return 1;
    // The former disconnected sliver is now the jasmine courtyard above.
    if(z< -6.62){
      const courtyard=x>-.09&&x<1.78;
      return +(z< -7.01&&z> -7.30&&!courtyard);
    }
    if(x>-.44&&x<2.15)return +(z> -6.84&&Math.hypot(x-.95,z+5.72)>.39);

  }
  for(const {x:centre} of suites){
    const dx=x-centre;
    if(Math.abs(dx)>wetHalf+.13)continue;
    // Deeper cells were handled above, including the glazed divider.
    if(z<=-4.89)return +(Math.abs(dx)<jambOffset-.195);
  }
  if(x>1.13&&x<4.88&&z< -1.62) {
    if(x<1.57&&z> -3.02)return 0;
    if(x<2.16&&z> -2.44)return 0;
    if(x<3.14&&z< -4.20)return 0;
    if(x<2.81&&x>1.51&&z< -3.48)return 0;
    if(x>4.15&&z> -4.38)return 0;
    return +(x<4.61&&z> -4.91);
  }
  return old;
}
export function updateSuites(grid){
  for(let i=0;i<grid.m.length;i++){
    const [x,z]=grid.centro(i);
    grid.m[i]=cell(x,z,grid.m[i]);
  }
  grid.holgura();
}
// Extend the guest bath by moving the west partition and its hinged door
// 28 cm toward the open kitchen. Keep the mixer and shower coordinates fixed.
// Requantize the affected geometry without touching compressed source assets.
export function widenGuest(mesh){
  const {zona,datos,lo,caja,k}=mesh;
  if(!['bano','piso','pared','techo','cocina'].includes(zona))return;
  const pos=datos[0],values=new Float32Array(pos.length/4);
  let min=lo[0],max=lo[0]+caja[0],changed=false;
  for(let i=0;i<pos.length;i+=4){
    let x=lo[0]+k*pos[i]/65535;
    const z=lo[2]+k*pos[i+2]/65535;
    if(z>=-1.297&&z<.851&&x>=2.654&&x<3.99){
      x-=.28*Math.min(1,(3.99-x)/.37);
      min=Math.min(min,x);changed=true;
    }
    values[i>>2]=x;
  }
  if(!changed)return;
  const scale=Math.max(max-min,k);
  for(let i=0;i<pos.length;i+=4){
    pos[i]=Math.round((values[i>>2]-min)*65535/scale);
    if(k!==scale)for(const j of [1,2])pos[i+j]=Math.round(pos[i+j]*k/scale);
  }
  mesh.k=scale;lo[0]=min;caja[0]=max-min;
}
