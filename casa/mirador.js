import {equipRooms} from './estudio-3d.js';
import { collection, suitesCollection, loungeCollection, bathCollection } from './coleccion.js';
// Floor above the original living quarters.
// All furniture shares the existing material arrays, clipping plane, lighting
// and user palettes. One draw batch per space, plus shell, glass and trim.
import { cane,bedDetails,loungeDetails,bouquet } from './artesania.js';
import { floorY as Y } from './planta.js';
const {PI,cos,sin}=Math, h=PI/2;
const cal=[247,243,226], white=[254,252,240], sand=[239,211,175], cider=[190,111,59],
  oak=[239,212,170], walnut=[225,202,173], dark=[53,54,49], bronze=[90,62,42],
  gold=[214,156,88], linen=[244,229,206], lagoon=[57,115,125], indigo=[48,73,101],
  mint=[134,178,152], sage=[83,125,95], clay=[191,94,66], mauve=[127,73,80],
  glowing=[245,176,109], black=[24,32,35], pale=[185,207,209];
const tone=(c,f)=>c.map(k=>Math.min(255,Math.round(k*f)));
const lift=v=>{v.y+=Y};
const extent=(a,b)=>[(a+b)/2,b-a];

function shell(wall,inside,glass){
  const {box:B}=wall,{box:I}=inside;
  // A thin sill follows the existing garage deck. The solar hardware stays
  // above the new slab, and the two roof profiles meet over the stair lobby.
  B('stone',cal,-1.2,-.076,-.30,12.69,.14,10.28);
  B('wall',cal,-1.2,2.836,-.30,12.60,.23,10.20);
  B('wall',cal,-1.2,3.007,-.30,12.69,.124,10.29);
  for(const side of [-1,1]){
    const z=-.30+side*5.024,x=-1.2+side*6.24;
    B('stone',cal,-1.2,3.174,z,12.64,.316,.152);
    B('stone',cal,x,3.174,-.30,.152,.316,9.90);
    B('metal',bronze,-1.2,3.334,z,12.71,.041,.183);
    B('metal',bronze,x,3.334,-.30,.183,.041,9.94);
  }
  // Slender projecting visor above the façade, with continuous teak lining.
  for(const sign of [-1,1]){
    const z=sign===1?4.665:-5.285,face=z+sign*.259;
    B('stone',cal,-1.2,2.67,face,12.91,.17,.691);
    B('teak',oak,-1.2,2.571,face,12.87,.036,.646);
    B('metal',bronze,-1.2,2.603,face+sign*.352,12.93,.038,.017);
    const segment=(a,b,y0,y1)=>{
      const [x,w]=extent(a,b),[y,height]=extent(y0,y1);
      B('wall',cal,x,y,z,w,height,.214);
      I('plaster',white,x,y,z-sign*.115,w,height,.018);
      if(!y0)I('oak',oak,x,.053,z-sign*.135,w,.102,.025);
    };
    // Large north and south openings, with the bath behind a high clerestory.
    const openings=sign<0?[[-6.88,-3.42,.49,2.47],[-2.46,4.54,.19,2.47]]:
      [[-6.88,-3.42,.49,2.47],[-2.46,1.15,.41,2.47],[2.21,4.27,2.05,2.43]];
    let last=-7.50;
    for(const [left,right,lo,hi] of openings){
      segment(last,left,0,2.74);segment(left,right,0,lo);segment(left,right,hi,2.74);last=right;
      const [x,w]=extent(left,right),[y,height]=extent(lo,hi);
      glass.box('glass',pale,x,y,z,w,height,.012);
      const n=Math.ceil(w/1.58);
      for(let i=0;i<=n;i++){
        const a=left+i*w/n;
        B('metal',dark,a,y,z,.052,height,.113);
        I('walnut',walnut,a,y,z-sign*.064,.033,height,.019);
      }
      for(const sy of [lo,hi]){
        B('metal',dark,x,sy,z,w,.06,.172);
        B('teak',oak,x,sy-.045,z,w+.09,.038,.346);
      }
      if(lo>2)for(let j=0;j<5;j++)B('teak',oak,x,lo+.04+j*.073,z+.091,w,.045,.088,.54);
      if(lo<1){
        for(const dir of [-1,1]){
          const tx=(dir===1?right:left)-dir*.12;
          I('metal',gold,tx,2.55,z-sign*.22,.79,.026,.027);
          for(let i=0;i<10;i++){
            I('linen',tone(linen,.89+.10*cos(i*2.5)),tx+dir*(.255-i*.051),1.32,z-sign*(.215+.028*sin(2.5*i)),.071,2.40,.042,0,.63*sin(2.5*i));
          }
        }
      }
    }
    segment(last,5.1,0,2.74);
    // Exterior pivot screens. Narrow blades cast long cast shadows into the rooms.
    for(const [x,n] of [[-7.28,4],[-3.29,7],[1.31,sign>0?6:0],[4.60,4]])for(let i=0;i<n;i++)
      B('teak',tone(walnut,.92+.09*sin(i)),x+i*.1,1.30,z+sign*.196,.056,2.52,.19,0,.22);
    for(const x of [-7.31,-2.69,4.82]){
      B('metal',bronze,x,1.513,z+sign*.311,.092,.38,.065);
      B('glow',glowing,x,1.513,z+sign*.351,.038,.283,.022);
    }
  }
  const end=(x,z1,z2,y0=0,y1=2.72)=>{
    const [z,d]=extent(z1,z2),[y,a]=extent(y0,y1);
    B('wall',cal,x,y,z,.218,a,d);
    I('plaster',white,x-Math.sign(x)*.119,y,z,.021,a,d);
    if(!y0)I('oak',oak,x-Math.sign(x)*.142,.052,z,.028,.104,d);
  };
  end(-7.39,-5.18,4.56);end(4.99,-5.18,-3.22);end(4.99,-2.14,4.56);end(4.99,-3.22,-2.14,2.34);
  // Plane through the landing remains open. The glazed side panel is fixed.
  for(const z of [-3.224,-2.136]){
    B('teak',oak,4.986,1.17,z,.303,2.341,.079);
    B('metal',dark,5.144,1.16,z,.029,2.32,.039);
  }
  B('teak',oak,4.984,2.33,-2.68,.304,.084,1.193);
  B('glow',glowing,5.072,2.278,-2.68,.021,.022,.90);
  B('teak',oak,5.196,-.016,-2.68,.61,.042,1.083);
  B('metal',gold,5.098,.009,-2.68,.025,.011,.99);
  for(const [x,z,w,d] of [[-5.09,-2.766,4.38,4.79],[-5.09,2.09,4.38,4.92],
    [.98,-1.942,7.76,6.48],[-.66,2.918,4.48,3.236],[3.22,2.918,3.28,3.236]]){
    I(x===3.22?'marble':'floor',x===3.22?white:oak,x,-.016,z,w,.032,d);
  }
  I('plaster',white,-1.2,2.705,-.302,12.15,.031,9.735);
  // Each dividing wall is a solid component. Door lintels leave a walkable clear opening.
  const span=(x,z,w,d,top=false)=>{
    I('plaster',cal,x,top?2.485:1.35,z,w,top?.429:2.70,d);
    if(!top)I('oak',oak,x,.052,z,w+.047,.104,d+.047);
  };
  span(-5.09,-.35,4.38,.132);
  for(const [a,b] of [[-5.16,-2.03],[-.93,.33],[1.43,4.55]])span(-2.90,(a+b)/2,.134,b-a);
  for(const z of [-1.48,.88]){
    span(-2.90,z,.134,1.10,true);I('walnut',walnut,-2.90,2.27,z,.218,.081,1.24);
    for(const dir of [-1,1])I('walnut',walnut,-2.90,1.132,z+dir*.545,.216,2.264,.079);
  }
  span(1.58,2.962,.132,3.33);
  span(2.13,1.30,1.10,.132);span(4.326,1.30,1.073,.132);
  span(3.24,1.30,1.12,.132,true);I('walnut',walnut,3.24,2.27,1.30,1.25,.081,.197);
  for(const dir of [-1,1])I('walnut',walnut,3.24+dir*.55,1.132,1.30,.079,2.264,.21);
}

