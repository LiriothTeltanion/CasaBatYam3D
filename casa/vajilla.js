// Bat Yam · Carved maple, enamel, linen and brushed metal.
// All profiles are local to a cabinet, in metres, and created lazily. A
// drawer adds two draws (the shadow box and loaded tray), a cupboard one.
export function hacerMenaje(T,U,quality){
 const low=quality==='baja',res=low?12:24,PI=Math.PI
 const cube=new T.BoxGeometry(),peg=new T.CylinderGeometry(1,1,1,low?7:12)
 const sphere=new T.SphereGeometry(1,low?9:16,low?6:9)
 const loop=new T.TorusGeometry(1,.06,low?4:7,res),up=new T.Vector3(0,1,0)
 const mat=new T.ShaderMaterial({
  uniforms:{sky:U.uCielo,lamp:U.uLamp,cut:U.uCorte},
  vertexShader:`
   attribute vec4 enamel;
   varying vec4 tint;varying vec3 W,N,p;
   void main(){
    tint=enamel;p=position;W=(modelMatrix*vec4(p,1.)).xyz;
    N=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
   }`,
  fragmentShader:`
   uniform vec3 sky;uniform float lamp,cut;
   varying vec4 tint; varying vec3 W,N,p;
   void main(){
    if(W.y>cut)discard;
    vec3 n=normalize(N),eye=normalize(cameraPosition-W);
    vec3 L=normalize(vec3(-.33,.75,.64)),base=tint.rgb;
    float shiny=max(tint.a,0.);
    if(tint.a<0.){
      float u=(abs(n.y)>.6?p.x:p.y)+.002*sin(31.*p.z)+.003*sin(p.x*11.);
      base*=1.+.065*sin(u*347.+sin(112.*u)*2.2)+.032*sin(u*875.);
    }
    float day=clamp(dot(sky,vec3(.28,.58,.14))*3.7,0.,1.);
    vec3 light=vec3(.11,.075,.048)+day*vec3(.33,.32,.32)+lamp*vec3(.15,.129,.092);
    float ao=clamp(1.01+p.z*.94,.48,1.);
    float spec=pow(max(0.,dot(n,normalize(L+eye))),24.)*shiny;
    float rim=pow(1.-max(0.,dot(n,eye)),3.)*shiny*.19;
    vec3 result=(base*(.77+.31*n.y+.32*max(0.,dot(n,L)))+vec3(spec+rim))*light*ao;
    if(tint.a>1.5)result=vec3(1.85,1.2,.57);
    gl_FragColor=vec4(result,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const c=new T.Color(),v=new T.Vector3(),m=new T.Object3D(),norm=new T.Matrix3()
 const milk=0xfff1d3,sea=0x1e7377,coral=0xeb7653,navy=0x192f42,honey=0xf7b955,brass=0xd09a53,maple=0xd89e64,
   oak=0xa86c40,dark=0x483327,steel=0xd6e3e6,shade=0x533326,sage=0x79a586
 const pair=[-1,1],palette=[sea,milk,coral,sage,navy,honey]
 return u=>{
  const {w,height:h,frame,id,stroke,hinge}=u
  let P=[],N=[],C=[],I=[]
  function stamp(g,col,x,y,z,sx,sy,sz,rot,finish=.06){
   const offset=P.length/3,{position:a,normal:b}=g.attributes
   m.position.set(x,y,z);m.scale.set(sx,sy,sz)
   if(rot?.isQuaternion)m.quaternion.copy(rot);else m.rotation.set(...(rot||[0,0,0]))
   m.updateMatrix();norm.getNormalMatrix(m.matrix);c.set(col)
   for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).applyMatrix4(m.matrix);P.push(v.x,v.y,v.z)
    v.fromBufferAttribute(b,i).applyNormalMatrix(norm);N.push(v.x,v.y,v.z)
    C.push(c.r,c.g,c.b,finish)
   }
   for(const j of g.index.array)I.push(offset+j)
  }
  function finish(name){
   const g=new T.BufferGeometry()
   for(const [attr,a,n] of [['position',P,3],['normal',N,3],['enamel',C,4]])g.setAttribute(attr,new T.Float32BufferAttribute(a,n))
   g.setIndex(I);g.computeBoundingSphere()
   const o=new T.Mesh(g,mat);o.name=name+' · '+u.title;frame.add(o)
   P=[];N=[];C=[];I=[];return o
  }
  const block=(col,x,y,z,a,b,d,shine=-1,turn=0)=>stamp(cube,col,x,y,z,a,b,d,[0,turn,0],shine)
  const oval=(col,x,y,z,a,b=a,d=a,shine=.17)=>stamp(sphere,col,x,y,z,a,b,d,null,shine)
  const ring=(col,x,y,z,r,k=.06)=>stamp(loop,col,x,y,z,r,r,r,[PI/2,0,0],k)
  const disc=(col,x,y,z,r,l,k=.18)=>stamp(peg,col,x,y,z,r,l,r,null,k)
  function line(col,a,b,r,shine=.12){
   const from=new T.Vector3(...a),dir=new T.Vector3(...b).sub(from)
   stamp(peg,col,...from.addScaledVector(dir,.5).toArray(),r,dir.length(),r,new T.Quaternion().setFromUnitVectors(up,dir.normalize()),shine)
  }
  function vessel(col,x,y,z,r,l,profile,s=.27){
   const g=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),res)
   stamp(g,col,x,y,z,r,l,r,null,s);g.dispose()
  }
  const foot=(x,y,z,r)=>disc(shade,x,y+.001,z,r,.002,0)
  function bowl(x,y,z,r,l,col){
   foot(x,y,z,r*.72)
   vessel(col,x,y,z,r,l,[[0,0],[.61,0],[.62,.1],[.77,.175],[.96,.65],[1,.96],[.985,1],[.94,1],[.86,.58],[.66,.25],[0,.24]])
   ring(col===milk?sea:milk,x,y+l*.945,z,r*.976,.28)
   disc(col===milk?0xe0c69a:col,x,y+l*.254,z,.54*r,.001,.03)
  }
  function mug(x,y,z,r,col){
   const l=r*2.03
   foot(x,y,z,r*1.13)
   vessel(col,x,y,z,r,l,[[0,0],[.72,0],[.84,.12],[.99,.96],[1,1],[.90,1],[.87,.94],[.77,.12],[0,.12]])
   ring(brass,x,y+l,z,r*.96,.64)
   stamp(loop,col,x+r*1.06,y+l*.56,z,r*.53,r*.66,r*.77,null,.24)
   ring(col===milk?sea:milk,x,y+l*.24,z,r*.85)
   disc(navy,x,y+l*.125,z,r*.745,.002)
  }
  function pot(x,y,z,r,col,pan=false){
    const l=r*(pan?.4:.87)
    foot(x,y,z,r)
    vessel(col,x,y,z,r,l,[[0,0],[.78,0],[.9,.09],[1,.97],[.99,1],[.93,1],[.8,.13],[0,.13]],.42)
    ring(steel,x,y+l,z,r*.985,.83)
    if(pan){
     disc(navy,x,y+l*.13,z,r*.82,.004)
     const side=x>0?-1:1
     line(steel,[x+r*.91*side,y+l*.74,z],[x+r*1.38*side,y+l,z],.012,.76)
     line(dark,[x+r*1.28*side,y+l,z],[x+r*2.05*side,y+l*1.16,z],.016)
     return
    }
    for(const s of pair)stamp(loop,navy,x+s*r,y+l*.75,z,r*.23,r*.21,r*.4,[PI/2,0,0],.46)
    oval(col,x,y+l,z,r,.022,r,.42)
    disc(brass,x,y+l+.026,z,.019,.017,.78)
    disc(navy,x,y+l+.036,z,.024,.007,.45)
  }
  function jar(x,y,z,r,l,col,top=oak){
    foot(x,y,z,r*1.025)
    vessel(col,x,y,z,r,l,[[0,0],[.91,0],[1,.05],[.995,.79],[.83,.88],[.81,.97],[0,.97]])
    disc(top,x,y+.972*l,z,r*.88,.014)
    ring(brass,x,y+l*.914,z,r*.834,.68)
    block(milk,x,y+l*.47,z+r*.99,1.03*r,l*.36,.004,.1)
    for(let i=0;i<3;i++)block(i===0?coral:navy,x,y+l*(.56-.081*i),z+r*1.03,.82*r-.006*i,.003,.003,.03)
  }
  function stack(x,y,z,r,n){
   for(let i=0;i<n;i++)bowl(x,y+i*.016,z,r,.028,i%2?milk:sea)
  }
  function textiles(x,y,z,w,d,cnt){
   for(let i=0;i<cnt;i++){
     const a=palette[(i+2)%palette.length]
     block(a,x,y+.017+i*.036,z,w,.033,d,.02)
     for(const s of pair)for(let j=0;j<2;j++)block(milk,x+s*(w*.38+j*.012),y+.017+i*.036,z,.004,.034,d+.002,.02)
   }
  }
  // A recess takes the place of the old solid black face. The brass
  // runners and inner strip remain fixed when a drawer is extended.
  const underSink=id==='cepillos'||id==='cestos'
  const D=underSink?.533:.481,L=.438
  block(dark,0,0,-D,w-.003,h,.014)
  for(const s of pair){
    const notch=underSink&&s===-hinge?.205:0
    block(oak,s*(w/2-.01),-notch/2,-D/2-.007,.016,h-.001-notch,D-.017)
    if(s<0||!underSink)block(maple,0,s*(h/2-.009),-D/2-.007,w-.02,.017,D-.017)
    if(hinge&&s===hinge)for(const y of [-.36*h,.36*h]){
      const x=hinge*(w/2-.02)
      block(steel,x,y,-.061,.01,.037,.075,.77)
      disc(brass,x,y,-.028,.011,.066,.56)
    }
   }
  block(honey,0,h/2-.021,-.08,w-.055,.006,.011,2)
  const bottom=-h/2+.022
  function shelf(y){
   block(maple,0,y-.009,-.24,w-.035,.018,.439)
   block(brass,0,y-.009,-.019,w-.035,.005,.004,.66)
  }
  if(hinge){
    if(id==='cepillos'||id==='cestos'){
      shelf(bottom+.267)
      if(id==='cepillos'){
        textiles(-.025,bottom,-.19,.26,.27,5)
        for(let i=0;i<2;i++){
          const x=-.095+i*.19
          mug(x,bottom+.267,-.135,.049,sea)
          line(oak,[x,bottom+.287,-.135],[x+.018,bottom+.466,-.135],.011)
          oval(milk,x+.018,bottom+.465,-.135,.027,.032,.027)
        }
      }else{
        for(let i=0;i<2;i++){
          const y=bottom+i*.267
          block(oak,0,y+.067,-.177,.334,.133,.236)
          for(let j=0;j<8;j++)block(j%2?honey:maple,0,y+.009+j*.016,-.057,.335,.011,.006)
          for(let j=-4;j<=4;j++)block(oak,j*.036,y+.067,-.052,.009,.133,.006)
          block(dark,0,y+.111,-.05,.075,.019,.004)
          for(let j=0;j<3;j++)oval(palette[j+i],(j-1)*.091,y+.13,-.17,.041,.025,.086)
        }
      }
    }else if(id==='manteles'){
      for(let i=0;i<3;i++){
        const y=bottom+i*.237
        if(i)shelf(y);textiles(0,y,-.21,.346,.324,4+i%2)
      }
    }else if(id==='aceites'){
     for(let i=0;i<2;i++){
      const y=bottom+i*.345
      if(i)shelf(y)
      for(let j=0;j<3;j++){
       const x=(j-1)*.135,z=-.15
       jar(x,y,z,.047,.207,[0x53734b,0x792c27,0xbd7f31][(j+i)%3])
       disc(navy,x,y+.234,z,.022,.088)
       disc(brass,x,y+.281,z,.024,.021,.55)
      }
     }
    }else if(id==='vajilla'){
      shelf(bottom+.315)
      for(const s of pair)stack(s*.134,bottom,-.173,.117,8)
      for(let i=0;i<3;i++)mug((i-1)*.15,bottom+.315,-.127,.044,palette[i])
      for(let i=0;i<3;i++)bowl(-.13,bottom+.361+i*.023,-.326,.08,.072,i%2?coral:sea)
      pot(.139,bottom+.315,-.32,.086,milk)
    }else{
      for(let i=0;i<4;i++){
        const y=bottom+i*(h-.033)/4
        if(i)shelf(y)
        for(let j=0;j<3;j++){
          const x=(j-1)*.147,col=palette[(i+j)%6]
          if(i===1&&id==='cafe')mug(x,y,-.154,.048,col)
          else jar(x,y,-.159,.058,(id==='granos'?.205:.143)+.019*((i+j)%3),col,i===2?brass:oak)
        }
      }
    }
    finish('Cupboard')
    // The old lightmaps baked the hidden side almost black. A real maple
    // insert moves with the hinge and keeps a raised rim and two fittings.
    const H=hinge*(w/2-.008)
    block(maple,-H,0,-.014,w-.016,h-.018,.009)
    for(const s of pair){
      block(oak,-H+s*(w/2-.027),0,-.022,.031,h-.021,.009)
      block(oak,-H,s*(h/2-.026),-.022,w-.071,.032,.009)
      block(steel,-hinge*.029,s*.36*h,-.028,.047,.032,.014,.77)
    }
    const insert=finish('Inner face')
    insert.position.x=H
    return insert
  }
  for(const s of pair)block(steel,s*(w/2-.022),bottom+.036,-.223,.008,.025,.412,.63)
  finish('Recess')
  const shallow=['utensilios','medidas','reposteria','cubiertos'].includes(id)
  const y=h/2-(shallow?.088:id==='bandejas'?.19:Math.min(.214,h-.047))
  block(maple,0,0,-.015,w-.055,h-.022,.01)
  block(maple,0,y-.012,-.232,w-.055,.024,L)
  block(0xccaa7c,0,y,-.232,w-.072,.003,L-.024)
  for(const s of pair){
    block(oak,s*(w/2-.036),y+.032,-.232,.016,.108,L)
    block(steel,s*(w/2-.025),y+.004,-.232,.006,.024,L-.026,.83)
    for(let j=0;j<3;j++)oval(brass,s*(w/2-.022),y+.004,-.09-j*.102,.003,.005,.005)
  }
  block(oak,0,y+.034,-.451,w-.071,.095,.012)
  const Z=-.223,Y=y+.005
  function divide(x){block(oak,x,Y+.021,Z,.009,.046,.404)}
  function utensil(x,z,type,shift=0){
    const col=type===4||type===3?oak:steel
    const a=Y+.017+shift
    line(col,[x,a,z+.136],[x,a,z-.071],.006,.76)
    line(type===2?navy:col,[x,a,z+.143],[x,a,z+.016],.012,.54)
    line(brass,[x,a,z+.017],[x,a,z+.026],.0132,.63)
    if(type===0){
      block(steel,x,a,z-.064,.042,.006,.031,.65)
      for(let i=0;i<4;i++)block(steel,x+(i-1.5)*.012,a,z-.111,.005,.005,.072,.69)
    }else if(type===2){
      for(let i=0;i<4;i++)stamp(loop,steel,x,a+.005,z-.094,.023,.056,.024,new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,i*PI/4,"ZXY")),.78)
    }else if(type===3){
      block(oak,x,a,z-.096,.071,.009,.111)
      for(let i=-1;i<2;i++)block(shade,x+.016*i,a+.005,z-.105,.005,.002,.06)
    }else{
      oval(col,x,a,z-.097,.032,.011,.055,.71)
      oval(type===4?0x966338:0x8b9da5,x,a+.005,z-.097,.025,.007,.047,.59)
    }
  }
  if(id==='cubiertos'||id==='medidas'||id==='utensilios'){
    const n=id==='utensilios'?7:5,dx=(w-.085)/n
    for(let j=0;j<n;j++){
      const x=(j-(n-1)/2)*dx
      if(j)divide(x-dx/2)
      if(id==='medidas'){
        utensil(x,Z-.016,1);disc(palette[j],x,Y+.028,Z-.111,.035,.033);ring(brass,x,Y+.046,Z-.111,.034)
      }else if(id==='cubiertos'){
        for(let i=0;i<2;i++)utensil(x+(i-.5)*.016,Z-.012*i,j<2?0:j===4?4:1,.014*i)
      }else utensil(x,Z,[3,2,4,1,3,2,4][j])
    }
  }else if(id==='te'||id==='jarras'){
    for(let j=-1;j<=1;j++)for(const k of pair)mug(j*.16-.011,Y,Z+k*.091,id==='te'?.049:.054,palette[3*(k===1)+j+1])
  }else if(id==='especias'){
    for(let j=0;j<5;j++)for(const k of pair)jar(-.33+j*.119,Y,Z+k*.084,.049,.094+.021*(j%2),palette[(j+(k>0))%6])
    divide(.209)
    bowl(.29,Y,Z,.075,.069,navy)
    line(oak,[.29,Y+.03,Z],[.347,Y+.123,Z-.056],.016)
  }else if(id==='moldes'||id==='reposteria'){
    for(const k of pair)for(let i=-1;i<=1;i++){
      const x=i*.153,z=Z+k*.092,r=id==='moldes'?.066:.046
      bowl(x,Y,z,r,.049,palette[i+1+3*(k>0)])
      if(id==='moldes')ring(brass,x,Y+.056,z,r*.76)
    }
  }else if(id==='bandejas'||id==='fuentes'){
    for(let i=0;i<3;i++){
     const width=.445-.065*i,d=.336-.047*i,yy=Y+.032*i
     block(palette[i],0,yy,Z,width,.016,d,.35)
     for(const s of pair){
      block(palette[i],s*width/2,yy+.012,Z,.008,.035,d,.35)
      block(palette[i],0,yy+.012,Z+s*d/2,width,.035,.009,.35)
      block(brass,s*(width/2-.017),yy+.026,Z,.039,.01,.119,.66)
     }
    }
  }else if(id==='sartenes'||id==='ollas'){
    for(const k of pair)pot(k*(w/2-.164),Y,Z+(id==='sartenes'?k*.062:0),.118,k<0?coral:sea,id==='sartenes')
  }else{
    for(const k of pair){
      if(id==='platos')stack(.125*k,Y,Z,.114,7)
      else for(let j=0;j<4;j++)bowl(.122*k,Y+.022*j,Z,.109,.083,palette[j])
    }
  }
  return finish('Tray')
 }
}
