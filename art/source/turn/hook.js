// Ночной ловец: анфас, вполоборота и со спины. Оба крюка и подвеска вырезаны из авторского рисунка.
const G=require('../guardians.js'),B=require('../brush.js'),R=require('./rig.js');
const {image,put,inside,INK,K,mix,F,TEAL,wave,joint,draw}=G;
const {ramp,smooth,shape,ball,stroke,curve,stamp,limb,copy,VIEWS}=B;
const {sin,cos,round,abs,min,max}=Math;
const blue=ramp('151a2d 23365b 355f89 4f83af 73a4bc 9dc9d7'),cloth=ramp('0d101e 151a2d 23365b 364977 355f89'),dusk=ramp('0d101e 151a2d 25233a 364977'),
  deep=ramp('0d101e 142635 23365b'),brown=ramp('25233a 493032 936238 c69855 ead79d'),teal=ramp('236367 3ba594 68e7d6 fbffff');
const C={k:INK,w:[251,255,255],W:[232,251,255],b:blue[4],B:blue[3],m:blue[2],n:blue[1],d:deep[1],D:deep[0],v:dusk[2],V:dusk[3],
  g:brown[3],G:brown[4],h:brown[2],H:brown[1],t:teal[2],T:teal[1],s:teal[0]};
const src=B.authored('night_hook');

// Крюки автора. Опора — запястье, угол покоя — направление от плеча к середине крюка.
const hookL=image(F,F),hookR=image(F,F);
copy(hookL,src,22,64,26,28,0,0,{keep:(c,x,y)=>!(x>38&&y<77)&&!(x>44&&y<80)});
copy(hookR,src,69,58,20,27,0,0,{keep:(c,x,y)=>!(x<72&&y<72)&&!(x<77&&y<66)});
B.clean(hookL,30);B.clean(hookR,30);
const HOOK=[{img:hookL,at:[41,75],rest:125},{img:hookR,at:[74,73],rest:45}];
const part=fn=>{const img=image(F,F);fn(img);return {img}};

