// Bat Yam · Travertine, walnut and glazed ceramic.
// One shared batch per surface family. Use the current house's material table,
// textures, shadows, sun and clipping plane rather than importing another scene.
import {buildUpper,upstairsLight,slidingDoors} from './mirador.js';
import {bathDetails,guestBath,groundDetails} from './artesania.js';
import {buildJasmine,leafGeometry} from './patio-jazmin.js';
import {gardenGate,beforeStretch,towelCentre,suites,courtOlive,wetHalf,showerOffset,screenOffset,wcOffset,jambOffset} from './suites.js';
const wax=[237,230,211], stone=[239,233,221], gold=[212,158,90], light=[196,137,77],
  porcelain=[249,247,239], ink=[29,34,35], dusk=[53,56,56], walnut=[228,201,166],
  wood=[224,198,170], mint=[106,155,139], wine=[151,72,57], slate=[54,91,111];
const table={floor:3,wall:0,stone:1,paving:2,oak:4,walnut:5,teak:6,linen:8,wool:9,rug:11,leather:12,
  marble:14,tile:15,porc:17,plaster:23,paint:24,metal:25,leaf:26,glow:29,mirror:30,glass:31};
const {sin,cos,PI}=Math, half=PI/2;
const tone=(c,t)=>c.map(v=>Math.min(255,Math.round(v*t)));

