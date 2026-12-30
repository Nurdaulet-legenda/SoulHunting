// Могильная моль: анфас, вполоборота и со спины. Крылья и костяная маска взяты из авторского рисунка.
const G=require('../guardians.js'),B=require('../brush.js'),R=require('./rig.js');
const {image,put,at,INK,K,mix,F,wave}=G;
const {ramp,smooth,shape,ball,stroke,curve,stamp,copy,spin,VIEWS}=B;
const {round,abs,min,max}=Math;
const fur=ramp('1c1d2d 383255 61457b 976da7 c59dcd'),shade=ramp('0c0a16 1c1d2d 383255 61457b'),bone=ramp('646a80 989ab0 cec9bd ede6ce'),
  teal=ramp('172838 214251 319c94 7dd5c6'),gold=ramp('41282e 784630 c29555 dfc18a');
const C={k:INK,p:fur[2],P:fur[3],L:fur[4],q:fur[1],Q:fur[0],g:gold[2],G:gold[3],h:gold[1],H:gold[0],t:teal[3],T:teal[2],s:teal[1],S:teal[0],w:bone[3],b:bone[2],a:bone[1],A:bone[0]};
const parts=G.carve('grave_moth',G.rigs.grave_moth),src=B.authored('grave_moth');
const eq=(c,d)=>c[0]===d[0]&&c[1]===d[1]&&c[2]===d[2];
const wing=parts.wingL.img,rear=image(F,F); // с изнанки не видно когтей и браслета
copy(rear,wing,0,0,F,F,0,0,{dye:(c,x,y)=>y>64&&[...bone,...gold].some(q=>eq(c,q))?(x+y)%5?fur[0]:fur[1]:c});
const part=fn=>{const img=image(F,F);fn(img);return {img}};
const mirrored=(img,c,dye)=>part(m=>copy(m,img,0,0,F,F,0,0,{flip:c,dye}));
const dusk=B.darker(fur,bone,teal,gold);