function indoorTree(k,x,z,r,leaf,salt=0){
  const {pot,rod,bud,rim,lite}=k;
  pot('porc',cal,x,.65*r,z,r,1.3*r,r);
  rim('porc',sand,x,1.29*r,z,r,r,.97*r,h);
  rod('paint',[69,45,28],x,1.30*r,z,.94*r,.07*r,.94*r);
  for(const t of [.19,1.01,1.13]){
    const d=r*(.78+.172*t);
    rim('metal',t===1.01?bronze:gold,x,r*t,z,d,d,.53*r,h);
  }
  // A fan of bird-of-paradise leaves. Vary petiole length, spread, roll and
  // inclination by phyllotactic angle instead of a ring of upright ellipsoids.
  const n=lite?13:24;
  for(let i=0;i<n;i++){
    const a=i*2.399+salt,t=(i+.5)/n,sa=sin(a),ca=cos(a);
    const len=r*(3.95-2.65*t+.34*cos(i*5.64)),b=.09+.62*t;
    const bx=x+r*.31*sa,bz=z+r*.31*ca;
    const dx=len*sin(b),dy=len*cos(b);
    rod('paint',tone(sage,.69+.29*t),bx+sa*dx*.5,1.28*r+dy*.5,bz+ca*dx*.5,.026*r,len,.026*r,b,a);
    const theta=.24+1.31*t+.19*sin(i),L=r*(1.31-.52*t+.19*sin(i*3.841));
    const arm=L*sin(theta),rise=L*cos(theta);
    const px=bx+sa*dx,py=1.28*r+dy,pz=bz+ca*dx;
    const tint=i%4===0?[93,145,77]:i%4===2?[53,107,75]:leaf;
    k.leaf('leaf',tone(tint,.69+.27*cos(i*8.51)+.19*t),px+arm*sa,py+rise,pz+arm*ca,
       r*(.43+.118*sin(i*4.73)),L,.77*r,theta,a,.105*sin(i*4));
    if(!lite)rod('paint',[146,170,87],px+arm*sa*.41,py+rise*.41,pz+arm*ca*.41,.012*r,.82*L,.012*r,theta,a);
  }
}
function pendant(k,x,y,z,r){
  const {rod,rim,shade,bud}=k;
  cane(k,x,y,z,r);
  rod('metal',dark,x,(2.689+y)/2,z,.009,2.689-y,.009);
  rod('metal',bronze,x,2.666,z,.084,.042,.084);
  rod('metal',gold,x,y+r*.47,z,.058,.117,.058);
  shade('linen',sand,x,y,z,r,.806*r,r);
  for(const s of [-1,1])rim('metal',gold,x,y+s*r*.406,z,r*(s===1?.55:1),r*(s===1?.55:1),r*.46,h);
  bud('glow',glowing,x,y-r*.29,z,r*.43,r*.24,r*.43);
}
function woven(k,x,z,w,d,color){
  const {box}=k;
  box('wool',color,x,.008,z,w,.013,d);
  for(let j=0;j<2;j++)for(const dir of [-1,1]){
    const border=.056+j*.045;
    box('linen',cal,x,.016,z+dir*(d/2-border),w-2*border,.003,.017);
    box('linen',cal,x+dir*(w/2-border),.016,z,.017,.003,d-2*border);
  }
  for(let i=0;i<28;i++)for(const s of [-1,1])box('linen',linen,x+(.5-(i+.5)/28)*w,.009,z+s*d*.5,.022,.008,.069);
  // Double kilim borders and field medallions are woven
  // into each room batch. The furniture stays independently swappable.
  const sea=z<0,room=x<0,base=sea?lagoon:mauve,trim=sea?clay:sage;
  const rows=room?2:3;
  for(let i=-2;i<=2;i++)for(let j=-rows;j<=rows;j++){
    const xx=x+i*(w-.76)/4,zz=z+j*(d-.812)/(rows*2);
    if(room&&Math.abs(i)<2&&Math.abs(j)<2)continue;
    const edge=Math.abs(i)===2,large=!room&&i===0&&Math.abs(j)%2===0;
    const size=large?.247:edge?.097:.133;
    const diamond=(c,y,f)=>box('linen',c,xx,y,zz,size*f,.0017,size*f,0,PI/4);
    diamond((i+j)%2===0?base:trim,.016,1);
    diamond(cal,.018,.81);
    diamond((i+j)%2===0?trim:base,.02,.58);
    if(!k.lite){
      diamond(sand,.022,.32);
      for(const sign of [-1,1]){
        box('linen',base,xx+sign*size*.806,.017,zz,.021,.002,.021,0,PI/4);
        box('linen',cal,xx,.017,zz+sign*size*.806,.023,.002,.023,0,PI/4);
      }
    }
  }
  for(const side of [-1,1])for(const j of [0,1]){
    const gap=.144+.112*j;
    box('linen',j?cal:base,x,.018,z+side*(d/2-gap),w-.29,.003,.009);
    box('linen',j?cal:base,x+side*(w/2-gap),.018,z,.009,.003,d-.29);
  }
}
function volumes(k,x,y,z,count,face=1){
  const {box}=k;
  for(let j=0;j<count;j++){
    const height=.23+.048*sin(j*3.88+z),c=[lagoon,clay,sand,indigo,mint,mauve][j%6];
    box('linen',c,x,y+height*.5,z+.042*j,.19,height,.039);
    for(const s of [.51,.69])box('paint',cal,x+face*.097,y+height*s,z+.042*j,.005,.008,.03);
  }
}
function artwork(k,x,z,sign,c,alt){
  // A low-relief seascape of stacked ceramic shapes, with a different sun and
  // palette at each headboard. All pieces are physical geometry, not billboards.
  const {box,rod,drop}=k;
  for(const j of [-1,0,1]){
    const p=z+.57*j;
    box('walnut',walnut,x,1.883,p,.046,.793,.538);
    box('linen',cal,x+.029,1.883,p,.019,.731,.479);
    rod('paint',j===0?c:alt,x+.045,1.984+.077*j*sign,p,.159,.012,.159,0,0,h);
    box('paint',j===0?c:alt,x+.045,1.853+.077*j*sign,p,.012,.261,.318);
    rod('metal',gold,x+.059,2.032-.09*j*sign,p+.06*sign,.076,.013,.076,0,0,h);
    for(let a=0;a<3;a++)drop('paint',[cal,alt,c][a],x+.072+a*.007,1.797-a*.073,p,.007,.081,.213,.15*sign*(a-1));
  }
}

