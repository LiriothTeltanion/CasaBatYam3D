// Bat Yam · 
// Window survey in metres. Each span includes the space for the fabric stack.
// The door to the passage, stairs and bathroom mirrors have no window dressing.
const Y=2.96;
const rooms={salon:'Living room',cocina:'Kitchen',dorm:'Bedroom',
 norte:'Office',garaje:'Garage',roomSea:'Sea room',roomGarden:'Garden room',
 salaAlta:'Upstairs lounge',banoAlto:'Upstairs bathroom'};
const fabrics=['Linen','Sheer','Cotton','Velvet','Blackout'];
const styles=['Two panels','With tiebacks','To the left','To the right','Roman blind','Soft wave','Scalloped blind'];
const colors=[['Ivory','#f5ead6'],['Sand','#d5bb95'],['Terracotta','#bc694d'],['Sage','#88a692'],
 ['Lagoon','#377a84'],['Indigo','#344569'],['Plum','#793e55'],['Charcoal','#313b46'],['Honey','#cd8d39'],['Sand rose','#ce9290'],['Olive','#646e40'],['Sky','#89baca'],['Night blue','#172b46'],['Pearl','#fff9f0']];
// Extend v1 in place. Old settings keep their solid dye.
const patterns=['Plain','Beach stripes','Herringbone','Orange blossom','Lattice'];
const accents={mar:3,jardin:4,horizonte:1,fregadero:3};
const storageKey='casa-cortinas-v1';
const spans=[
 // id, room, caption, track endpoints, wall plane, head, safe low hem, stack width,
 // starting openness, colour, fabric, cut, side wall, access
 ['piscina','salon','Pool',-7.15,-3.59,4.468,2.637,.04,.42,93,0,0,0],
 ['pergola','salon','Pergola',-3.56,-.47,4.45,2.622,.04,.27,100,0,1,0,false,true],
 ['lectura','salon','Reading corner',.929,2.112,-7.192,2.638,.035,.214,97,0,0,0,true],
 ['sofa','salon','By the sofa',2.433,3.653,-7.192,2.638,.035,.221,97,0,0,0,true],
 ['entrada','salon','Entrance glass',.855,1.527,4.469,2.53,.047,.092,100,0,1,4],
 ['fregadero','cocina','Sink',2.079,4.518,4.482,2.161,1.19,.204,90,3,0,4],
 ['patio','dorm','Sea patio',-.655,.731,-5.01,2.558,.041,.245,94,1,0,3,false,true],
 ['escritorio','norte','Desk',1.224,2.389,-5.052,2.399,.944,.146,92,3,0,2],
 ['taller','garaje','Workbench',6.54,7.46,-3.321,2.085,1.63,.089,98,7,2,4],
 ['mar','roomSea','Mediterranean',-7.14,-3.194,-5.063,Y+2.523,Y+.042,.364,91,4,0,1],
 ['jardin','roomGarden','Garden',-7.14,-3.194,4.443,Y+2.523,Y+.042,.364,91,2,0,1],
 ['horizonte','salaAlta','Horizon',-2.695,4.784,-5.066,Y+2.517,Y+.046,.514,96,0,0,0],
 ['merienda','salaAlta','Window table',-2.693,1.391,4.44,Y+2.517,Y+.046,.389,92,0,0,0],
 ['alto','banoAlto','High window',2.127,4.359,4.482,Y+2.48,Y+2,.133,66,3,1,4]
].map(([id,room,name,a,b,wall,head,hem,stack,open,color,fabric,shape,side=false,pass=false])=>({
 id,room,name,a,b,wall,head,hem,stack,side,pass,
 initial:{open,color:colors[color][1],fabric,shape,length:100,pattern:accents[id]??0}
}));

