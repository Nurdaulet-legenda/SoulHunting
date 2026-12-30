// Поза ракурса: части тела, руки между плечом и кистью, общие движения.
const G=require('../guardians.js'),B=require('../brush.js');
const {image,joint,times,point,draw,K,clamp,mix,dissolve,sparks,wave}=G;
const {sin,cos,PI,round,abs,min,max,floor,hypot,atan2}=Math;
const SIZE=[420,420],AT=[210,212]; // рабочий холст с запасом, лист всё равно обрежет пустоту
const RAD=PI/180;

// Матрица каждой части: сустав, своя поза и поза родителя
function matrices(rig,pose){
  const world={},base=joint(rig.feet||[57,97],pose.root);
  const of=name=>world[name]||=(()=>{
    const part=rig.parts[name],own=pose[name]||{};
    return times(part.on?of(part.on):base,joint(part.joint||[57,72],own));
  })();
  for(const name of Object.keys(rig.parts))of(name);
  return world;
}
// Кадр. order и слои до/после частей может задать поза. Часть с paint рисует себя сама по точкам позы.
function compose(rig,pose){
  const img=image(...SIZE),ox=AT[0]-rig.pivot[0],oy=AT[1]-rig.pivot[1],m=matrices(rig,pose);
  for(const name of pose.order||rig.order){
    pose.before?.[name]?.(img,ox,oy,m);
    const part=rig.parts[name];
    if(!pose[name]?.hide){
      if(part.paint)part.paint(img,([x,y])=>{const p=point(m[name],x,y);return [p[0]+ox,p[1]+oy]},pose,m,ox,oy);
      else draw(img,part,m[name],ox,oy);
    }
  }
  pose.after?.(img,ox,oy,m);
  return img;
}
// Локоть: сгиб на side сторон, длины плеча и предплечья равны
function elbow(s,h,length,side){
  const dx=h[0]-s[0],dy=h[1]-s[1],d=hypot(dx,dy)||1,bend=Math.sqrt(max(0,(length/2)**2-(d/2)**2));
  return [(s[0]+h[0])/2-dy/d*bend*side,(s[1]+h[1])/2+dx/d*bend*side];
}
// Поза вида сбоку, переложенная на ракурс: шаг и бросок уходят в глубину, наклон слабеет
const turnStep=(V,{x=0,y=0}={},depth=.5)=>({x:round(x*V.c),y:round(y+x*V.d*depth)});
const lean=(V,{x=0,y=0,r=0,...o}={},depth=.6)=>({...o,x:x*V.c,y:round(y+x*V.d*depth),r:r*V.c});
const stride=(V,i,far,high,shift=0,n=8)=>{const a=(i+shift)*2*PI/n;return turnStep(V,{x:cos(a)*far,y:-max(0,sin(a))*high})};
// Кратчайший путь между углами в градусах
const swing=(a,b,k)=>a+(((b-a)%360+540)%360-180)*k;

const clip=(n,ms,pose,o={})=>({n,ms,pose,...o});
const fading=(tint,fall,n,pose,ms=80)=>clip(n,ms,i=>pose(min(i,fall)),{post:(img,i)=>i<fall?img:dissolve(img,(i-fall+1)/(n-fall),tint)});
const rising=(tint,n,pose=()=>({}),ms=70)=>clip(n,ms,pose,{post:(img,i)=>dissolve(img,1-(i+1)/n,tint,-1)});

// След клинка: полоса между основанием и остриём на пути ends=[[ax,ay,bx,by],...]. Цвета от кромки внутрь.
function trail(ends,colors,wide=.62){
  return (img,ox,oy)=>{
    const cells=new Map(),n=ends.length-1;
    for(let j=0;j<=n*40;j++){
      const s=j/(n*40),a=min(n-1,floor(s*n)),q=s*n-a,[ax,ay,bx,by]=ends[a].map((v,i)=>mix(v,ends[a+1][i],q)),from=.9-wide*s*s;
      for(let v=from;v<=1;v+=.008){
        const x=round(mix(ax,bx,v)+ox),y=round(mix(ay,by,v)+oy);
        cells.set(y*4096+x,[(v-from)/(1-from),s]);
      }
    }
    for(const [q,[v,s]] of cells)G.glow(img,q%4096,floor(q/4096),colors[clamp(floor((1-v)*colors.length),0,colors.length-1)],s>.72?235:s>.4?165:s>.15?95:45);
  };
}
// Черты скорости за бегущим в сторону turn
const dashes=(colors,turn,i,{n=9,wide=60,near=14,long=36,x=57,y=66}={})=>(img,ox,oy)=>{
  const a=turn*RAD,c=cos(a),s=sin(a);
  for(let j=0;j<n;j++){
    const v=((j+.5)/n-.5)*wide+G.hash(i,j)*5,u=-near-G.hash(j,i)*24,l=12+G.hash(j,i,2)*(long-12);
    const px=x+ox+c*u-s*v,py=y+oy+s*u+c*v;
    G.line(img,px-c*l,py-s*l,px,py,colors[j%colors.length],j%2?140:210);
  }
};
// Дыхание стойки: корпус, голова и плащ идут с разным запаздыванием
const breath=(i,n,k=1)=>({torso:{y:round((.5+.5*wave(i,n))*k)},head:{y:round((.5+.5*wave(i,n,-.12))*.6*k)}});

// Зеркало вокруг опорной точки и наложение рисунка на рисунок
function flip(img){
  const o=image(img.w,img.h),s=new Uint32Array(img.d.buffer),t=new Uint32Array(o.d.buffer);
  for(let y=0;y<img.h;y++)for(let x=0;x<img.w;x++){const u=2*AT[0]-1-x;if(u>=0&&u<img.w)t[y*img.w+x]=s[y*img.w+u]}
  return o;
}
function over(img,top){for(let p=0;p<img.d.length;p+=4)if(top.d[p+3]>=250)img.d.set(top.d.subarray(p,p+4),p);else if(top.d[p+3])G.glow(img,p/4%img.w,floor(p/4/img.w),[...top.d.subarray(p,p+3)],top.d[p+3])}
const over2=(img,top)=>{over(img,top);return img};

// Все анимации одного ракурса: имя_ракурс → кадры и сведения для листа
function render(rig,clips,view){
  const out={};
  for(const [name,a] of Object.entries(clips)){
    const frames=Array.from({length:a.n},(_,i)=>{const q=a.pose(i),img=a.frame?a.frame(q):compose(rig,q);return a.post?a.post(img,i):img});
    out[name+'_'+view]={frames,pivot:AT,frame_ms:a.ms,loop:!!a.loop,...(a.events&&{events:a.events})};
  }
  return out;
}
module.exports={SIZE,AT,RAD,matrices,compose,elbow,turnStep,lean,stride,swing,clip,fading,rising,render,trail,dashes,breath,flip,over,over2};