function bedroom(k,sign){
  const {box,rod,drop,plant,rim}=k,z=sign<0?-2.795:2.095;
  const accent=sign<0?lagoon:clay,deep=sign<0?indigo:mauve,second=sign<0?mint:cider;
  const cupboard=z+sign*1.284;
  woven(k,-5.73,z,2.72,3.09,tone(second,1.08));
  // Upholstered headboard, piping, a slatted oak frame and layered textiles.
  // Headboards now use the per-room furniture catalogue.
  box('glow',glowing,-7.048,1.289,z,.017,.017,3.59);
  for(const side of [-1,1]){
    const p=z+.759*side;
    for(const x of [-6.78,-5.18])rod('walnut',walnut,x,.157,p,.055,.272,.055);
    box('oak',oak,-5.96,.251,p,.1,.114,.087);
    box('walnut',walnut,-5.961,.292,p,.017,.023,.097);
    const t=z+side*1.315;
    box('walnut',walnut,-6.671,.438,t,.472,.308,.479);
    box('oak',oak,-6.424,.442,t,.035,.269,.439);
    box('metal',gold,-6.389,.474,t,.041,.021,.125);
    for(const s of [-1,1]){
      box('walnut',walnut,-6.401,.443+s*.112,t,.013,.019,.419);
      box('walnut',walnut,-6.401,.443,t+s*.204,.013,.212,.016);
      for(const p of [-1,1]){
        rod('walnut',walnut,-6.67+p*.184,.148,t+s*.181,.024,.288,.024);
        rod('metal',gold,-6.67+p*.184,.034,t+s*.181,.025,.054,.025);
      }
    }
    if(!k.lite)for(let i=-5;i<=5;i++)box('teak',walnut,-6.401,.44,t+.035*i,.011,.196,.017);
    box('marble',cal,-6.667,.609,t,.522,.043,.513);
    if(sign===side)plant(-6.647,.63,t,.081);
    else for(let j=0;j<3;j++)box('linen',[accent,cal,second][j],-6.628,.651+j*.041,t,.18,.037,.26,0,.24*j);
    pendant(k,-6.77,1.34,t,.181);
  }
  box('oak',oak,-5.963,.261,z,2.13,.20,1.913);
  box('wool',white,-5.961,.459,z,2.074,.246,1.849);
  box('linen',linen,-5.84,.572,z,1.86,.115,1.895);
  for(let i=-5;i<=5;i++)drop('wool',tone(white,.97+.018*cos(i*4)),-5.805,.623,z+i*.167,.895,.055,.126);
  box('linen',accent,-5.308,.685,z,.66,.064,1.94);
  for(const side of [-1,1]){
    box('linen',accent,-5.308,.489,z+side*.967,.661,.419,.027);
    box('linen',linen,-5.098,.488,z+side*.984,.031,.412,.012);
    drop('linen',cal,-6.696,.855,z+.433*side,.213,.343,.449,0,0,.24);
    drop('linen',accent,-6.444,.804,z+.407*side,.167,.25,.372,0,0,.26);
  }
  for(const x of [-5.098,-5.154,-5.542])box('linen',cal,x,.719,z,.023,.007,1.94);
  drop('wool',second,-6.221,.808,z,.12,.154,.349,0,0,.14);
  artwork(k,-7.204,z,sign,accent,second);
  // Full-height wardrobe, low book rail and a reading seat by the window.
  box('walnut',walnut,-3.389,1.214,cupboard,.72,2.395,1.815);
  for(let j=-1;j<=1;j++){
    box('oak',oak,-3.762,1.197,cupboard+j*.594,.036,2.29,.581);
    box('metal',bronze,-3.795,1.169,cupboard+j*.594+.208,.031,.49,.024);
  }
  const desk=z+sign*1.97;
  box('oak',oak,-4.704,.768,desk,1.693,.062,.568);
  for(const x of [-5.49,-3.981])box('walnut',walnut,x,.369,desk,.051,.738,.504);
  plant(-5.33,.80,desk,.106);
  for(let j=0;j<3;j++)box('linen',[cal,deep,second][j],-4.268,.821+j*.041,desk,.255,.04,.172,0,-.16*j);
  indoorTree(k,-6.799,z+sign*1.855,.173,sign<0?mint:sage,sign);
}

