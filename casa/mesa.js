// Bat Yam · Small objects modelled in metres on the existing
// surfaces. Submit to the kitchen's shared meshes and atlas before upload.
export function mesaPuesta(k){
  const {block,add,rod,disk,ring,lathe,ball,bud,shadow,low,stamp,cloth,wood,flat,leaf,pot}=k;
  const {PI,sin,cos}=Math;
  const linen=0xf9eada,honey=0xe7b168,brass=0xc88c45,sea=0x276563,
    blue=0x193e4e,clay=0xb45e39,olive=0x66826c,stone=0xe6cfab;
  // Six place settings. Clear the existing vase, fruit bowl and candles down
  // the centre. The glazed rims, fork tines and linen folds catch side light.
  const plate=[[0,0],[.078,0],[.108,.013],[.116,.024],[.116,.028],[.107,.025],[.086,.013],[0,.008]];
  const small=plate.map(([r,y])=>[r*.735,y*.81]);
  for(const side of [-1,1])for(let j=0;j<3;j++){
    const x=-1.344+j*.545,z=1.05+side*.289,y=.741;
    const color=[sea,clay,blue][side>0?j:2-j];
    block(0xcab280,x,y+.002,z,.462,.005,.337);
    stamp(x,y+.0051,z,.456,.336,flat,cloth);
    shadow(x,y+.005,z,.328,.306);
    lathe(linen,x,y+.006,z,plate);
    ring(color,x,y+.034,z,.113,'solid');
    lathe(color,x,y+.019,z,small);
    ring(honey,x,y+.041,z,.081);
    // Short pleated linen napkin, fitted brass ring and an olive leaf.
    for(let n=-1;n<=1;n++)block(n===0?linen:stone,x+.021*n,y+.045,z,.027,.011,.159,[.025,0,.04*n]);
    rod(brass,[x-.041,y+.053,z],[x+.041,y+.053,z],.006,'metal');
    add(bud,olive,x+.009,y+.059,z-side*.042,.016,.004,.041,[0,-side*.37,0]);
    for(const s of [-1,1]){
      const xx=x+side*s*.157;
      rod(brass,[xx,y+.012,z+.09*side],[xx,y+.012,z-.031*side],.005,'metal');
      if(s>0)block(brass,xx,y+.013,z-.065*side,.016,.005,.081,null,'metal');
      else {
        block(brass,xx,y+.011,z-.036*side,.022,.005,.028,null,'metal');
        for(let t=-1;t<=1;t++)rod(brass,[xx+t*.009,y+.011,z-.04*side],[xx+t*.009,y+.013,z-.08*side],.002,'metal');
      }
    }
    const tx=x+.19*side,tz=z-.111*side;
    lathe(side>0?blue:sea,tx,y+.006,tz,[[0,0],[.026,0],[.033,.011],[.034,.077],[.031,.081],[.029,.032],[0,.03]]);
    ring(stone,tx,y+.086,tz,.032,'solid');
    if(!low)for(let n=0;n<8;n++)rod(honey,[tx+.033*cos(n*PI*.25),y+.023,tz+.033*sin(n*PI*.25)],[tx+.033*cos(n*PI*.25),y+.063,tz+.033*sin(n*PI*.25)],.0015);
  }
  // A hand-woven mat under the six chairs. Preserve the original clear floor
  // beside the lounge lamp and the walking aisle by the island.
  const cx=-.80,cz=1.05;
  block(0xa07d51,cx,.0024,cz,2.45,.005,2.155);
  block(0xdfc8a1,cx,.0056,cz,2.408,.002,2.113);
  shadow(cx,.0067,cz,2.32,2.05);
  for(const xx of [-1.34,-.80,-.26])for(const zz of [.36,1.74])shadow(xx,.0068,zz,.659,.68);
  for(const s of [-1,1]){
    for(const [i,c] of [sea,stone,clay].entries()){
      block(c,cx,.007+i*.0003,cz+s*(1.019-i*.025),2.34-i*.05,.001,.012);
      block(c,cx+s*(1.17-i*.025),.007+i*.0003,cz,.012,.001,2.04-i*.05);
    }
    for(let i=0;i<23;i++){
      block(i%3?sea:clay,cx+.09*(i-11),.007,cz+s*.909,.032,.002,.032,[0,PI*.25,0]);
      if(!low)for(let j=0;j<3;j++)block(stone,cx+s*1.236,.004,cz+.085*(i-11)+.017*j,.052,.005,.009);
    }
  }
  // Island facing the cook, rather than the cupboards. A fluted wooden tray,
  // thrown teapot and honey pot leave the original tea cups and loaf in place.
  const x=1.785,z=2.286,y=.922;
  disk(0x774829,x,y+.008,z,.141,.013);
  ring(brass,x,y+.018,z,.139);
  lathe(sea,x,y+.014,z,[[0,0],[.049,0],[.072,.018],[.084,.059],[.08,.09],[.061,.117],[.042,.124],[0,.124]]);
  for(const [yy,r] of [[.038,.074],[.109,.077],[.137,.046]])ring(honey,x,y+yy,z,r);
  add(ball,clay,x,y+.142,z,.053,.017,.053);
  disk(brass,x,y+.164,z,.013,.025,'metal');
  const turns=low?9:16;
  for(let j=0;j<turns;j++){
    const point=t=>[x+.117*cos(t),y+.104+.151*sin(t),z];
    rod(0x704229,point(PI*j/turns),point(PI*(j+1)/turns),.009);
  }
  for(const s of [-1,1])rod(brass,[x+s*.116,y+.105,z],[x+s*.068,y+.066,z],.008,'metal');
  rod(sea,[x+.067,y+.06,z],[x+.12,y+.092,z],.021);
  rod(sea,[x+.12,y+.092,z],[x+.145,y+.135,z],.015);
  shadow(x,y,z,.33,.32);
  disk(0x9b4d1f,2.025,.98,2.29,.049,.116);
  disk(0xe2ad64,2.025,1.045,2.29,.054,.015);
  ring(brass,2.025,.937,2.29,.049);
  ring(linen,2.025,.997,2.29,.049,'solid');
  // Spice jars beside the espresso machine. Oak rails with paired bronze
  // brackets fit the thin partition between the two existing room openings.
  const shelfX=2.726,wallZ=-.94;
  // Back rail and apron on the measured wall face at x=2.770. The inserts
  // cover an old baked shadow left when the guest partition moved west.
  block(0x886038,2.755,1.063,wallZ,.027,2.049,.649,null,'solid',wood);
  for(let j=0;j<14;j++)block(j%2?0x9e7247:0xbc8754,2.734,1.07,wallZ+.045*(j-6.5),.024,2.002,.039,null,'solid',wood);
  for(const y of [.162,.983,2.077])block(brass,2.714,y,wallZ,.026,.015,.648,null,'metal');
  for(const z of [wallZ-.098,wallZ+.098]){
    rod(brass,[2.72,.867,z],[2.649,.867,z],.012,'metal');
    block(z<wallZ?sea:linen,2.652,.639,z,.033,.45,.172);
    for(const y of [.456,.472,.498])block(z<wallZ?linen:clay,2.63,y,z,.012,.009,.169);
  }
  for(const [row,base] of [1.17,1.553,1.929].entries()){
    const x=shelfX-.046;
    block(0xae7542,x,base,wallZ,.167,.029,.556,null,'solid',wood);
    for(const d of [-.21,.21]){
      rod(brass,[x+.08,base-.121,wallZ+d],[x-.065,base-.012,wallZ+d],.007,'metal');
      rod(brass,[x-.069,base,wallZ+d],[x-.069,base+.066,wallZ+d],.005,'metal');
    }
    rod(brass,[x-.069,base+.066,wallZ-.21],[x-.069,base+.066,wallZ+.21],.005,'metal');
    if(row===2){pot(x,base+.015,wallZ,.084,clay,.18);continue}
    for(let j=0;j<4;j++){
      const z=wallZ+.127*(j-1.5),h=.147+.019*((j+row)%3);
      const c=[clay,olive,blue,stone,sea][j+row];
      disk(c,x,base+.015+h/2,z,.049,h);
      disk(brass,x,base+.018+h,z,.05,.016,'metal');
      block(linen,x-.049,base+.108,z,.004,.039,.037);
      block(c,x-.053,base+.108,z,.003,.009,.025);
    }
  }
  // A cafe-style detail at the island. Blue and brass scallops echo the
  // Mediterranean shutters without obstructing the oven, tap or tea controls.
  for(const sign of [-1,1]){
    const x=sign<0?.888:2.852;
    for(const yy of [.109,.819])block(brass,x,yy,2,.008,.014,.846,null,'metal');
    for(let i=-3;i<=3;i++){
      const z=2+i*.112;
      block(i%2?blue:sea,x,.725,z,.012,.067,.069,[PI*.25,0,0]);
      block(honey,x+sign*.008,.725,z,.006,.033,.033,[PI*.25,0,0],'metal');
    }
  }
}
