// Reuse the per-room ceramic, oak, wool and metal
// batches, with a separate palette for every washroom and suite.
import { towelCentre,wetHalf,showerOffset,screenOffset,wcOffset } from './suites.js';
const {PI,cos,sin}=Math, H=PI/2;
const oat=[238,212,166],cream=[250,245,224],gold=[226,174,97],brass=[170,111,63],
  clay=[194,95,62],mint=[144,190,158],sage=[81,133,100],indigo=[44,70,100],
  teal=[45,107,111],red=[152,63,52],wood=[218,185,158],ink=[32,44,48];
const color=(v,scale)=>v.map(a=>Math.min(255,Math.round(a*scale)));

// Bat Yam. Two whorls of cupped petals around a pollen disc.
// The leaflet template folds at the central vein and is closed on both sides.
// Geometry stays in each room's static batch, including the reduced variant.
export function bouquet(k,x,y,z,scale,warm=false){
  const {rod,bud,leaf,lite}=k;
  const colors=warm?[[212,59,44],[255,159,96],cream,[181,49,57]]:[cream,[252,176,67],[254,219,153],clay];
  for(let i=0;i<(lite?6:10);i++){
    const a=i*2.399,angle=i===0?.035:.25+.28*(i%4)/3;
    const length=scale*(.342+.045*cos(i*5.7)-angle*.078);
    const sx=sin(a)*sin(angle),sz=cos(a)*sin(angle),sy=cos(angle);
    const tx=x+length*sx,ty=y+length*sy,tz=z+length*sz;
    rod('paint',i%2?sage:[90,119,55],x+length*sx/2,y+length*sy/2,z+length*sz/2,.0029*scale,length,.0029*scale,angle,a);
    for(const side of [-1,1]){
      const b=a+.82*side,t=.38+.12*side;
      leaf('leaf',side>0?sage:mint,x+length*t*sx+.037*scale*sin(b),y+length*t*sy+.034*scale,z+length*t*sz+.037*scale*cos(b),
        .021*scale,.067*scale,.036*scale,.9,b);
    }
    const r=scale*(.046+.009*cos(i*1.8)),base=colors[i%4];
    bud('paint',sage,tx,ty-r*.24,tz,r*.52,r*.31,r*.52);
    for(let row=0;row<(lite?1:2);row++){
      const n=row?6:9;
      for(let j=0;j<n;j++){
        const phi=a+2*PI*j/n+row*.34,reach=r*(row?.369:.59);
        const bend=.24*cos(phi-a);
        leaf('paint',color(base,.92+.084*sin(j*3.41)+row*.065),tx+reach*sin(phi),ty+r*(.14+.19*row-bend*.7),tz+reach*cos(phi),
          r*(row?.34:.38),r*(row?.42:.61),r*.69,1.28+bend-row*.44,phi);
      }
    }
    bud('paint',warm?ink:[167,79,24],tx,ty+.30*r,tz,r*.367,r*.25,r*.367);
    if(!lite)for(let j=0;j<8;j++){
      const phi=j*PI/4;
      bud('paint',gold,tx+.264*r*sin(phi),ty+.469*r,tz+.264*r*cos(phi),r*.064,r*.094,r*.064);
    }
  }
}

// A wall planter. Segments use the same angles as the descending stems. No
// billboard or downloaded cutouts, and the low tier keeps the silhouette.
function creeper(k,x,y,z,spread,dir=1){
  const {pot,rod,leaf,lite}=k;
  pot('porc',clay,x,y+.068,z,.087,.136,.087);
  rod('metal',gold,x,y+.118,z,.088,.012,.088);
  rod('paint',ink,x,y+.135,z,.081,.008,.081);
  for(let j=0;j<3;j++){
    const sx=x+(j-1)*.057;
    const length=spread*(1-.22*j);
    const n=lite?4:7;
    rod('paint',sage,sx,y+.149,z+dir*.062,.004,.128,.004,H);
    rod('paint',sage,sx,y+.15-length/2,z+dir*.124,.003,length,.003);
    for(let i=0;i<n;i++){
      const t=i/n,s=i%2?-1:1;
      leaf('leaf',i%3===0?mint:sage,sx+.018*s,y+.155-length*t,z+dir*.129,
        .042,.066*(1-.31*t),.036,2.48*dir,s*.84,.58*s);
    }
  }
  for(let i=0;i<8;i++){
    const a=i*2.4;
    leaf('leaf',i%2?mint:sage,x+.044*sin(a),y+.19,z+.044*cos(a),.039,.095,.039,.78,a);
  }
}