const views={
  down:{...VIEWS.down,x:57,shoulder:[[46,64],[68,64]],hand:[[37,74],[77,74]],turnHook:[0,8],pivot:[57,64]},
  downright:{...VIEWS.downright,x:57,shoulder:[[46,64],[68,64]],hand:[[37,75],[78,73]],turnHook:[0,0],pivot:[57,64]},
  upright:{...VIEWS.upright,x:57,shoulder:[[46,64],[68,64]],hand:[[38,75],[77,72]],turnHook:[0,0],pivot:[57,64]},
  up:{...VIEWS.up,x:57,shoulder:[[46,64],[68,64]],hand:[[37,74],[77,74]],turnHook:[0,8],pivot:[57,64]}
};
const EYE=['ww.....','bwww...','.bwwww.','..bwwww','...bbww'],EYE2=['....ww','..wwwb','.wwwb.','wwwb..','wbb...'];
function build(view){
  const V=views[view],x=V.x,s=view==='downright'?1:view==='upright'?-1:0;
  const head=part(m=>{
    if(V.back){
      const c=x,q=x+s*6; // узел смещён от стороны взгляда
      shape(m,smooth([[c,28],[c+11,30],[c+16.5,40],[c+16.5,51],[c+10,59],[c-10,59],[c-16.5,51],[c-16.5,40],[c-11,30]]),blue,{r:14,lift:-.22,
        tex:(u,v)=>.13*sin((v-28)*.75+abs(u-q)*.34)});
      // Складки ткани сходятся к узлу
      for(const [a,b] of [[-14,40],[-13,46],[-10,52],[14,40],[13,46],[10,52]])stroke(m,curve([[c+a,b],[(c+a+q)/2,b-1],[q+(a>0?2:-2),45]]),C.n);
      stroke(m,curve([[c-13,38],[c-7,34],[c,33]]),C.b);stroke(m,curve([[c-14,43],[c-9,41],[q-3,42]]),C.B);
      if(s){shape(m,smooth([[c+13,38],[c+16,41],[c+16,51],[c+12,51],[c+11,44]]),deep,{r:4,lift:-.4});stroke(m,curve([[c+12,37],[c+10,44],[c+11,52]]),C.B);ball(m,c+8,48,1.8,3.2,brown,{});put(m,c+8,48,C.t)} // край капюшона и серьга
      shape(m,smooth([[q-5,43],[q,41],[q+5,43],[q+4,48],[q-4,48]]),blue,{r:4,lift:-.14});
      shape(m,smooth([[q-3,48],[q+1,48],[q-1,58],[q-7,67],[q-9,62],[q-6,55]]),blue,{r:4,lift:-.05});
      shape(m,smooth([[q+1,48],[q+4,48],[q+7,55],[q+8,63],[q+3,58]]),blue,{r:3,lift:-.2});
      return;
    }
    const f=x+s*3; // середина лица
    shape(m,smooth([[x-13,31],[x-22-s,29],[x-26-s,31],[x-20,36],[x-13,38]]),blue,{r:4,lift:-.2}); // узел капюшона
    shape(m,smooth([[x,28],[x+11,30],[x+16.5,40],[x+16.5,51],[x+10,59],[x,61],[x-10,59],[x-16.5,51],[x-16.5,40],[x-11,30]]),blue,{r:13,lift:-.22});
    stroke(m,curve([[x-14,41],[x-10,35],[f,32],[x+9,33]]),C.b);stroke(m,curve([[x-15,44],[x-11,37],[f,34],[x+12,36]]),C.B);
    stroke(m,curve([[x-15,39],[x-8,32],[f,29.5],[x+8,31]]),C.n);
    // Тень под капюшоном, глаза
    shape(m,smooth([[f,36],[f+11,39],[x+14,45],[f+10,51],[f,52],[f-10,51],[x-13+s*2,45],[f-11,39]]),deep,{r:9,lift:-.4,edge:INK});
    stroke(m,curve([[f-9,39.5],[f,38],[f+9,39.5]]),C.d);
    stamp(m,EYE,f-10,43,C);
    stamp(m,s?EYE2:EYE.map(r=>[...r].reverse().join('')),f+(s?4:3),43,C);
    // Повязка на лице
    shape(m,smooth([[x-14,49],[f-6,51],[f,52],[f+7,51],[x+14,49],[x+10,57],[x,61],[x-10,57]]),blue,{r:6,lift:-.24,tex:(u,v)=>(v+abs(u-f)*.22)%4<1.2?-.2:0});
    stroke(m,curve([[x-13,51],[f-5,53.5],[f+4,53.5]]),C.b);
    // Серьга-кольцо
    const e=x-(s?12:15),w=s?3.4:2.2;
    for(let a=0;a<360;a+=12)put(m,e+cos(a/57.3)*w,47+sin(a/57.3)*4,a>150&&a<290?C.G:C.g);
    put(m,e,47,C.t);put(m,e,48,C.T);if(s)put(m,e+1,47,C.w);
  });
  const torso=part(m=>{
    if(V.back){
      shape(m,smooth([[x-11,60],[x+11,60],[x+12,72],[x+13,85],[x-13,85],[x-12,72]]),cloth,{r:7});
      return;
    }
    shape(m,smooth([[x-11,60],[x+11,60],[x+11,72],[x+13,85],[x-13,85],[x-11,72]]),cloth,{r:7,lift:.05,tex:(u,v)=>v>77&&(u-x+60)%6===0?-.2:0});
    shape(m,[[x-4+s*2,61],[x+6+s*2,61],[x+5+s*2,73],[x-2+s*2,73]],ramp('142635 236367'),{r:4,edge:null}); // вставка
    stroke(m,[[x-9,62],[x+7+s,73]],C.H,2);stroke(m,[[x-9,62],[x+7+s,73]],C.h);             // ремень через грудь
    shape(m,[[x-12,73],[x+12,73],[x+12,78],[x-12,78]],brown.slice(0,3),{r:3});
    stamp(m,['ggggggg','gHHHHhg','gHHHGhg','gHHHHhg','ggggggg'],x-3+s*2,73,C);
    stamp(m,['kgggk','kgggk','kwTsk','kTTsk','kTTsk','.kkk.'],x-9+s,76,C);                 // склянка
    ball(m,x+s,62,3,3.4,teal,{});put(m,x-1+s,61,C.w);                                    // подвеска
  });
  const cape=part(m=>{
    if(V.back){ // короткий рваный плащ
      shape(m,smooth([[x-14,59],[x,57],[x+14,59],[x+16,70],[x+17,80]]).slice(0,-6).concat([[x+15,84],[x+11,80],[x+8,86],[x+3,82],[x-1,88],[x-6,83],[x-10,87],[x-13,81],[x-17,84],[x-16,72]]),blue,{r:12,lift:-.28,
        tex:(u,v)=>.15*sin((u-x-s*5)*.6+(u<x?-.03:.03)*(v-60))});
      stroke(m,curve([[x-13,60],[x-6,59],[x,59]]),C.B);
      return;
    }
    shape(m,smooth([[x-12,58],[x-22,57],[x-28,54],[x-27,62],[x-31,67],[x-22,68],[x-13,68]]),cloth,{r:5,lift:.02});
    stroke(m,curve([[x-26,57],[x-20,59],[x-13,59]]),C.B);
    if(!s){shape(m,smooth([[x+12,58],[x+20,58],[x+24,63],[x+21,68],[x+13,68]]),cloth,{r:5,lift:-.15})}
  });
  const leg=q=>part(m=>{
    const X=x+q*6,t=V.back?0:s?2:0;
    shape(m,[[X-5,84],[X+4,84],[X+4,92],[X-5,92]],deep,{r:4,lift:q<0?.1:0});
    if(!V.back)stroke(m,[[X-4,88],[X+3,88]],q<0?C.g:C.H);else stroke(m,[[X-4,88],[X+3,88]],C.H);
    shape(m,smooth([[X-6+t,92],[X-3+t,89.5],[X+3+t,89.5],[X+5+t,92],[X+5+t*1.6,96],[X-6+t,96]]),dusk,{r:4,lift:q<0?.12:.02});
    if(!V.back)stroke(m,[[X-3+t,91.5],[X+1+t,91.5]],q<0?C.m:C.V);
  });
  // Рукав, запястье и крюк. Угол крюка отсчитан от авторского покоя.
  const arm=k=>({on:'torso',joint:[x,72],paint:(img,to,pose)=>{
    const h=pose['hand'+k]||handRest(V,k),h0=HOOK[k],a=to(V.shoulder[k]),b=to([h.x,h.y]);
    limb(img,[a,R.elbow(a,b,18,k?-1:1),b],4.2,2.5,k^(V.back?1:0)?cloth:blue,{lift:k?-.1:-.04,tint:(q,t)=>t>.86?(t>.93?C.g:C.H):null});
    draw(img,h0,joint(h0.at,{x:b[0]-h0.at[0],y:b[1]-h0.at[1],r:h.r}),0,0);
  }});
  const order=V.back?['arm1','arm0','legL','legR','torso','cape','head']:s?['cape','arm1','legL','legR','torso','head','arm0']:['cape','legL','legR','torso','arm1','arm0','head'];
  return {V,pivot:V.pivot,feet:[x,97],order,parts:{
    cape:{...cape,joint:[x,60],on:'torso'},legL:{...leg(-1),joint:[x-6,85]},legR:{...leg(1),joint:[x+6,85]},torso:{...torso,joint:[x,84]},
    head:{...head,joint:[x,60],on:'torso'},arm0:arm(0),arm1:arm(1)}};
}
const handRest=(V,k)=>({x:V.hand[k][0],y:V.hand[k][1],r:V.turnHook[k]});

