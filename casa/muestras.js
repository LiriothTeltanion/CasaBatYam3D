// Bat Yam · Local material samples. Reuse the house's own
// colour / normal arrays. There are no extra photo requests or baked assets.
const oak=['Light oak','#ffead2',4],nut=['Walnut','#ffede1',5],
      pine=['Honey spruce','#efbf83',4];
export const materials=[
  ['Floor',[
    ['Washed oak','#fff9ef',4],['Toasted walnut','#ffebdd',5],['Marble','#fcf8ee',14],
    ['Porcelain','#b1c3c9',17],['Coast stone','#ffdfc5',1],['Grey boards','#aabbc8',3],
    ['Maple','#fff7df',4],['Slate','#74818c',1],['Pink stone','#ffc6af',14]
  ]],
  ['Furniture',[
    oak,nut,['Matt sage','#809482',-1],['Fjord blue','#275966',-1],['Ivory','#f0ead9',-1],pine,
    ['Chestnut','#d8946c',5],['Birch','#fff6ed',4],['Matt ink','#303641',-1]
  ]],
  ['Textiles',[
    ['Natural linen','#ecdcb9',8],['Raw bouclé','#fff9ef',9],['Blue knit','#4c7d99',10],
    ['Brick linen','#c06c55',8],['Green cotton','#8da99e',7],['Wine knit','#7f4047',10],
    ['Mauve','#ae84a3',8],['Night blue','#293958',9],['Dune','#dca976',7]
  ]],
  ['Rug',[
    ['Cream wool','#eedbbe',9],['Sea blue','#286574',10],['Clay','#b45b3c',9],
    ['Olive','#738759',10],['Deep indigo','#36496b',8],['Saffron','#c38132',9],
    ['Haze','#a4bdd3',10],['Petrol','#176466',8],['Earth','#924843',9]
  ]],
  ['Plants',[
    ['Olive','#8a9b48',26],['Eucalyptus','#6fada3',26],['Fern','#60a647',26],
    ['Copper','#ca6445',26],['Plum','#955480',26],['Forest','#145944',26],
    ['Pothos','#b1b955',26],['Pine','#396960',26],['Ivy','#3d6634',26]
  ]]
];
export const schemes=[
  ['Nordic',[1,1,2,2,2]],['Coast',[3,4,1,6,1]],['Sunset',[2,5,4,4,3]],
  ['Kyoto',[7,7,1,9,5]],['Haze',[9,8,7,7,2]],['Vinyl',[8,9,8,8,8]]
];
const valid=(x,n)=>Number.isInteger(x)&&x>=0&&x<=n;

export function createSamples(T,scene,rooms){
  const values=rooms.map(()=>materials.map(()=>0)), vectors=values.flat().map(()=>new T.Vector4(0,0,0,0));
  const kitchen=scene.getObjectByName('Kitchen · tea by the sea')?.userData;
  function restore(data){
    for(const [r,row] of values.entries())for(const [m,[,list]] of materials.entries()){
      const k=data?.[r]?.[m];row[m]=valid(k,list.length)?k:0;
    }
  }
  const active={value:0};
  function sync(){
    active.value=0;
    values.forEach((row,r)=>row.forEach((k,m)=>{
      const v=vectors[r*materials.length+m];
      if(!k){v.setScalar(0);return}
      active.value=1;
      const [,hex,layer]=materials[m][1][k-1],c=new T.Color(hex);
      v.set(c.r,c.g,c.b,layer);
    }));
    kitchen?.style?.(vectors[6],vectors[8],vectors[9]);
  }
  function apply(room,slot,choice){
    values.forEach((row,r)=>{
      if(room!==rooms.length&&room!==r)return;
      if(slot==='set')row.splice(0,row.length,...schemes[choice][1]);
      else if(slot==='all')row.fill(0);
      else row[slot]=choice;
    });
  }
  return {values,restore,sync,apply,uniforms:{uSamples:{value:vectors},uDecorated:active}};
}