// Keep the original upper assembly
// unchanged. The three private rooms have a brass hand shower, a matching
// soap niche and a ceramic seascape high above the towel warmer.
function privateDetails(k,x,variant,accent,contrast){
  const {box,rod,bud,lite}=k,sx=x-showerOffset,rail=sx-.175;
  for(const y of [1.196,1.837]){
    rod('metal',brass,rail,y,-6.627,.031,.063,.031,H);
    rod('metal',gold,rail,y,-6.587,.017,.033,.017,H);
  }
  rod('metal',gold,rail,1.509,-6.583,.009,.717,.009);
  rod('metal',gold,rail,1.399,-6.562,.029,.054,.029,H);
  rod('metal',brass,rail+.035,1.399,-6.529,.011,.083,.011,0,0,H);
  rod('metal',gold,rail+.07,1.466,-6.523,.015,.225,.015,0,0,-.13);
  const ax=rail+.087;
  rod('metal',gold,ax,1.608,-6.517,.071,.04,.071,H);
  rod('paint',ink,ax,1.608,-6.494,.059,.009,.059,H);
  const holes=lite?5:10;
  for(let j=0;j<holes;j++){
    const a=2*PI*j/holes;
    bud('metal',gold,ax+.042*cos(a),1.608+.042*sin(a),-6.486,.004,.004,.003);
  }
  // A hanging hose in the plane of the rear tiles. Short tangent segments
  // overlap by 2 mm and remain in the same static draw call as the mixer.
  const n=lite?12:22;
  let px=sx+.074,py=1.046;
  for(let i=1;i<=n;i++){
    const t=i/n,a=PI*t;
    const tx=sx-.022+.096*cos(a)+.012*t,ty=1.046+.31*t-.629*sin(a);
    rod('metal',brass,(px+tx)/2,(py+ty)/2,-6.515,.008,Math.hypot(tx-px,ty-py)+.002,.008,0,0,Math.atan2(px-tx,ty-py));
    px=tx;py=ty;
  }
  // A travertine frame inlaid with brass around the original bottles.
  const ledge=x-wetHalf+.231;
  box('tile',accent,ledge-.078,1.446,-6.38,.024,.33,.37);
  box('marble',cream,ledge,1.609,-6.38,.164,.025,.377);
  for(const s of [-1,1])box('marble',cream,ledge,1.449,-6.38+s*.178,.164,.312,.021);
  box('metal',gold,ledge+.084,1.607,-6.38,.009,.008,.379);
  box('glow',[193,144,88],ledge+.053,1.592,-6.38,.011,.006,.311);
  // An enamel sun and layers of waves. The sun moves across the three
  // compositions, with indigo, sage and terracotta horizons respectively.
  const wall=x+wetHalf-.16, y=1.973,z=variant===0?towelCentre:-5.81;
  box('walnut',wood,wall,y,z,.036,.496,.415);
  box('metal',brass,wall-.022,y,z,.014,.478,.404);
  box('linen',cream,wall-.032,y,z,.012,.455,.394);
  box('paint',accent,wall-.04,y,z,.008,.399,.357);
  const sun=z+(variant-1)*.066;
  rod('metal',gold,wall-.048,y+.077,sun,.075,.01,.048,0,0,H);
  rod('porc',oat,wall-.055,y+.077,sun,.065,.006,.042,0,0,H);
  for(let i=0;i<3;i++){
    const a=wall-.058-.009*i;
    box('paint',[contrast,mint,teal][i],a,y-.119-.025*i,z,.01,.137-.037*i,.356);
    for(let j=0;j<3;j++)
      bud('porc',[contrast,mint,teal][i],a,y-.054-.038*i,z+.113*(j-1),.007,.031+.012*cos(j*5+variant+i),.064);
  }
  for(let i=-4;i<=4;i++)box('metal',gold,wall-.092,y-.16,z+.034*i,.006,.009,.018);
  for(const zz of (variant===0?[z-.234,z+.234]:[-5.559,-6.026]))for(const yy of [.884,1.554])
    rod('metal',gold,wall-.008,yy,zz,.017,.064,.017,0,0,H);
}

