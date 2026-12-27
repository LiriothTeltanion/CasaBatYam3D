// Casa en Bat Yam · Per-room wall finishes, painted in world metres.
// Every pattern is a single greyscale channel of the same repeating GPU tile.
// The thumbnails and the material channels share these vector drawings.
export const printNames=['Plain','Olive','Waves','Deco','Stripes','Reed','Weave','Dune','Arch','Flower'];
export function wallPrints(T,low=false) {
  const layers=Math.ceil((printNames.length-1)/4);
  const n=low?256:512, bytes=new Uint8Array(n*n*4*layers), samples=[];
  for(let i=0;i<printNames.length-1;i++){
    const tile=document.createElement('canvas');
    tile.width=tile.height=n;
    const c=tile.getContext('2d',{willReadFrequently:true});
    c.scale(n/256,n/256);
    c.fillStyle='black'; c.fillRect(0,0,256,256);
    c.lineJoin='round'; c.lineCap='round';
    // Replicate edge-crossing shapes before mip generation to avoid tile seams.
    for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){
      c.save(); c.translate(x*256,y*256);
      for(let k=0;k<4;k++){
        c.save(); c.translate((k%2)*128+(k>1?64:0),Math.floor(k/2)*128);
        if(i===0){
          c.translate(32,118);c.rotate(.46);
          c.strokeStyle='#d2d2d2'; c.lineWidth=2.5;
          c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(-5,-46,6,-110); c.stroke();
          for(let j=0;j<6;j++){
            c.save(); c.translate(j>3?2:-1,-j*14-14);
            c.scale(j%2?-1:1,1); c.rotate(.3-j*.08);
            c.fillStyle=j%2?'#bdbdbd':'#ffffff';
            c.beginPath(); c.moveTo(0,0); c.bezierCurveTo(3,-21,19,-20,34,-34);
            c.bezierCurveTo(30,-13,18,0,0,0);c.fill();c.restore();
          }
        }else if(i===1){
          c.strokeStyle='#ffffff'; c.lineWidth=3;
          for(let j=0;j<2;j++){
            c.save(); c.translate(j*64,j*64);
            c.fillStyle='black'; c.beginPath(); c.arc(0,64,64,Math.PI,2*Math.PI);c.fill();
            for(let r=16;r<65;r+=12){c.beginPath();c.arc(0,64,r,Math.PI,Math.PI*2);c.stroke()}
            c.restore();
          }
        }else if(i===2){
          c.strokeStyle='#fff'; c.lineWidth=2.6;
          c.beginPath(); c.moveTo(0,0); c.lineTo(64,128); c.lineTo(128,0);c.stroke();
          c.fillStyle='#afafaf';c.beginPath(); c.ellipse(64,43,12,28,0,0,Math.PI*2);c.fill();
          c.fillStyle='#fff'; c.beginPath();c.arc(64,84,4,0,Math.PI*2);c.fill();
        }else if(i===3){
          c.fillStyle='#878787';c.fillRect(0,0,26,128);c.fillRect(64,0,26,128);
          c.fillStyle='#fff';c.fillRect(31,0,3,128);c.fillRect(95,0,3,128);
        }else if(i===4){
          // Relief ribs. A graduated shadow reads as half-round rattan.
          for(let j=0;j<4;j++){
            const g=c.createLinearGradient(32*j,0,32*j+31,0);
            for(const [t,col] of [[0,'#fff'],[.08,'#969696'],[.35,'#161616'],[.8,'#444'],[1,'#bbb']])g.addColorStop(t,col);
            c.fillStyle=g;c.fillRect(32*j,0,32,128);
          }
        }else if(i===5){
          for(let j=0;j<4;j++)for(let v=0;v<4;v++){
            c.save(); c.translate(16+32*j,16+32*v);
            if((j+v)%2)c.rotate(Math.PI/2);
            c.fillStyle='#bdbdbd';c.fillRect(-14,-14,28,28);
            c.fillStyle='#333';for(let h=0;h<3;h++)c.fillRect(-10+8*h,-14,3,28);
            c.restore();
          }
        }else if(i===6){
          for(let j=0;j<5;j++){
            c.strokeStyle=j===2?'#fff':'#b2b2b2';c.lineWidth=j===2?6:2;
            const y=24+j*16;
            c.beginPath();c.moveTo(0,y);c.bezierCurveTo(48,y-50,80,y+50,128,y);c.stroke();
          }
        }else if(i===7){
          c.fillStyle='#9b9b9b';c.beginPath();c.arc(64,65,54,Math.PI,Math.PI*2);
          c.lineTo(118,125);c.lineTo(10,125);c.fill();
          for(let j=0;j<3;j++){
            const r=44-j*10;
            c.strokeStyle='#111';c.lineWidth=4;c.beginPath();c.moveTo(64-r,126);c.arc(64,65,r,Math.PI,2*Math.PI);c.lineTo(64+r,126);c.stroke();
          }
        }else{
          c.translate(64,64);
          for(let j=0;j<8;j++){
            c.rotate(Math.PI/4);c.fillStyle=j%2?'#bbb':'#fff';
            c.beginPath();c.ellipse(0,-35,9,23,0,0,2*Math.PI);c.fill();
          }
          c.beginPath();c.arc(0,0,8,0,2*Math.PI);c.fill();
        }
        c.restore();
      }
      c.restore();
    }
    const pixels=c.getImageData(0,0,n,n).data;
    for(let j=0;j<n*n;j++)bytes[(Math.floor(i/4)*n*n+j)*4+(i%4)]=pixels[j*4];
    const preview=document.createElement('canvas'); preview.width=preview.height=128;
    const a=preview.getContext('2d');a.drawImage(tile,0,0,128,128);
    a.globalCompositeOperation='multiply';a.fillStyle='#fce3b1';a.fillRect(0,0,128,128);
    a.globalCompositeOperation='screen';a.fillStyle='#215161';a.fillRect(0,0,128,128);
    samples.push(preview.toDataURL());
  }
  const texture=new T.DataArrayTexture(bytes,n,n,layers);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;
  texture.generateMipmaps=true;texture.anisotropy=low?2:8;texture.needsUpdate=true;
  return {samples,texture};
}

