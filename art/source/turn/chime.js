// Алый звонарь: анфас, вполоборота и со спины. Колокольчик вырезан из авторского рисунка.
const G=require('../guardians.js'),B=require('../brush.js'),R=require('./rig.js');
const {image,put,inside,INK,K,mix,F,GOLD,wave,joint,draw,glow}=G;
const {ramp,smooth,shape,ball,stroke,curve,stamp,limb,copy,VIEWS}=B;
const {sin,cos,round,abs,min,max}=Math;
const red=ramp('411b2b 761f31 a6333e cf5750 d5855a'),wine=ramp('211e2c 411b2b 761f31 a6333e'),gold=ramp('472932 754131 976337 be9052 e3c183 e5d5ae'),
  night=ramp('0e0a14 211e2c 182431'),navy=ramp('0e0a14 182431 382738'),brown=ramp('211e2c 472932 754131 976337');
const C={k:INK,r:red[2],R:red[3],q:red[1],Q:red[0],g:gold[3],G:gold[4],h:gold[2],H:gold[1],w:gold[5],y:[255,184,75],Y:[255,241,164],o:[173,71,45],t:[49,148,136],n:night[2]};
const src=B.authored('scarlet_bell');
const bell=image(F,F);copy(bell,src,73,59,17,25,0,0,{keep:(c,x,y)=>!(x<77&&y<67)&&!(y>66&&y<73&&x<76)});B.clean(bell,20);
const GRIP=[79,66];
const part=fn=>{const img=image(F,F);fn(img);return {img}};