// Hide only the original linen panels and short brass tracks. Keep the
// source index, room data, material slots and vertex buffers intact. Imported
// meshes use packed normals/positions, the upper interior uses world metres.
function replaceDrapes(E){
 const {T}=E, originals=new WeakMap();
 function filter(mesh){
  const g=mesh.geometry,zone=mesh.userData.zona,upper=mesh.name==='Upstairs · interiors';
  if(!g?.index||originals.has(mesh)||(!upper&&
    (mesh.userData.clase!=='casa'||!['salon','dorm'].includes(zone))))return;
  const p=g.attributes.position.array,n=g.attributes.nm.array,I=g.index.array;
  const scale=upper?1:mesh.scale.x/65535,stride=g.attributes.position.itemSize;
  const {x:ox,y:oy,z:oz}=mesh.position;
  const selected=new Uint8Array(p.length/stride);
  for(let i=0;i<selected.length;i++){
   const type=upper?Math.round(127*n[4*i+3]):n[4*i+3];
   if(type!==8&&!(upper&&type===25))continue;
   const k=stride*i,x=ox+p[k]*scale,y=oy+p[k+1]*scale,z=oz+p[k+2]*scale;
   if(upper){
    if(Math.abs(z+5.07)<.105||Math.abs(z-4.45)<.105)
     selected[i]=+(type===8 && (Math.abs(y-3.08)<.003||Math.abs(y-5.48)<.003)
                    ||type===25&&Math.abs(y-5.51)<.015);
   }else if(zone==='salon'){
    selected[i]=+(z>4.43&&z<4.54&&x< -3.3||x< -7.14&&z>.90&&z<3.68);
   }else if(zone==='dorm'){
    selected[i]=+(z< -4.965&&z> -5.09&&(x< -2.33||x>.27&&x<.76));
   }
  }
  const keep=new I.constructor(I.length);let count=0;
  for(let i=0;i<I.length;i+=3){
   if(selected[I[i]]&&selected[I[i+1]]&&selected[I[i+2]])continue;
   keep[count++]=I[i];keep[count++]=I[i+1];keep[count++]=I[i+2];
  }
  if(count!==I.length){
   originals.set(mesh,g.index);g.setIndex(new T.BufferAttribute(keep.slice(0,count),1));
  }
 }
 const ceiling=E.scene.getObjectByName('Upstairs · interiors');
 if(ceiling)filter(ceiling);
 for(const mesh of E.casa.children)filter(mesh);
 // Three notifies us before uploading the late arrivals of Ultra. No traversal or allocation is needed on animation frames.
 const added=e=>filter(e.child);
 E.casa.addEventListener('childadded',added);
 return ()=>{
  E.casa.removeEventListener('childadded',added);
  for(const obj of [...E.casa.children,ceiling])if(obj&&originals.has(obj))obj.geometry.setIndex(originals.get(obj));
 };
}