function lounge(k){
  const {box,rod,drop,plant,pot,rim,bud}=k;
  woven(k,.31,-3.16,3.76,3.24,[168,182,170]);
  for(const side of [-1,1]){
    const x=.31+side*1.56;
    for(const d of [-1,1]){
      for(const e of [-1,1])rod('walnut',walnut,x+d*.34,.125,-3.12+e*1.074,.047,.204,.047);
      box('linen',linen,x,.512,-3.12+d*1.181,.899,.638,.131);
    }
    box('walnut',walnut,x,.242,-3.12,.89,.198,2.484);
    box('metal',gold,x-side*.447,.214,-3.12,.011,.016,2.446);
    for(const t of [-1,1]){
      const z=-3.12+1.181*t;
      box('walnut',walnut,x,.307,z+t*.069,.875,.042,.029);
      for(const dir of [-1,1]){
        box('walnut',walnut,x+dir*.413,.573,z+t*.069,.038,.509,.022);
        box('metal',gold,x+dir*.414,.362,z+t*.082,.036,.026,.012);
      }
    }
    for(let j=-1;j<=1;j++){
      const p=-3.12+j*.72;
      if(j)drop('linen',side===j?lagoon:clay,x-side*.032,.739,p,.136,.267,.286,j*.26,0,-.216*side);
    }
  }
  const x=.31,z=-3.12;
  pot('porc',lagoon,x+.178,.625,z-.157,.11,.233,.11);
  rod('porc',lagoon,x+.178,.767,z-.157,.065,.114,.065);
  for(const y of [.75,.818])rim('metal',gold,x+.178,y,z-.157,.066,.066,.056,h);
  bouquet(k,x+.178,.756,z-.157,1.13);
  for(let j=0;j<2;j++)box('linen',j===0?clay:sand,x-.111,.531+.046*j,z+.119,.239,.04,.33,0,.29);
  for(const s of [-1,1]){
    rod('porc',cal,x+.13*s,.553,z-.31,.059,.091,.059);
    rod('paint',bronze,x+.13*s,.601,z-.31,.051,.004,.051);
  }
  pendant(k,.31,1.94,-3.12,.43);
  indoorTree(k,-2.263,-4.514,.217,mint,2);
  indoorTree(k,4.092,-4.292,.248,sage,3);
  // Flush display on a ventilated ash grille, clear of the
  // sliding door. The projection is a separate +X plane at x = -2.695.
  {
    const cy=1.76,cz=-3.324,w=1.78,d=w*9/16;
    const chassis=[17,22,24],bezel=[40,42,41];
    box('paint',bronze,-2.826,1.559,cz,.021,2.221,2.164);
    for(let i=-19;i<=19;i++){
      const c=tone(walnut,.874+.121*sin(i*7.35));
      box('walnut',c,-2.796,1.561,cz+.055*i,.048,2.213,.043);
    }
    for(const s of [-1,1]){
      box('metal',gold,-2.779,1.561,cz+s*1.077,.016,2.215,.009);
      box('metal',chassis,-2.753,cy,cz+s*.351,.055,.672,.079);
    }
    box('metal',chassis,-2.733,cy,cz,.042,d+.049,w+.049);
    box('paint',[9,15,20],-2.707,cy,cz,.012,d+.003,w+.003);
    for(const s of [-1,1]){
      box('metal',bezel,-2.704,cy+s*(d/2+.013),cz,.026,.024,w+.05);
      box('metal',bezel,-2.704,cy,cz+s*(w/2+.013),.026,d+.006,.024);
      box('metal',gold,-2.699,cy+s*(d/2+.027),cz,.016,.004,w+.045);
    }
    box('paint',chassis,-2.72,cy-d/2-.058,cz,.069,.046,1.23);
    box('metal',bronze,-2.684,cy-d/2-.058,cz,.005,.029,1.212);
    if(!k.lite)for(let i=-71;i<=71;i++)
      box('paint',chassis,-2.68,cy-d/2-.058,cz+i*.0084,.004,.028,.005);
    box('glow',glowing,-2.677,cy-d/2-.058,cz-.55,.003,.006,.017);
  }
  // Brass compass rose at the terrace landing.
  rod('walnut',walnut,4.836,1.967,-4.086,.369,.055,.369,0,0,h);
  rod('paint',lagoon,4.799,1.967,-4.086,.346,.021,.346,0,0,h);
  rim('metal',gold,4.774,1.967,-4.086,.348,.348,.222,0,h);
  for(let i=0;i<12;i++){
    const theta=PI*i/6;
    box('metal',gold,4.773,1.967+.286*cos(theta),-4.086+.286*sin(theta),.024,.049,.013,theta);
  }
  // Static compass rose aligned with the sea-facing glazing.
  for(const t of [-h,h,0,PI]){
    box('metal',gold,4.757,1.967+.121*cos(t),-4.086+.121*sin(t),.021,.227,.021,t);
  }
  rod('paint',cal,4.736,1.967,-4.086,.059,.026,.059,0,0,h);
  // The oak library separates the landing from the seating area.
  const ix=4.593;
  for(let j=0;j<3;j++)box('walnut',walnut,ix,1.30,-1.645+j*1.172,.508,2.564,.052);
  for(let i=0;i<6;i++){
    const y=.473+i*.41;
    box('oak',oak,ix,y,-.472,.515,.045,2.39);
    if(i===5)continue;
    box('glow',glowing,ix-.18,y+.374,-.473,.022,.013,2.281);
    volumes(k,ix-.108,y+.024,(i%2?-.438:-1.55),i%2?14:19,-1);
    if(i%2)plant(ix-.117,y+.025,-1.01,.075);
    else{
      pot('porc',i===0?lagoon:cider,ix-.109,y+.141,.17,.129,.236,.129);
      rod('porc',cal,ix-.109,y+.276,.17,.064,.067,.064);
    }
  }
  for(let j=0;j<4;j++)box('oak',oak,ix-.189,.244,-1.35+j*.585,.129,.411,.566);
  // A round reading and tea table in the garden-facing window.
  const tx=-.92,tz=3.08;
  rod('walnut',walnut,tx,.383,tz,.183,.76,.183);
  rod('oak',oak,tx,.729,tz,.731,.075,.731);
  rim('metal',gold,tx,.708,tz,.729,.729,.311,h);
  for(let i=0;i<4;i++){
    const t=i*h+.51,x=tx+.846*sin(t),z=tz+.846*cos(t);
    rod('wool',i%2?lagoon:clay,x,.47,z,.302,.148,.302);
    for(const a of [0,h,PI,-h])rod('walnut',walnut,x+.211*sin(t+a),.212,z+.211*cos(t+a),.029,.424,.029);
    // Seven turned rungs follow a bowed backrest. A pinched linen cushion and
    // two steam-bent arcs pick up the rounded window table.
    drop('linen',i%2?lagoon:clay,x,.545,z,.298,.057,.298,0,t);
    for(let j=-3;j<=3;j++){
      const phi=t+.235*j,tx=x+.296*sin(phi),tz=z+.296*cos(phi);
      rod('walnut',walnut,tx,.722,tz,.014,.501,.014);
      rod('metal',gold,tx,.811,tz,.015,.027,.015);
      if(j<3)for(const y of [.848,.949]){
        const a=phi+.1175;
        box('oak',oak,x+.297*sin(a),y,z+.297*cos(a),.076,.073,.048,0,a);
      }
    }
    rim('metal',gold,x,.446,z,.302,.302,.24,h);
  }
  // The movable record player, notebooks or tea service sit here.
  indoorTree(k,-2.23,3.94,.188,lagoon,6);indoorTree(k,.929,3.914,.181,mint,5);
  pendant(k,tx,1.918,tz,.36);
}
function bath(tools,k,glass,fittings){
  const {box,rod,plant,pot,drop}=k;
  const cx=3.29;
  // Reuse the working shower, sink and WC from below, facing the clerestory.
  // Rotation is applied to both the positions and their lighting normals.
  const hardware=tools.batch(tools.inside,(v,n)=>{
    if(v.x>1&&v.z> -6.31)v.x+=.335;
    v.set(cx-v.x,Y+v.y,-2.31-v.z);n.x*=-1;n.z*=-1;
  });
  fittings(hardware,{x:0,wall:lagoon,linen:mint});
  hardware.join('Upstairs bathroom · taps and rain shower');
  box('plaster',white,cx,1.11,4.457,3.12,2.218,.159);
  for(let i=-14;i<=14;i++)for(let j=0;j<5;j++){
    box('tile',tone(mint,.95+.071*sin(i+j*6)),cx+i*.105,.216+j*.431,4.364,.103,.428,.029);
  }
  for(const z of [3.249,3.716])for(const y of [.88,1.568]){
    rod('metal',gold,1.761,y,z,.017,.232,.017,0,0,h);
    rod('metal',gold,1.67,y,z,.034,.026,.034,0,0,h);
  }
  // Freestanding basin, brass screen and low bench for the shower.
  glass.box('glass',mint,cx+.439,1.093,3.48,.012,2.151,1.733);
  for(const y of [.05,2.174])box('metal',gold,cx+.439,y,3.48,.022,.022,1.75);
  for(const z of [2.613,4.347])box('metal',gold,cx+.439,1.094,z,.02,2.151,.021);
  box('porc',cal,4.214,.023,2.75,.938,.041,.659);
  plant(1.962,.535,2.463,.138);
  for(let i=0;i<3;i++)box('linen',i===1?lagoon:white,1.963,.588+i*.099,3.369,.332,.096,.558);
  woven(k,3.05,2.912,.941,1.422,lagoon);
  rod('metal',gold,3.29,2.643,3.05,.268,.064,.268);
  rod('glow',glowing,3.29,2.598,3.05,.238,.048,.238);
}