const views={
  down:{...VIEWS.down,x:57,shoulder:[[46,64],[68,64]],hand:[[43,77],[74,70]],pivot:[57,64]},
  downright:{...VIEWS.downright,x:57,shoulder:[[46,64],[68,64]],hand:[[44,77],[76,69]],pivot:[57,64]},
  upright:{...VIEWS.upright,x:57,shoulder:[[46,64],[68,64]],hand:[[43,76],[76,68]],pivot:[57,64]},
  up:{...VIEWS.up,x:57,shoulder:[[46,64],[68,64]],hand:[[43,76],[74,69]],pivot:[57,64]}
};
const EYE=['oo.....','oyy....','.oYyyo.','..yYYyo','..oyYyo','...oyoo'],SPARK=['.g.','gwg','.G.'];
function hood(m,x,extra){
  shape(m,smooth([[x,28],[x+10,30],[x+16.5,39],[x+17,49],[x+11,58],[x,60],[x-11,58],[x-17,49],[x-16.5,39],[x-10,30]]),red,{r:14,lift:-.16,...extra});
}
// Свисающий кончик капюшона с кисточкой
function tip(m,x,y,q){
  shape(m,smooth([[x+q*4,y-1],[x-q*3,y-2],[x-q*10,y+3],[x-q*13,y+11],[x-q*10,y+11],[x-q*7,y+7],[x+q*1,y+7]]),red,{r:4,lift:q>0?-.12:-.25});
  shape(m,[[x-q*14,y+10],[x-q*9.5,y+10],[x-q*9.5,y+14],[x-q*14,y+14]].sort((a,b)=>0),gold.slice(1,5),{r:3});
  shape(m,smooth([[x-q*12,y+14],[x-q*10,y+17],[x-q*10,y+21],[x-q*14,y+22],[x-q*15,y+18]]),red,{r:3,lift:-.2});
}
function build(view){
  const V=views[view],x=V.x,s=view==='downright'?1:view==='upright'?-1:0;
  const head=part(m=>{
    if(V.back){
      const q=x+s*5;
      hood(m,x,{tex:(u,v)=>.1*sin((v-28)*.5-abs(u-q)*.5)});
      // Золотая кайма дугами и шов
      for(const [d,c] of [[0,'h'],[-3,'g']])stroke(m,curve([[x-15,46+d],[x-9,41+d],[q,39+d],[x+9,41+d],[x+15,46+d]]),C[c]);
      stroke(m,curve([[q,30],[q-1,45],[q,58]]),C.q);
      stroke(m,curve([[x-12,36],[x-7,32],[x-2,31]]),C.R);
      if(s){shape(m,smooth([[x+13,40],[x+16,43],[x+16,52],[x+12,53],[x+11,46]]),night,{r:4});stroke(m,curve([[x+12,38],[x+10,46],[x+11,54]]),C.g)}
      tip(m,q-2,34,1);
      shape(m,smooth([[x-14,55],[x,58],[x+14,55],[x+12,62],[x,65],[x-12,62]]),red,{r:5,lift:-.2,tex:(u,v)=>(v+abs(u-q)*.2)%4<1.1?-.18:0});
      return;
    }
    const f=x+s*3;
    tip(m,x-9,31,1);
    hood(m,x,{});
    stroke(m,curve([[x-13,37],[x-7,31.5],[x+1,30]]),C.R);stroke(m,curve([[x-14,40],[x-8,34],[x,31.5]]),red[4]);
    // Прорезь капюшона: золотая кайма, тень и глаза
    shape(m,smooth([[f,35],[f+10,38],[x+14,45],[f+10,53],[f,55],[f-10,53],[x-13+s*2,45],[f-10,38]]),night,{r:8,lift:-.2,edge:C.H});
    stroke(m,curve([[x-14+s*2,44],[f-10,37.5],[f,35]]),C.g);stroke(m,curve([[f,35],[f+10,37.5],[x+14,44]]),C.h);
    stroke(m,curve([[f-7,40],[f,38.5],[f+7,40]]),C.n);
    stamp(m,EYE,f-10,43,C);stamp(m,s?EYE.map(r=>r.slice(1)):EYE,f+(s?4:4),43,C,true);
    shape(m,[[f,28],[f+3.5,33.5],[f,39],[f-3.5,33.5]],gold,{r:3});put(m,f,33,C.Q);put(m,f,34,C.Q);put(m,f-1,31,C.w); // ромб на лбу
    // Шарф закрывает низ лица
    shape(m,smooth([[x-14,51],[f-5,53],[f+5,53],[x+14,51],[x+11,60],[x,65],[x-11,60]]),red,{r:7,lift:-.12,tex:(u,v)=>(v+(u-f)*.18)%5<1.3?-.2:0});
    stroke(m,curve([[x-11,61],[x-4,64.5],[x+2,65]]),C.h);
  });
  const torso=part(m=>{
    if(V.back){
      shape(m,smooth([[x-11,60],[x+11,60],[x+12,72],[x+12,86],[x-12,86],[x-12,72]]),wine,{r:7});return;
    }
    shape(m,smooth([[x-11,60],[x+11,60],[x+11,72],[x+12,86],[x-12,86],[x-11,72]]),wine,{r:7,lift:-.05});
    shape(m,[[x-5+s*2,62],[x+6+s*2,62],[x+4+s*2,74],[x-3+s*2,74]],navy,{r:4,edge:null});
    stroke(m,[[x-6+s*2,63],[x-3+s*2,74]],C.g);stroke(m,[[x+7+s*2,63],[x+4+s*2,74]],C.h);
    shape(m,[[x-11,74],[x+11,74],[x+11,78],[x-11,78]],brown,{r:3});
    shape(m,[[x-6+s*2,78],[x+6+s*2,78],[x+4+s*2,85],[x+s*2,89],[x-4+s*2,85]],navy,{r:5});
    stroke(m,[[x-6+s*2,79],[x-4+s*2,85],[x+s*2,89],[x+4+s*2,85],[x+6+s*2,79]],C.g);stamp(m,SPARK,x-1+s*2,80,C);
    stamp(m,['ggggggg','gHHHHhg','gHQQQhg','gHHHHhg','hhhhhhh'],x-3+s*2,73,C);
    if(s)stamp(m,['ggg','ooo','ooo','ooo','ooo'],x-9,79,C);
    ball(m,x+s,65.5,2.6,3.6,gold,{});put(m,x+s,66,C.Q);
  });
  const cape=part(m=>{ // полы мантии
    if(V.back){
      shape(m,smooth([[x-13,61],[x,59],[x+13,61],[x+17,75],[x+20,89],[x+10,92],[x,89],[x-10,92],[x-20,89],[x-17,75]]),red,{r:13,lift:-.12,tex:(u,v)=>.15*sin((u-x-s*5)*.55)*min(1,(v-60)/12)});
      stroke(m,curve([[x-19,87],[x-10,90],[x,87],[x+10,90],[x+19,87]]),C.g);stroke(m,curve([[x-19,86],[x-10,89],[x,86],[x+10,89],[x+19,86]]),C.h);
      stroke(m,curve([[x+s*5,63],[x+s*6,74],[x+s*5,86]]),C.q);
      return;
    }
    shape(m,smooth([[x-9,66],[x-14,76],[x-26,86],[x-22,91],[x-12,91],[x-6,86]]),red,{r:6,lift:-.16});
    shape(m,smooth([[x+9,66],[x+13,76],[x+(s?18:26),86],[x+(s?16:22),90],[x+12,91],[x+6,86]]),red,{r:6,lift:-.25});
    stroke(m,curve([[x-23,87],[x-17,87.5],[x-11,84]]),C.g);stroke(m,curve([[x+(s?16:23),87],[x+15,87],[x+10,84]]),C.h);
  });
  const leg=q=>part(m=>{
    const X=x+q*6,t=V.back?0:s?2:0;
    shape(m,[[X-5,84],[X+4,84],[X+4,92],[X-5,92]],navy,{r:4});
    shape(m,smooth([[X-6+t,92],[X-4+t,89.5],[X+3+t,89.5],[X+5+t,92],[X+5+t*1.5,96],[X-6+t,96]]),brown,{r:4,lift:q<0?.06:-.04});
    stroke(m,[[X-4+t,90.5],[X+(V.back?3:1)+t,90.5]],V.back?C.H:C.g);if(!V.back)stroke(m,[[X-1+t,94],[X+3+t,94]],C.h);
  });
  const arm=k=>({on:'torso',joint:[x,72],paint:(img,to,pose)=>{
    const h=pose['hand'+k]||handRest(V,k),a=to(V.shoulder[k]),b=to([h.x,h.y]),e=R.elbow(a,b,17,k?-1:1);
    if(k)draw(img,{img:bell},joint(GRIP,{x:b[0]-GRIP[0],y:b[1]-GRIP[1],r:h.r}),0,0);
    limb(img,[a,e,b],5.4,5,k^(V.back?1:0)?wine:red,{lift:k?0:-.06,tint:(q,t)=>t>.66&&t<.8?(q>0?C.G:C.g):null});
    ball(img,b[0],b[1]+(k?0:2),3.2,3,brown,{lift:.05});
  }});
  const lamp={on:'torso',joint:[x-14,76],...part(m=>{ // фонарик на поясе
    if(!V.back)stamp(m,['.g..g.','.g..g.','gggggg','gwttth','gtttth','htttth','.hhhh.','..hh..'],x-16,78,C);
  })};
  const order=V.back?['arm1','arm0','legL','legR','torso','cape','head']:['cape','legL','legR','torso','lamp','arm0','arm1','head'];
  return {V,pivot:V.pivot,feet:[x,97],order,parts:{cape:{...cape,joint:[x,62],on:'torso'},legL:{...leg(-1),joint:[x-6,86]},legR:{...leg(1),joint:[x+6,86]},
    torso:{...torso,joint:[x,86]},lamp,head:{...head,joint:[x,60],on:'torso'},arm0:arm(0),arm1:arm(1)}};
}
const handRest=(V,k)=>({x:V.hand[k][0],y:V.hand[k][1],r:0});