function kit(E) {
  const {T}=E,lite=E.calidad==='baja',N=lite?12:E.plena?32:20;
  const geometry={
    block:new T.BoxGeometry(),shade:new T.CylinderGeometry(.54,1,1,N,1,true),rod:new T.CylinderGeometry(1,1,1,N),taper:new T.CylinderGeometry(1,.77,1,N),
    drop:new T.SphereGeometry(1,N,lite?7:12),bud:new T.SphereGeometry(1,lite?5:9,5),
    rim:new T.TorusGeometry(1,.047,6,N*2),roll:new T.TorusGeometry(1,.15,7,N+6),
    leaflet:leafGeometry(T),sheet:new T.PlaneGeometry()
  };
  // Superellipsoids give the textiles rounded, gently pinched corners.
  const cushion=geometry.cushion=new T.SphereGeometry(1,lite?12:E.plena?36:24,lite?9:E.plena?24:16);
  const {position:verts,normal:norms}=cushion.attributes;
  const soft=(x,a)=>Math.sign(x)*Math.pow(Math.abs(x),a);
  const unit=new T.Vector3();
  for(let i=0;i<verts.count;i++){
    const {x,y,z}=unit.fromBufferAttribute(verts,i);
    verts.setXYZ(i,soft(x,.56),soft(y,.56),soft(z,.56));
    unit.set(soft(x,1.44),soft(y,1.44),soft(z,1.44)).normalize();norms.setXYZ(i,unit.x,unit.y,unit.z);
  }
  const mat=(zone,type='casa')=>E.casa.children.find(o=>o.userData.zona===zone&&o.userData.clase===type).material;
  const inside=mat('dorm'),outside=mat('parcela'),clear=mat('edif','cristal');
  // No dynamic light sources or extra shadow passes. Approximate the local
  // spill of the fixtures only on unbaked furniture, using the shared exposure.
  const compile=inside.onBeforeCompile,key=inside.customProgramCacheKey;
  inside.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('totalEmissiveRadiance += emision;', `
      if (vLuv.x<.001 && vLuv.y<.001 && vWp.z < -1.4 && vWp.y<2.75 && uCorte>8.) {
        float occlusion=1.;vec3 wash=vec3(0.);
        // Daylight from the open sky and a warm pool under the lantern.
        // Keep this wash confined to the new unbaked court, not the baths.
        if(vWp.x>-4.599 && vWp.x< -3.38 && vWp.z< -5.415 && vWp.z> -7.56){
          vec3 d=vWp-vec3(-3.68,1.68,-5.966);
          vec3 canopy=vWp-vec3(-4.12,1.35,-7.23);
          float citrus=1./(1.+dot(canopy,canopy)*2.4);
          float lantern=1./(1.+dot(d,d)*6.);
          vec3 spill=vec3(1.,.655,.295)*(1.21*lantern+.66*citrus+.10);
          reflectedLight.indirectDiffuse+=diffuseColor.rgb*(vec3(.13,.19,.15)*uCielo+spill*uLamp);
        }else if(vWp.z < -5.05){
          float cx= vWp.x < -3.7 ? -6.08 : vWp.x < .9 ? -1.90 : 3.66;
          vec3 a=vec3(abs(vWp.x-cx),vWp.y,vWp.z);
          vec3 d=vec3(a.x-.399,max(abs(a.y-1.59)-.164,0.),a.z+7.12);
          float f=1./(1.+dot(d,d)*26.);
          wash+=vec3(1.,.68,.39)*f*1.15;
          float side=exp(-14.*abs(a.x-${(wetHalf-.15).toFixed(3)}));
          float top=exp(-13.*abs(a.y-2.58));
          float base=exp(-6.*abs(a.y));
          float back=exp(-11.*abs(a.z+7.19));
          float vanity=exp(-3.*max(0.,a.x-.37)-5.*abs(a.z+6.92));
          occlusion*=1.-.45*min(1.,side*back+base*(back+side+vanity)+top*(back+side));
          occlusion*=1.-.36*back*exp(-14.*abs(a.y-.76))*step(a.x,.41);
          wash+=vec3(1.,.55,.18)*.48*vanity*exp(-6.*abs(a.y-.29));
        } else if(vWp.x>1.){
          vec3 p=vWp;
          vec3 d=p-vec3(1.369,1.134,-4.76);
          wash+=vec3(1.,.55,.21)*1.3/(1.+17.*dot(d,d));
          float shelf=exp(-4.*abs(p.x-4.55));
          float band=exp(-7.*min(abs(p.y-1.575),min(abs(p.y-1.971),abs(p.y-2.425))));
          wash+=vec3(1.,.65,.33)*shelf*band*.72;
          if(p.y<.044){
            vec2 o=(p.xz-vec2(2.11,-4.015))*vec2(2.27,2.49);
            float under=exp(-dot(o,o));
            float desk=(1.-smoothstep(2.92,3.18,p.x))*(1.-smoothstep(-4.66,-4.08,p.z));
            occlusion*=1.-.62*max(under,max(desk,.83*smoothstep(4.04,4.52,p.x)));
          }
          occlusion*=1.-.32*shelf*smoothstep(4.48,4.81,p.x);
        }
        reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*occlusion+wash*diffuseColor.rgb*uLamp;
      }
      ${upstairsLight}
      totalEmissiveRadiance += emision;`);
  };
  inside.customProgramCacheKey=()=>key.call(inside)+'-ensuite-jasmine-v3';
  inside.needsUpdate=true;
  const tmp=new T.Object3D(),v=new T.Vector3(),n=new T.Vector3(),normal=new T.Matrix3();
  function batch(material=inside,transform=null){
    const p=[],nm=[],tint=[],uv=[],index=[];
    function put(shape,type,rgb,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      const g=geometry[shape==='drop'&&transform&&(type==='linen'||type==='wool')&&w>.09?'cushion':shape],a=g.attributes,base=p.length/3;
      tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.updateMatrix();
      normal.getNormalMatrix(tmp.matrix);
      for(let i=0;i<a.position.count;i++){
        v.fromBufferAttribute(a.position,i).applyMatrix4(tmp.matrix);
        n.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal);
        if(transform)transform(v,n);
        p.push(v.x,v.y,v.z);nm.push(n.x,n.y,n.z,table[type]/127);
        // Local occlusion under shelving, around sanitary fittings and at skirtings.
        const dry=material===inside&&type!=='glow',fall=dry?(.87+.12*n.y+.035*n.z+.04*Math.min(v.y,1.3))*(v.y<.026?.76:1):1;
        const alpha=type==='metal'?137:type==='mirror'?27:type==='paint'?239:209;
        tint.push(Math.min(255,rgb[0]*fall),Math.min(255,rgb[1]*fall),Math.min(255,rgb[2]*fall),alpha);
        if(type==='leaf'||type==='rug')uv.push(a.uv.getX(i)*24,a.uv.getY(i)*24);
        else uv.push(Math.abs(n.x)>.7?v.z:v.x,Math.abs(n.y)>.7?v.z:v.y);
      }
      for(const j of g.index.array)index.push(base+j);
    }
    const shape=id=>(...args)=>put(id,...args);
    const box=shape('block'),rod=shape('rod'),drop=shape('drop'),bud=shape('bud'),rim=shape('rim'),roll=shape('roll'),pot=shape('taper');
    function join(label){
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(nm,4));g.setAttribute('nm',g.attributes.normal);
      g.setAttribute('tin',new T.Uint8BufferAttribute(tint,4,true));g.setAttribute('tuv',new T.Float32BufferAttribute(uv,2));
      g.setAttribute('luv',new T.BufferAttribute(new Uint16Array(uv.length),2,true));g.setIndex(index);
      const mesh=new T.Mesh(g,material);mesh.name=label;mesh.castShadow=material!==clear;
      mesh.receiveShadow=true;if(material===clear)mesh.renderOrder=4;E.scene.add(mesh);return mesh;
    }
    function plant(x,y,z,r){
      pot('porc',tone(wax,.91),x,y+r*.6,z,r,r*1.2,r);
      rod('paint',[69,45,28],x,y+r*1.21,z,r*.93,r*.05,r*.93);
      for(let i=0;i<(lite?7:15);i++){
        const a=i*2.4,h=r*(1.24+.4*cos(7*a)),b=.25+.065*i;
        bud('leaf',tone([125,170,102],.89+.2*sin(i*25)),x+sin(a)*r*.58,y+r*1.43+h*.58,z+cos(a)*r*.58,r*.27,h,r*.095,b,a,-.12);
      }
    }
    return {box,rod,drop,bud,rim,roll,pot,plant,join,lite,leaf:shape('leaflet'),shade:shape('shade')};
  }
  return {batch,clear,outside,inside,dispose:()=>Object.values(geometry).forEach(g=>g.dispose())};
}