export function bathDetails(k,{x,wall,linen}){
  const {box,rod,rim,bud,lite}=k;
  const high=x===0,variant=high?3:x< -5?0:x<0?1:2;
  const accent=[indigo,sage,clay,teal][variant],contrast=[mint,clay,teal,oat][variant];
  const edge=high?1.132:wetHalf-.148,count=high?10:12;
  const sx=x-(high?.80:showerOffset),screen=x-(high?.439:screenOffset);
  if(!high)privateDetails(k,x,variant,accent,contrast);
  // Stagger the two narrow borders around the hand-glazed feature wall.
  // The upper assembly is rotated by the caller with the original plumbing.
  for(const y of [.146,2.026]){
    box('paint',accent,x,y,-6.657,edge*2,.094,.012);
    for(const s of [-1,1])box('metal',gold,x,y+.052*s,-6.645,edge*2+.001,.008,.012);
    for(let j=-count;j<=count;j++){
      const dx=x+j*.105;
      box('porc',j%2?contrast:cream,dx,y,-6.641,.054,.054,.011,0,0,PI/4);
      if(!lite)box('metal',gold,dx,y,-6.633,.023,.023,.006,0,0,PI/4);
    }
  }
  // Wainscot along the shower and dry wall. Keep the upper towel warmer
  // and the original mounts clear of the surface.
  for(const s of [-1,1]){
    const xx=x+s*(high?(s<0?1.554:1.626):wetHalf-.153);
    if(high&&s>0)continue;
    // End the tile return at the garden door jamb.
    const n=high?9:variant===0&&s>0?3:6,d=high?.281:.205;
    const z=-6.65+n*d/2;
    box('paint',color(wall,.57),xx,.517,z,.018,1.032,n*d);
    for(let i=0;i<n;i++){
      const zz=-6.65+(i+.5)*d;
      for(let j=0;j<3;j++)box('tile',color(wall,.83+.13*sin(17*i+j)),xx-s*.012,.174+j*.343,zz,.015,.336,d-.005);
    }
    box('marble',cream,xx-s*.011,1.046,z,.045,.035,n*d);
    box('metal',gold,xx-s*.036,1.027,z,.007,.011,n*d);
  }
  // Transverse teak slats drain toward the original recessed grate.
  for(let j=0;j<11;j++)
    box('teak',color(wood,.88+.092*sin(j*4)),sx,.053,-6.389+j*.086,high?.61:.78,.020,.077);
  box('metal',brass,screen,1.13,-6.135,.114,.028,.022);
  box('metal',gold,screen+.054,1.13,-6.135,.019,.327,.025);
  // Open oak box above the towels, asymmetric collection of local ceramics.
  const xx=x+(high?.784:wcOffset+.014);
  box('oak',wood,xx,1.689,-6.557,.571,.033,.206);
  for(const side of [-1,1]){
    box('oak',wood,xx+side*.279,1.557,-6.557,.024,.258,.206);
    box('metal',gold,xx+side*.279,1.555,-6.449,.009,.268,.011);
  }
  creeper(k,xx+.151,1.707,-6.551,.476);
  for(let i=0;i<2;i++){
    const a=xx-.191+.136*i,r=.051+.006*i,h=.142+.062*((variant+i)%2);
    rod('porc',i?accent:cream,a,1.706+h/2,-6.55,r,h,r);
    rod('oak',wood,a,1.718+h,-6.55,r+.002,.024,r+.002);
    box('paint',i?cream:contrast,a,1.781,-6.548+r,.039,.053,.007);
    for(let j=0;j<2;j++)box('metal',gold,a,1.737+.076*j,-6.55,2*r,.007,.012);
  }
  // Flat-woven border, a ribbed hand towel, soap dish and toiletries.
  for(let j=-3;j<=3;j++)box('linen',j%2?contrast:linen,x+j*.074,.027,-5.606,.036,.004,.036,0,PI/4);
  for(let i=0;i<3;i++){
    box('linen',i%2?cream:contrast,x+(high?1.016:1.216),1.064+i*.017,variant===0?towelCentre:-5.79,.006,.008,.308);
    box('porc',i%2?cream:contrast,x-(high?1.052:1.252),1.367,-6.51+.107*i,.075,.023,.057);
  }
  rod('marble',cream,x-.293,.807,-6.295,.049,.017,.049);
  bud('porc',contrast,x-.293,.827,-6.295,.034,.018,.029);
  const a=x+.307;
  rod('porc',accent,a,.853,-6.31,.033,.11,.033);
  for(const side of [-1,1]){
    rod('oak',wood,a+side*.012,.954,-6.31,.005,.16,.005,0,0,-side*.115);
    box('paint',side<0?cream:contrast,a+side*.02,1.023,-6.302,.013,.031,.009);
  }
  // A different enamel rosette for each room, mounted above the shower mixer.
  const petals=5+variant,px=x-.661,py=1.665;
  rod('metal',gold,px,py,-6.644,.106,.011,.106,H);
  rod('porc',accent,px,py,-6.635,.097,.011,.097,H);
  for(let i=0;i<petals;i++){
    const a=i*2*PI/petals;
    bud('porc',i%2?cream:contrast,px+.052*sin(a),py+.052*cos(a),-6.625,.013,.035,.007,0,0,-a);
  }
  rim('metal',gold,px,py,-6.624,.024,.024,.061);
}

