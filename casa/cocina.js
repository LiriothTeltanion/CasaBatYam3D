import { montarCajones } from './menaje.js';
import { mesaPuesta } from './mesa.js';
import { appliances } from './electros.js';
// The tea shelf.
// Original, metric details on the existing kitchen. No changes to the baked meshes,
// their lightmaps, the walking grid or the three interactive appliance targets.
export function vestirCocina(T, scene, U, calidad) {
  const low = calidad === 'baja', hi = calidad === 'ultra', N = low ? 10 : hi ? 24 : 16;
  const { sin, cos, PI } = Math, tau = 2*PI, V=(...p)=>new T.Vector3(...p);
  let seed=11730;
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const G = new T.Group(); G.name='Kitchen · tea by the sea'; scene.add(G);
  const groups={}, tmp=new T.Object3D(), normal=new T.Matrix3(), pt=V(), nv=V(), up=V(0,1,0);
  const box=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(1,1,1,N);
  const tube=new T.CylinderGeometry(1,1,1,low?4:7), ball=new T.SphereGeometry(1,N,low?6:10);
  const bud=new T.SphereGeometry(1,low?5:9,low?4:6);
  const torus=new T.TorusGeometry(1,.04,6,N+6), plain=new T.PlaneGeometry();
  const oak=0xc78b53, walnut=0x643b23, bronze=0xb47335, gold=0xe4b362, clay=0xcd653e, sage=0x526552;
  const linen=0xffebc7, milk=0xf6ecdb, ink=0x183e42, espresso=0x301811, steel=0xd2c6b3;
  const white=0xffffff;
  const tone=(color,s=1)=>new T.Color(color).multiplyScalar(s);

  // A tiny self-authored texture atlas for the floor runner, labels and oak.
  const grid=low?128:256, sheet=document.createElement('canvas');
  sheet.width=sheet.height=4*grid;
  const ctx=sheet.getContext('2d');
  ctx.scale(grid/256,grid/256);
  function rect(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  rect('white',0,0,1024,1024);
  // Quarter-sawn oak, long fibres with intermittent flecks.
  for(let i=0;i<1750;i++){
    let x=rand()*256,y=rand()*256;
    ctx.beginPath();ctx.moveTo(x,y-90);ctx.bezierCurveTo(x+2,y,x-3,y+30,x+1,y+100);
    ctx.lineWidth=rand()*2;ctx.strokeStyle='rgba(103,42,9,'+(rand()*.15)+')';ctx.stroke();
  }
  const type=(txt,x,y,size,col,face='Georgia')=>{
    ctx.fillStyle=col;ctx.textAlign='center';ctx.font='bold '+size+'px '+face;
    ctx.fillText(txt,x,y);
  };
  // Label designs and the little recipe journal are drawn, not copied packaging.
  function label(col,bg,name,note){
    const left=col*256;
    rect(bg,left,0,256,256);
    const gold='#f3c47a';
    ctx.strokeStyle=gold;ctx.lineWidth=3;ctx.strokeRect(left+14,14,228,228);
    ctx.lineWidth=1;ctx.strokeRect(left+20,20,216,216);
    for(let j=-2;j<=2;j++){
      ctx.beginPath();ctx.ellipse(left+128+j*12,68+Math.abs(j)*4,7,22,j*.48,0,tau);
      ctx.fillStyle=gold;ctx.fill();
    }
    type(name,left+128,139,41,'#fbefd9');type(note,left+128,174,18,gold,'Arial');
    type('✦',left+128,212,24,gold);
  }
  label(1,'#15464b','CEYLON TEA','BLACK TEA');
  label(2,'#763347','HERBAL TEA','EARL GREY');
  label(3,'#a64830','Bat Yam','SEASIDE RECIPES');
  function diamond(x,y,w,h,c){
    ctx.beginPath();ctx.moveTo(x-w,y);ctx.lineTo(x,y-h);ctx.lineTo(x+w,y);ctx.lineTo(x,y+h);ctx.closePath();
    ctx.fillStyle=c;ctx.fill();
  }
  // Flat-weave, near natural scale. Crosses and chevrons are deliberately
  // irregular, with warps, wefts and darker bindings baked into this texture.
  const sea='#3d6664',red='#b55e40',flax='#eed7af',blue='#283f42',honey='#c68d50';
  rect(flax,0,256,1024,360);
  for(const side of [-1,1]){
    const y=436+side*160;
    for(const d of [-1,1]){
      rect(blue,0,y+d*12,1024,3);
      rect(red,0,y+d*6,1024,2);
    }
    for(let i=0;i<60;i++)diamond(i*18,y,6,6,sea);
    for(let i=0;i<35;i++)diamond(i*30,y-side*31,9,8,i%2?red:honey);
    for(let i=0;i<2;i++)rect(blue,512+side*(497-i*7),256,3,360);
  }
  for(let i=-3;i<=3;i++){
    const x=512+142*i;
    diamond(x,436,68,113,sea);diamond(x,436,58,101,flax);diamond(x,436,49,87,i%2?red:blue);
    diamond(x,436,33,59,i%2?honey:sea);diamond(x,436,20,34,flax);
    diamond(x,436,10,16,blue);
    if(i!==3)for(const sign of [-1,1]){
      diamond(x+71,436+sign*62,23,38,red);diamond(x+71,436+sign*62,12,18,flax);
    }
  }
  rect('#dfd0ae',0,630,512,384);
  for(let i=0;i<16;i++)rect(i%3===0?red:sea,33+i*4,630,i%3===0?2:1,384);
  for(let i=0;i<16;i++)rect(i%3===0?red:sea,419+i*4,630,i%3===0?2:1,384);
  for(let i=0;i<1024;i++){
    rect('rgba(68,32,12,'+rand()*.24+')',i,256,1,768);
    if(i%3===0)rect('rgba(255,247,211,.16)',0,256+i,1024,1);
  }
  for(let i=0;i<30000;i++)rect(rand()<.5?'rgba(74,36,6,.17)':'rgba(250,248,216,.22)',rand()*1024,256+rand()*768,rand()*7+1,1);
  const atlas=new T.CanvasTexture(sheet);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=low?2:6;
  const wood=[2,2,252,252], rug=[2,258,1020,356], cloth=[2,632,508,378];
  // Merge static geometry by finish. The scene pays once per finish instead of
  // once per fibre, brass hook, cup or leaf. Normals retain the modelled curves.
  function add(geo,color,x,y,z,w=1,h=1,d=1,rot=null,key='solid',region=null){
    if(region)key='print';
    const b=groups[key]??={p:[],n:[],c:[],uv:[],ix:[]},start=b.p.length/3;
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);
    if(rot?.isQuaternion)tmp.quaternion.copy(rot);else tmp.rotation.set(...(rot||[0,0,0]));
    tmp.updateMatrix();normal.getNormalMatrix(tmp.matrix);
    const {position,normal:ns,uv}=geo.attributes,c=tone(color);
    for(let i=0;i<position.count;i++){
      pt.fromBufferAttribute(position,i).applyMatrix4(tmp.matrix);
      nv.fromBufferAttribute(ns,i).applyNormalMatrix(normal);
      b.p.push(pt.x,pt.y,pt.z);b.n.push(nv.x,nv.y,nv.z);
      const k=(.72+.30*nv.y+.13*nv.z-.058*nv.x) * (key==='leaves' ? (.68+.18*nv.y+.28*(i%3===1)) : 1);
      b.c.push(c.r*k,c.g*k,c.b*k);
      if(region)b.uv.push((region[0]+uv.getX(i)*region[2])/1024,1-(region[1]+(1-uv.getY(i))*region[3])/1024);
    }
    if(geo.index)for(const i of geo.index.array)b.ix.push(start+i);
    else for(let i=0;i<position.count;i++)b.ix.push(start+i);
  }
  const block=(c,x,y,z,w,h,d,rot=null,k='solid',map=null)=>add(box,c,x,y,z,w,h,d,rot,k,map);
  const disk=(c,x,y,z,r,h,k='solid')=>add(cylinder,c,x,y,z,r,h,r,null,k);
  const ring=(c,x,y,z,r,k='metal')=>add(torus,c,x,y,z,r,r,r,[PI/2,0,0],k);
  function rod(c,a,b,r,k='solid'){
    const A=V(...a),B=V(...b),cen=A.clone().lerp(B,.5),v=B.sub(A);
    add(tube,c,...cen.toArray(),r,v.length(),r,new T.Quaternion().setFromUnitVectors(up,v.normalize()),k);
  }
  function lathe(c,x,y,z,profile,k='solid'){
    const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),N);
    add(g,c,x,y,z,1,1,1,null,k);g.dispose();
  }
  function stamp(x,y,z,w,h,rot,map,c=white){add(plain,c,x,y,z,w,h,1,rot,'print',map)}
  const flat=[-PI/2,0,0], left=[0,-PI/2,0];
  const shadows=[],tiles=[];
  function shadow(x,y,z,w,d){shadows.push([x,y+.0011,z,w,d])}

  // The island keeps its marble top, open seating and original drawer hardware.
  // A recessed smoked-oak backing gives the new bullnose oak battens depth.
  for(const [x,s] of [[.92,-1],[2.82,1]]){
    block(walnut,x+s*.006,.46,2,.016,.814,.846);
    for(let i=0;i<23;i++){
      const z=1.605+i*.0359;
      block(tone(0xd8a267,.75+.40*rand()),x+s*.018,.461,z,.024,.797,.028,null,'solid',wood);
      if(!low)block(0x744322,x+s*.026,.461,z-.013,.006,.795,.002);
    }
    for(const y of [.060,.86])block(bronze,x+s*.017,y,2,.029,.008,.845,null,'metal');
  }
  for(const x of [1.265,1.87,2.475]){
    for(const [y,h] of [[.315,.42],[.705,.339]]){
      for(const s of [-1,1]){
        block(0x704327,x+.273*s,y,2.417,.007,h-.046,.006,null,'solid',wood);
        block(0x704327,x,y+s*(h*.5-.022),2.417,.552,.008,.006,null,'solid',wood);
      }
    }
  }
  // Two layers of hanging cane ribs surround the terracotta lamp shades.
  for(const x of [1.42,2.32]){
    const ribs=low?24:42;
    for(let i=0;i<ribs;i++){
      const a=i*tau/ribs,point=(r,y)=>[x+r*cos(a),y,2+r*sin(a)];
      const c=tone(0xe7b16c,.77+rand()*.44);
      rod(c,point(.038,1.936),point(.155,1.82),.0046);
      rod(c,point(.155,1.82),point(.189,1.739),.0046);
      rod(c,point(.189,1.739),point(.177,1.687),.0046);
    }
    for(const [r,y] of [[.038,1.932],[.155,1.822],[.189,1.742],[.179,1.691]])ring(0xce8952,x,y,2,r,'solid');
    disk(bronze,x,1.942,2,.035,.056,'metal');disk(gold,x,1.972,2,.026,.008,'metal');
    disk(0xffdf9c,x,1.707,2,.119,.006,x<2?'led-3':'led-4');
  }
  // A concealed warm strip follows the existing kickboard, underneath the pulls.
  block(0xffd6a2,1.875,.086,2.396,1.743,.008,.026,null,'led-2');
  block(0x5e4733,2.145,.003,3.19,2.56,.005,.78);
  stamp(2.145,.006,3.19,2.56,.78,flat,rug);
  for(const end of [-1,1])for(let i=0;i<(low?42:75);i++){
    const z=2.814+.754*i/(low?42:75);
    rod(linen,[2.145+1.277*end,.004,z],[2.145+(1.308+.017*rand())*end,.003,z+.009*rand()],.0027);
  }
  stamp(1.375,.9207,2,.567,.82,flat,cloth);
  // Each pothos blade is folded across its midrib. Curled tips and alternating
  // petioles give every trailing vine its own silhouette, even on low quality.
  function leaf(x,y,z,a,L,fall){
    const w=L*(.28+.13*rand()),dx=cos(a),dz=sin(a),verts=[],indices=[];
    const rows=low?4:7;
    for(let j=0;j<=rows;j++){
      const t=j/rows,side=Math.pow(sin(t*PI),.58)*(1.26-.7*t)*w;
      for(let i=-1;i<=1;i++){
        const p=L*(t*.80-fall*t*t*.45-(1-t)**4*.18*Math.abs(i));
        verts.push(x+p*dx-i*dz*side,y+L*(.17*sin(t*PI)-fall*t*t+.084*(1-i*i)*sin(t*PI)),z+p*dz+i*dx*side);
      }
      if(j)for(const i of [-1,0]){
        const v=j*3+i+1;indices.push(v-3,v-2,v,v,v-2,v+1);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    g.setIndex(indices);g.computeVertexNormals();
    add(g,[0x487634,0x8ea343,0x5f942e,0x306438,0x759743][Math.floor(rand()*5)],0,0,0,1,1,1,null,'leaves');
    g.dispose();
    if(!low)rod(0xa4b450,[x,y,z],[x+dx*L*.35,y+L*(.24-.24*fall),z+dz*L*.35],L*.009);
  }
  function pot(x,y,z,r,c,reach=0){
    const h=r*1.65;
    lathe(c,x,y,z,[[0,0],[r*.69,0],[r*.83,h*.12],[r,h*.93],[r*.98,h],[r*.86,h],[r*.8,h*.67]]);
    disk(0x34251d,x,y+h*.88,z,r*.88,.01);
    for(const v of [.18,.78,.85])ring(v===.78?gold:linen,x,y+h*v,z,r*(.81+.18*v),'solid');
    shadow(x,y,z,r*3,r*3);
    const Y=y+h;
    for(let i=0;i<(low?8:18);i++){
      const a=i*2.4,dist=r*(.43+rand()),H=r*(.19+1.61*rand());
      const X=x+dist*cos(a),Z=z+dist*sin(a);
      rod(0x43602b,[x,Y-.021,z],[X,Y+H,Z],.0023);leaf(X,Y+H,Z,a,r*(1.04+rand()),.16+rand()*.62);
    }
    if(!reach)return;
    for(let v=0;v<3;v++){
      const h=reach*(.66+rand()*.45),n=Math.ceil(h/.052),a=PI+(v-1)*.53;
      let prev=[x,Y-.01,z];
      for(let j=0;j<=n;j++){
        const t=j/n,X=x+cos(a)*(r*1.85+.02*sin(t*8)),Z=z+sin(a)*r*2+.018*sin(t*9+v);
        const cur=[X,Y+.028-h*t,Z];
        rod(0x59733a,prev,cur,.0022);
        leaf(...cur,a+(j%2?.92:-.92),r*(1.08+rand()*.58),.69+rand()*.36);prev=cur;
      }
    }
  }
  // Tall end panel by the ovens. Both shelves sit against the casing within
  // 14 cm of the original side, leaving the entrance and the stool zone clear.
  block(0x613c2b,3.042,1.277,1.15,.014,2.286,.585);
  for(let i=0;i<16;i++){
    const z=.88+i*.036;
    block(tone(0xdfa568,.72+rand()*.38),3.027,1.276,z,.025,2.277,.029,null,'solid',wood);
  }
  for(const y of [1.258,1.77]){
    block(0xc48c51,2.955,y,1.15,.16,.031,.583,null,'solid',wood);
    block(bronze,2.875,y+.006,1.15,.004,.008,.58,null,'metal');
    block(0xffdc9c,2.907,y-.018,1.15,.012,.004,.525,null,'led-1');
    for(const z of [.913,1.384]){
      rod(bronze,[3.016,y-.139,z],[2.894,y-.024,z],.004,'metal');
      rod(bronze,[3.016,y-.14,z],[3.016,y-.016,z],.004,'metal');
    }
  }
  function tin(x,y,z,k){
    const c=[0x184348,0x6a2536][k-1],w=.125,h=.166;
    block(c,x,y+h*.5,z,.096,h,w);
    for(const v of [.006,h-.012,h])block(gold,x,y+v,z,.099,v===h?.009:.003,w+.003,null,'metal');
    stamp(x-.0484,y+h*.5,z,.12,.131,left,[k*256+1,1,254,254]);
    shadow(x,y,z,.17,.17);
  }
  tin(2.957,1.274,1.35,1);tin(2.957,1.274,1.205,2);
  pot(2.945,1.786,1.299,.064,clay,.378);
  // Textured matte ceramics, saucer and full cup with a hand-pulled handle.
  function cup(x,y,z,c,brew,turn=0){
    const saucer=[[0,0],[.037,0],[.071,.008],[.072,.011],[.069,.012],[.047,.006],[0,.005]];
    lathe(milk,x,y,z,saucer);
    lathe(c,x,y+.005,z,[[0,0],[.029,0],[.032,.005],[.035,.017],[.043,.068],[.043,.073],[.04,.073],[.039,.069],[.037,.049],[0,.049]]);
    ring(gold,x,y+.077,z,.041);ring(0xf0d4a6,x,y+.021,z,.035,'solid');
    disk(brew,x,y+.067,z,.039,.002);
    const ear=new T.TorusGeometry(.018,.0051,6,N);
    add(ear,c,x+.047*cos(turn),y+.045,z+.047*sin(turn),.91,1.25,1,[0,-turn,0]);ear.dispose();
    shadow(x,y,z,.17,.17);
  }
  cup(2.949,1.274,1.03,milk,espresso,PI/2);
  cup(1.267,.921,2.24,sage,espresso,1.56);
  cup(1.526,.921,2.13,milk,0x853a12,-.28);
  rod(gold,[1.385,.925,2.16],[1.434,.925,2.318],.003,'metal');
  add(ball,gold,1.436,.926,2.323,.011,.003,.018,[0,.31,0],'metal');
  // Hand-thrown bottle with a fresh cutting.
  const bottle=[[0,0],[.042,0],[.052,.014],[.058,.056],[.059,.083],[.055,.099],[.043,.117],[.028,.129],[.018,.142],[.017,.165],[.021,.17],[.021,.18],[.014,.18],[.014,.123]];
  lathe(0x2c726e,1.083,.922,1.884,bottle);
  shadow(1.083,.922,1.884,.204,.175);
  for(let i=0;i<5;i++){
    const a=i*2.39,b=[1.083+.057*cos(a),1.157+rand()*.123,1.884+.061*sin(a)];
    rod(0x63753a,[1.083,1.064,1.884],b,.0021);
    const branch=[1.083+.041*cos(a),1.119+(b[1]-1.119)*.6,1.884+.045*sin(a)];
    leaf(...branch,a,.074,.43);
    add(bud,0xe29731,...b,.012,.013,.012);
    for(let t=0;t<7;t++){
      const phi=t*tau/7;
      add(bud,linen,b[0]+.021*cos(phi),b[1]+.004*sin(t*5),b[2]+.021*sin(phi),.017,.006,.009,[0,-phi,.14]);
    }
  }
  // Winter anemones in the island bottle. Every petal cups into the
  // stamens; blade and stem positions leave the original glassware clear.
  for(let i=0;i<(low?3:6);i++){
    const angle=i*2.399,x=1.083+.088*cos(angle),z=1.884+.091*sin(angle);
    const y=1.305+.076*sin(4.46*i),red=[0xee6136,0xbf273e,0xf3a241,0xffd8a8][i%4];
    rod(0x53632b,[1.083,1.084,1.884],[x,y,z],.0026);
    for(let j=0;j<8;j++){
      const phi=j*tau/8+angle,tilt=.379+.174*cos(j*3.9),dist=.025;
      add(bud,tone(red,.89+.126*sin(j)),x+dist*cos(phi),y+.008,z+dist*sin(phi),.029,.007,.019,[0,-phi,tilt]);
      if(!low)add(bud,0xffbc51,x+.011*cos(phi),y+.016,z+.011*sin(phi),.002,.004,.002);
    }
    add(ball,espresso,x,y+.011,z,.013,.009,.013);
  }
  for(const dy of [.045,.055,.123,.169])ring(gold,1.083,.922+dy,1.884,dy>.16?.021:dy>.1?.034:.058);
  // Individually profiled bends pick up light across the wicker cones.
  for(const x of [1.42,2.32]){
    for(let j=0;j<5;j++){
      const y=1.753+j*.032,r=j<2?.183-j*.013:.147-(j-2)*.032;
      ring(j%2?bronze:walnut,x,y,2,r,'solid');
    }
    for(let j=0;j<(low?12:24);j++){
      const angle=j*tau/(low?12:24);
      const point=(r,y,t)=>[x+r*cos(t),y,2+r*sin(t)];
      const k=PI/(low?12:24);
      for(const s of [-1,1]){
        rod(0x9a6234,point(.181,1.698,angle),point(.187,1.74,angle+s*k),.0031);
        rod(0x9a6234,point(.187,1.74,angle+s*k),point(.166,1.796,angle),.0031);
      }
    }
  }
  // Inlaid linen in the original atlas. Preserve the border and the
  // interactive island geometry, without extra texture fetches.
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
    const x=256+i*70,y=822+j*104;
    diamond(x,y,32,48,sea);diamond(x,y,28,42,flax);
    diamond(x,y,19,30,(i+j)%2?red:honey);diamond(x,y,9,14,flax);
    for(const side of [-1,1])diamond(x+side*28,y-39,6,9,blue);
  }
  // Ceramic olive-oil flasks with turned wooden stoppers.
  for(let i=0;i<2;i++){
    const z=.963+.111*i,h=i?.82:1.06;
    lathe(i?sage:linen,2.948,1.786,z,bottle.map(([r,y])=>[r*.83,y*h]));
    disk(walnut,2.948,1.79+.184*h,z,.015,.022);shadow(2.948,1.786,z,.13,.12);
  }
  // Original book is turned slightly away from the edge of the island.
  stamp(2.526,.973,2.10,.219,.165,[-PI/2,0,.12],[769,1,254,254]);

  // Fully modelled hanging rail. Every utensil hangs on its own brass hook.
  const railX=4.766,railY=1.549;
  rod(bronze,[railX,railY,1.956],[railX,railY,2.755],.0095,'metal');
  for(const z of [1.974,2.74]){
    rod(gold,[railX,railY,z],[4.858,railY,z],.007,'metal');
    rod(bronze,[4.837,railY,z],[4.858,railY,z],.025,'metal');
  }
  for(let i=0;i<6;i++){
    const z=2.039+i*.126,y=1.291+(i%3)*.031,x=4.734;
    add(torus,gold,railX-.007,railY-.012,z,.02,.032,.021,null,'metal');
    rod(bronze,[railX-.023,railY-.02,z],[x,1.492,z],.004,'metal');
    const c=i%2?walnut:oak;
    tiles.push([4.854,y-.037,z+.017,.139,.176],[4.854,1.383,z+.017,.059,.291]);
    rod(c,[x,1.505,z],[x,y,z],.011);
    add(torus,gold,x,1.497,z,.009,.009,.009,left,'metal');
    if(i===3){
      for(let t=0;t<(low?3:7);t++){
        const q=t*PI/(low?3:7);
        add(torus,steel,x,y-.051,z,.029,.067,.028,[0,q,0],'metal');
      }
    }else if(i===1||i===4){
      block(c,x,y-.057,z,.013,.115,.062,[.06,0,0]);
      for(let k=-1;k<=1;k++)block(walnut,x-.007,y-.066,z+k*.014,.002,.055,.005,[.06,0,0]);
    }else{
      add(ball,i===5?steel:c,x,y-.052,z,.017,.062,.038,[0,.13,0],i===5?'metal':'solid');
      add(ball,i===5?0x716251:0x935429,x-.008,y-.056,z,.011,.047,.029,[0,.13,0]);
    }
  }
  // Oak range hood cladding with a slim rolled brass return.
  block(walnut,4.457,2.333,2.374,.012,.713,.848);
  for(let i=0;i<24;i++){
    block(tone(0xc38c55,.75+rand()*.35),4.448,2.333,1.972+i*.035,.019,.70,.027,null,'solid',wood);
  }
  block(bronze,4.439,1.996,2.374,.016,.023,.868,null,'metal');
  block(0xffce89,4.429,1.854,2.357,.013,.004,.743,null,'led-0');
  // Exposed edges of the tall units use the original pulls and oven openings.
  for(const [x,y,w,h] of [[3.43,2.05,.596,.736],[3.43,.34,.596,.476],[3.995,.75,.526,1.296],[3.995,1.91,.526,1.016]]){
    block(tone(sage,1.08),x,y,1.46,w-.006,h-.008,.0015);
    for(const s of [-1,1]){
      block(0x75876a,x+s*(w/2-.021),y,1.464,.033,h-.01,.009);
      block(0x75876a,x,y+s*(h/2-.021),1.464,w-.011,.033,.009);
    }
  }
  // The windowsill keeps the existing sink, cutting boards and faucet clear.
  pot(4.674,.901,4.376,.092,linen);
  // A trailing cutting on a new thin shelf beside the printed cookbooks.
  block(oak,2.945,2.145,1.15,.162,.027,.578,null,'solid',wood);
  for(const z of [.921,1.373])rod(bronze,[3.014,2.045,z],[2.9,2.134,z],.005,'metal');
  pot(2.919,2.16,.976,.061,ink,.298);
  for(let j=0;j<5;j++){
    const h=.127+.033*(j%3),z=1.15+j*.052,c=[clay,sage,linen,ink,oak][j];
    block(c,2.948,2.16+h*.5,z,.118,h,.046);
    for(const dy of [.017,h-.02])block(gold,2.888,2.16+dy,z,.003,.004,.046,null,'metal');
  }
  pot(2.64,.901,4.274,.081,clay);
  for(let i=0;i<3;i++){
    const x=3.915+.147*i, h=.149+.054*(i%2);
    lathe(i===0?milk:i===1?sage:ink,x,.901,4.385,[[0,0],[.055,0],[.063,.012],[.063,h-.015],[.059,h],[0,h]]);
    disk(oak,x,.905+h,4.385,.061,.012);
    disk(bronze,x,.916+h,4.385,.014,.015,'metal');
    ring(linen,x,.918,4.385,.063,'solid');shadow(x,.901,4.385,.18,.18);
  }
  mesaPuesta({block,add,rod,disk,ring,lathe,ball,bud,shadow,low,stamp,cloth,wood,flat,leaf,pot});
  appliances({T,G,add,block,disk,ring,lathe,rod,shadow,ball,torus,cup,stamp,ctx,rect,type,low});
  // Unify the contact under the tea tins and the paired cups.
  shadow(1.372,.922,2.19,.531,.245);
  shadow(2.966,1.275,1.269,.12,.31);
  // Blend in contact shadows at the points where the objects rest on the old
  // baked worktops. Transparent, depth-tested and never the source of a light.
  const shade=document.createElement('canvas');shade.width=shade.height=64;
  const s=shade.getContext('2d'),grad=s.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'rgba(24,10,3,.60)');grad.addColorStop(.5,'rgba(33,20,7,.28)');grad.addColorStop(1,'rgba(55,22,9,0)');
  s.fillStyle=grad;s.fillRect(0,0,64,64);
  for(const [x,y,z,w,h] of shadows){
    add(plain,white,x,y,z,w,h,1,flat,'shadow');
    (groups.shadow.uv).push(...plain.attributes.uv.array);
  }
  for(const [x,y,z,w,h] of tiles){
    add(plain,white,x,y,z,w,h,1,left,'shadow');
    groups.shadow.uv.push(...plain.attributes.uv.array);
  }
  // Uniforms are shared between the original tea shelf geometry, the new
  // counter details and the decorator. Switch finishes without rebuilding meshes.
  const accents=Array.from({length:3},()=>new T.Vector4()),leds=[],hues=Array.from({length:5},()=>new T.Color(1,1,1));
  G.userData.style=(wood,rug,plant)=>{accents[0].copy(wood);accents[1].copy(rug);accents[2].copy(plant)};
  G.userData.lighting=(work,a,b)=>{
    [...work,a,b].forEach((lamp,i)=>{
      if(!lamp)hues[i].setRGB(1,1,1);
      else if(!lamp.on)hues[i].setScalar(0);
      else hues[i].set(lamp.color).multiplyScalar(1.4);
    });light();
  };
  function light(){
    leds.forEach((led,i)=>led.color.copy(hues[i]).multiplyScalar(.12+U.uLamp.value*1.55));
  }
  for(const [key,b] of Object.entries(groups)){
    const g=new T.BufferGeometry();
    for(const [keyName,data,n] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]]){
      if(data.length)g.setAttribute(keyName,new T.Float32BufferAttribute(data,n));
    }
    g.setIndex(b.ix);g.computeBoundingSphere();
    let m;
    if(key==='shadow')m=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),depthWrite:false,transparent:true,toneMapped:false});
    else if(key.startsWith('led-'))leds[+key.slice(4)]=m=new T.MeshBasicMaterial({vertexColors:true});
    else {
      const metal=key==='metal';
      m=new T.MeshStandardMaterial({vertexColors:true,map:key==='print'?atlas:null,envMapIntensity:metal?.42:.065,
        roughness:metal?.29:key==='solid'?.59:.77,metalness:metal?.6:0,side:key==='leaves'?T.DoubleSide:T.FrontSide});
      m.customProgramCacheKey=()=>'tea-room-v2-'+key;
      m.onBeforeCompile=shader=>{
        shader.uniforms.uTeaSamples={value:accents};shader.uniforms.uTeaLights={value:hues};
        shader.uniforms.uTeaLamp=U.uLamp;shader.uniforms.uTeaSky=U.uCielo;
        shader.vertexShader='varying vec3 vKitchen;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vKitchen=position;');
        shader.fragmentShader='varying vec3 vKitchen; uniform float uTeaLamp; uniform vec3 uTeaSky; uniform vec4 uTeaSamples[3]; uniform vec3 uTeaLights[5];\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 p=vKitchen;
          vec4 finish=uTeaSamples[0];
          float grainBase=dot(diffuseColor.rgb,vec3(.27,.61,.12));
          bool woodPart=${key==='print'?'vMapUv.x<.25 && vMapUv.y>.75':key==='solid'?'p.z>1.458 && p.z<1.471 && p.x>3.111 && p.x<4.29':'false'};
          if(finish.w!=0. && woodPart){
            vec3 c=finish.w==5.?vec3(.30,.13,.05):finish.w==4.?vec3(.82,.58,.35)*finish.rgb:finish.rgb;
            vec3 tint=c*clamp(.36+grainBase*1.62,.39,1.14);
            float irradianceHint=dot(outgoingLight,vec3(.27,.61,.12))/max(grainBase,.028);
            outgoingLight=tint*min(irradianceHint,.88);diffuseColor.rgb=tint;
          }
          if(uTeaSamples[1].w!=0. && p.y<.012 && p.x>.79 && p.z>2.77){
            vec3 tint=mix(uTeaSamples[1].rgb*.34,vec3(1.,.85,.56),smoothstep(.04,.57,grainBase))*1.38;
            if(grainBase<.21)tint=mix(tint,uTeaSamples[1].rgb,.74);
            float irradianceHint=dot(outgoingLight,vec3(.27,.61,.12))/max(grainBase,.028);
            outgoingLight=tint*min(irradianceHint,.88);diffuseColor.rgb=tint;
          }
          if(uTeaSamples[2].w!=0. && ${key==='leaves'?'true':'false'}){
            vec3 tint=uTeaSamples[2].rgb*(.47+grainBase*2.);
            float irradianceHint=dot(outgoingLight,vec3(.27,.61,.12))/max(grainBase,.028);
            outgoingLight=tint*min(irradianceHint,.88);diffuseColor.rgb=tint;
          }
          // Extra warm spill is local to the island, shelves and range, leaving
          // the room probe, oven and nearby living room lighting untouched.
          float d=length((p.xz-vec2(1.87,2.))*vec2(.69,1.));
          float under=exp(-6.*max(abs(p.z-2.36)-.34,0.)-5.*abs(p.x-4.66));
          float shelf=exp(-9.*abs(p.x-2.97)-6.*abs(p.z-1.15));
          vec3 pendants=mix(uTeaLights[3],uTeaLights[4],smoothstep(1.43,2.3,p.x));
          vec3 bulb=exp(-2.2*d)*.37*pendants+under*.45*uTeaLights[0]+shelf*.31*uTeaLights[1];
          float toe=exp(-10.*abs(p.z-2.40)-10.*max(0.,abs(p.x-1.87)-.84)-9.*abs(p.y-.08));
          bulb+=.62*toe*uTeaLights[2];
          vec3 fill=uTeaSky*.52+vec3(.105,.067,.035)*uTeaLamp;
          float ao=1.-.40*exp(-9.*abs(p.y));
          // Overhang, shelf and kickboard shadows are tied to metre positions
          // so they remain attached through camera movement and plan changes.
          float edge=max(abs(p.z-1.15)-.27,0.);
          float side=exp(-22.*abs(p.x-3.03)-37.*edge);
          float litShelf=exp(-10.*abs(p.y-1.23))+exp(-10.*abs(p.y-1.74));
          ao*=1.-.44*side*litShelf;
          ao*=1.-.40*exp(-30.*abs(p.y-.875))*step(p.x,2.86)*step(p.z,2.48);
          ao*=1.-.21*exp(-17.*abs(p.z-1.46))*step(3.11,p.x)*step(p.x,4.28);
          float grain=fract(sin(dot(floor(p*1160.),vec3(65.8,52.3,98.5)))*4871.);
          ao*=mix(.968,1.032,grain);
          float daytime=smoothstep(.0,.19,uTeaSky.y);
          float room=mix(.78,.37,daytime);
          ao*=room;
          fill+=vec3(.055,.026,.008)*uTeaLamp*side*litShelf*uTeaLights[1];
          outgoingLight=ao*(outgoingLight + diffuseColor.rgb*(fill+vec3(1.,.62,.28)*bulb*uTeaLamp));
          #include <opaque_fragment>`);
      };
    }
    const mesh=new T.Mesh(g,m);mesh.name='Kitchen · '+key;mesh.receiveShadow=!key.startsWith('led-')&&key!=='shadow';
    mesh.matrixAutoUpdate=false;G.add(mesh);
  }
  montarCajones(T, scene, G, U, calidad);
  for(const g of [box,cylinder,tube,ball,bud,torus,plain])g.dispose();
  return {
    cut(h){G.visible=h>2.7},
    light
  };
}