function shell({box},ext,glazing,s){
  const {x,wall}=s, side=ext.box, width=2*wetHalf, inner=width-.24;
  // New wet core on the old back terrace. A continuous double skin allows
  // the two sliding panels to pocket without crossing a glazed window.
  side('wall',wax,x,1.35,-6.76,width,2.82,.12);
  side('stone',wax,x,.14,-6.835,width-.01,.36,.045);
  side('stone',stone,x,2.738,-6.1,width+.04,.15,1.55);
  side('wall',wax,x,2.88,-6.12,width-.01,.16,1.49);
  side('stone',stone,x,2.967,-6.12,width,.025,1.50);
  side('paving',wax,x,-.060,-5.99,width,.12,1.68);
  box('plaster',wax,x,2.43,-5.248,2.55,.46,.158);
  box('oak',wood,x,2.407,-5.142,2.56,.048,.039);
  for(const sideSign of [-1,1]){
    const a=x+(wetHalf-.06)*sideSign, u=x+.935*sideSign, frame=x+jambOffset*sideSign;
    // Cut all three layers at the same two reveals.
    // A separate lintel carries the wall over the sliding garden door.
    const garden=s.id==='bathGarden'&&sideSign===1;
    const rear=beforeStretch(gardenGate.z-gardenGate.half-.036);
    const front=beforeStretch(gardenGate.z+gardenGate.half+.036);
    const skin=(draw,kind,c,px,y,z,w,h,d)=>{
      if(!garden){draw(kind,c,px,y,z,w,h,d);return}
      const lo=z-d/2,hi=z+d/2,top=y+h/2;
      if(lo<rear)draw(kind,c,px,y,(lo+rear)/2,w,h,rear-lo);
      if(hi>front)draw(kind,c,px,y,(hi+front)/2,w,h,hi-front);
      if(top>2.176)draw(kind,c,px,(top+2.176)/2,(front+rear)/2,w,top-2.176,front-rear);
    };
    skin(side,'wall',wax,a,1.33,-6.047,.12,2.80,1.35);
    box('plaster',wax,u,1.148,-5.258,.67,2.307,.218);
    box('oak',wood,frame,1.125,-5.24,.063,2.25,.306);
    box('walnut',walnut,frame,1.135,-5.071,.087,2.27,.033);
    box('metal',gold,frame+sideSign*.024,1.135,-5.051,.008,2.27,.006);
    box('metal',dusk,x+1.252*sideSign,1.66,-5.264,.054,1.46,.10);
    // Exterior returns on old window cut lines.
    side('stone',stone,x+1.27*sideSign,1.19,-5.295,.058,2.385,.246);
    // The porch widens behind the original façade. Keep its old cut lines
    // so neither bedroom corners nor the adjoining stair wall are truncated.
    side('wall',wax,x+sideSign*(wetHalf+1.262)/2,1.33,-5.387,wetHalf-1.262,2.80,.063);
    skin(box,'plaster',wax,x+(wetHalf-.134)*sideSign,1.34,-6.03,.016,2.65,1.34);
    skin(box,'stone',wax,x+(wetHalf-.149)*sideSign,.055,-6,.02,.11,1.31);
  }
  // A slim dado grounds the pocket walls on the original floor.
  for(const sideSign of [-1,1])box('oak',wood,x+sideSign*.951,.045,-5.129,.608,.09,.04);
  box('walnut',walnut,x,2.25,-5.07,1.30,.078,.036);
  box('oak',wood,x,2.215,-5.244,1.25,.076,.295);
  box('glow',light,x,2.17,-5.225,1.08,.012,.018);
  box('metal',gold,x,.012,-5.139,1.26,.01,.025);
  box('stone',stone,x,.007,-5.277,1.29,.01,.322);
  box('plaster',wax,x,2.63,-6.027,inner+.01,.06,1.37);
  for(const sign of [-1,1]){
    box('glow',light,x+sign*.66,2.59,-6.01,.14,.02,.14);
    side('teak',wood,x+sign*.915,1.56,-6.846,.09,.37,.04);
    side('glow',light,x+sign*.915,1.56,-6.872,.05,.28,.022);
  }
  // Short fluted green/blue/clay wall tiles and an illuminated mirror.
  box('paint',tone(wall,.66),x,1.30,-6.692,inner+.01,2.62,.024);
  for(let i=-13;i<=13;i++)for(let j=0;j<6;j++){
    box('tile',tone(wall,1.09+.084*sin(i*6.6+j*208)),x+i*.1005,.218+.435*j,-6.671,.098,.432,.024);
  }
  box('marble',wax,x,.008,-6.032,inner,.012,1.314);
  box('wool',tone(wall,1.15),x,.019,-5.692,.857,.009,.44);
  for(const sign of [-1,1])for(const dl of [.14,.16])box('linen',wax,x,.024,-5.692+sign*dl,.839,.004,.008);
  // The wet-room extension gives the walk-in screen 1.19 m of clear approach.
  glazing.box('glass',mint,x-screenOffset,1.081,-6.345,.012,2.10,.624);
  for(const y of [.039,2.13])box('metal',gold,x-screenOffset,y,-6.347,.018,.018,.631);
  for(const z of [-6.651,-6.035])box('metal',gold,x-screenOffset,1.081,z,.017,2.103,.019);
}