export function buildUpper(tools,fittings){
  const exterior=tools.batch(tools.outside,lift),inside=tools.batch(tools.inside,lift),glass=tools.batch(tools.clear,lift);
  shell(exterior,inside,glass);
  const catalog=collection(tools);
  const originalBed=tools.batch(tools.inside,lift),originalWardrobe=tools.batch(tools.inside,lift);
  // Segregate the two replaceable furniture sets, including the
  // bed's stitched textiles and the wardrobe's individually modelled handles.
  // Static rugs, lamp coordinates, shades and book-bearing surfaces stay put.
  const separate=(batch,sign)=>{
    const select=(x,y,z)=>{
      if(sign<0){
        if(Math.abs(z+2.795)<1.003&&x< -4.8&&y>.025&&y<1.12)return originalBed;
        if(Math.abs(z+2.795)<.99&&x< -7.08&&y>1.43&&y<2.31)return originalBed;
      }else if(x> -3.81&&x< -3.02&&z>2.44&&z<4.31)return originalWardrobe;
      return batch;
    };
    const routed={...batch};
    for(const name of ['box','rod','drop','bud','rim'])routed[name]=(type,c,x,y,z,...rest)=>
      select(x,y,z)[name](type,c,x,y,z,...rest);
    return routed;
  };
  for(const sign of [-1,1]){
    const room=tools.batch(tools.inside,lift);
    const parts=separate(room,sign);
    bedroom(parts,sign);bedDetails(parts,sign);suitesCollection(parts,sign,catalog.offer);
    room.join(sign<0?'Sea room · linen and lagoon':'Garden room · clay and oak');
  }
  equipRooms(tools,catalog,originalBed.join('Sea · bed and textiles'),originalWardrobe.join('Garden · original wardrobe'));
  const living=tools.batch(tools.inside,lift),wet=tools.batch(tools.inside,lift);
  lounge(living);loungeDetails(living);bath(tools,wet,glass,fittings);
  loungeCollection(living,catalog.offer);bathCollection(wet,catalog.offer);
  living.join('Lounge · seating and library');
  wet.join('Upstairs bathroom');
  inside.join('Upstairs · interiors');
  exterior.join('Upstairs · stone, teak and roof');
  glass.join('Upstairs · windows');
  return catalog;
}

