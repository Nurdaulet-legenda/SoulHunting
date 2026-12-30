// Ратмир: анфас, вполоборота и со спины. Меч и перчатка вырезаны из авторского рисунка, остальное нарисовано его цветами.
const G=require('../guardians.js'),B=require('../brush.js'),R=require('./rig.js');
const {image,put,inside,INK,K,clamp,mix,F,glow,hash,STEEL,line,wave,point,joint,draw,sparks}=G;
const {ramp,smooth,oval,shape,ball,stroke,curve,stamp,limb,copy,spin,mirror,darker,VIEWS}=B;
const {sin,cos,PI,round,abs,min,max}=Math;
const steel=ramp('1e1e2e 363b51 606880 939eae bfcbce e0eceb'),dim=ramp('0b0b14 1e1e2e 363b51 606880 939eae'),
  gold=ramp('41252b 71452e 926039 bc8a46 e5c081 fff5cf'),red=ramp('371626 681d2a a82932 ca5544'),leather=ramp('1e1e2e 41252b 71452e 926039');
const C={k:INK,'0':steel[0],'1':steel[1],'2':steel[2],'3':steel[3],'4':steel[4],'5':steel[5],a:gold[0],b:gold[1],c:gold[2],d:gold[3],e:gold[4],f:gold[5],
  p:red[0],q:red[1],r:red[2],s:red[3],t:[38,96,100],T:[112,199,182],n:[23,40,57],w:[233,242,238],o:[205,137,91]};
const night=darker(steel,gold,red);

const src=B.authored('crown_knight');
// Меч: клинок и гарда автора, рукоять под перчатками дорисована
const sword=image(F,F);
{
  const blade=[[76,51],[97,14],[118,3],[126,3],[126,28],[102,60],[102,76],[85,76],[85,69],[78,64],[72,61],[71,55]];
  stroke(sword,[[82,63],[70,86]],INK,6);stroke(sword,[[82,63],[70,86]],C.b,3.4);
  for(let j=0;j<6;j++)stroke(sword,[[79-j*2,67+j*3],[81-j*2,69+j*3]],C.d);
  copy(sword,src,60,0,68,F,0,0,{keep:(c,x,y)=>inside(blade,x+.5,y+.5)});
  copy(sword,src,66,82,13,10);
}
const HOLD=[76,74],REST=-58.3; // точка хвата и угол клинка на рисунке
const glove=image(F,F);copy(glove,src,66,71,14,13,-73+64,-77+64);

// ---------- Части ----------
function crown(m,V,to,back){ // венец автора, повёрнутый вокруг головы. Сзади камня нет
  const o=image(F,F),wide=.93;
  spin(o,src,{x0:40,x1:73,y0:22,y1:42,cx:56.5,r:16.6,turn0:16,turn1:V,to,dark:night,keep:(u,y)=>y>22||u>50});
  for(let y=0;y<F;y++)for(let x=0;x<F;x++)if(abs(x-to)>16.6*wide||back&&V&&x>to+12)o.d[4*(y*F+x)+3]=0;
  if(back)for(let y=0;y<F;y++)for(let x=0;x<F;x++){const p=4*(y*F+x),i=red.findIndex(c=>c[0]===o.d[p]&&c[1]===o.d[p+1]);if(o.d[p+3]&&i>=0)put(o,x,y,gold[min(4,i+1)])}
  B.outline(o);copy(m,o,0,0,F,F);
}
function helmet(m,view,x){
  const back=view==='up'||view==='upright';
  shape(m,smooth([[x-16,41],[x,38],[x+16,41],[x+17,49],[x+14,57],[x+7,61],[x-7,61],[x-14,57],[x-17,49]]),steel,{r:12,lift:back?-.12:-.1,
    tex:(u,v)=>back?((v-50)%9<1?-.12:0):0});
  if(back){
    stroke(m,[[x-15,44],[x,46],[x+15,44]],C['3']);stroke(m,[[x-15,45],[x,47],[x+15,45]],C.k);
    for(let u=-12;u<=12;u+=4)put(m,x+u,52+(abs(u)<5?1:0),C['4']);
    const q=view==='upright'?x-6:x;stroke(m,curve([[q,47],[q-(x-q)*.2,54],[q+(x-q)*.3,60]]),C['1']);stroke(m,curve([[q-1,47],[q-1-(x-q)*.2,54],[q-1+(x-q)*.3,60]]),C['3']);
  }
}
const ear=(m,x,w)=>{ball(m,x,50,w,5.2,gold,{r:4});if(w>2)ball(m,x+.5,50.5,w*.45,2.4,leather,{edge:null})};
const FACE=[ // забрало анфас: брови шлема, прорезь с глазами, решётка
  '4555444433333333344433',
  '3444333322222222233332',
  'k00kkkk000000000kkkk0k',
  'kaaakkkkk0kkk0kkkkkaak',
  'kbowwkkkkkkkkkkkkwwoak',
  'kkowwTkkk111kkkkTwwokk',
  '.kkwwtkkk232kkkktwwkk.',
  '.k0kkkk0k232k0kkkk0k..',
  '.k1k5k5k5k4k4k3k3k1k..',
  '.k242525252424131312k.',
  '.k242525252424131312k.',
  '..k4252524241413131k..',
  '...k42525242414131k...',
  '.....kk242413131kk....',
  '.......kkkkkkkkk......'];