function fittings(k,s) {
  const {box,rod,drop,bud,rim,roll,pot,plant,lite}=k;
  bathDetails(k,s);
  const {x,wall,linen}=s;
  // Stone countertop, ribbed floating drawers, a rimmed vessel and a brass mixer.
  box('walnut',wood,x,.554,-6.446,.765,.37,.39);
  for(let i=-8;i<=8;i++)box('oak',tone(wood,.93+.062*cos(i)),x+i*.044,.553,-6.242,.04,.342,.018);
  box('metal',gold,x,.63,-6.217,.25,.017,.035);
  box('marble',stone,x,.761,-6.435,.806,.069,.444);
  box('glow',light,x,.366,-6.384,.64,.011,.020);
  pot('paint',porcelain,x,.844,-6.421,.238,.105,.149);
  drop('paint',[198,203,193],x,.895,-6.421,.211,.007,.130);
  rim('paint',porcelain,x,.897,-6.421,.225,.142,.187,half);
  rod('metal',dusk,x,.906,-6.421,.027,.005,.027);
  rod('metal',gold,x,1.112,-6.525,.017,.236,.017,half);
  rod('metal',gold,x,1.102,-6.412,.017,.048,.017);
  rod('metal',gold,x+.12,1.107,-6.622,.034,.066,.034,half);
  // Round mirror, cove backlight, brass surround and wall sconces.
  const y=1.61;
  rod('glow',[158,112,66],x,y,-6.647,.356,.019,.356,half);
  rod('metal',gold,x,y,-6.629,.346,.027,.346,half);
  rod('mirror',[173,193,196],x,y,-6.612,.327,.012,.327,half);
  rim('metal',gold,x,y,-6.606,.334,.334,.206);
  for(const side of [-1,1]){
    const dx=x+side*.399;
    rod('metal',gold,dx,1.595,-6.582,.022,.437,.022);
    rod('glow',[203,166,113],dx,1.595,-6.576,.024,.352,.024);
  }
  plant(x+.304,.799,-6.51,.063);
  rod('porc',wall,x-.302,.864,-6.447,.034,.131,.034);
  rod('metal',gold,x-.302,.945,-6.447,.017,.042,.017);
  box('metal',gold,x-.293,.966,-6.447,.045,.011,.01);
  // Walk-in rain shower with recessed drain and knobs.
  const ground=Boolean(s.id), sx=x-(ground?showerOffset:.8);
  box('porc',[205,204,190],sx,.032,-6.016,ground?.836:.68,.034,1.28);
  box('metal',dusk,sx,.051,-6.517,.45,.006,.066);
  for(let i=-8;i<=8;i++)box('metal',gold,sx+.025*i,.055,-6.517,.007,.003,.062);
  rod('metal',gold,sx,1.62,-6.603,.014,1.166,.014);
  rod('metal',gold,sx,2.207,-6.378,.016,.49,.016,half);
  rod('metal',gold,sx,2.18,-6.15,.154,.044,.154);
  rod('metal',ink,sx,2.153,-6.15,.142,.011,.142);
  if(!lite)for(let i=0;i<33;i++){
    const d=.021*Math.sqrt(i);
    rod('metal',gold,sx+d*cos(i*2.4),2.146,-6.15+d*sin(i*2.4),.004,.01,.004);
  }
  box('metal',gold,sx,1.073,-6.564,.31,.052,.063);
  for(const sign of [-1,1])rod('metal',gold,sx+sign*.114,1.073,-6.508,.033,.061,.033,half);
  const shelf=sx-(ground?.343:.243);
  box('marble',wax,shelf,1.29,-6.38,.17,.036,.36);
  for(let i=0;i<3;i++){
    const z=-6.51+.107*i,h=.14+.032*i;
    rod('porc',[mint,wax,wine][i],shelf-.011,1.31+h*.5,z,.036,h,.036);
    rod('metal',gold,shelf-.011,1.323+h,z,.023,.03,.023);
  }
  // Wall-hung WC, flush plate, towel warmer and folded towels.
  const wc=x+(ground?wcOffset:.77), rail=x+(ground?.20:0);
  box('paint',porcelain,wc,.33,-6.55,.358,.245,.20);
  drop('paint',porcelain,wc,.335,-6.388,.198,.162,.28);
  drop('paint',[120,139,144],wc,.49,-6.335,.144,.019,.18);
  roll('paint',porcelain,wc,.499,-6.335,.163,.207,.172,half);
  box('metal',gold,wc,.936,-6.65,.234,.145,.023);
  for(let i=0;i<2;i++)rod('metal',tone(gold,.7),wc-.046+i*.103,.936,-6.63,.036-i*.01,.019,.037-i*.01,half);
  // Keep the brass towel ladder, its brackets and the enamel seascape
  // together on the solid side of the return, clear of the pocket.
  const towel=s.id==='bathGarden'?towelCentre:-5.79;
  for(const z of (s.id==='bathGarden'?[towel-.234,towel+.234]:[-5.559,-6.026]))rod('metal',gold,rail+1.089,1.225,z,.015,.798,.015);
  for(let i=0;i<8;i++)rod('metal',gold,rail+1.084,.889+i*.103,towel,.012,.465,.012,half);
  box('linen',linen,rail+1.05,1.268,towel,.054,.573,.322);
  for(const y of [1.025,1.048])box('linen',wax,rail+1.021,y,towel,.006,.011,.32);
  box('oak',wood,wc,1.426,-6.57,.56,.035,.162);
  for(let i=-1;i<=1;i++) {
    rod('linen',i===0?linen:wax,wc+i*.154,1.513,-6.532,.068,.186,.068,half);
    rim('linen',tone(i===0?linen:wax,.8),wc+i*.154,1.513,-6.434,.047,.047,.048);
  }
  
}

