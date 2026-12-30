// Корнеед: анфас, вполоборота и со спины. Морда, рога и хвост взяты из авторского рисунка.
const G=require('../guardians.js'),B=require('../brush.js'),R=require('./rig.js');
const {image,put,at,INK,K,mix,F,BONE,wave,glow,hash}=G;
const {ramp,smooth,shape,ball,stroke,curve,stamp,copy,spin,VIEWS}=B;
const {sin,cos,round,abs,min,max}=Math;
const green=ramp('112330 21443f 36634d 577b4b 9ab168'),deep=ramp('1d1d2c 112330 21443f 36634d'),claw=ramp('71402e 885735 d1c4a6 fff6d4'),
  brown=ramp('40272b 71402e 885735 ba874b f3d083'),teal=ramp('1c3a42 379d8a 82d5bb fff6d4');
const C={k:INK,g:green[4],G:green[3],m:green[2],n:green[1],d:green[0],D:deep[0],h:brown[3],H:brown[2],i:brown[1],I:brown[0],y:brown[4],t:teal[1],T:teal[2],w:claw[3],c:claw[2],b:claw[1]};
const parts=G.carve('root_maw',G.rigs.root_maw),dusk=B.darker(green,brown);
const part=fn=>{const img=image(F,F);fn(img);return {img}};
const FACE=73; // столбец середины морды у автора