const FACE34=[
  '45554444333333333443',
  '34443333222222222332',
  'k00kkkkkk0000000kkkk',
  'kkaaakkkkkkkkkkkkaak',
  'k0abowwkkkkkkkkkwwok',
  'k0kkowwTkkkkkkkTwwkk',
  'k11kkwwtkk23kkktwwk.',
  '.k1kkkkk0k23k0kkkkk.',
  '.k24k5k5k5k4k4k3k2k.',
  '.k242525252424241312',
  '.k242525252424241312',
  '..k3425252424131312k',
  '...k25252424131312k.',
  '.....kk242413131kk..',
  '........kkkkkkkk....'];
function part(fn){const img=image(F,F);fn(img);return {img}}

const views={
  down:{...VIEWS.down,crown:0,x:57,hold:[78,75],rest:-79,shoulder:[[43,68],[71,68]],pivot:[57,64]},
  downright:{...VIEWS.downright,crown:9,x:58,hold:[80,74],rest:-68,shoulder:[[42,69],[70,68]],pivot:[60,64]},
  upright:{...VIEWS.upright,crown:-14,x:58,hold:[78,70],rest:-66,shoulder:[[72,68],[44,68]],pivot:[60,64]},
  up:{...VIEWS.up,crown:0,x:57,hold:[37,73],rest:-101,shoulder:[[71,68],[43,68]],pivot:[57,64]}
};
function build(view){
  const V=views[view],x=V.x,s=view==='downright'?1:view==='upright'?-1:0;
  const head=part(m=>{
    helmet(m,view,x);
    if(!V.back){
      ear(m,x-15+s,s?4:2.6);if(!s)ear(m,x+15,2);
      stamp(m,s?FACE34:FACE,x-(s?6:11),43,C);
    }else{
      ear(m,x+(s?12:-16),s?4:2);if(!s)ear(m,x+16,2);
    }
    crown(m,V.crown,x,V.back);
  });
  const torso=part(m=>{
    if(V.back){
      shape(m,smooth([[x-13,62],[x,60],[x+13,62],[x+13,74],[x+11,83],[x-11,83],[x-13,74]]),steel,{r:9,lift:-.25});
      return;
    }
    // нагрудник, пояс, набедренник
    shape(m,smooth([[x-14,62],[x,60],[x+14,62],[x+13,72],[x+10,80],[x-10,80],[x-13,72]]),steel,{r:9,lift:-.18,tex:(u,v)=>v>70&&(v-70)%4===0?-.2:0});
    stroke(m,[[x+s*3,66],[x+s*4,78]],C['0']);stroke(m,[[x-1+s*3,66],[x-1+s*4,78]],C['3']);
    shape(m,[[x-11,78],[x+11,78],[x+11,82],[x-11,82]],leather,{r:3});
    shape(m,[[x-7+s*2,82],[x+7+s*2,82],[x+5+s*2,87],[x+s*2,91],[x-5+s*2,87]],[C.n,C.t],{r:5});
    stroke(m,[[x-7+s*2,83],[x-5+s*2,87],[x+s*2,91],[x+5+s*2,87],[x+7+s*2,83]],C.d);
    ball(m,x+s*3,80,2.6,2.6,gold,{});put(m,x+s*3,80,C.r);
    // шарф
    shape(m,smooth([[x-15,58],[x-6,61],[x+6,61],[x+15,58],[x+13,64],[x+4,69],[x,71],[x-4,69],[x-13,64]]),red,{r:6,lift:.02,tex:(u,v)=>(u+v*2)%9<2?-.2:0});
  });
  const pads=part(m=>{ // наплечники
    for(const q of [-1,1]){
      const far=s&&q===(V.back?-1:1)*1?1:0,px=x+q*(16-(far?2:0)),r=far?5.5:7;
      ball(m,px,65,r,r*.9,steel,{r:6,lift:q<0?.05:-.12});
      stroke(m,[[px-r+2,68],[px,70],[px+r-2,68]],q<0?C.d:C.c);stroke(m,curve([[px-r+1,65],[px,66.5],[px+r-1,65]]),q<0?C['2']:C['1']);put(m,px-2,62,C['5']);
    }
  });
  const leg=q=>part(m=>{
    const X=x+q*9,toe=V.back?0:s?2:0;
    shape(m,[[X-5,80],[X+5,80],[X+5,91],[X-5,91]],steel,{r:5,lift:q<0?-.12:-.24});
    if(!V.back){ball(m,X+s,87,3.6,2.6,steel,{lift:.1});put(m,X+s,90,C.d);put(m,X+1+s,90,C.d)}
    shape(m,smooth([[X-6+toe,92],[X-4+toe,90],[X+4+toe,90],[X+6+toe,92],[X+6+toe*1.5,96],[X-6+toe,96]]),steel,{r:4,lift:q<0?-.2:-.3});
    stroke(m,[[X-3+toe,93],[X+2+toe,93]],q<0?C['4']:C['3']);
  });
  const cape=part(m=>{
    if(V.back){
      const l=x-17-s*2,q=x+17;
      shape(m,smooth([[x-13,61],[x,59],[x+13,61],[q,74],[q+2,90],[x+8,93],[x,91],[x-8,94],[l-2,90],[l,74]]),red,{r:14,lift:-.02,
        tex:(u,v)=>.16*sin((u-x)*.62+(v-60)*.02*(u<x?-1:1))*min(1,(v-60)/14)});
      for(let u=l;u<=q;u++){const v=[...Array(12)].map((_,j)=>95-j).find(v=>m.d[4*(v*F+round(u))]>30);if(v){put(m,u,v-2,C.d);put(m,u,v-3,C.b)}}
      shape(m,smooth([[x-14,58],[x,57],[x+14,58],[x+13,64],[x,67],[x-13,64]]),red,{r:6,tex:(u,v)=>(u-v)%8===0?-.2:0});
      return;
    }
    shape(m,smooth([[x-14,63],[x+14-s*4,63],[x+20-s*8,78],[x+23-s*9,90],[x+12,92],[x-12,92],[x-24-s*3,90],[x-20-s*2,78]]),red,{r:9,lift:-.1,tex:u=>.14*sin(u*.7)});
    for(const q of s?[-1]:[-1,1])stroke(m,[[x+q*13,90],[x+q*(22+s),88]],C.c);
  });
  const tails=part(m=>{ // концы шарфа за плечом
    if(view==='up'||view==='upright'){
      const X=x+(s?-5:0);for(const [q,e] of [[-3,-10],[3,9]])shape(m,smooth([[X+q-3,64],[X+q+3,64],[X+q+e*.5+3,74],[X+q+e*.5,82],[X+q+e*.5-3,74]]),red,{r:3,lift:.05});
      return;
    }
    shape(m,smooth([[x-14,60],[x-20,54],[x-27,51],[x-23,57],[x-28,61],[x-19,62],[x-14,64]]),red,{r:3,lift:-.1});
  });
  // Руки: дальняя за корпусом, ближняя поверх
  const arm=k=>({on:'torso',joint:[x,72],paint:(img,to,pose)=>{
    const main=k===0,h=grip(pose,V,main?0:-10),[a,b]=[to(V.shoulder[k]),to(h)];
    const e=R.elbow(a,b,30,(k===0?-1:1)*(V.back?-1:1)*(view==='upright'&&k?-1:1));
    limb(img,[a,e,b],4.6,4,k===0?steel:dim,{lift:-.06,tint:(q,t)=>t>.72&&t<.8?C.d:t>.4&&t<.46?C.k:null});
    draw(img,{img:glove},joint([64,64],{x:b[0]-64,y:b[1]-64}),0,0);
  }});
  const blade={on:'torso',joint:[x,72],img:sword,paint:(img,to,pose,m,ox,oy)=>{
    const g=pose.grip||rest(V);
    draw(img,blade,G.times(m.blade,g.flat?G.times([1,0,0,g.flat,0,g.y*(1-g.flat)],joint(HOLD,{x:g.x-HOLD[0],y:g.y-HOLD[1],r:g.r-REST})):joint(HOLD,{x:g.x-HOLD[0],y:g.y-HOLD[1],r:g.r-REST})),ox,oy);
  }};
  const order=V.back?['blade','armB','legL','legR','torso','pads','armA','cape','tails','head']
    :['cape','tails','legL','legR','torso','armB','blade','armA','pads','head'];
  if(view==='up'){order.splice(order.indexOf('armA'),1);order.splice(1,0,'armA')}
  const rig={V,pivot:V.pivot,feet:[x,97],order,parts:{
    cape:{...cape,joint:[x,62],on:'torso'},tails:{...tails,joint:[x-(V.back?0:14),62],on:'torso'},pads:{...pads,joint:[x,66],on:'torso'},
    legL:{...leg(-1),joint:[x-9,82]},legR:{...leg(1),joint:[x+9,82]},torso:{...torso,joint:[x,84]},head:{...head,joint:[x,60],on:'torso'},
    armA:arm(0),armB:arm(1),blade}};
  return rig;
}
const rest=V=>({x:V.hold[0],y:V.hold[1],r:V.rest});
const grip=(pose,V,along)=>{const g=pose.grip||rest(V),a=g.r*R.RAD;return [g.x+cos(a)*along,g.y+sin(a)*along*(g.flat||1)]};