function pocket(kit,x,sign){
  const {box,join}=kit.batch(),cx=x+sign*.288;
  box('walnut',walnut,cx,1.09,-5.248,.577,2.166,.042);
  for(const face of [-1,1]){
    const z=-5.248+face*.024;
    for(let k=-4;k<=4;k++)box('oak',tone(wood,.98+.056*sin(k)),cx+k*.061,1.105,z,.057,2.058,.014);
    box('metal',gold,cx-sign*.202,1.094,z+face*.01,.036,.296,.012);
    box('metal',dusk,cx-sign*.202,1.094,z+face*.017,.019,.26,.006);
  }
  return join('Private bath · sliding leaf');
}

// Record library. Covers and the monitor are drawn into one small, local atlas.
// This keeps the panoramas and record sleeves legible on the compact WebGL view.
function artwork(E) {
  const {T}=E,c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext('2d');
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const text=(s,x,y,size,col,f='Georgia')=>{g.fillStyle=col;g.font='bold '+size+'px '+f;g.fillText(s,x,y)};
  const disc=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill()};
  const sky=g.createLinearGradient(0,0,0,494);
  for(const [q,r] of [[0,'#16445a'],[.46,'#dd8e6e'],[.60,'#ffd7a7'],[1,'#c3ddbe']])sky.addColorStop(q,r);
  rect(0,0,1024,512,sky);disc(608,207,68,'#fff2ba');
  for(let j=0;j<4;j++){
    g.fillStyle=['#cd796b','#935575','#4b4562','#253049'][j];g.beginPath();g.moveTo(0,352);
    for(let i=0;i<=1024;i+=3)g.lineTo(i,210+32*j+79*cos(i/193+j*.56)+18*sin(i/51+j)+3*sin(i*.31)+1.45*cos(i*1.19));
    g.lineTo(1024,382);g.lineTo(0,382);g.fill();
  }
  const sea=g.createLinearGradient(0,281,0,510);sea.addColorStop(0,'#90b2ab');sea.addColorStop(1,'#162843');
  rect(0,281,1024,231,sea);
  for(let i=0;i<780;i++){
    const x=(i*133.34)%1024,y=283+(i*37.21)%219;
    rect(x,y,5+24*(1+sin(i*75)),1.4,Math.abs(x-590)<20+.36*(y-281)?'#ffdc9988':'#b7d4ce39');
  }
  rect(38,49,347,392,'#122331ed');rect(68,77,79,13,'#e79a69');
  text('Sounds of the sea',68,149,36,'#fff1db');text('BAT YAM    /    STEREO',68,191,17,'#a8d8db','Arial');
  for(let i=0;i<64;i++){
    const h=6+71*Math.pow(.5+.25*cos(.64*i)+.25*sin(17*i),1.4);
    rect(68+i*4.4,278-h*.5,2.5,h,i<21?'#fab079':'#68aaa5');
  }
  rect(68,354,284,3,'#81aba8');rect(68,354,95,3,'#fec08f');disc(163,355,6,'#fec08f');
  text('01:15',68,399,21,'#e4e5df','Arial');text('03:46',296,399,21,'#e4e5df','Arial');
  // An original pair of sleeves, with contrasting mid-century print palettes.
  for(let k=0;k<2;k++){
    g.save();g.translate(512*k,512);g.beginPath();g.rect(0,0,512,512);g.clip();
    const bg=k?'#153d46':'#cc593b',ivory='#f7d899';
    rect(0,0,512,512,bg);
    if(!k){
      disc(306,269,169,ivory);
      for(let j=0;j<14;j++)rect(0,223+16*j,512,2+j*.6,bg);
      for(let j=0;j<6;j++)disc(76+j*23,380-j*12,58-j*6,'#142831');
      text('S U R',40,97,79,'#1a3034');text('ANALOG    /    33',34,479,22,ivory,'Arial');
    }else{
      for(let i=0;i<10;i++){
        g.strokeStyle=i<3?'#e97f4f':ivory;g.lineWidth=10;g.beginPath();
        g.ellipse(260,240,190,60+i*9,i*.12,0,PI*2);g.stroke();
      }
      text('Slow sea',43,463,72,ivory);
    }
    g.restore();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const material=new T.MeshBasicMaterial({map,toneMapped:false});
  material.onBeforeCompile=s=>{
    s.uniforms.suiteCut=E.U.uCorte;
    s.vertexShader='varying float sy;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsy = (modelMatrix * vec4(position,1.)).y;');
    s.fragmentShader='varying float sy; uniform float suiteCut;\n'+s.fragmentShader.replace('#include <map_fragment>','if(sy>suiteCut)discard;\n#include <map_fragment>');
  };
  function print(name,x,y,z,w,h,rotation,u,v,du,dv){
    const geo=new T.PlaneGeometry(w,h),a=geo.attributes.uv;
    for(let i=0;i<a.count;i++)a.setXY(i,u+du*a.getX(i),v+dv*a.getY(i));
    const m=new T.Mesh(geo,material);m.name=name;m.rotation.y=rotation;m.position.set(x,y,z);E.scene.add(m);
  }
  print('PC · Sounds of the sea',2.04,1.182,-4.718,.851,.426,0,.002,.502,.996,.496);
  print('Record · South',4.404,1.818,-3.223,.323,.323,-half,.002,.002,.496,.496);
  print('Record · Slow sea',4.404,1.818,-2.847,.323,.323,-half,.502,.002,.496,.496);
}