function clips(view){
  const rig=build(view),V=rig.V,x=V.x,sides=V.back?[1,0]:[0,1];
  // Крюк k под углом a от плеча на расстоянии reach, доля w против стойки
  const reach=(k,a,far,w)=>{
    const [sx,sy]=V.shoulder[k],q=handRest(V,k),t=a*R.RAD;
    return {x:mix(q.x,mix(sx,x,.35)+cos(t)*far,w),y:mix(q.y,sy+4+sin(t)*far*.85,w),r:q.r+R.swing(0,a-HOOK[k].rest,w)};
  };
  const back=(p,...hands)=>{ // руки за спиной, пока крюк не вынесен к зрителю
    if(!V.back)return p;
    const front=hands.filter(([k,a,w])=>sin(a*R.RAD)>.2&&w>.5).map(([k])=>'arm'+k);
    return front.length?{...p,order:[...rig.order.filter(n=>!front.includes(n)),...front]}:p;
  };
  const tip=(pose,k,far)=>{const h=pose['hand'+k],a=(HOOK[k].rest+h.r)*R.RAD,m=R.matrices(rig,pose)['arm'+k],p=G.point(m,h.x-cos(a)*4,h.y-sin(a)*4),q=G.point(m,h.x+cos(a)*far,h.y+sin(a)*far);return [...p,...q]};
  const flow=k=>V.back||!V.c?{sx:1+k*.3,y:-round(k*3)}:{k:k*.8};
  const strike=i=>{
    const w=K(i,[0,0],[2.6,1],[7.5,1],[9,0]),a=K(i,[0,167],[3,167],[5,3],[7,-1],[9,-1])+V.turn,b=K(i,[0,-59],[3,-59],[5,59],[7,65],[9,65])+V.turn;
    return back({root:R.lean(V,{x:K(i,[0,0],[3,-4],[5,9],[7,8],[9,0]),r:K(i,[0,0],[3,-8],[5,10],[7,8],[9,0])}),
      legR:R.turnStep(V,{x:K(i,[3,0],[5,5],[7,4],[9,0])}),legL:R.turnStep(V,{x:K(i,[3,0],[5,-4],[7,-3],[9,0])}),
      hand0:reach(0,a,K(i,[0,14],[3,14],[5,21],[9,16]),w),hand1:reach(1,b,K(i,[0,16],[3,16],[5,19],[9,16]),w),cape:flow(K(i,[0,0],[5,.6],[9,0])),head:R.lean(V,{x:K(i,[3,0],[5,2],[9,0])})},[0,a,w],[1,b,w]);
  };
  const cast=i=>{
    const w=K(i,[0,0],[3,1],[7.5,1],[9,0]),a=K(i,[0,191],[4,191],[5,14],[7,10],[9,10])+V.turn;
    return back({root:R.lean(V,{x:K(i,[0,0],[4,-5],[5,6],[7,5],[9,0]),r:K(i,[0,0],[4,-10],[5,9],[9,0])}),legR:R.turnStep(V,{x:K(i,[4,0],[5,4],[9,0])}),
      hand0:reach(0,a,K(i,[0,14],[4,15],[5,22],[9,18]),w),hand1:{...handRest(V,1),r:V.turnHook[1]+K(i,[0,0],[4,-30],[9,0])},cape:flow(K(i,[0,0],[5,.5],[9,0]))},[0,a,w]);
  };
  const cut=(pose,a,b,hands)=>i=>{
    const p=pose(i);
    if(i>a&&i<=b+1){
      const path=Array.from({length:9},(_,j)=>pose(a+(min(i,b)-a)*j/8)),draws=hands.map(k=>R.trail(path.map(q=>tip(q,k,15)),i>b?TEAL.slice(1):TEAL));
      const paint=(...q)=>draws.forEach(d=>d(...q));
      if(V.back&&!p.order)p.before={[rig.order[0]]:paint};else p.after=paint;
    }
    return p;
  };
  const drop=i=>{const k=K(i,[0,0],[5,1]);return {root:{r:-14*k*V.c,x:-4*k*V.c,y:round(2*k*(1-V.c))},torso:{y:round(6*k)},legL:{sy:1-.3*k},legR:{sy:1-.3*k},head:{r:-16*k*(V.c||.35),y:round(2*k)},
    hand0:{...handRest(V,0),y:V.hand[0][1]+round(5*k),r:26*k},hand1:{...handRest(V,1),y:V.hand[1][1]+round(5*k),r:V.turnHook[1]-26*k}}};
  const arms=(a,b)=>({hand0:{x:V.hand[0][0]+a*.35,y:V.hand[0][1]-abs(a)*.12,r:a},hand1:{x:V.hand[1][0]+b*.35,y:V.hand[1][1]-abs(b)*.12,r:V.turnHook[1]+b}});
  return {
    idle:R.clip(8,130,i=>({...R.breath(i,8,1.4),...arms(3*wave(i,8),-3*wave(i,8)),cape:{sx:1+.04*wave(i,8,.2)}}),{loop:true}),
    run:R.clip(8,72,i=>({root:{y:-round(abs(wave(i))*3),r:9*V.c},legL:R.stride(V,i,6,4),legR:R.stride(V,i,6,4,4),...arms(14*V.c+12*wave(i),-10*wave(i)),cape:flow(.5+.3*wave(i,8,.2)),head:{y:round(abs(wave(i,8,.1)))}}),{loop:true}),
    strike:R.clip(10,58,cut(strike,3,5,[0,1]),{events:{hit:5}}),
    cast:R.clip(10,66,cut(cast,4,5,[0]),{events:{release:5}}),
    hurt:R.clip(5,60,i=>({root:R.lean(V,{x:K(i,[0,-3],[1,-5],[4,0]),r:K(i,[0,-8],[1,-12],[4,0])}),head:{r:(V.c||.5)*K(i,[0,-10],[4,0])},...arms(K(i,[0,24],[4,0]),K(i,[0,-24],[4,0]))})),
    death:R.fading([95,235,225],5,13,drop),spawn:R.rising([95,235,225],11)
  };
}
module.exports={kind:'night_hook',views,build,sheet:()=>Object.assign({},...Object.keys(views).map(v=>R.render(build(v),clips(v),v)))};