export function guestBath(k){
  const {box,rod,rim,plant,bud}=k;
  // Existing mirror, water jet and shower rose stay untouched. A timber
  // return frames the contrasting lime plaster above the green tiles.
  box('oak',wood,4.845,1.131,.077,.053,.043,1.37);
  box('metal',gold,4.813,1.131,.077,.011,.008,1.37);
  for(let j=0;j<10;j++){
    const z=-.559+.047*j;
    box('walnut',color(wood,.91+.095*sin(j)),4.839,1.781,z,.037,1.248,.04);
  }
  for(const y of [1.349,1.865]){
    box('oak',wood,4.749,y,-.349,.204,.029,.473);
    box('metal',gold,4.64,y,-.349,.012,.012,.477);
  }
  for(let i=0;i<3;i++){
    const z=-.349+(i-1)*.128;
    rod('linen',i===1?teal:cream,4.741,1.431,z,.055,.202,.055,0,0,H);
    rim('linen',brass,4.639,1.431,z,.041,.041,.05,0,H);
  }
  plant(4.726,1.881,-.417,.081);
  for(let i=0;i<2;i++){
    const z=-.261+.086*i;
    rod('porc',i?teal:clay,4.746,1.954,z,.034,.151,.034);
    rod('metal',gold,4.746,2.041,z,.032,.022,.032);
  }
  for(const z of [-.096,.672]){
    rod('metal',brass,4.789,1.681,z,.025,.436,.025);
    rod('glow',[183,137,89],4.784,1.682,z,.026,.36,.026);
  }
  // Shower-side ceramic band and a slatted teak mat behind the screen.
  for(const y of [1.056,1.983]){
    box('metal',gold,4.273,y,-1.261,1.124,.013,.017);
    for(let i=0;i<12;i++)box('porc',i%2?cream:teal,3.753+.094*i,y+.056,-1.255,.052,.052,.012,0,0,PI/4);
  }
  for(let i=0;i<10;i++)box('teak',color(wood,.96+.104*sin(i)),3.857+i*.089,.036,-.916,.081,.021,.519);
  for(let i=0;i<2;i++){
    const z=.554+.071*i;
    rod('porc',i?teal:cream,4.554,.875,z,.03,.101,.03);
    bud('metal',gold,4.554,.938,z,.034,.016,.034);
  }
}