function library({box,rod,drop,rim,plant,lite}) {
  const books=[slate,wine,[53,100,87],[202,154,79],[213,191,146],ink,[96,61,46],[136,152,135]];
  // Recesses, moveable shelves, and dividers. The long middle bay fits LPs.
  box('walnut',tone(walnut,.68),4.818,1.284,-2.851,.071,2.472,2.157);
  for(const z of [-3.91,-3.523,-2.499,-1.788]){
    box('walnut',walnut,4.622,1.272,z,.421,2.456,.041);
    box('metal',gold,4.408,1.27,z,.009,2.39,.013);
  }
  for(const y of [.105,.466,.866,1.619,2.022,2.474]){
    box('oak',wood,4.61,y,-2.851,.423,.041,2.161);
    box('walnut',walnut,4.39,y,-2.851,.024,.045,2.161);
    if(y>1)box('glow',[166,113,59],4.464,y-.026,-2.864,.014,.01,2.04);
  }
  const bays=[[-3.876,-3.557],[-3.485,-2.537],[-2.46,-1.823]];
  for(const [j,[start,end]] of bays.entries()){
    for(const [row,y] of [.13,.493,.897,1.252,1.643,2.049].entries()){
      if(j===1&&[2,3,4].includes(row)||row===2&&j===2||row===3&&j===2)continue;
      if(row===3&&j===0)box('oak',wood,4.604,y-.023,(start+end)/2,.39,.036,end-start);
      let z=start,k=0;
      while(z<end-.035){
        const a=k+row*17+j*31, lp=row<2;
        const w=lp?(lite?.034:.021)+.008*(1+sin(a*134)):.035+.022*(1+sin(61*a));
        const h=lp?.309+.01*sin(99*a):.255+.042*sin(a*6.91)+.02*cos(a*32.92);
        if(z+w>end)break;
        const color=lp&&k%6?([ink,[64,58,51],[57,74,71],dusk][k%4]):books[(a*5)%books.length];
        const d=lp?.31:.24+.033*cos(a*31.71);
        box('linen',color,4.784-d*.5,y+h*.5,z+w*.5,d,h,w-.003);
        if(!lite||k%2===0)box('paint',k%2?gold:wax,4.782-d,y+h*.67,z+w*.5,.005,lp?.048:.012,w*.62);
        if(!lp&&!lite)for(const dy of [.043,.055,h-.034])box('paint',gold,4.782-d,y+dy,z+w*.5,.005,.005,w*.87);
        z+=w;k++;
      }
    }
  }
  for(let j=0;j<2;j++)box('paint',ink,4.435,1.818,-3.223+.376*j,.054,.332,.332);
  // Two nearfield speakers, a compact receiver and a visible playable LP.
  for(const z of [-3.371,-2.646]) {
    box('walnut',wood,4.597,1.114,z,.289,.436,.204);
    box('paint',ink,4.449,1.114,z,.018,.428,.194);
    for(const [h,r] of [[1.047,.071],[1.228,.034]]){
      rod('metal',dusk,4.429,h,z,r,.023,r,0,0,half);
      rim('metal',tone(gold,.78),4.416,h,z,r*.997,r*.997,r,0,-half);
      drop('paint',ink,4.413,h,z,r*.32,r*.45,r*.45);
    }
  }
  box('metal',ink,4.556,.957,-3.016,.38,.133,.483);
  box('metal',dusk,4.361,.957,-3.016,.012,.124,.47);
  for(const z of [-3.202,-2.84])rod('metal',gold,4.343,.955,z,.035,.034,.035,0,0,half);
  for(let j=0;j<13;j++)box('glow',j<9?mint:wine,4.351,.946,-3.117+j*.014,.006,.012,.009);
  box('oak',wood,4.566,1.046,-3.016,.372,.055,.482);
  for(const [y,r,c] of [[1.087,.159,dusk],[1.103,.153,ink],[1.107,.057,wine],[1.112,.009,gold]]){
    rod('paint',c,4.542,y,-3.049,r,.011,r);
  }
  for(let j=0;j<4;j++)rim('paint',dusk,4.542,1.109,-3.049,.067+j*.022,.067+j*.022,.012,half);
  rod('metal',gold,4.691,1.124,-2.853,.022,.089,.022);
  box('metal',gold,4.568,1.162,-2.884,.254,.011,.014,0,-.26);
  box('paint',ink,4.446,1.157,-2.92,.041,.022,.022);
  plant(4.59,.894,-2.147,.161);
}

