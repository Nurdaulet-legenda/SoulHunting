// Болотный дух: тело спереди и сзади авторское (idle_front, idle_back), меч вырезан из взмаха.
// Путь меча снят с авторских кадров вида вбок и повёрнут к взгляду.
const G=require('../guardians.js'),B=require('../brush.js'),R=require('./rig.js'),S=require('./ghost.js'),{def,frame}=require('./sheet.js')('swamp_spirit');
const {image,put,at,F,K,mix,draw,joint,glow,dissolve}=G,{hex,VIEWS}=B;
const {round,abs,sin,cos,min,max,PI}=Math,[X,Y]=[R.AT[0]-64,R.AT[1]-64];
const TEAL=hex('66ffe3'),SEA=hex('3d6e70'),GREY=hex('606070'),BLACK=[0,0,0],same=(p,c)=>p[0]===c[0]&&p[1]===c[1]&&p[2]===c[2];

// Меч из третьего кадра взмаха: он стоит вертикально. Закрытая телом половина гарды — отражение.
const HILT=[78,62],UP=-92;
function blade(white){
  const src=S.crop(frame('slash',2)),m=image(F,F);
  for(let y=20;y<78;y++)for(let x=70;x<92;x++){
    const u=y>=59&&x<78?156-x:x;if(y<59&&(x<74||x>84))continue;
    const p=at(src,u,y);if(!src.d[p+3])continue;
    const c=[...src.d.subarray(p,p+3)];
    put(m,x,y,white&&y<59&&same(c,TEAL)?[255,255,255]:c);
  }
  return {img:m};
}
const WHITE=blade(true),BRIGHT=blade(false);

const bodies={};
function body(view,i){
  i%=8;
  return bodies[view+i]||=(()=>{
    const V=VIEWS[view],src=S.crop(frame(V.back?'idle_back':'idle_front',i)),m=image(F,F),low=V.back?92:89;
    // Ниже капюшона слева лежит меч, поэтому берём правую половину и отражаем
    for(let y=0;y<=low;y++)for(let x=0;x<F;x++){const p=at(src,y>=74&&x<64?128-x:x,y);if(src.d[p+3])m.d.set(src.d.subarray(p,p+4),4*(y*F+x))}
    if(!V.back)for(const [x,len] of [[58,5],[61,8],[64,6],[67,9],[70,5]])for(let v=0;v<len;v++){ // концы прядей
      const u=x+sin(v*.5+i*PI/4+x)*(.4+v*.16);put(m,u,87+v,BLACK);if(v<len-2)put(m,u+1,87+v,v%3?BLACK:GREY)}
    B.clean(m,12);
    if(!V.c)return m;
    const o=S.spinRows(m,38,V.back?83:78,V.back?-26:24);
    if(V.back)for(let y=50;y<76;y++)for(let x=0;x<4;x++){ // край прорези с прядями виден справа
      let r=F-1;while(r&&!o.d[at(o,r,y)+3])r--;const u=r-1-x;if(x<3-abs(y-62)/9)put(o,u,y,(y+x*2)%5===0?GREY:x>1?hex('272736'):BLACK)}
    return o;
  })();
}
// Стойка меча по кадрам: у автора он покачивается
const rest=(view,i)=>{const k=.5-.5*cos(i*PI/4),back=VIEWS[view].back;return {x:back?47.5:55,y:(back?85.5:89.5)-(back?.5:4)*k,r:(back?57:52)-11*k}};
const MID=[64,70];
// Сдвиг и угол вида вбок → сдвиг и угол на экране. w — доля против стойки
function aim(view,i,[dx,dy,r],w=1){
  const V=VIEWS[view],q=rest(view,i),a=V.turn*PI/180,v=dy-6,x=MID[0]+dx*cos(a)-v*sin(a),y=MID[1]+dx*sin(a)+v*cos(a);
  return {x:mix(q.x,x,w),y:mix(q.y,y,w),r:R.swing(q.r,r+V.turn,w)};
}
function scene(view,i,q,{bright,under,over,after}={}){
  const m=image(...R.SIZE),V=VIEWS[view],far=V.back&&(q.y<76||sin(q.r*PI/180)<-.3&&q.y<92);
  const sword=()=>draw(m,bright?BRIGHT:WHITE,joint(HILT,{x:q.x-HILT[0],y:q.y-HILT[1],r:q.r-UP}),X,Y);
  under?.(m);if(far)sword();
  const b=body(view,i);for(let y=0;y<F;y++)for(let x=0;x<F;x++){const p=4*(y*F+x);if(b.d[p+3])put(m,x+X,y+Y,b.d.subarray(p,p+3))}
  if(!far)sword();over?.(m);
  return after?after(m):m;
}
const SLASH=[[0,0,0],[10.9,12.8,-32],[14.6,-2.7,-93],[18.3,.5,-33],[27,4.5,12],[18.5,10.8,62],[5.6,15.6,83],[-10,22.7,57]],SLASH_W=[0,1,1,1,1,1,.75,.2];
const THRUST=[[0,0,0],[-15.5,17,12],[-19.5,10.5,0],[2.5,7,0],[31.5,5.5,0],[24.5,5,0],[13.5,9.5,12],[-2.5,17.5,30]],THRUST_W=[0,.6,1,1,1,1,.7,.2];
const THROW=[[0,0,0],[-15,22,28],[-18,14,5],[-22,7,-3],[-9,3,-5],[29,-3,-5],[78,-6,-2],[121,-6,6],[136,-6,57],[156,-1,122],[144,10,172],[104,20,178],[48,25,182],[5,28,218],[-8,25,335],[0,0,0]],
  THROW_W=[0,.4,.85,1,1,1,1,1,1,1,1,1,1,.8,.35,0];