// Морда, развёрнутая на turn градусов: 0 — точно к зрителю
function face(turn,to){
  const m=image(F,F);
  spin(m,parts.head.img,{x0:42,x1:94,y0:24,y1:76,cx:66,r:26,turn0:15.6,turn1:turn,to,dark:dusk});
  const near=image(F,F);near.d.set(m.d);B.mirror(near,to-.5,dusk);
  // Анфас обе половины повторяют ближнюю. Вполоборота от неё берём только дальний рог.
  for(let y=0;y<F;y++)for(let x=0;x<F;x++)if(!turn||x>to+7&&y<41){const p=at(m,x,y),q=at(near,min(F-1,x+(turn?2:0)),y);m.d.set(near.d.subarray(q,q+4),p)}
  B.clean(m,10);B.outline(m);
  return m;
}
const views={
  down:{...VIEWS.down,x:57,pivot:[57,64]},downright:{...VIEWS.downright,x:57,pivot:[57,64]},
  upright:{...VIEWS.upright,x:57,pivot:[57,64]},up:{...VIEWS.up,x:57,pivot:[57,64]}
};
const PAW=['cbkcbkcb','cbkcbkcb','.ckkckkc'],HEEL=['.b..b..b','bk.bk.bk'];
function build(view){
  const V=views[view],x=V.x,s=view==='downright'?1:view==='upright'?-1:0;
  // Лапа: плечо, голень и ступня с когтями
  const leg=(cx,y0,y1,w,lift,back,toe=0)=>part(m=>{
    shape(m,smooth([[cx-w,y0],[cx+w,y0],[cx+w-1,(y0+y1)/2],[cx+w*.7,y1-6],[cx-w*.7,y1-6],[cx-w+1,(y0+y1)/2]]),green,{r:7,lift:lift-.12});
    shape(m,smooth([[cx-w+toe,y1-6],[cx+w+toe,y1-6],[cx+w+1+toe*1.5,y1-1],[cx-w-1+toe,y1-1]]),deep,{r:4,lift:lift-.05});
    stroke(m,[[cx-w+1,y1-9],[cx+w-2,y1-9]],C.i);stroke(m,[[cx-w+1,y1-8],[cx+w-3,y1-8]],C.h);
    stamp(m,back?HEEL:PAW,round(cx-4+toe*1.3),y1-(back?3:4),C);
  });
  const spike=(m,cx,cy,w,h,lean,lift)=>shape(m,[[cx-w,cy],[cx-w*.6,cy-h*.5],[cx+lean,cy-h],[cx+w*.7,cy-h*.45],[cx+w,cy]],green,{r:4,lift});
  const body=part(m=>{
    if(!V.back){
      // Спина горбом за головой, грудь с ремнём и камнем
      const q=x-s*6;
      for(const [u,h,l] of [[-15,13,-5],[13,12,5],[-7,17,-3],[6,16,3]])spike(m,q+u,52,7,h,l,u<0?.05:-.12);
      shape(m,smooth([[q-20,58],[q-14,47],[q,43],[q+14,47],[q+20,58],[q+21,74],[q+13,86],[q-13,86],[q-21,74]]),green,{r:15,lift:-.12});
      for(const [u,v] of [[-16,60],[-17,68],[-13,55]])stroke(m,curve([[q+u-2,v+2],[q+u,v],[q+u+3,v+1]]),C.g);
      shape(m,smooth([[x-12,70],[x+12,70],[x+11,82],[x,90],[x-11,82]]),deep,{r:7,lift:-.12});
      stroke(m,curve([[x-18,72],[x-9,78],[x,80],[x+9,78],[x+17,72]]),INK,5);stroke(m,curve([[x-18,72],[x-9,78],[x,80],[x+9,78],[x+17,72]]),C.i,3);stroke(m,curve([[x-18,71],[x-9,77],[x,79]]),C.h);
      stamp(m,['..hhh..','.hwTth.','hwTTttH','hTTtttH','hTttttH','.HtttH.','..HHH..'],x-3+s*2,77,C);
      return;
    }
    const q=x+s*4; // круп ближе к нам
    shape(m,smooth([[x-15-s*3,55],[x,48],[x+15-s*4,54],[q+21,68],[q+20,82],[q+10,90],[q-10,90],[q-20,82],[q-21,68]]),green,{r:16,lift:-.1});
    // Листовидные пластины вдоль хребта, от плеч к хвосту
    for(let j=0;j<4;j++){
      const k=j/3,cx=mix(x-s*7,q,k),cy=mix(56,78,k),w=6+j*.8;
      for(const e of [-1,1])shape(m,[[cx+e*3,cy-3],[cx+e*(w+6),cy-7],[cx+e*(w+9),cy-1],[cx+e*(w+1),cy+4],[cx+e*2,cy+4]],green,{r:4,lift:e<0?.02:-.16});
      spike(m,cx,cy+5,4.5,13,0,.12-j*.02);
    }
    // Ремень со склянкой, как у автора на боку
    stroke(m,curve([[q-20,70],[q-12,64],[x-s*5,60]]),INK,4.4);stroke(m,curve([[q-20,70],[q-12,64],[x-s*5,60]]),C.i,2.4);
    stamp(m,['.kkkk.','khyhHk','kHhHik','kTTttk','kwTttk','kTtttk','kttttk','khhHHk','.kkkk.'],q-19,64,C);
  });
  const head=V.back?part(m=>{
    // Рога те же, вместо морды затылок
    const o=face(0,x);
    copy(m,o,0,0,F,41);
    const c=x;
    shape(m,smooth([[c-20,40],[c-13,41],[c-9,37],[c,35],[c+9,37],[c+13,41],[c+20,40],[c+17,49],[c+16,60],[c+8,68],[c-8,68],[c-16,60],[c-17,49]]),green,{r:10,lift:-.22});
    for(const [u,v,w] of [[-10,43,3],[-6,48,4],[-13,50,3],[7,43,3],[6,49,4],[12,48,3]])stroke(m,curve([[c+u-w,v+3],[c+u,v],[c+u+w,v+3]]),u<4?C.G:C.n);
    for(let j=0;j<3;j++)spike(m,c+s*(j*1.5),44+j*7,4.5,10,0,.1-j*.04); // гребень
    stroke(m,curve([[c-15,44],[c-10,42],[c-6,39]]),C.g);
    if(s){ // край морды, прищуренный глаз и клык
      shape(m,smooth([[c+14,49],[c+21,54],[c+23,60],[c+18,66],[c+11,64]]),green,{r:5,lift:-.18});
      stroke(m,[[c+15,51],[c+18,53]],[236,119,45]);put(m,c+17,52,[243,208,131]);
      stroke(m,[[c+20,60],[c+20,63]],C.c);put(m,c+20,64,C.b);
      stamp(m,['hhhh','hyHh','hHih','iiii'],c+7,45,C);
    }
  }):part(m=>copy(m,face(s?7:0,x+s*4),0,0,F,F));
  const tail={img:parts.tail.img};
  const L=(cx,y0,y1,w,lift,back,toe)=>({...leg(cx,y0,y1,w,lift,back,toe),joint:[cx,y0+4]});
  const legs=V.back?{legA:L(x-11+(s?4:0),62,90,6,-.2,true),legB:L(x+13,60,88,6,-.28,true),legC:L(x-14-s*1,72,98,8,0,true),legD:L(x+13+s*6,72,98,8,-.12,true)}
    :{legA:L(x-14+s*0,72,98,7,.02,false,s?1:0),legB:L(x+13+s*3,71,s?96:98,7,-.12,false,s?2:0),legC:L(x-21+s*2,68,93,6,-.14,false),legD:L(x+(s?1:21),68,s?91:93,6,-.24,false)};
  const order=V.back?['legA','legB','head','legC','legD','body','tail']:['tail','legC','legD','body','legA','legB','head'];
  const tj=[31,78];
  return {V,pivot:V.pivot,feet:[x,97],order,parts:{body:{...body,joint:[x,90]},...legs,
    head:{...head,joint:[x,60],on:'body'},tail:{...tail,joint:tj,on:'body',shift:V.back?[s?1:2,3]:[s?0:3,0]}}};
}
function clips(view){
  const rig=build(view),V=rig.V,x=V.x,shift=rig.parts.tail.shift;
  const tail=(r=0,y=0)=>({x:shift[0],y:shift[1]+y,r});
  const gait=(i,far,high)=>({legA:R.stride(V,i,far,high),legB:R.stride(V,i,far,high,4),legC:R.stride(V,i,far*.8,high*.8,4),legD:R.stride(V,i,far*.8,high*.8)});
  const push=(d,k=.7)=>({x:round(d*V.c),y:round(d*V.d*k)}); // вперёд на d точек
  const bite=i=>{
    const h=push(K(i,[0,0],[3,-6],[5,14],[6,13],[8,0])),l=R.turnStep(V,{x:K(i,[3,0],[5,6],[6,6],[8,0])});
    return {root:R.lean(V,{x:K(i,[0,0],[3,-5],[5,8],[6,8],[8,0])}),body:{y:round(K(i,[0,0],[3,2],[5,-1],[8,0]))},
      head:{x:h.x,y:h.y+round(K(i,[0,0],[3,-4],[5,3],[8,0])),r:V.c*K(i,[0,0],[3,-14],[5,10],[8,0]),sx:1+(1-V.c)*K(i,[0,0],[3,-.05],[5,.08],[8,0])*V.d},legA:l,legB:l,tail:tail(K(i,[0,0],[3,-14],[5,12],[8,0]))};
  };
  const slam=i=>{
    const up=K(i,[0,0],[4,.9],[5,1],[6,0],[12,0]),hit=K(i,[5,0],[6,1],[8,.6],[12,0]),raise=V.back?.5:1;
    return {root:{r:V.c*K(i,[0,0],[4,-15],[5,-17],[6,3],[8,2],[12,0]),y:round(2*hit)},body:{y:round(-5*up*raise+hit),sy:1+.05*up},head:{y:round((V.back?-8:-7)*up+5*hit),r:V.c*K(i,[0,0],[5,-10],[6,12],[9,7],[12,0])},
      legA:{y:round(-9*up),x:round(-2*up+3*hit*V.c)},legB:{y:round(-10*up),x:round(2*up+3*hit*V.c)},tail:tail(K(i,[0,0],[5,16],[6,-12],[12,0]))};
  };
  const drop=i=>{const k=K(i,[0,0],[5,1]);return {body:{y:round(9*k)},legA:{sy:1-.35*k,x:round(-3*k)},legB:{sy:1-.35*k,x:round(3*k)},legC:{sy:1-.35*k,x:round(-2*k)},legD:{sy:1-.35*k,x:round(2*k)},head:{y:round((V.back?3:7)*k),r:16*k*(V.c||.4)},tail:tail(-30*k)}};
  return {
    idle:R.clip(8,130,i=>({body:{y:round(.5+.6*wave(i,8))},head:{y:round(.4+.6*wave(i,8,-.15))},tail:tail(7*wave(i,8,.1))}),{loop:true}),
    run:R.clip(8,92,i=>({root:{y:-round(abs(wave(i))*2)},body:{r:2*wave(i,8,.15)*(V.c?1:.6)},...gait(i,6,4),head:{y:round(1.5*wave(i,8,.3)),r:-3*wave(i,8,.1)*(V.c||.5)},tail:tail(12*wave(i))}),{loop:true}),
    bite:R.clip(9,66,i=>{
      const p=bite(i);
      if(i>4&&i<7){
        const k=i-5,far=V.c?38:V.d>0?30:44,a=V.turn*R.RAD,cx=x+cos(a)*far,cy=62+sin(a)*far*(V.c?.8:1);
        const paint=(img,ox,oy)=>{for(const e of [-1,1])for(let b=-70;b<=70;b+=1.2){ // дуги клыков смыкаются
          const t=b*R.RAD,w=round(4*cos(t));
          for(let j=0;j<w;j++){const u=sin(t)*17,v=e*(cos(t)*(15-k*9)-j);glow(img,cx+ox+u*cos(a)-v*sin(a),cy+oy+u*sin(a)+v*cos(a),BONE[min(3,j+k)],k?130:235)}
        }};
        if(V.back)p.before={[rig.order[0]]:paint};else p.after=paint;
      }
      return p;
    },{events:{hit:5}}),
    slam:R.clip(13,70,i=>{
      const p=slam(i);
      if(i>5&&i<10){
        const k=(i-6)/4,cx=x+V.c*18,cy=98+V.d*(V.d>0?6:22);
        const paint=(img,ox,oy)=>{for(let j=0;j<30;j++){const q=hash(j,8)*2-1,u=k+.12;glow(img,cx+ox+q*(14+u*44),cy+oy-sin(min(1,u+.1)*Math.PI)*(4+hash(j,4)*15),j%3?[92,112,60]:[150,214,90],round(235*(1-k)))}};
        if(V.back)p.before={[rig.order[0]]:paint};else p.after=paint;
      }
      return p;
    },{events:{slam:6}}),
    hurt:R.clip(5,60,i=>({root:R.lean(V,{x:K(i,[0,-2],[1,-4],[4,0])}),head:{r:(V.c||.5)*K(i,[0,-14],[4,0]),x:round(V.c*K(i,[0,-3],[4,0])),y:round(-V.d*K(i,[0,2],[4,0]))},body:{r:(V.c||.5)*K(i,[0,-3],[4,0])},tail:tail(K(i,[0,20],[4,0]))})),
    death:R.fading([150,214,90],6,15,drop),spawn:R.rising([150,214,90],12,()=>({tail:tail()}))
  };
}
module.exports={kind:'root_maw',views,build,still:v=>clips(v).idle.pose(0),sheet:()=>Object.assign({},...Object.keys(views).map(v=>R.render(build(v),clips(v),v)))};