function office({box,rod,drop,bud,rim,pot,plant,lite}){
  // The baked floor included old bed shadows. Lay a flush parquet finish.
  box('floor',tone(wax,.91),2.914,.005,-3.28,3.857,.009,3.735);
  // Thin stone-edged desk, cable tray, drawers with brass pulls.
  box('walnut',walnut,2.056,.749,-4.71,1.856,.073,.786);
  box('metal',gold,2.056,.751,-4.314,1.853,.009,.005);
  box('oak',wood,1.376,.392,-4.718,.438,.643,.658);
  for(let i=0;i<3;i++){
    box('walnut',wood,1.376,.198+.193*i,-4.374,.421,.181,.035);
    box('metal',gold,1.376,.223+.193*i,-4.341,.16,.012,.027);
  }
  box('metal',ink,2.257,.583,-4.969,1.303,.117,.118);
  for(const z of [-4.425,-4.946]){
    box('metal',dusk,2.906,.376,z,.043,.712,.043);
    box('metal',gold,2.906,.058,z,.05,.105,.05);
  }
  box('metal',dusk,2.905,.046,-4.685,.049,.041,.575);
  // Monitor, PC case with cooling rings, desk pad and individually raised keys.
  box('metal',dusk,2.04,.804,-4.792,.344,.027,.173);
  box('metal',dusk,2.04,1.002,-4.805,.062,.424,.056);
  box('paint',ink,2.04,1.182,-4.756,.888,.464,.07);
  box('metal',gold,2.04,.957,-4.717,.03,.003,.005);
  box('metal',dusk,2.775,1.037,-4.758,.231,.501,.472);
  box('paint',ink,2.775,1.042,-4.515,.22,.47,.018);
  for(const y of [.929,1.108]){
    rod('metal',dusk,2.775,y,-4.50,.075,.012,.075,half);
    rim('glow',tone(mint,.64),2.775,y,-4.49,.074,.074,.074);
    for(let i=0;i<7;i++)bud('metal',ink,2.775+.041*sin(i*.8976),y+.041*cos(i*.8976),-4.486,.015,.029,.006,0,0,-i*.8976-.57);
  }
  rod('glow',light,2.775,1.239,-4.492,.007,.01,.007,half);
  box('leather',[90,104,94],2.103,.789,-4.529,.883,.007,.352);
  box('metal',ink,2.045,.811,-4.505,.466,.03,.161);
  for(let i=0;i<15;i++)for(let j=0;j<5;j++){
    if(j===4&&i>3&&i<11)continue;
    box('paint',j===0&&i===0?wine:i%13&&j<4?[86,91,87]:dusk,1.838+i*.0295,.831,-4.564+.029*j,.026,.013,.024);
  }
  box('paint',dusk,2.043,.831,-4.448,.201,.013,.024);
  drop('paint',ink,2.413,.815,-4.528,.035,.028,.058);
  box('paint',dusk,2.414,.842,-4.548,.008,.005,.017);
  // Brass task light and small ceramic planter.
  rod('metal',gold,1.369,.794,-4.76,.104,.021,.104);
  rod('metal',gold,1.369,1.004,-4.76,.008,.412,.008);
  drop('metal',gold,1.369,1.213,-4.76,.087,.067,.087);
  pot('metal',gold,1.369,1.196,-4.76,.132,.061,.132,PI);
  rod('glow',light,1.369,1.157,-4.76,.126,.015,.126);
  rod('glow',light,1.369,1.172,-4.76,.103,.015,.103);
  plant(1.368,.789,-4.44,.067);
  // A deep green reading chair on a five-star base, facing the display.
  const chair=[49,96,86],x=2.105,z=-3.985;
  rod('metal',dusk,x,.269,z,.044,.419,.044);
  rod('metal',gold,x,.256,z,.051,.066,.051);
  for(let i=0;i<5;i++){
    const a=i*PI*.4;
    box('metal',dusk,x+.153*sin(a),.126,z+.153*cos(a),.047,.037,.326,0,a);
    drop('paint',ink,x+.304*sin(a),.069,z+.304*cos(a),.039,.062,.053,0,a);
  }
  drop('leather',chair,x,.478,z,.279,.072,.254);
  drop('leather',chair,x,.525,z,.297,.086,.28);
  drop('leather',chair,x,.807,z+.242,.296,.367,.069,.108);
  for(const sign of [-1,1]){
    box('metal',gold,x+sign*.257,.618,z+.04,.023,.243,.024);
    drop('leather',chair,x+sign*.263,.738,z+.024,.043,.035,.193);
  }
  for(let i=-2;i<=2;i++)drop('leather',tone(chair,.78+.054*cos(i)),x+i*.092,.837,z+.294,.057,.244,.037,.112);
  for(let i=-2;i<=2;i++)drop('metal',gold,x+i*.091,.832,z+.331,.009,.009,.005);
  // Woven rug over the original wood floor, with a double woven border.
  box('wool',tone(wax,.99),2.898,.018,-3.022,2.447,.013,1.962);
  for(const sign of [-1,1])for(let j=0;j<3;j++) {
    const dx=1.158-j*.028,dz=.92-j*.028;
    box('wool',j===1?slate:wine,2.898+sign*dx,.026,-3.022,.014,.003,2*dz);
    box('wool',j===1?slate:wine,2.898,.026,-3.022+sign*dz,2*dx,.003,.014);
  }
  for(let k=-3;k<=3;k++){
    for(const sign of [-1,1]){
      box('linen',k%2===0?wine:slate,2.898+k*.28,.026,-3.022+sign*.74,.106,.004,.106,0,PI*.25);
      box('linen',wax,2.898+k*.28,.029,-3.022+sign*.74,.066,.003,.066,0,PI*.25);
    }
  }
  // Fluted oak over the corner of the former window.
  for(let i=0;i<10;i++){
    box('oak',tone(wood,.87+.06*sin(i*8)),2.463+i*.061,1.532,-5.107,.052,1.482,.069);
  }
}