// ---------- Движения ----------
const RIGS={},rigOf=v=>RIGS[v]||=build(v);
const inner=[83,62],outer=[121,5];
const fire=[[255,96,64],[255,190,90],[216,40,52]];
function clips(view){
  const rig=rigOf(view),V=rig.V,x=V.x,R0=V.rest;
  // Меч под углом a (на экране) на расстоянии reach от груди, k — доля позы против стойки
  const hold=(a,reach,k=1)=>{
    const t=a*R.RAD,q=rest(V),ang=R.swing(q.r,a,k);
    return {x:mix(q.x,x+cos(t)*reach,k),y:mix(q.y,72+sin(t)*reach*.8,k),r:ang};
  };
  // Порядок слоёв: меч, поднятый от зрителя, уходит за спину
  const layers=(a,k=1)=>{
    if(!V.back)return undefined;
    const front=sin(a*R.RAD)>-.25&&k>.4,o=rig.order.filter(n=>!['blade','armA','armB'].includes(n));
    return front?[...o,'armB','blade','armA']:undefined;
  };
  const ends=pose=>{
    const m=G.times(R.matrices(rig,pose).blade,joint(HOLD,{x:pose.grip.x-HOLD[0],y:pose.grip.y-HOLD[1],r:pose.grip.r-REST}));
    return [...point(m,...inner),...point(m,...outer)];
  };
  const cut=(pose,from,to)=>i=>{
    const p=pose(i);
    if(i>from&&i<=to+1){
      const a=max(from,i-1.7),b=min(i,to),path=Array.from({length:9},(_,j)=>ends(pose(a+(b-a)*j/8))),t=R.trail(path,i>to?STEEL.slice(1):STEEL);
      if(p.order||!V.back)p.before={...p.before,blade:t};else p.before={[rig.order[0]]:t};
    }
    return p;
  };
  const steps=(i,k=1)=>({legL:R.stride(V,i,4*k,3),legR:R.stride(V,i,4*k,3,4)});
  const flow=k=>V.back||view==='down'?{sx:1+k*.25,y:-round(k*3),k:V.c*k*.4}:{k:k*.7};
  const down=i=>{
    const a=K(i,[0,-123],[3,-123],[4,-119],[6,-9],[8,-4],[10,-4])+V.turn,k=K(i,[0,0],[2.6,1],[8,1],[10,0]);
    return {root:R.lean(V,{x:K(i,[0,0],[3,-4],[6,7],[8,6],[10,0]),r:K(i,[0,0],[3,-7],[6,9],[8,8],[10,0])}),
      head:{r:V.c*K(i,[0,0],[3,6],[6,-5],[10,0]),y:round((1-V.c)*K(i,[0,0],[3,-1],[6,2],[10,0]))},
      legR:R.turnStep(V,{x:K(i,[3,0],[6,5],[8,5],[10,0])}),legL:R.turnStep(V,{x:K(i,[3,0],[6,-3],[8,-3],[10,0])}),
      cape:flow(K(i,[0,0],[3,-.3],[6,.6],[10,0])),grip:hold(a,K(i,[0,14],[4,14],[6,20],[10,18]),k),order:layers(a,k)};
  };
  const up=i=>{
    const a=K(i,[0,30],[2,30],[3,26],[5,-112],[7,-118],[9,-118])+V.turn,k=K(i,[0,.5],[1.5,1],[7,1],[9,0]);
    return {root:R.lean(V,{x:K(i,[0,0],[2,2],[5,6],[7,5],[9,0]),r:K(i,[0,0],[2,9],[5,-5],[7,-5],[9,0])}),
      legR:R.turnStep(V,{x:K(i,[0,2],[5,5],[7,4],[9,0])}),cape:flow(K(i,[0,0],[2,.4],[5,-.3],[9,0])),
      grip:hold(a,K(i,[0,16],[3,18],[5,17],[9,14]),k),order:layers(a,k)};
  };
  const breach=i=>{
    const go=i>2&&i<8,k=K(i,[0,0],[2,1],[7,1],[9,0]);
    return {root:R.lean(V,{r:K(i,[0,0],[2,-8],[3,10],[7,11],[9,0]),x:K(i,[0,0],[2,-6],[3,4],[7,6],[9,0])}),...(go?steps(i*2,1.4):{}),
      cape:flow(K(i,[0,0],[2,-.2],[3,1],[7,.9],[9,0])),grip:hold(V.turn,K(i,[0,10],[2,4],[3,24],[7,25],[9,14]),k),order:layers(V.turn,k),
      after:go?R.dashes(STEEL,V.turn,i,{x,wide:52,near:V.c?18:26}):undefined};
  };
  // Жернов: герой действительно оборачивается, тело берётся из ракурса, куда сейчас смотрит меч
  const whirl=i=>{
    const spin=i>0&&i<15,phi=V.turn+(i-1)/6.5*360,near=((phi%360)+360)%360;
    if(!spin)return {pose:{grip:hold(V.turn+(i?20:-40),14,.6),root:R.lean(V,{r:i?3:-4})}};
    const flip=near>112.5&&near<247.5,a=flip?540-near:near,t=((a%360)+360)%360,see=t>=67.5&&t<=112.5?'down':t<67.5?'downright':t>=292.5?'upright':'up';
    const g=rigOf(see),q=g.V,far=sin(near*R.RAD)<0,ang=t*R.RAD;
    const pose={...steps(i,1.1),root:{y:-(i%2)},cape:{sx:q.back?1.15:1.1},grip:{x:q.x+cos(ang)*15,y:73+sin(ang)*7,r:t,flat:.5},
      order:far?['blade','armB','armA',...g.order.filter(n=>!['blade','armA','armB'].includes(n))]:[...g.order.filter(n=>!['blade','armA','armB'].includes(n)),'armB','blade','armA']};
    const ring=side=>(img,ox,oy)=>{
      const cells=new Map();
      for(let b=0;b<175;b+=.35){
        const s=1-b/175,u=(near-b)*R.RAD;
        if((sin(u)<0)!==(side<0))continue;
        for(let r=.62+.3*(1-s);r<=1;r+=.006)cells.set(round(ox+cos(u)*87*r)+4096*round(74+oy+sin(u)*87*.5*r),[(1-r)/(.38-.3*(1-s)+.001),s]);
      }
      for(const [c,[v,s]] of cells)glow(img,c%4096,Math.floor(c/4096),STEEL[clamp(Math.floor(v*4),0,3)],s>.8?230:s>.5?160:s>.2?95:45);
    };
    return {pose,rig:g,flip,ring};
  };
  const kneel=i=>{const k=K(i,[0,0],[5,1]);return {root:{x:-2*k*V.c,y:round(3*k)},torso:{y:round(8*k),r:12*k*(V.c||.25)},legL:{sy:1-.35*k,y:round(-2*k),x:-round(3*k)},legR:{sy:1-.35*k,y:round(-2*k),x:round(3*k)},
    head:{r:14*k*(V.c||.3),y:round((1+2*(1-V.c))*k)},grip:hold(V.turn-(V.back?-20:30)*(1-V.c),18,k*.8),order:layers(V.turn,k)}};
  const rage=i=>{
    const k=K(i,[0,0],[3,.4],[5,1],[9,1],[11,0]),up=V.back?-100:-84;
    return {root:{y:round(K(i,[0,0],[3,4],[5,-2],[9,0],[11,0])),sy:K(i,[0,1],[3,.95],[5,1.03],[9,1],[11,1])},cape:flow(K(i,[0,0],[5,.9],[9,.7],[11,0])),
      grip:{...hold(up,0,k),x:mix(V.hold[0],x+(V.back?-18:19),k),y:mix(V.hold[1],62,k)},head:{y:round(K(i,[3,0],[5,-1],[9,-1],[11,0])),r:V.c*K(i,[3,0],[5,-8],[9,-8],[11,0])},
      before:{[rig.order[0]]:(img,ox,oy)=>{
        if(i<4)return;
        const r=(i-4)*11+16,a=round(220*(1-(i-4)/7));
        for(let t=0;t<720;t++)for(const d of [0,1,2])glow(img,x+ox+cos(t*PI/360)*(r-d),97+oy+sin(t*PI/360)*(r-d)*.3,fire[d],a);
      }},after:(img,ox,oy)=>i>3&&sparks(fire,46,40,92)(img,ox+x-57,oy,i)};
  };
  const {clip}=R;
  return {
    idle:clip(16,115,i=>({...R.breath(i,16,1.4),grip:{...rest(V),y:V.hold[1]+round(.6+.6*wave(i,16,-.08))},cape:{sx:1+.03*wave(i,16,.2)}}),{loop:true}),
    run:clip(8,80,i=>({root:{y:-round(abs(wave(i,8))*2),r:4*V.c},...steps(i),head:{y:round(abs(wave(i,8,.12)))},grip:{x:V.hold[0]-(V.c?1:0),y:V.hold[1]+round(abs(wave(i,8,.1))),r:R0+(V.back?-1:1)*(5+3*wave(i,4))},cape:flow(.5+.4*wave(i,8)),tails:{r:6*wave(i,8,.2)}}),{loop:true}),
    slash:clip(11,46,cut(down,4,6),{events:{hit:5}}),
    rise:clip(10,46,cut(up,3,5),{events:{hit:4}}),
    breach:clip(10,52,breach,{events:{on:3,off:7}}),
    whirl:clip(16,46,whirl,{events:{hit:[4,10]},frame:q=>{
      if(!q.rig)return R.compose(rig,q.pose);
      let body=R.compose(q.rig,q.pose);
      if(q.flip)body=R.flip(body);
      const img=image(...R.SIZE),[ox,oy]=[R.AT[0],R.AT[1]-64];
      q.ring(-1)(img,ox,oy);R.over(img,body);q.ring(1)(img,ox,oy);
      return img;
    }}),
    rage:clip(12,70,rage,{events:{roar:5}}),
    hurt:clip(6,60,i=>({root:R.lean(V,{x:K(i,[0,-2],[1,-5],[5,0]),r:K(i,[0,-5],[1,-10],[5,0])}),head:{r:(V.c||.5)*K(i,[0,-8],[1,-14],[5,0])},grip:{...rest(V),r:R0+K(i,[0,-6],[2,12],[5,0])},cape:flow(K(i,[0,.4],[5,0]))})),
    death:R.fading([255,150,80],6,16,kneel,62),spawn:R.rising([255,190,90],12)
  };
}
module.exports={clips,kind:'crown_knight',views,build,rest,sword,HOLD,REST};
module.exports.sheet=()=>Object.assign({},...Object.keys(views).map(v=>R.render(rigOf(v),clips(v),v)));
