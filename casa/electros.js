// Countertop appliances. All opaque pieces use the kitchen's
// existing static batches. Only the short stream of water is a separate draw.
export function appliances({T,G,add,block,disk,ring,lathe,rod,shadow,ball,torus,cup,stamp,ctx,rect,type,low}) {
  const teal=0x1b5254,night=0x10252e,white=0xf7edda,metal=0xc1c7c4,gold=0xe6b060,
    coffee=0x452410,blue=0x94e4f7,PI=Math.PI,front=[0,PI,0],tau=2*PI;
  // Extrude along Z with rolled corners in XY. Bevels stay inside the stated
  // bounds so faceplates, outlets and spill trays sit on the exact same datum.
  function rounded(c,x,y,z,w,h,d,r,k='solid'){
    const edge=Math.min(.002,r*.35,d*.35),a=w/2-edge,b=h/2-edge,t=Math.min(r,a,b),shape=new T.Shape();
    shape.moveTo(-a+t,-b);shape.lineTo(a-t,-b);shape.quadraticCurveTo(a,-b,a,-b+t);
    shape.lineTo(a,b-t);shape.quadraticCurveTo(a,b,a-t,b);
    shape.lineTo(-a+t,b);shape.quadraticCurveTo(-a,b,-a,b-t);
    shape.lineTo(-a,-b+t);shape.quadraticCurveTo(-a,-b,-a+t,-b);
    const geom=new T.ExtrudeGeometry(shape,{depth:d-edge*2,bevelEnabled:true,bevelThickness:edge,bevelSize:edge,bevelSegments:low?1:3,curveSegments:low?3:6});
    add(geom,c,x,y,z-d/2+edge,1,1,1,null,k);geom.dispose();
  }
  const x=4.39,z=4.054;
  // Charcoal filter, champagne collar, ceramic cup, a recessed dispensing niche
  // with drain grille and a cold-water display.
  shadow(x,.901,4.165,.48,.53);
  rounded(night,x,.922,4.164,.284,.041,.35,.012);
  rounded(teal,x,1.118,4.241,.27,.38,.198,.029);
  rounded(night,x,1.068,4.138,.216,.236,.012,.016);
  rounded(gold,x,1.186,4.14,.268,.014,.281,.005,'metal');
  rounded(teal,x,1.245,4.14,.275,.127,.287,.019);
  rounded(night,x,1.25,3.994,.223,.068,.01,.014);
  rounded(0x275559,x,1.249,3.988,.206,.054,.004,.012);
  disk(metal,x,1.168,z,.022,.025,'metal');disk(night,x,1.145,z,.014,.021);
  ring(gold,x,1.153,z,.016);disk(blue,x,1.133,z,.008,.006);
  // Tiny custom display drawn into an unused corner of the shared atlas.
  rect('#0b2532',520,635,500,195);
  type('06 °C',682,764,95,'#aff4ff','Arial');
  for(let k=0;k<4;k++)rect(k===3?'#426572':'#72dcda',830+k*36,739-k*17,23,27+k*17);
  stamp(x,1.25,3.985,.188,.055,front,[522,637,496,190]);
  for(const s of [-1,1]){
    for(let j=0;j<10;j++)block(night,x+s*.1356,1.012+j*.011,4.245,.002,.005,.109);
    rod(gold,[x+s*.101,.934,4.012],[x+s*.101,.934,4.142],.0035,'metal');
  }
  for(let i=-8;i<=8;i++)block(metal,x+i*.011,.944,4.066,.006,.004,.126,null,'metal');
  lathe(white,x,.946,z,[[0,0],[.03,0],[.035,.007],[.039,.099],[.037,.104],[.034,.104],[.033,.067],[0,.067]]);
  for(const h of [.022,.029,.099])ring(teal,x,.946+h,z,.035+h*.035,'solid');
  disk(0x72c6d1,x,1.032,z,.034,.004);
  const flow=new T.Mesh(new T.CylinderGeometry(.005,.0038,.105,10),new T.MeshBasicMaterial({
    color:0x88ecff,transparent:true,opacity:.83,depthWrite:false,toneMapped:false
  }));
  flow.position.set(x,1.082,z);flow.visible=false;flow.name='Filtered water · stream';G.add(flow);
  G.userData.running=false;
  G.userData.water=on=>{flow.visible=on;G.userData.running=on};
  // The plate used to stand on its edge. A drain stand braces it from both sides.
  for(const side of [-1,1]){
    const sx=3.755+side*.055;
    rod(0xb27744,[sx,.911,4.151],[sx,.911,4.382],.008);
    for(let j=0;j<4;j++){
      const sz=4.188+j*.057;
      rod(gold,[sx,.911,sz],[sx,.988,sz+.014],.0035,'metal');
    }
  }
  // A compact grinder hopper on top of the espresso machine, plus ridged
  // dial, extraction controls and cup rails. Maintain the old portafilter.
  const a=4.59,b=1.65;
  disk(night,a,1.244,b,.084,.015);
  disk(metal,a,1.259,b,.076,.014,'metal');
  lathe(0x43291d,a,1.266,b,[[.055,0],[.061,.02],[.082,.045],[.082,.127],[.068,.127],[.065,.065],[0,.065]]);
  for(let j=0;j<(low?12:28);j++){
    const phase=tau*j/14,r=j<14?.066:.042;
    add(ball,j%2?0x623715:coffee,a+r*Math.cos(phase),1.383+.003*(j%3),b+r*Math.sin(phase),.014,.009,.011,[0,phase,.1]);
  }
  disk(night,a,1.399,b,.084,.01);disk(gold,a,1.405,b,.079,.004,'metal');
  disk(0x57311a,a,1.412,b,.019,.012);
  for(const dy of [1.295,1.368])ring(gold,a,dy,b,.082);
  for(let j=0;j<24;j++){
    const t=tau*j/24,x=a+.077*Math.cos(t),z=b+.077*Math.sin(t);
    rod(j%4===0?gold:0x545556,[x,1.252,z],[x,1.263,z],.0018,'metal');
  }
  // Gold bezel and espresso icon. The cup stays clear of the steam wand.
  if(!low){
  add(torus,gold,4.385,.973,1.61,.014,.017,.014,[0,PI/2,0],'metal');
  disk(gold,4.385,.992,1.65,.031,.0015,'metal');
  disk(coffee,4.385,.993,1.65,.028,.001);
  }
  for(let j=-1;j<=1;j++){
    const k=b+j*.071;
    rod(metal,[4.396,1.211,k],[4.412,1.211,k],.013,'metal');
    rod(j===0?blue:night,[4.394,1.211,k],[4.396,1.211,k],.009);
  }
  block(night,4.369,.914,1.65,.105,.028,.19);
  block(metal,4.369,.929,1.65,.108,.004,.187,null,'metal');
  shadow(4.376,.901,1.653,.216,.303);
  for(let j=-4;j<=4;j++){
    block(night,4.367,.932,1.65+j*.016,.082,.003,.007);
  }
  for(let j=-3;j<=3;j++){
    const zz=2.4+j*.045;
    block(j===0?0xe2ae62:0xb3bbb7,4.316,.907,zz,.005,.001,.025);
  }
  for(const z of [2.234,2.57])ring(metal,4.316,.908,z,.013);
  // Vent slots, brushed-metal dial surrounds, calibration marks and grip
  // sleeves. Kept clear of the clock overlays and the working oven lamp.
  for(const cy of [1.138,1.613]){
    for(const side of [-1,1]){
      const xx=3.43+side*.158;
      add(torus,gold,xx,cy,1.466,.028,.028,.028,null,'metal');
      block(night,4.369,.914,1.65,.105,.028,.19);
  block(metal,4.369,.929,1.65,.108,.004,.187,null,'metal');
  shadow(4.376,.901,1.653,.216,.303);
  for(let j=-4;j<=4;j++){
        const t=j*.59;
        rod(metal,[xx+.032*Math.sin(t),cy+.032*Math.cos(t),1.466],[xx+.037*Math.sin(t),cy+.037*Math.cos(t),1.466],.0012,'metal');
      }
      rod(gold,[xx,cy+.006,1.478],[xx,cy+.014,1.478],.0015,'metal');
    }
    for(let j=-11;j<=11;j++)block(0x4b504d,3.43+j*.019,cy-.407,1.4625,.013,.003,.002);
  }
  // Perforated extractor lip, status selectors above the hob.
  for(let j=0;j<23;j++)block(night,4.458,1.892,2.049+j*.029,.006,.035,.014);
  for(let j=-2;j<=2;j++){
    rod(j===0?gold:metal,[4.449,1.938,2.37+j*.054],[4.472,1.938,2.37+j*.054],.0095,'metal');
  }
}