// Room IDs are append-only to preserve older local palettes. Keep both
// faces of each shared partition independent, including the upper rooms.
export const sampleHeader=`
uniform vec4 uSamples[70]; uniform int uDecorated;
int surfaceRoom(vec3 p){
  if(p.y>2.91)return p.x< -2.9?(p.z<-.35?8:9):p.x>1.58&&p.z>1.30?10:7;
  if(p.z< -5.16)return p.x< -3.7?11:p.x<.9?12:13;
  if(p.x>5.)return 6;
  if(p.z < -1.35)return p.x< -3.19 ? 2 : (p.x<.91 ? 3 : 4);
  if(p.x>2.83 && p.z<.78)return 5;
  return p.x< -.55 ? 0 : 1;
}
`;
export const sampleShader=`
if(uDecorated!=0 && vWp.y>-.015 && vWp.y<5.69){
  int loc=surfaceRoom(vWp), kind=int(vM1.x+.5), slot=-1;
  bool mat=(kind==11 || ((kind==9||kind==10||kind==8)&&vWp.y<.033&&
           ((loc==3&&vWp.x>-2.8&&vWp.x<.2&&vWp.z< -1.99&&vWp.z> -4.85)||
            (loc==4&&vWp.x>1.62&&vWp.x<4.15&&vWp.z< -2.0&&vWp.z> -4.1))));
  if(loc>=7&&kind==9&&abs(vWp.y-2.975)<.024)mat=true;
  if(loc>=11&&kind==9&&vWp.y<.033)mat=true;
  if((vWp.y<.022||loc>=7&&abs(vWp.y-2.96)<.008)&&(kind==3||kind==17||kind==18||kind==14))slot=0;
  else if(kind==4||kind==5||kind==13||
    (loc==1&&kind==24&&vWp.y<.89&&distance(vTin.rgb,vec3(.424,.478,.439))<.026))slot=1;
  else if(mat)slot=3;
  else if(kind>=7&&kind<=10 && (fl&128)==0)slot=2;
  else if(kind==26)slot=4;
  if(slot>=0){
    vec4 sw=uSamples[loc*5+slot];
    if(sw.w!=0.){
      vec2 st=qf;
      if(slot==0)st=vWp.xz/vec2(1.6,sw.w<6.?.77:1.6);
      else if(slot==3)st=vWp.xz*2.;
      else if(slot==1)st=vec2(vWp.x+vWp.z,abs(normalWorld().y)>.7?vWp.z:vWp.y)*vec2(.73,1.38);
      if(sw.w<0.){
        diffuseColor.rgb=sw.rgb*(.93+.07*vn(st*74.));nr=vec3(.5,.5,.62);
      } else {
        vec3 uvw=vec3(st,sw.w);
        vec3 albedo=texture(uCol,uvw).rgb;
        nr=texture(uNr,uvw).rgb;
        if(slot==4)albedo=vec3(.52+.63*dot(tinte,vec3(.3,.6,.1)));
        if(slot==0&&sw.w<6.) {
          vec2 seam=abs(fract(st*vec2(1.,5.))-.5);
          float gap=min(.5-seam.x,(.5-seam.y)*.2);
          albedo*=.78+.22*smoothstep(0.,.0018,gap);
        }
        if(slot==3){
          // Woven selvedges in the lounge and the office. The bedroom has
          // a smooth rounded rug, so it keeps its own silhouette.
          vec2 pos=loc==0 ? (vWp.xz-vec2(-5.4,1.05))/vec2(1.749,1.249) :
                   (vWp.xz-vec2(2.898,-3.022))/vec2(1.224,.981);
          float d=max(abs(pos.x),abs(pos.y));
          if(loc<7&&loc!=3&&((d>.88&&d<.9)||(d>.935&&d<.948)))sw.rgb=mix(sw.rgb,vec3(.87,.64,.36),.75);
        }
        diffuseColor.rgb=albedo*sw.rgb*(slot==2||slot==3?1.55:1.08);
        if(loc>=7&&loc<=10&&slot==2){
          float value=dot(tinte,vec3(.21,.72,.07));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.82,.70)*albedo,smoothstep(.52,.79,value)*.86);
        }
      }
    }
  }
}
`;