// Radial cane ribs wrap each existing lamp. Keep the shade translucent-looking
// with a warm pale core, a small gap and a darker woven edge.
export function cane(k,x,y,z,r){
  const {rod,rim,lite}=k;
  const n=lite?12:r>.3?36:22,taper=Math.atan(.46/.806);
  for(let j=0;j<n;j++){
    const a=j*2*PI/n;
    rod('oak',j%3?wood:oat,x+.795*r*sin(a),y,z+.795*r*cos(a),
      r*.014,r*.927,r*.014,-taper,a);
  }
  for(const t of [-.36,.26])rim('metal',brass,x,y+t*r,z,(.795-.57*t)*r,(.795-.57*t)*r,r*.19,H);
}

function telescope(k,z){
  const {rod,box,bud}=k;
  const x=-4.762;
  for(let j=0;j<3;j++){
    const a=j*2*PI/3+.31;
    rod('oak',oat,x+.076*sin(a),.963,z+.076*cos(a),.015,.356,.015,-.439,a);
    rod('metal',ink,x+.151*sin(a),.81,z+.151*cos(a),.019,.021,.019);
  }
  rod('metal',brass,x,1.177,z,.036,.125,.036);
  box('walnut',wood,x,1.164,z,.131,.066,.09);
  const major=-1.803;
  const section=(c,r,len,dist)=>rod('metal',c,x,1.245+cos(major)*dist,z+sin(major)*dist,r,len,r,major);
  section(gold,.046,.474,0);section(ink,.057,.19,-.116);
  section(brass,.062,.056,.217);section(teal,.053,.005,.247);
  section(ink,.027,.084,-.27);
  for(const d of [-.219,-.169,-.05,.077,.204])section(oat,.059,.013,d);
  bud('mirror',mint,x,1.19,z-.242,.04,.04,.011,.22);
}