function clips(view){
  const rig=build(view),V=rig.V,x=V.x,flow=k=>V.back||!V.c?{sx:1+k*.3,y:-round(k*2)}:{k:k*.8};
  const reach=(a,far,w)=>{ // рука с колокольчиком: колокольчик смотрит от плеча наружу
    const q=handRest(V,1),t=a*R.RAD,[sx,sy]=V.shoulder[1];
    return {x:mix(q.x,mix(sx,x,.3)+cos(t)*far,w),y:mix(q.y,sy+3+sin(t)*far*.85,w),r:R.swing(0,a-90,w)};
  };
  const front=(p,a,w)=>V.back&&sin(a*R.RAD)>.2&&w>.5?{...p,order:[...rig.order.filter(n=>n!=='arm1'),'arm1']}:p;
  const upper=!V.back?[...rig.order.filter(n=>n!=='arm1'),'arm1']:undefined;
  const tipOf=pose=>{const h=pose.hand1,a=(h.r+90)*R.RAD,m=R.matrices(rig,pose).arm1;return [...G.point(m,h.x-cos(a)*4,h.y-sin(a)*4),...G.point(m,h.x+cos(a)*17,h.y+sin(a)*17)]};
  const mace=i=>{
    const w=K(i,[0,0],[2.6,1],[7.5,1],[9,0]),a=K(i,[0,-103],[3,-103],[5,33],[7,39],[9,39])+V.turn;
    return front({root:R.lean(V,{x:K(i,[0,0],[3,-4],[5,8],[7,7],[9,0]),r:K(i,[0,0],[3,-9],[5,11],[7,9],[9,0])}),legR:R.turnStep(V,{x:K(i,[3,0],[5,5],[9,0])}),head:{r:V.c*K(i,[3,0],[5,-6],[9,0])},
      hand1:reach(a,K(i,[0,15],[3,15],[5,19],[9,15]),w),hand0:{...handRest(V,0),x:V.hand[0][0]-K(i,[0,0],[3,4],[5,-2],[9,0])},cape:flow(K(i,[0,0],[5,.5],[9,0]))},a,w);
  };
  const ringing=i=>{
    const up=K(i,[0,0],[4,1],[11,1],[13,0]),shake=K(i,[4,0],[5,30],[6,-24],[7,30],[8,-24],[9,30],[11,0]),q=handRest(V,1);
    const p={root:{y:round(K(i,[0,0],[3,2],[4,-1],[11,-1],[13,0])),r:V.c*K(i,[0,0],[3,-4],[11,-3],[13,0])},head:{r:V.c*K(i,[0,0],[4,-8],[11,-6],[13,0]),y:round((1-V.c)*K(i,[0,0],[4,-1],[11,-1],[13,0]))},order:upper,
      hand1:{x:mix(q.x,x+19,up)+shake*.08,y:mix(q.y,50,up),r:shake},cape:flow(K(i,[0,0],[4,.35],[8,.2],[13,0])),hand0:{...handRest(V,0),x:V.hand[0][0]-3*up}};
    const n=[5,7,9].findIndex(f=>i===f||i===f+1);
    if(n>=0)p.after=(img,ox,oy,m)=>{
      const [u,v]=G.point(m.arm1,p.hand1.x,p.hand1.y+10),k=i%2?0:1;
      for(const r of [9+k*5,14+k*6])for(let a=-55;a<=55;a+=1.5)for(const q of [0,180])glow(img,u+ox+cos((a+q)*R.RAD)*r,v+oy+sin((a+q)*R.RAD)*r,GOLD[r>14?2:1],k?130:230);
    };
    return p;
  };
  const kneel=i=>{const k=K(i,[0,0],[5,1]);return {torso:{y:round(8*k),r:10*k*(V.c||.2)},legL:{sy:1-.35*k},legR:{sy:1-.35*k},head:{r:16*k*(V.c||.35),y:round(k*2)},hand1:{x:V.hand[1][0]+2*k,y:V.hand[1][1]+8*k,r:30*k},hand0:{x:V.hand[0][0]+2*k,y:V.hand[0][1]+3*k,r:0}}};
  const arms=(a,b,r=0)=>({hand0:{x:V.hand[0][0]+a,y:V.hand[0][1]-abs(a)*.3,r:0},hand1:{x:V.hand[1][0]+b,y:V.hand[1][1]-abs(b)*.3,r}});
  return {
    idle:R.clip(8,130,i=>({...R.breath(i,8,1.4),...arms(0,0,5*wave(i,8)),lamp:{r:6*wave(i,8,.2)},cape:{sx:1+.03*wave(i,8,.2)}}),{loop:true}),
    run:R.clip(8,90,i=>({root:{y:-round(abs(wave(i))*2),r:5*V.c},legL:R.stride(V,i,4,3),legR:R.stride(V,i,4,3,4),...arms(2.5*wave(i),2*wave(i),10*wave(i)),lamp:{r:14*wave(i,8,.1)},cape:flow(.35+.2*wave(i)),head:{y:round(abs(wave(i,8,.1)))}}),{loop:true}),
    ring:R.clip(14,62,ringing,{events:{ring:[5,7,9]}}),
    mace:R.clip(10,58,i=>{
      const p=mace(i);
      if(i>3&&i<7){const t=R.trail(Array.from({length:9},(_,j)=>tipOf(mace(3+(min(i,5)-3)*j/8))),i>5?GOLD.slice(1):GOLD);if(V.back&&!p.order)p.before={[rig.order[0]]:t};else p.after=t}
      return p;
    },{events:{hit:5}}),
    hurt:R.clip(5,60,i=>({root:R.lean(V,{x:K(i,[0,-3],[1,-5],[4,0]),r:K(i,[0,-7],[1,-11],[4,0])}),head:{r:(V.c||.5)*K(i,[0,-10],[4,0])},...arms(K(i,[0,-4],[4,0]),K(i,[0,4],[4,0]),K(i,[0,-30],[4,0]))})),
    death:R.fading([255,176,70],6,14,kneel),spawn:R.rising([255,176,70],11)
  };
}
module.exports={kind:'scarlet_bell',views,build,sheet:()=>Object.assign({},...Object.keys(views).map(v=>R.render(build(v),clips(v),v)))};