export function buildSuites(E){
  const stretch=p=>{p.z-=.54*Math.min(1,Math.max(0,(-p.z-5.359)/.645))};
  const tools=kit(E),ext=tools.batch(tools.outside,stretch),glazing=tools.batch(tools.clear,stretch),leaves=[];
  E.upperFurniture=buildUpper(tools,fittings);
  E.upperFurniture.select(E.upperSelection);
  const guest=tools.batch();guestBath(guest);guest.join('Guests · teak, ceramic and brass');
  const slide=slidingDoors(tools);
  const studio=tools.batch();office(studio);library(studio);groundDetails(studio);
  studio.join('Office · desk and record library');artwork(E);
  for(const s of suites){
    const wet=tools.batch(tools.inside,stretch);shell(wet,ext,glazing,s);fittings(wet,s);
    wet.join(s.name+' · ducha, lavabo e inodoro');
    leaves.push({x:s.x,open:0,closed:s.id==='bathGarden',left:pocket(tools,s.x,-1),right:pocket(tools,s.x,1)});
  }
  // The central planter stays against the garden fence. The three wet
  // rooms retain the 54 cm depth gain and add 40 cm across the dry aisle.
  const court=tools.batch(tools.outside);
  court.box('stone',stone,.84,.36,-7.285,1.38,.812,.381);
  court.box('stone',wax,.84,.749,-7.285,1.39,.07,.421);
  court.box('paint',[68,56,41],.84,.787,-7.285,1.28,.014,.248);
  // Replace the patio decking where the former chairs cast baked shadows.
  for(let i=0;i<18;i++)court.box('teak',tone(wood,.94+.055*sin(i*21)),.83,-.041,-5.484-i*.115,3.66,.022,.111);
  court.pot('paint',wine,.95,.098,-5.72,.154,.237,.154);
  // The existing olive used to brush the new office wall. Keep its roots
  // at 41.5 cm on a matching clay pot just beside the fence and rosemary.
  const [ox,oz]=courtOlive;
  court.pot('paint',wine,ox,.185,oz,.244,.46,.244);
  court.rod('porc',wax,ox,.371,oz,.254,.056,.254);
  court.rod('metal',gold,ox,.341,oz,.246,.009,.246);
  court.rod('paint',[68,56,41],ox,.415,oz,.219,.005,.219);
  const garden=E.jazmin=buildJasmine(E,tools,court);
  court.join('Garden of the suites');
  ext.join('Three stone extensions and central court');
  glazing.join('Shower screens · clear glass');tools.dispose();
  return {
    blocked:(x,z)=>garden.blocks(x,z)||Math.abs(z+5.248)<.149&&leaves.some(l=>Math.abs(l.x-x)<jambOffset&&l.open<.88),
    update(pos,dt,reduced){
      let changed=slide(E.camera.position,dt,reduced);
      if(garden.update(pos,dt,reduced))changed=true;
      for(const l of leaves){
        const target=!l.closed&&pos&&Math.abs(pos.x-l.x)<1.18&&Math.abs(pos.z+5.25)<1.31?1:0;
        if(l.open===target)continue;
        changed=true;
        l.open=reduced?target:l.open+Math.sign(target-l.open)*Math.min(3.85*dt,Math.abs(target-l.open));
        const q=.585*l.open*l.open*(3-2*l.open);
        l.left.position.x=-q;l.right.position.x=q;
        if(l.open===target)E.renderer.shadowMap.needsUpdate=true;
      }
      return changed;
    }
  };
}