export function bedDetails(k,sign){
  const {box,rod,rim,bud,plant,lite}=k,z=sign<0?-2.795:2.095;
  const sea=sign<0,accent=sea?teal:clay,contrast=sea?indigo:sage,pale=sea?mint:oat;
  // Blanket with a decorative band, stitched edging and split fringe.
  for(let i=-5;i<=5;i++){
    const zz=z+i*.167;
    box('linen',i%2?contrast:pale,-5.309,.721,zz,.113,.005,.113,0,PI/4);
    box('linen',cream,-5.309,.725,zz,.065,.004,.065,0,PI/4);
    box('linen',accent,-5.309,.728,zz,.029,.004,.029,0,PI/4);
    if(!lite)for(const side of [-1,1])box('wool',pale,-5.309+side*.126,.721,zz,.015,.006,.099);
  }
  for(const side of [-1,1]){
    for(let i=0;i<(lite?10:24);i++){
      const xx=-5.604+.596*i/(lite?9:23);
      box('linen',i%3?cream:accent,xx,.261,z+side*.967,.016,.073+.019*sin(i*3.72),.013,.05,0,.035*sin(i));
    }
    for(const x of [-5.322,-5.414]){
      box('linen',pale,x,.487,z+side*.984,.018,.411,.011);
      box('linen',pale,x+.031,.487,z+side*.984,.008,.411,.011);
    }
    for(let i=-9;i<=9;i++){
      const pos=z+i*.148;
      box('linen',i%2?contrast:cream,-5.73+side*1.186,.019,pos,.062,.004,.062,0,PI/4);
    }
    // Embroidered buttons at the natural centres of the pillows.
    for(const p of [-.104,.104])bud('linen',cream,-6.282,.813,z+.407*side+p,.019,.015,.015);
    if(side===1)for(const p of [-.259,.259])bud('linen',contrast,-6.108,.801,z+p,.018,.014,.014);
    box('walnut',wood,-7.193,1.352,z+side*1.513,.062,.08,.734);
  }
  // A matched pair of lime plaster reveals with slender brass inlays.
  for(const s of [-1,1]){
    const a=z+s*1.353;
    for(let i=-3;i<=3;i++)box('oak',color(wood,.86+.079*sin(6*i)),-7.214,1.941,a+i*.079,.059,1.282,.063);
    for(const b of [-1,1])box('metal',gold,-7.172,1.935,a+b*.272,.009,1.287,.011);
  }
  // Each desk is tied to its own view. A brass spotting scope faces the sea,
  // while the other window has cuttings, pressed leaves and a terracotta pot.
  const desk=z+sign*1.97;
  if(sea)telescope(k,desk-.033);
  else{
    creeper(k,-4.999,.802,desk-.153,.452,-1);
    const a=-4.606;
    rod('porc',teal,a,.913,desk+.062,.094,.223,.094);
    for(const v of [.819,.979,1.018])rim('metal',gold,a,v,desk+.062,.093,.093,.061,H);
    rod('porc',teal,a,1.044,desk+.062,.046,.048,.046);
    rim('metal',gold,a,1.067,desk+.062,.046,.046,.064,H);
    bouquet(k,a,1.001,desk+.062,.85,true);
  }
  // Original sketchbook lies open next to a brass pencil on the sill desk.
  for(const s of [-1,1]){
    box('linen',accent,-4.667+.078*s,.811,desk-sign*.163,.158,.014,.187);
    box('paint',cream,-4.667+.078*s,.822,desk-sign*.163,.149,.009,.181,0,0,s*.036);
    if(!lite)for(let j=0;j<7;j++)box('paint',j%3?oat:contrast,-4.667+.078*s,.83,desk-sign*.163+.017*(j-3),.123-.022*(j%2),.001,.003);
  }
  rod('metal',gold,-4.477,.812,desk-sign*.146,.005,.15,.005,H,.24);
  const table=z-sign*1.315;
  rod('porc',accent,-6.487,.681,table-.047,.037,.10,.037);
  rim('metal',gold,-6.487,.731,table-.047,.038,.038,.019,H);
  rim('porc',accent,-6.487,.686,table,.024,.024,.067,0,H);
}