// Contact shadows and reflected light for the upper furniture. Use the sun,
// lamp level and exposure from the existing house, without new light passes.
export const upstairsLight=`
  if(vLuv.x<.001 && vLuv.y<.001 && vWp.y>2.91 && vWp.y<5.70){
    vec3 q=vWp-vec3(0.,2.96,0.);
    float occ=1.;
    float side=min(min(abs(q.x+7.24),abs(q.x+2.90)),abs(q.x-4.86));
    float outer=min(abs(q.z+5.16),abs(q.z-4.55));
    float top=exp(-5.*abs(q.y-2.69)),base=exp(-6.*abs(q.y));
    float edge=exp(-6.*side)+exp(-6.*outer);
    float fixture=0.;
    if(q.x< -2.9){
      float cz=(q.z<-.35?-2.795:2.095);
      vec2 bed=abs(q.xz-vec2(-5.974,cz));
      float bedShade=1.-smoothstep(-.16,.27,max(bed.x-1.08,bed.y-.95));
      float lamps=length(vec3(q.x+6.77,q.y-1.34,bed.y-1.315));
      fixture+=.56/(1.+12.*lamps*lamps);
      fixture+=.24*exp(-3.2*abs(q.x+7.21)-6.*abs(q.y-1.31))*step(bed.y,1.82);
      edge+=exp(-6.*abs(q.z+.35));
      occ-=.64*bedShade*exp(-8.*max(.0,q.y));
      occ-=.19*exp(-5.*abs(q.y-.58))*smoothstep(.87,1.02,bed.x);
      occ-=.25*exp(-8.*abs(q.x+6.97)-6.*abs(q.y-.71));
    }else if(q.z>1.30&&q.x>1.58){
      edge+=exp(-5.*abs(q.z-1.3))+exp(-5.*abs(q.x-1.58));
      vec3 d=vec3(abs(q.x-3.29)-.399,max(abs(q.y-1.59)-.17,0.),q.z-4.27);
      fixture+=1.20/(1.+dot(d,d)*26.);
      occ-=.48*exp(-3.*abs(q.z-4.19)-4.*max(abs(q.x-3.29)-.34,0.))*base;
    }else{
      vec2 a=abs(q.xz-vec2(.31,-3.12));
      float sofa=1.-smoothstep(-.18,.23,max(abs(a.x-1.56)-.45,a.y-1.24));
      float table=1.-smoothstep(.22,.72,length(a));
      float reading=1.-smoothstep(.51,1.1,length(q.xz-vec2(-.92,3.08)));
      occ-=.6*max(sofa,max(table,reading))*exp(-9.*max(0.,q.y));
      occ-=.19*sofa*exp(-9.*abs(q.y-.542));
      vec3 d=q-vec3(.31,1.94,-3.12);
      fixture+=.68/(1.+5.*dot(d,d));
      d=q-vec3(-.92,1.918,3.08);
      fixture+=.52/(1.+6.*dot(d,d));
      fixture+=.22*exp(-5.*abs(q.x-4.54)-4.*max(abs(q.z+.47)-1.14,0.));
    }
    occ-=.21*min(edge*(base+top),1.);
    occ-=.13*min(1.,max(edge-1.,0.));
    occ-=.085*min(base+top,1.);
    reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*clamp(occ,.22,1.)+
      vec3(1.,.68,.41)*uLamp*fixture*diffuseColor.rgb;
  }
`;