const views={
  down:{...VIEWS.down,x:57,far:1,pivot:[57,64]},downright:{...VIEWS.downright,x:57,far:.78,pivot:[57,64]},
  upright:{...VIEWS.upright,x:57,far:.78,pivot:[57,64]},up:{...VIEWS.up,x:57,far:1,pivot:[57,64]}
};
function build(view){
  const V=views[view],x=V.x,s=view==='downright'?1:view==='upright'?-1:0;
  const feeler=(m,q,k=1)=>{ // усик со светящимся концом
    const a=[[x+q*6,40],[x+q*7,34],[x+q*(9+k*2),28],[x+q*(14+k*2),24]];
    stroke(m,curve(a),INK,3.4);stroke(m,curve(a),q<0?C.P:C.p);
    const [u,v]=a[3];shape(m,[[u-1.5,v-1.5],[u+1.5,v-1.5],[u+1.5,v+1.5],[u-1.5,v+1.5]],[C.t],{flat:true});put(m,u-q,v-1,C.w);
  };
  const tuft=(m,p,lift)=>shape(m,p,fur,{r:5,lift});
  const head=part(m=>{
    feeler(m,-1);feeler(m,1,s?.6:1);
    const f=x+s*3;
    // Мех вокруг маски
    tuft(m,smooth([[x-7,35],[x-19,35],[x-16,42],[x-18,50],[x-9,56],[x-3,48]]),-.05);
    tuft(m,smooth([[x+7,35],[x+18,35],[x+15,42],[x+17,50],[x+9,56],[x+3,48]]),-.2);
    tuft(m,smooth([[x-10,40],[x-6,31],[x-1,35],[x+2,30],[x+6,35],[x+11,33],[x+11,42],[x,46]]),-.05);
    if(V.back){
      shape(m,smooth([[x,33],[x+11,37],[x+14,46],[x+9,56],[x,59],[x-9,56],[x-14,46],[x-11,37]]),fur,{r:12,lift:-.14});
      stroke(m,curve([[x-10,41],[x-5,37],[x,36]]),C.L);
      for(const [u,v] of [[-9,44],[-6,49],[-3,43],[0,48],[-3,53],[3,53],[4,43],[7,48],[9,44],[0,38]]){stroke(m,curve([[x+u-2+s*2,v],[x+u+s*2,v+3],[x+u+2+s*2,v]]),v>47||u>3?C.q:C.p);put(m,x+u-3+s*2,v-1,u>3?C.p:C.P)}
      if(s){ball(m,x+10,47,2.6,3.6,gold,{});put(m,x+10,47,C.t);shape(m,smooth([[x+13,40],[x+16,44],[x+15,51],[x+12,52]]),bone,{r:3,lift:-.2})}
      return;
    }
    // Маска автора, развёрнутая к зрителю
    const o=image(F,F);
    spin(o,src,{x0:53,x1:73,y0:38,y1:58,cx:60,r:14.6,turn0:22,turn1:s?10:0,to:f,dark:dusk,
      keep:(u,v)=>v>=39+max(0,(56-u)*.4)});
    for(let y=0;y<F;y++)for(let u=0;u<F;u++){const p=4*(y*F+u);if(!o.d[p+3])continue;
      const c=[...o.d.subarray(p,p+3)];if(fur.slice(1).some(q=>eq(q,c))&&!(y<46&&abs(u-f)<5))o.d[p+3]=0;if(y>57||abs(u-f)>13.4)o.d[p+3]=0}
    if(!s)B.mirror(o,f-.5,dusk);
    B.clean(o,12);B.outline(o);copy(m,o,0,0,F,F);
    if(s){ball(m,x-13,47,3,4,gold,{});ball(m,x-13,46.5,1.6,2,teal,{edge:null,lift:.3})}
  });
  const torso=part(m=>{
    if(V.back){
      shape(m,smooth([[x-13,57],[x,55],[x+13,57],[x+13,68],[x+17,86],[x+8,91],[x,87],[x-8,92],[x-17,87],[x-13,68]]),fur,{r:12,lift:-.2,tex:(u,v)=>.14*G.wave((u-x-s*5)*.09)*min(1,(v-56)/14)});
      for(const [u,v] of [[-7,72],[0,76],[7,71],[-3,65],[5,63]])stroke(m,curve([[x+u-3,v],[x+u,v+2],[x+u+3,v]]),C.p);
      shape(m,smooth([[x-15,55],[x-7,53],[x,54],[x+7,53],[x+15,55],[x+11,63],[x+5,61],[x,66],[x-5,61],[x-11,64]]),fur,{r:6,lift:-.02});
      return;
    }
    shape(m,smooth([[x-10,57],[x+10,57],[x+9,72],[x+11,85],[x-11,85],[x-9,72]]),shade,{r:7,lift:-.05});
    shape(m,[[x-6+s*2,62],[x+6+s*2,62],[x+5+s*2,76],[x-5+s*2,76]],teal.slice(0,2),{r:4,edge:null});
    for(const q of [-1,1])shape(m,smooth([[x+q*8,60],[x+q*13,64],[x+q*(s&&q>0?10:14),78],[x+q*(s&&q>0?11:18),88],[x+q*8,86],[x+q*8,72]]),fur,{r:4,lift:q<0?-.02:-.18}); // полы накидки
    shape(m,[[x-8,75],[x+8,75],[x+8,79],[x-8,79]],gold.slice(0,2),{r:3});
    shape(m,smooth([[x-6+s,79],[x+6+s,79],[x+4+s,84],[x+s,88],[x-4+s,84]]),teal.slice(0,2),{r:4});stroke(m,curve([[x-3+s,82],[x+s,84],[x+3+s,82]]),C.p);
    stamp(m,['.ggg.','gwtTg','gtTTg','gTTsg','.ggg.'],x-2+s*2,75,C);
    // Когтистые лапки
    for(const q of [-1,1]){const u=x+q*(s&&q>0?12:15);shape(m,smooth([[u-3,66],[u+3,66],[u+3,73],[u-3,73]]),shade,{r:3,lift:.1});stroke(m,[[u-3,67],[u+2,67]],C.g);stamp(m,q<0?['bab','bAa','A.A']:['aAa','aAA','A.A'],u-1,71,C)}
    // Меховой воротник и камень
    shape(m,smooth([[x-16,56],[x-7,54],[x+7,54],[x+16,56],[x+11,64],[x+5,62],[x,67],[x-5,62],[x-11,65]]),fur,{r:6,lift:.04});
    stroke(m,curve([[x-13,57],[x-7,59],[x-2,61]]),C.L);
    stamp(m,['..ggg..','.gwtTg.','gwttTTg','gttTTsg','.gTTsg.','..gsg..','...g...'],x-3+s*2,60,C);
  });
  const leg=q=>part(m=>{
    const X=x+q*5;
    shape(m,smooth([[X-4,82],[X+4,82],[X+5,90],[X+4,97],[X-4,97],[X-5,90]]),shade,{r:5,lift:q<0?.05:-.05});
    if(!V.back)stroke(m,[[X-3,89],[X+2,89]],C.g);stroke(m,curve([[X-3,94],[X,93],[X+2,94]]),C.q);
  });
  const w=V.back?rear:wing,order=V.back?['legL','legR','torso','wingL','wingR','head']:['wingL','wingR','legL','legR','torso','head'];
  return {V,pivot:V.pivot,feet:[x,72],order,parts:{torso:{...torso,joint:[x,72]},legL:{...leg(-1),joint:[x-5,84],on:'torso'},legR:{...leg(1),joint:[x+5,84],on:'torso'},
    head:{...head,joint:[x,56],on:'torso'},wingL:{img:w,joint:[45,54],on:'torso'},wingR:{...mirrored(w,x,dusk),joint:[2*x-45,54],on:'torso'}}};
}
function clips(view){
  const rig=build(view),V=rig.V,x=V.x,far=V.far;
  // Крылья: r вверх, k — насколько сложены. Дальнее крыло уже ближнего.
  const wings=(l,q,k=0)=>({wingL:{r:l,sx:1-k,x:V.back?3:0},wingR:{r:-q,sx:far-k,x:V.back?-3:0}});
  const flap=(i,n)=>{const w=wave(i,n);return wings(20*w,20*w,.22*max(0,-w))};
  const dive=i=>{
    const go=K(i,[0,0],[4,-1],[5,1],[9,1],[11,0]),fwd=max(0,go),back=max(0,-go),up=V.back?-1:1;
    return {root:{x:V.c*(-7*back+4*fwd),y:round(-6*back+V.d*8*fwd),r:V.c*(-15*back+40*fwd)},...wings(34*back*(V.back?.6:1)+up*(36*fwd),34*back*(V.back?.6:1)+up*(36*fwd),.16*fwd),
      torso:{sy:1-.1*fwd*(1-V.c)},legL:{r:(V.c||0)*(-8*back+26*fwd),y:-round(5*fwd*(V.d>0?1:0)),sy:1-.25*fwd*(1-V.c)},legR:{r:V.c*(-8*back+20*fwd),y:-round(5*fwd*(V.d>0?1:0)),sy:1-.25*fwd*(1-V.c)},
      head:{r:V.c*(8*back-24*fwd),y:round((1-V.c)*(-2*back+3*fwd*V.d))},
      after:i>4&&i<10?R.dashes([[190,120,235],[190,120,235],[143,247,240]],V.turn,i,{x,n:13,wide:70,near:V.c?12:20,long:30,y:62}):undefined};
  };
  const drop=i=>{const k=K(i,[0,0],[5,1]);return {root:{r:-20*k*(V.c||.3),y:round(12*k)},...wings(-44*k,-46*k,.3*k),head:{r:14*k*(V.c||.4),y:round(2*k)}}};
  return {
    idle:R.clip(8,130,i=>({torso:{y:round(1.4*wave(i,8))},head:{y:round(.8*wave(i,8,-.15))},...wings(6*wave(i,8,.2),6*wave(i,8,.2)),legL:{y:round(.7*wave(i,8,-.2))},legR:{y:round(.7*wave(i,8,-.25))}}),{loop:true}),
    run:R.clip(8,62,i=>({...flap(i,8),root:{y:round(-3*wave(i,8,.2)),r:7*V.c},legL:{r:V.c*9+4*wave(i,8,.1)},legR:{r:V.c*7-4*wave(i,8,.1)},head:{y:round(wave(i,8,.4))}}),{loop:true}),
    dive:R.clip(12,58,dive,{events:{on:5,off:9}}),
    hurt:R.clip(5,60,i=>({root:R.lean(V,{x:K(i,[0,-3],[1,-6],[4,0]),r:K(i,[0,-10],[1,-14],[4,0])}),...wings(K(i,[0,-22],[4,0]),K(i,[0,-22],[4,0])),head:{r:(V.c||.5)*K(i,[0,-10],[4,0])}})),
    death:R.fading([190,120,235],5,13,drop),spawn:R.rising([190,120,235],11)
  };
}
module.exports={kind:'grave_moth',views,build,sheet:()=>Object.assign({},...Object.keys(views).map(v=>R.render(build(v),clips(v),v)))};
