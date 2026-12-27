// Walking limits are shared by touch, keyboard and controller. The road crossing
// is a short link, like the one from the sea patio, never a walk through traffic.
import { altura } from '../entorno/mod/terreno.js';
export const destinosBarrio={
  parque:['Park',3.5,48.7,9.8,51.8,'parque'],
  juegos:['Playground',-14,28.2,-14,34,'parque'],
  mercado:['Market',-3.5,61.3,-3.5,71,'parque'],
  fruteria:['Pri Hadar',-.55,70.24,-.29,74.8,'parque'],
  makolet:['Sea Grocery',-8.15,70.24,-7.89,74.8,'parque'],
  marina:['Marina',7,-102,9,-120,'playa'],
  cielo:['Sky viewpoint',7,-129,2,-137,'playa'],
};
export const muelle=(x,z)=>z<=-83&&z>=-130.45&&
  (Math.abs(x-7)<1.57||z<=-127.38&&Math.abs(x-7)<10.35);
export const nivelMuelle=z=>-6.68-.41*Math.max(0,Math.min(1,(z+90)/7));
export function zonaParque(x,z){
  if(z>=69.45&&z<75.7&&Math.abs(x-.3)<3.54)return 'fruteria';
  if(z>=69.45&&z<75.7&&Math.abs(x+7.3)<3.54)return 'makolet';
  if(z>60&&x>-13&&x<6)return 'mercado';
  if(Math.hypot(x+14,z-34)<7.6)return 'juegos';
  return 'parque';
}
const bancos=[[-8,43,.3],[-21,40,-2],[9,49,3],[14,53,.2],[18,60,-1.6],[-4,36,1.4],[1,60,1.6]];
export function pasoParque(x,z,trees){
  for(const [a,b,f] of bancos){
    const dx=x-a,dz=z-b;
    if(Math.abs(dx*Math.cos(f)-dz*Math.sin(f))<1.17&&Math.abs(dz*Math.cos(f)+dx*Math.sin(f))<.53)return false;
  }
  if(Math.abs(x)>26.6||z<20.62||z>75.28)return false;
  if(z>22.34&&z<23.63&&Math.abs(x-5)>1.8&&Math.abs(x+20)>1.43&&Math.abs(x-15)>4.5)return false;
  if(z>32.46&&z<35.54&&x> -19.5&&x< -15)return false;
  if(z>32.90&&z<35.10&&x> -13.85&&x< -8.47)return false;
  if(Math.hypot(x-15,z-58)<2.45||trees.some(([a,b])=>(x-a)**2+(z-b)**2<.21))return false;
  for(let i=-23;i<26;i+=8){
    if(Math.hypot(x-i,z-46-7*Math.sin(i*.085)-2.06)<.39)return false;
    if(i!==9&&Math.abs(x-i)<1.28&&Math.abs(z-46-7*Math.sin(i*.085)+2.16)<.75)return false;
  }
  for(const a of [.3,-7.3]){
    const dx=Math.abs(x-a);
    if(z>71.72&&z<73.71&&x>a-2.07&&x<a-.90)return false;
    if(z>69.42&&dx>3.12&&dx<3.91)return false;
    if(z>69.44&&z<70.47&&dx>1.04&&dx<3.9)return false;
    if(z>68.34&&z<69.78&&dx>1.06&&dx<3.53)return false;
    if(z>70.28&&z<74.81&&dx>2.27&&dx<3.53)return false;
    if(z>71.67&&z<73.79&&x>a+.57&&x<a+2.44)return false;
    if(z>74.45&&dx<3.53)return false;
  }
  return true;
}
export function nivelParque(x,z){
 const y=altura(x,z);
 return z>68.31&&x>-11.3&&x<4.3?Math.max(y,-.39):y;
}
export function fondoParque(b,rect,X,Z,S){
 rect(-32,18,66,63,'#c4bdab');rect(-27,22,54,48,'#8ba97a');rect(-32,13,64,7,'#727f85');
 rect(-10.9,69.8,7.2,5.9,'#447287');rect(-3.3,69.8,7.2,5.9,'#f1a15d');
 b.strokeStyle='#f8edd9';b.lineWidth=S*2.6;
 for(const across of [true,false]){
  b.beginPath();for(let n=across?-27:22;n<=(across?27:70);n+=.4){
   const x=across?n:5+9*Math.sin(n*.07),z=across?46+7*Math.sin(n*.085):n;
   b.lineTo((x-X)*S,(z-Z)*S);
  }b.stroke();
 }
 for(const [x,z,r,c] of [[-14,34,6.5,'#eed6a1'],[15,58,2.45,'#3b99a2']]){
  b.beginPath();b.arc((x-X)*S,(z-Z)*S,r*S,0,Math.PI*2);b.fillStyle=c;b.fill();
 }
}