// The two panels, brass rod and finials share an indexed mesh per opening.
// Pleats compress horizontally as the leading edges draw apart. A gathered
// panel pinches toward the end stop at waist height. A blind lifts from below.
const deformation=`
uniform vec4 cut; // width, stack, height, hem length
uniform vec4 motion; // openness, cut style, number of pleats, depth
varying vec2 cloth;
varying float pleat, dropY, fixture;
vec3 drape(){
 vec3 p=position;
 fixture=position.z;
 float w=cut.x, stack=cut.y, h=cut.z*cut.w, o=motion.x;
 float u=position.x, v=position.y, signX=position.z;
 float curve=0.;
 cloth=vec2(u,v);
 if(abs(signX)<1.5){
   float span=mix(.5*w+.005,stack,o);
   float waist=exp(-25.*pow(abs(v-.59),2.));
   if(motion.y==1.) span*=1.-.64*o*waist;
   float edge=span*u;
   if(motion.y==2.||motion.y==3.){
     u=signX>0.?1.-.5*u:.5*u;
     signX=motion.y==2.?-1.:1.;
     edge=mix(w,stack*1.38,o)*u;
   }
   float folds=motion.y==5.?max(2.,floor(motion.z*.55)):motion.z;
   float wave=6.2831853*(folds*u*((motion.y==2.||motion.y==3.)?2.:1.)+
      .036*v*sin(16.*u+v*2.2)+.027*sin(11.0*u));
   curve=sin(wave)+.14*sin(2.*wave+.28);
   if(motion.y==5.){
     // A little more weight in the scalloped, ripple-fold drape.
     edge*=1.-.048*v*v*(1.-u)*o;
     curve=sin(wave+.22*sin(wave))+.12*cos(wave+v*2.5);
   }
   p.x=signX*(w*.5-edge);
   p.y=-h*v+.008*v*v*curve;
   if(motion.y==5.)p.y+=.032*(1.-cos(wave))*v*v;
   if(motion.y==1.)p.y+=.038*o*waist*u;
   p.z=motion.w*curve*(.91+.14*v)*(motion.y==1.?1.-.49*o*waist:1.);
   if(motion.y==4.||motion.y==6.){
     // Keep the upper roll, including its stitched lower edge, on the rail.
     curve=sin(v*37.6991+.22);
     p.x=position.z*w*.5*(1.-position.x);
     p.y=-mix(h,min(.071,h*.18),o)*v;
     p.z=motion.w*(.65+.5*o)*curve;
     if(motion.y==6.){
       float arch=.5+.5*cos(6.2831853*u*max(1.,floor(motion.z*.32)));
       float gather=arch*(.098+.097*o);
       p.y+=min(.73*h,.42)*gather*v*(1.-.64*o);
       curve=sin(25.13*v+2.6*v*gather)+.31*(1.-arch);
       p.z=motion.w*curve;
     }
   }
   cloth=vec2(u,v);pleat=curve;
 }else{p.z=position.z-3.;pleat=0.;}
 dropY=(modelMatrix*vec4(p,1.)).y;
 return p;
}`;
const vertexShader=deformation+`
void main(){
 gl_Position=projectionMatrix*modelViewMatrix*vec4(drape(),1.);
}`;
const fragmentShader=`
uniform vec3 dye,sky;
uniform float lamp,clipY,fabric,pattern;
uniform vec4 motion,cut;
varying vec2 cloth;
varying float pleat,dropY,fixture;
float band(float t,float center,float width){
 float e=max(.0004,fwidth(t)*.5);
 return 1.-smoothstep(width-e,width+e,abs(t-center));
}
// Printed motifs are measured on the uncompressed panels. Derivative filtering 
// suppresses fine yarn and ornaments when gathered or seen at a distance.
float ornament(vec2 m){
 vec2 tile=fract(m)-.5;
 float mask=0.;
 if(pattern==1.){
   mask=band(tile.x,.0,.094)+.51*band(abs(tile.x),.166,.023);
 }else if(pattern==2.){
   float rib=abs(fract(m.y*3.-abs(tile.x)*2.)-.5);
   mask=.79*band(rib,0.,.134)+.44*band(rib,.247,.021);
 }else if(pattern==3.){
   vec2 v=fract(m+vec2(.5*mod(floor(m.y),2.),0.))-.5;
   // Five petals around a small embroidered eye. Avoid atan at the origin.
   float r=length(v),a=atan(v.y,v.x+.000001);
   float petal=.212+.081*cos(5.*a);
   float glint=band(r,petal,.018)+.46*band(r,.64*petal,.012);
   mask=glint+.78*band(r,.051,.041)+.55*band(abs(v.x)+abs(v.y),.486,.012);
 }else if(pattern==4.){
   float d=abs(tile.x)+abs(tile.y);
   mask=band(d,.50,.021)+.45*band(d,.38,.014)+.62*band(d,.13,.034);
 }
 return min(mask,1.)*(1.-smoothstep(.053,.24,max(fwidth(m.x),fwidth(m.y))));
}
void main(){
 if(dropY>clipY)discard;
 float v=cloth.y;
 vec3 light=vec3(.032,.031,.032)+1.77*sky+lamp*vec3(.18,.131,.093);
 float warp=sin(902.*cloth.x)*sin(1254.*v);
 float slub=sin(271.*cloth.x+.19*sin(v*64.))+sin(v*521.);
 float thread=1.-smoothstep(.001,.006,max(fwidth(v),fwidth(cloth.x)));
 float weave=1.+thread*(.062*warp+.024*slub);
 float shade=.83+.31*pleat-.082*pleat*pleat;
 shade*=.91+.09*smoothstep(0.,.085,v);
 shade+=.062*pow(max(0.,pleat),4.);
 if(fabric==0.)shade+=.022*sin(cloth.x*150.);
 if(fabric==1.)shade+=.075+.055*cos(cloth.x*112.);
 if(fabric==2.)shade+=.043*step(.56,fract(cloth.x*17.));
 if(fabric==3.)shade+=.22*pow(abs(pleat),4.)-.154;
 if(fabric==4.)shade*=.87;
 float seam=band(v,.033,.004)+band(v,.956,.003)+band(v,.972,.002);
 float hem=band(v,.015,.014)+band(v,.99,.009);
 vec3 base=dye;
 if(pattern>0.&&fixture<1.5){
   bool side=motion.y==2.||motion.y==3.;
   vec2 fabricM=cloth*vec2(cut.x*(side?1.:.5),cut.z*cut.w);
   float ink=ornament(fabricM/.248);
   float pale=smoothstep(.145,.58,dot(dye,vec3(.21,.72,.07)));
   vec3 threadColor=mix(vec3(1.,.77,.44),vec3(.087,.22,.21),pale);
   base=mix(base,threadColor,ink*.45);
 }
 vec3 c=base*weave*shade*(.83+.17*sin(3.0*v))*(1.-.18*hem);
 c=mix(c,vec3(.82,.5,.225),.51*min(seam,1.));
 if(motion.y==1.&&motion.x>.15){
   float cord=band(v,.59,.016),piping=band(abs(v-.59),.012,.0026);
   c=mix(c,(vec3(.52,.25,.072)+vec3(.49,.38,.26)*piping)*shade,cord*smoothstep(.15,.42,motion.x));
 }
 if(motion.y==5.)c=mix(c,vec3(.81,.5,.225)*shade,band(v,.92,.005));
 float alpha=fabric==1.?.41+.12*pleat+.19*hem:1.;
 if(fixture>1.5){
   float sheen=pow(max(0.,1.-abs(cloth.y-.021)*104.),2.);
   c=vec3(.52,.28,.098)*(.48+smoothstep(.001,.024,cloth.y)*.62)+vec3(1.,.83,.58)*sheen;
   alpha=1.;
 }
 gl_FragColor=vec4(c*light,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

function makeRail(E,s){
 const {T}=E,w=s.b-s.a,h=s.head-s.hem,lite=E.calidad==='baja';
 const f=Math.max(4,Math.round(w/.365)),nx=f*(lite?5:9),ny=lite?24:42;
 const vertices=[],index=[];
 function grid(cols,rows,point){
  const base=vertices.length/3;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   point(i/cols,j/rows);
   const a=base+j*(cols+1)+i,b=a+cols+1;
   if(i<cols&&j<rows)index.push(a,a+1,b,b,a+1,b+1);
  }
 }
 for(const side of [-1,1])grid(nx,ny,(u,v)=>vertices.push(u,v,side));
 grid(1,10,(u,v)=>vertices.push((u-.5)*(w+.047),.014+.014*Math.sin(v*2*Math.PI),3+.014*Math.cos(v*2*Math.PI)));
 for(const side of [-1,1])grid(8,8,(u,v)=>{
  const r=.024*Math.sin(Math.PI*v);
  vertices.push(side*(w*.5+.024)+.025*Math.cos(v*Math.PI),.014+r*Math.sin(u*2*Math.PI),3+r*Math.cos(u*2*Math.PI));
 });
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(index);
 g.boundingSphere=new T.Sphere(new T.Vector3(0,-h/2,0),Math.hypot(w+.1,h+.1)/2);
 const uniforms={
  cut:{value:new T.Vector4(w,s.stack,h,1)},motion:{value:new T.Vector4(1,0,f,Math.min(.041,w*.027))},
  dye:{value:new T.Color()},fabric:{value:0},pattern:{value:0},lamp:E.U.uLamp,sky:E.U.uCielo,clipY:E.U.uCorte
 };
 const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide});
 mat.forceSinglePass=true;
 const mesh=new T.Mesh(g,mat),mid=(s.a+s.b)/2;
 mesh.name='Curtain · '+rooms[s.room]+' · '+s.name;
 mesh.position.set(s.side?s.wall:mid,s.head,s.side?mid:s.wall);
 mesh.rotation.y=s.side?Math.PI/2:s.wall>0?Math.PI:0;
 // Reuse the same deformation in the sun pass. The precomputed indirect
 // lighting and reflections remain those of the house.
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
 depth.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=deformation+'\n'+shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed=drape();');
 };
 depth.customProgramCacheKey=()=> 'bat-yam-fabric-depth-1';
 mesh.customDepthMaterial=depth;
 E.scene.add(mesh);
 function dress(state){
  uniforms.cut.value.w=state.length/100;
  uniforms.motion.value.y=state.shape;
  uniforms.dye.value.set(state.color);
  uniforms.fabric.value=state.fabric;uniforms.pattern.value=state.pattern;
  const sheer=state.fabric===1;
  mesh.castShadow=!sheer;
  if(mat.transparent!==sheer){
   mat.transparent=sheer;mat.depthWrite=!sheer;mat.needsUpdate=true;
   mesh.renderOrder=sheer?6:0;
  }
 }
 return {mesh,dress,slide:x=>uniforms.motion.value.x=x/100};
}

// Match the house's day/night palette. On smaller screens the editor occupies
// a bottom sheet so the upper part of the real opening stays visible.
const css=`
#cortinas-launch,#cortinas .row{display:flex;align-items:center;justify-content:space-between;gap:8px}
#cortinas-launch kbd{font:inherit;font-size:13px;border:1px solid var(--raya);border-radius:6px;padding:1px 7px}
#cortinas{position:fixed;inset:14px max(14px,env(safe-area-inset-right)) auto auto;margin:0;width:min(355px,calc(100vw - 28px));max-height:calc(100dvh - 28px);overflow:auto;overscroll-behavior:contain;padding:17px;color:var(--tinta);background:var(--papel2);border:1px solid #fff8;border-radius:22px;box-shadow:0 16px 46px #0b223738,inset 0 1px 0 #fff4;scrollbar-width:thin;scrollbar-color:var(--suave) transparent}
#cortinas::backdrop{background:#07192019}
#cortinas[open]{display:grid;gap:10px}
#cortinas [hidden]{display:none!important}
#cortinas h2{font:600 23px/1.2 Georgia,serif;margin:0}
#cortinas svg{width:21px;height:21px;stroke:currentColor;stroke-width:1.65;fill:none;stroke-linecap:round}
#cortinas button,#cortinas select,#cortinas input[type=color]{min-height:44px;min-width:0;border-radius:13px;border:1px solid var(--raya);background:var(--papel2);color:inherit;cursor:pointer}
#cortinas select{padding:0 5px;font-size:14px;width:100%}
#cortinas button{width:auto;font-weight:600;padding:0 12px;font-size:14px}
#cortinas button:hover,#cortinas select:hover{border-color:var(--act)}
#cortinas button:disabled{opacity:.55;cursor:default}
#cortinas button[aria-pressed=true]{background:var(--act);color:var(--act-t)}
#cortinas .x{width:44px;display:grid;place-items:center}
#cortinas label,#cortinas .heading{font-size:14px;font-weight:650;display:grid;gap:5px;min-width:0}
#cortinas .pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:9px;min-width:0}
#cortinas .range{display:grid;gap:0}
#cortinas output{font-size:14px;color:inherit;font-weight:650}
#cortinas input[type=range]{margin:0;min-height:44px;cursor:pointer}
#cortinas .thirds{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
#cortinas .thirds button{padding:0 3px}
#cortinas .palette{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
#cortinas .palette button,#cortinas input[type=color]{background:var(--tone);width:100%;padding:0;color:inherit;position:relative}
#cortinas .palette button[aria-pressed=true]{box-shadow:0 0 0 2px var(--papel2),0 0 0 4px var(--act)}
#cortinas .palette button[aria-pressed=true]::after{content:'';display:block;position:absolute;left:40%;top:24%;width:7px;height:14px;transform:rotate(44deg);border:solid white;border-width:0 3px 3px 0;filter:drop-shadow(0 1px 2px black)}
#cortinas input[type=color]{padding:3px;background:var(--papel2)}
#cortinas .state{font-size:13px;color:var(--tinta);margin:0}
#cortinas .bar{padding-top:9px;border-top:1px solid var(--raya)}
#cortinas .bar button{flex:1}
#cortinas .title{display:flex;align-items:center;gap:10px}
#cortinas :focus-visible{outline:3px solid var(--foco);outline-offset:3px}
html:has(#cortinas[open]) :is(#ajustes,#caminar,#guia,#rotulo,#paseando,#espacios,#pista){visibility:hidden}
@supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
 #cortinas{background:linear-gradient(132deg,#fff8,transparent 40%),#fbf8eedf;backdrop-filter:blur(25px) saturate(1.23);-webkit-backdrop-filter:blur(25px) saturate(1.23)}
 .noche #cortinas{background:linear-gradient(132deg,#a1d7ff19,transparent 40%),#071c2dec;border-color:#c3edff56}
}
@media(max-width:680px) and (orientation:portrait){
 #cortinas{inset:auto 9px max(9px,env(safe-area-inset-bottom)) 9px;width:auto;max-height:55dvh;padding:12px 16px 18px}
 #cortinas[open]{gap:10px}
 #cortinas select{font-size:16px}
 #cortinas .pair{grid-template-columns:minmax(0,1fr) minmax(0,1.5fr)}
}
@media(max-width:360px){#cortinas .pair{grid-template-columns:1fr}#cortinas .thirds button{font-size:13px}}
@media(prefers-reduced-transparency:reduce),(forced-colors:active){
 #cortinas,.noche #cortinas{background:var(--papel2);backdrop-filter:none;-webkit-backdrop-filter:none;border:1px solid var(--raya)}
}
`;
const controls=`
<div class="row">
 <div class="title"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 4h20M4 4v17h5l-2-7q3-3 3-10M20 4v17h-5l2-7q-3-3-3-10M4 14h3m10 0h3"/></svg><h2 id="ct-title">Curtains</h2></div>
 <button type="button" class="x" id="ct-close" aria-label="Close the curtain panel" title="Back to the house"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
</div>
<label>Room<select id="ct-room"></select></label>
<label id="ct-choice">Window<select id="ct-window"></select></label>
<div class="range">
 <div class="row"><label for="ct-open">Opening</label><output for="ct-open" id="ct-pct"></output></div>
 <input id="ct-open" type="range" min="0" max="100" step="1">
 <div class="thirds"><button data-pct="0">Close</button><button data-pct="50">Half</button><button data-pct="100">Open</button></div>
</div>
<div class="pair"><label>Fabric<select id="ct-fabric"></select></label><label>Shape<select id="ct-shape"></select></label></div>
<label>Pattern<select id="ct-pattern"></select></label>
<div class="range">
 <div class="row"><label for="ct-length">Length</label><output id="ct-drop" for="ct-length"></output></div>
 <input id="ct-length" type="range" min="35" max="100" step="1">
</div>
<div class="heading">
 <div class="row">Colour<output id="ct-color"></output></div>
 <div class="palette" role="group" aria-label="Fabric swatches"><input type="color" id="ct-custom" aria-label="Choose a custom colour" title="Custom colour"></div>
</div>
<div class="row bar"><button id="ct-undo" disabled>Undo</button><button id="ct-default">Reset</button></div>
<p id="ct-state" role="status" class="state"></p>
`;

function editor({E,salaDe,items,edit,undo,canUndo,canSave}){
 const cssNode=document.createElement('style');cssNode.textContent=css;document.head.append(cssNode);
 const button=document.createElement('button'),dialog=document.createElement('dialog');
 button.id='cortinas-launch';button.type='button';button.className='boton';
 button.innerHTML='Curtains <kbd aria-hidden="true">C</kbd>';
 button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','cortinas');
 button.setAttribute('aria-keyshortcuts','C');
 const panel=document.getElementById('panel'),light=document.getElementById('abrir');
 panel.insertBefore(button,document.getElementById('volver'));
 dialog.id='cortinas';dialog.setAttribute('aria-labelledby','ct-title');
 dialog.innerHTML=controls;document.body.append(dialog);
 const el=id=>dialog.querySelector('#ct-'+id),room=el('room'),pane=el('window');
 const option=(node,value,label)=>node.add(new Option(label,value));
 for(const [id,label] of Object.entries(rooms))option(room,id,label);
 option(room,'*','Whole house · '+items.length+' windows');
 for(const [id,all] of [['fabric',fabrics],['shape',styles],['pattern',patterns]]){
  option(el(id),'','Mixed');el(id).options[0].disabled=true;
  all.forEach((name,index)=>option(el(id),String(index),name));
  el(id).onchange=()=>apply(id,Number(el(id).value));
 }
 const swatches=colors.map(([name,tone])=>{
  const b=document.createElement('button');b.type='button';b.title=name;
  b.setAttribute('aria-label',name);b.style.setProperty('--tone',tone);
  b.onclick=()=>apply('color',tone);el('custom').before(b);return b;
 });
 const selected=()=>items.filter(t=>room.value==='*'||t.s.room===room.value&&(pane.value==='*'||pane.value===t.s.id));
 function windows(focus){
  pane.replaceChildren();
  const list=items.filter(t=>t.s.room===room.value);
  for(const {s} of list)option(pane,s.id,s.name);
  if(list.length>1)option(pane,'*','All in this room');
  if(focus&&list.some(t=>t.s.id===focus))pane.value=focus;
  el('choice').hidden=list.length<2;sync();
 }
 function sync(){
  const subset=selected(),first=subset[0].state;
  const mixed=k=>subset.some(t=>t.state[k]!==first[k]);
  for(const id of ['fabric','shape','pattern'])el(id).value=mixed(id)?'':String(first[id]);
  el('open').value=first.open;el('length').value=first.length;
  el('pct').textContent=mixed('open')?'Mixed':first.open+' %';
  el('drop').textContent=mixed('length')?'Mixed':subset.length===1?
    Math.round((subset[0].s.head-subset[0].s.hem)*first.length)+' cm':first.length+' %';
  el('length').setAttribute('aria-valuetext',el('drop').textContent);
  el('open').setAttribute('aria-valuetext',el('pct').textContent);
  dialog.querySelectorAll('[data-pct]').forEach(b=>b.setAttribute('aria-pressed',String(!mixed('open')&&Number(b.dataset.pct)===first.open)));
  const color=mixed('color')?null:first.color;
  el('custom').value=first.color;
  swatches.forEach((b,i)=>b.setAttribute('aria-pressed',String(color===colors[i][1])));
  el('color').textContent=color?(colors.find(c=>c[1]===color)?.[0]||color.toUpperCase()):'Mixed';
  el('undo').disabled=!canUndo();
  el('state').textContent=!canSave()?'The browser does not allow saving. Changes last for this session.':
   subset.length>1?'Each setting affects '+subset.length+' windows. Saved in this browser.':
   subset[0].s.pass?'It moves aside as you pass and returns to your setting.':'Saved in this browser.';
 }
 function apply(id,value,merge=false){
  edit(selected(),id,value,merge);sync();
 }
 room.onchange=()=>windows();pane.onchange=sync;
 for(const id of ['open','length','custom']){
  const node=el(id);let moving=false;
  node.oninput=()=>{apply(id==='custom'?'color':id,id==='custom'?node.value:Number(node.value),moving);moving=true};
  node.onchange=node.onblur=()=>{moving=false};
 }
 dialog.querySelectorAll('[data-pct]').forEach(b=>b.onclick=()=>apply('open',Number(b.dataset.pct)));
 el('default').onclick=()=>apply('reset');
 el('undo').onclick=()=>{undo();sync()};
 let returnTo=null;
 function open(){
  if(dialog.open||document.querySelector('dialog[open]'))return;
  returnTo=panel.hidden?document.activeElement:light;
  if(!panel.hidden)light.click();
  // Pick the closest window in the direction the visitor is looking.
  const eye=E.camera.position,dir=E.camera.getWorldDirection(new E.T.Vector3());
  let current=salaDe(eye);
  if(current==='salon'&&eye.x>-.55)current='cocina';
  const rank=t=>{
   const delta=t.rail.mesh.position.clone().sub(eye),d=delta.length();
   return (t.s.room===current?15:0)+delta.normalize().dot(dir)*4-d*.42;
  };
  const focus=items.slice().sort((a,b)=>rank(b)-rank(a))[0];
  room.value=focus.s.room;windows(focus.s.id);
  window.dispatchEvent(new Event('house-pause'));
  dialog.showModal();dialog.scrollTop=0;el('close').focus({preventScroll:true});
 }
 button.onclick=open;
 el('close').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
 });
 dialog.addEventListener('close',()=>{
  window.dispatchEvent(new Event('house-resume'));
  (returnTo?.isConnected&&returnTo!==document.body?returnTo:light).focus({preventScroll:true});
 });
 function key(e){
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.code!=='KeyC'||e.target.closest?.('input,select,textarea,[contenteditable]'))return;
  if(!dialog.open&&document.querySelector('dialog[open]'))return;
  e.preventDefault();e.stopPropagation();if(dialog.open)dialog.close();else open();
 }
 window.addEventListener('keydown',key,true);
 return {open,get active(){return dialog.open},dispose(){if(dialog.open)dialog.close();window.removeEventListener('keydown',key,true);button.remove();dialog.remove();cssNode.remove()}};
}

export function crearCortinas({E,redibujar,salaDe,avisar}){
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 const undoStack=[];
 let data=null,available=true;
 try{data=JSON.parse(localStorage.getItem(storageKey)||'null')}catch{data=null}
 const items=spans.map(s=>{
  const saved=data?.[s.id],state={...s.initial};
  if(saved&&typeof saved==='object'){
   state.pattern=0;
   for(const [key,min,max] of [['length',35,100],['open',0,100],['fabric',0,fabrics.length-1],['shape',0,styles.length-1],['pattern',0,patterns.length-1]])
    if(Number.isInteger(saved[key])&&saved[key]>=min&&saved[key]<=max)state[key]=saved[key];
   if(typeof saved.color==='string'&&/^#[a-f0-9]{6}$/i.test(saved.color))state.color=saved.color.toLowerCase();
  }
  const rail=makeRail(E,s);rail.dress(state);rail.slide(state.open);
  return {s,rail,state,progress:state.open};
 });
 const restore=replaceDrapes(E);
 // Batch slider changes. A shadow-map refresh at rest is enough even when
 // fifteen panels are moving together.
 let shadowTimer;
 function shadowAtRest(){
  clearTimeout(shadowTimer);
  shadowTimer=setTimeout(()=>{E.renderer.shadowMap.needsUpdate=true;redibujar()},135);
 }
 function commit(subset){
  for(const item of subset)item.rail.dress(item.state);
  shadowAtRest();
  try{
   localStorage.setItem(storageKey,JSON.stringify(Object.fromEntries(items.map(t=>[t.s.id,t.state]))));
   available=true;
  }catch{available=false}
  redibujar();
 }
 function edit(subset,key,value,merge){
  if(!merge){
   undoStack.push(subset.map(item=>[item,{...item.state}]));
   if(undoStack.length>30)undoStack.shift();
  }
  for(const item of subset){
   if(key==='reset')item.state={...item.s.initial};
   else item.state[key]=value;
  }
  commit(subset);
 }
 function undo(){
  const previous=undoStack.pop();if(!previous)return;
  for(const [item,state] of previous)item.state=state;
  commit(previous.map(([item])=>item));
 }
 const ui=editor({E,salaDe,items,edit,undo,canUndo:()=>undoStack.length>0,canSave:()=>available});
 function actualizar(dt){
  const pos=E.camera.position;
  let moved=false;
  for(const t of items){
   const {s,rail,state}=t;
   // Preserve the saved percentage when the patio route needs clearance.
   const passing=s.pass&&!ui.active&&E.estado.aPie&&pos.y<2.72&&pos.x>s.a-.22&&pos.x<s.b+.22&&Math.abs(pos.z-s.wall)<.79;
   const target=passing?100:state.open;
   if(t.progress===target)continue;
   const diff=target-t.progress,rate=passing?18:8;
   t.progress=quiet.matches||Math.abs(diff)<.12?target:t.progress+diff*(1-Math.exp(-rate*dt));
   rail.slide(t.progress);moved=true;
   if(t.progress===target)shadowAtRest();
  }
  return moved;
 }
 return {actualizar,abrir:ui.open,dispose(){
  clearTimeout(shadowTimer);ui.dispose();restore();
  for(const {rail:{mesh}} of items){mesh.removeFromParent();mesh.material.dispose();mesh.customDepthMaterial.dispose();mesh.geometry.dispose()}
 }};
}