// The two sides of each shared wall have slightly different positions. Use the
// partition centreline as threshold. Only plaster in a wall batch is eligible.
export const finishesGLSL=`
if(abs(vM1.x-23.)<.1 && abs(normalWorld().y)<.2) {
  int room=surfaceRoom(vWp);
  vec4 coat=uWallStyle[room];
  if(coat.w>=0.){
    vec3 color=coat.rgb;
    if(coat.w>.5){
      vec2 uv=vec2(vWp.x+vWp.z,-vWp.y)*1.26;
      int id=int(coat.w-.5);
      float motif=texture(uPrints,vec3(uv,float(id/4)))[id%4];
      float value=dot(color,vec3(.21,.72,.07));
      vec3 accent=mix(vec3(.92,.78,.51),color*.19,smoothstep(.17,.46,value));
      color=mix(color,accent,motif*.68);
    }
    diffuseColor.rgb*=color*1.18;
  }
}
`;

// The baked evening light includes multiple lamps. Edit the nearest fixture's
// emission and approximate its indirect light with a short smooth fall-off.
// Only customised fixtures enter this list. Its default length is zero.
export const lightGLSL=`
vec3 localSpill=vec3(0.);
for(int i=0;i<uActiveCount;i++){
  vec4 lamp=uFixture[i], dye=uDye[i];
  vec3 delta=vWp-lamp.xyz;
  delta.x=max(0.,abs(delta.x)-dye.a);
  float r2=dot(delta,delta);
  if(r2>1.24 || lightZone(vWp)!=lightZone(lamp.xyz)) continue;
  float f=1.-smoothstep(.04,1.24,r2);
  hB*=1.-f*(lamp.a<0.?.95:.58);
  if(r2<.125 && (fl & 129)!=0) {
    emision=lamp.a<0.?vec3(0.):dye.rgb*max(.24*uLamp,dot(emision,vec3(.40,.43,.17))*.64);
    if(lamp.a<0.) diffuseColor.rgb=max(diffuseColor.rgb,vec3(.16));
  }
  if(lamp.a>0.)localSpill+=dye.rgb*f*.48;
}
irradiance=(hA*uCielo+(hB+localSpill)*uLamp)*PI;
`;