// Two short pocket leaves per opening. Use camera proximity for touch,
// keyboard and gamepad, and snap to the endpoint under reduced motion.
export function slidingDoors(tools){
  const doors=[];
  for(const [x,z,side,exterior] of [[-2.90,-1.48,1],[-2.90,.88,1],[3.24,1.30,0],[4.986,-2.68,1,true]]){
    const panels=[];
    for(const sign of [-1,1]){
      const b=tools.batch(tools.inside,lift),half=exterior?.248:.257;
      const place=(kind,c,u,y,v,w,h,d)=>side?b.box(kind,c,x+v,y,z+u,d,h,w):b.box(kind,c,x+u,y,z+v,w,h,d);
      const height=exterior?2.29:2.229;
      place('walnut',walnut,sign*half,height/2,0,half*2,height,.049);
      for(const face of [-1,1]){
        for(let j=0;j<7;j++)place('oak',tone(oak,.91+.08*sin(7*j)),sign*(j+.5)*half*2/7,height/2,face*.029,half*2/7-.009,height-.06,.014);
        place('metal',bronze,sign*.112,1.09,face*.044,.033,.401,.019);
        place('metal',gold,sign*.112,1.09,face*.055,.018,.347,.006);
      }
      panels.push({sign,node:b.join('Upstairs · sliding door')});
    }
    doors.push({x,z,side,panels,open:0});
  }
  return (cam,dt,quiet)=>{
    let changed=false;
    for(const d of doors){
      const dx=cam.x-d.x,dz=cam.z-d.z;
      const across=Math.abs(d.side?dz:dx),along=Math.abs(d.side?dx:dz);
      const target=cam.y>3.08&&cam.y<5.74&&across<.96&&along<1.42?1:0;
      if(d.open===target)continue;
      d.open=quiet?target:d.open+Math.sign(target-d.open)*Math.min(dt*4.72,Math.abs(target-d.open));
      const delta=.531*d.open*d.open*(3-2*d.open);
      for(const {sign,node} of d.panels)node.position[d.side?'z':'x']=delta*sign;
      changed=true;
    }
    return changed;
  };
}