export function loungeDetails(k){
  const {box,rod,rim,bud,lite}=k;
  // Long timber pelmet over the seafront glazing. Thin brass splines pick
  // up the afternoon light. Keep every view to the horizon clear.
  box('walnut',wood,1.041,2.56,-4.852,7.46,.209,.207);
  for(let j=-2;j<=2;j++)box('oak',oat,1.041,2.56+j*.039,-4.746,7.46,.019,.019);
  box('glow',[165,104,58],1.041,2.451,-4.83,7.26,.011,.036);
  const x=.31,z=-3.12;
  for(const s of [-1,1]){
    const xx=x+s*1.56;
    // Separate woven throws stay on the arms, clear of the seat cushions.
    const zz=z+1.181;
    box('wool',s<0?teal:clay,xx,.844,zz,.461,.027,.184);
    box('linen',s<0?teal:clay,xx,.603,zz+.086,.461,.486,.024);
    for(const t of [-1,1]){
      box('linen',oat,xx+t*.166,.603,zz+.102,.018,.483,.009);
      box('linen',oat,xx+t*.166,.859,zz,.018,.007,.188);
    }
    for(let j=-2;j<=2;j++){
      box('linen',oat,xx,.685+j*.046,zz+.103,.231,.013,.006);
      box('linen',cream,xx+j*.068,.475,zz+.103,.048,.048,.006,0,0,PI/4);
    }
    for(let j=-9;j<=9;j++)box('linen',cream,xx+j*.023,.335,zz+.089,.012,.064+.015*sin(j*7),.012,0,0,.09*sin(j*8));
    for(let j=-10;j<=10;j++){
      const xx=x+.151*j;
      box('linen',j%2?clay:teal,xx,.022,-3.16+s*1.426,.069,.005,.069,0,PI/4);
      if(!lite)box('linen',cream,xx,.025,-3.16+s*1.426,.035,.003,.035,0,PI/4);
    }
    const px=x+s*.13;
    rod('oak',wood,px,.511,z-.31,.083,.007,.083);
    rim('metal',gold,px,.596,z-.31,.058,.058,.04,H);
    rim('porc',cream,px+s*.066,.553,z-.31,.024,.032,.087);
  }
  // A bowl of clementines and folded leaves, away from the interactive tea.
  rod('porc',teal,x+.219,.532,z+.171,.116,.048,.116);
  rim('metal',gold,x+.219,.554,z+.171,.117,.117,.083,H);
  for(let j=0;j<5;j++){
    const a=j*2*PI/5;
    bud('paint',j%2?clay:gold,x+.219+.065*sin(a),.584,z+.171+.065*cos(a),.041,.04,.04);
    bud('leaf',sage,x+.219+.064*sin(a),.621,z+.171+.064*cos(a),.013,.032,.008,1.26,a);
  }
  // Brass rail, ceramic pots and ivy above the landing-side bookcases.
  for(const d of [-.472,.452])creeper(k,4.477,2.137,d,.407);
}

// Original ground-floor rooms. The wall returns beside the two bathroom
// doors stay clear of the sliding leaves, the window and the bed.
export function groundDetails(k){
  const {box,rod,rim,bud,pot,plant,lite}=k;
  const x=-7.143,z=.073;
  box('walnut',wood,x,.822,z,.229,.043,1.319);
  box('metal',gold,x+.118,.817,z,.012,.009,1.302);
  for(const s of [-1,1])box('metal',brass,x-.024,.758,z+.482*s,.17,.097,.019);
  plant(x,.847,z+.478,.073);
  for(let i=0;i<3;i++){
    const a=z-.462+i*.139,r=.057+.011*(i%2),h=.078+.024*(i%2);
    pot('porc',[teal,clay,cream][i],x,.846+h/2,a,r,h,r);
    bud('porc',[teal,clay,cream][i],x,.846+h,a,r,.032,r);
    rod('porc',[teal,clay,cream][i],x,.892+h,a,r*.37,.061,r*.37);
    rim('metal',gold,x,.925+h,a,r*.39,r*.39,.025,H);
  }
  for(let i=0;i<3;i++){
    box('linen',[teal,oat,red][i],x,.864+.039*i,z+.113,.168,.038,.241,0,.11*i);
    box('paint',cream,x+.092,.864+.039*i,z+.091,.01,.008,.113);
  }
  // Layered sunset landscape in a slim brass surround on the plaster pier.
  const pier=-.952;
  box('walnut',wood,pier,1.654,-5.123,.547,.884,.041);
  box('linen',cream,pier,1.654,-5.093,.497,.836,.021);
  rod('paint',oat,pier,1.771,-5.072,.193,.021,.193,H);
  rod('metal',gold,pier+.062,1.794,-5.053,.066,.019,.066,H);
  for(let i=0;i<4;i++)bud('paint',[mint,teal,clay,indigo][i],pier,1.654-i*.075,-5.052+.015*i,.217,.091,.01,0,0,.121*cos(3*i));
  for(let j=0;j<7;j++)box('metal',gold,pier+.044*(j-3),1.301,-5.065,.012,.012,.012,0,0,PI/4);
  // Shallow trim flanking the stair side of the office.
  for(let j=0;j<4;j++)box('oak',color(wood,.91+.08*sin(j*3)),4.382+j*.108,1.281,-5.12,.085,2.38,.024);
}
