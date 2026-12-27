// Resolve the occupied balconies from the actual generated slabs.
// Local X runs along the rail. Local Z looks out from the apartment.
import {lin} from './comun.js';
export function baranda(S,x,z,nx,nz,y,f,w,h=1.07){
  const m=S.M,spots=S.balcones;
  if(!m||!spots||y>17||w<1.46)return;
  const X=m[0]*x+m[2]*z+m[3],Z=-m[2]*x+m[0]*z+m[5];
  const u=m[0]*nx+m[2]*nz,v=-m[2]*nx+m[0]*nz;
  const dist=Math.hypot(X,Z-36);
  if(dist>100||u*(-X)+v*(36-Z)<dist*.25)return;
  const code=Math.abs(Math.floor(X*359+Z*163+y*97));
  const P=(a,b,c)=>[x+nz*a+nx*c,y+b,z-nx*a+nz*c];
  const group=m[3].toFixed(2)+'/'+m[5].toFixed(2);
  if(y>3&&y<15){
    spots.push({group,x:X+u*(f-.54),z:Z+v*(f-.54),y,yaw:Math.atan2(-v,u),code,rank:code%17+Math.abs(y-8)*.6});
  }
  if(code%5>1)return;
  // A ceramic rail planter, several asymmetric tendrils and folded two-tone leaves.
  const a=(code%2?1:-1)*Math.min(.91,w*.28),giro=Math.atan2(nx,nz),q=P(a,h+.087,f-.052);
  S.caja(...q,.57,.17,.238,lin(code%3?'#ac6243':'#447375'),{giro});
  S.caja(...P(a,h+.176,f-.052),.59,.035,.25,lin('#cf9064'),{giro});
  S.caja(...P(a,h+.198,f-.052),.56,.013,.218,lin('#493523'),{giro});
  for(let i=0;i<4;i++){
    const seed=code*.2+i*3.7,dx=a-.22+i*.14,len=.34+.31*Math.cos(seed)**2;
    const pos=t=>P(dx+.04*Math.sin(7*t+seed),h+.24-len*t,f+.11+.03*Math.cos(seed+4*t));
    S.tubo([P(dx,h+.195,f-.03),pos(0),pos(.35),pos(.66),pos(1)],.007,4,lin('#476231'));
    for(let l=0;l<10;l++){
      const root=pos(l*.098),side=l%2?1:-1,size=.065+.027*Math.sin(seed+l);
      const pt=(lat,up,out)=>[root[0]+size*(nz*lat*side+nx*out),root[1]+size*up,root[2]+size*(-nx*lat*side+nz*out)];
      const tip=pt(1.24,-1.16,.31),p1=pt(.06,-.92,.34),p2=pt(1,.01,.43),mid=pt(.62,-.55,.6);
      for(const [A,B,C,D,color] of [[root,p1,tip,mid,'#386741'],[root,mid,tip,p2,l%3?'#608642':'#91a959']]){
        if(side>0)S.cara(A,B,C,D,lin(color));else S.cara(D,C,B,A,lin(color))
      }
    }
  }
}
export function habitantes(spots,still,low){
  const selected=new Map();
  for(const s of spots||[])if(!selected.has(s.group)||s.rank<selected.get(s.group).rank)selected.set(s.group,s);
  const colors=[0xba6249,0x438591,0xefbd4c,0x71849c,0xefdbc0,0x3d7a65];
  return [...selected.values()].sort((a,b)=>Math.hypot(a.x,a.z-50)-Math.hypot(b.x,b.z-50))
    .slice(0,low?5:13).map(({x,z,y,yaw,code},i)=>{
      const hours=[[7.1,16.7],[12.8,21.7],[9.3,20.1],[16.5,22.6],[6.6,11.5]][i%5];
      const item=still(x,z,yaw,hours,colors[code%colors.length],.91+(code%6)*.026,y);
      item.at=t=>[x,y,z,yaw+.24*Math.sin(t*.47+code)+.09*Math.sin(t*.89+code*.31)];
      return item
    })
}