const flight=view=>({
  downright:{x:68,y:84,r:45},down:{x:58,y:88,r:88},up:{x:43,y:74,r:-95},upright:{x:80,y:68,r:-42}}[view]);

function clips(view){
  const V=VIEWS[view],a0=V.turn,{animations:A}=def,cx=MID[0]+X,cy=MID[1]+Y-4;
  const base=i=>scene(view,i,rest(view,i));
  const speed=(m,i,n,colors)=>R.dashes(colors,a0,i,{x:64,y:72,n,wide:26,near:10,long:44})(m,X,Y);
  const make={
    idle:base,
    fly:i=>{const q=flight(view),w=2*PI*i/8;return scene(view,i,{...q,y:q.y+1.5*sin(w),r:q.r+3*sin(w+1)})},
    slash:i=>scene(view,i,aim(view,i,SLASH[i],SLASH_W[i]),{bright:true,under:V.back?m=>slashArc(m,i):undefined,over:V.back?undefined:m=>slashArc(m,i)}),
    thrust:i=>scene(view,i,aim(view,i,THRUST[i],THRUST_W[i]),{bright:true,over:m=>{if(i>2&&i<6)speed(m,i,5,[TEAL,SEA])}}),
    sword_return:i=>{
      const q=aim(view,i,THROW[i],THROW_W[i]);
      return scene(view,i,q,{bright:i>0&&i<15,over:m=>{
        if(i<4||i>12)return;
        const p=aim(view,i,[THROW[i-1][0],THROW[i-1][1],0]),b=Math.atan2(p.y-q.y,p.x-q.x),x=q.x+X,y=q.y+Y; // волна за рукоятью
        for(let u=9;u<26;u+=.5)glow(m,x+cos(b)*u-sin(b)*sin(u*.45+i)*2.4,y+sin(b)*u+cos(b)*sin(u*.45+i)*2.4,TEAL,round(230-u*6));
        if(i===8||i===9)S.arc(m,x,y,24,q.r-75,q.r-8,[[TEAL,230],[SEA,150]]);
      }});
    },
    hurt:i=>{const m=base(i);if(i===1){const o=S.flash(m);S.rays(o,cx,cy,8,12,TEAL);return o}if(i===2||i===3)S.rays(m,cx,cy,i===2?13:23,i===2?19:32,TEAL);return m},
    spawn:i=>{const o=i===7?base(7):R.over2(S.smoke(frame('spawn',i)),i?dissolve(base(i),1-i/7,TEAL,-1):image(...R.SIZE));return o},
    death:i=>i?R.over2(S.smoke(frame('death',i)),i<7?dissolve(base(i),i/7,TEAL):image(...R.SIZE)):base(0),
    vanish:i=>fade(base(i),frame('vanish',i),i/6.5),reveal:i=>fade(base(i),frame('reveal',i),(7-i)/6.5),
    stealth_outline:i=>{ // светящийся контур
      const s=base(i),o=image(s.w,s.h),lit=(x,y)=>{const p=at(s,x,y);return p>=0&&s.d[p+3]>0};
      for(let y=1;y<s.h-1;y++)for(let x=1;x<s.w-1;x++)if(!lit(x,y)&&(lit(x-1,y)||lit(x+1,y)||lit(x,y-1)||lit(x,y+1)))glow(o,x,y,TEAL,(x*3+y*5+i*9)%47<4?200:96);
      return o;
    }
  };
  function slashArc(m,i){
    const s={3:[-150,-45],4:[-85,8],5:[-32,62]}[i];
    if(s)S.arc(m,cx,cy+4,51,s[0]+a0,s[1]+a0,[[SEA,170],[SEA,230],[TEAL,255]]);
  }
  // Исчезает сверху вниз: туман автора и рваная светлая кромка
  function fade(m,src,k){
    const o=S.smoke(src),edge=Y+34+k*88;
    for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const p=at(m,x,y),e=edge+4*sin(x*.9)+3*sin(x*.37+2);if(!m.d[p+3]||k>0&&y<e)continue;put(o,x,y,k>0&&y<e+6?TEAL:m.d.subarray(p,p+3))}
    return o;
  }
  const out={};
  for(const [name,fn] of Object.entries(make)){
    const a=A[name];
    out[name+'_'+view]={frames:Array.from({length:a.frames},(_,i)=>fn(i)),pivot:R.AT,frame_ms:a.frame_ms,loop:!!a.loop,...(a.events&&{events:a.events})};
  }
  return out;
}
module.exports={kind:'swamp_spirit',sheet:()=>Object.assign({},...Object.keys(VIEWS).map(clips))};
