// Кисти для ракурсов: объёмные фигуры с контуром, конечности, штампы и упаковка кадров в один лист.
// Свет везде падает слева сверху, как на авторских рисунках.
const {PNG}=require('pngjs');
const fs=require('fs'),path=require('path');
const G=require('./guardians.js');
const {image,at,put,solid,inside,INK,clamp,mix,F}=G;
const {sin,cos,PI,round,abs,min,max,hypot,floor,ceil,sqrt}=Math;
const root=path.resolve(__dirname,'../sprites128');
const hex=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));
const ramp=s=>s.split(' ').map(hex); // от тёмного к светлому

// Плавная замкнутая линия через точки
function smooth(points,steps=6){
  const n=points.length,out=[];
  for(let i=0;i<n;i++){
    const [a,b,c,d]=[-1,0,1,2].map(k=>points[(i+k+n)%n]);
    for(let j=0;j<steps;j++){
      const t=j/steps,q=t*t,w=q*t;
      out.push([0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*q+(3*b[k]-a[k]-3*c[k]+d[k])*w)));
    }
  }
  return out;
}
const oval=(cx,cy,rx,ry=rx,turn=0)=>Array.from({length:40},(_,i)=>{
  const a=i*PI/20,x=cos(a)*rx,y=sin(a)*ry,c=cos(turn*PI/180),s=sin(turn*PI/180);return [cx+x*c-y*s,cy+x*s+y*c];
});
// Заливка с объёмом. Высота растёт от края к середине на расстоянии round, свет считается по наклону.
// lift сдвигает общую яркость, tex(x,y) добавляет складки, edge:false рисует без контура.
function shape(m,poly,colors,{r=7,lift=0,gain=1,tex,edge=INK,clip,flat}={}){
  const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);
  const x0=max(0,floor(min(...xs))-2),x1=min(m.w-1,ceil(max(...xs))+2),y0=max(0,floor(min(...ys))-2),y1=min(m.h-1,ceil(max(...ys))+2);
  const w=x1-x0+1,h=y1-y0+1,on=new Uint8Array(w*h),far=new Float32Array(w*h).fill(99);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(inside(poly,x+x0+.5,y+y0+.5)&&(!clip||clip(x+x0,y+y0)))on[y*w+x]=1;
  const rim=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(on[y*w+x]&&(!on[y*w+x-1]||!on[y*w+x+1]||!on[y*w-w+x]||!on[y*w+w+x]||!x||!y||x===w-1||y===h-1))rim.push([x,y]);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(on[y*w+x])for(const [a,b] of rim){const d=(a-x)**2+(b-y)**2;if(d<far[y*w+x])far[y*w+x]=d}
  let high=Float32Array.from(far,(d,i)=>{if(!on[i])return 0;const k=min(1,(sqrt(d)+.7)/r);return r*sqrt(1-(1-k)**2)});
  for(let n=0;n<2;n++){const o=high.slice();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(on[i])high[i]=(o[i]*2+o[i-1]+o[i+1]+o[i-w]+o[i+w])/6}}
  const H=(x,y)=>x<0||y<0||x>=w||y>=h?0:high[y*w+x];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(!on[y*w+x])continue;
    const nx=(H(x-1,y)-H(x+1,y))/2,ny=(H(x,y-1)-H(x,y+1))/2,q=hypot(nx,ny,1);
    const l=flat?.5:(-nx*.5-ny*.72+.62)/q; // от −.25 в тени до 1 на свету
    const v=.12+l*.72*gain+lift+(tex?tex(x+x0,y+y0):0);
    put(m,x+x0,y+y0,colors[clamp(floor(v*colors.length),0,colors.length-1)]);
  }
  if(edge)for(let y=-1;y<=h;y++)for(let x=-1;x<=w;x++){
    const i=(a,b)=>a>=0&&b>=0&&a<w&&b<h&&on[b*w+a];
    if(!i(x,y)&&(i(x-1,y)||i(x+1,y)||i(x,y-1)||i(x,y+1)))put(m,x+x0,y+y0,edge);
  }
}
const ball=(m,x,y,rx,ry,colors,o)=>shape(m,oval(x,y,rx,ry,o?.turn),colors,{r:min(rx,ry),...o});
// Ломаная линия цвета c толщиной w
function stroke(m,points,c,w=1){
  for(let i=1;i<points.length;i++){
    const [ax,ay]=points[i-1],[bx,by]=points[i],n=max(1,ceil(max(abs(bx-ax),abs(by-ay))*2));
    for(let j=0;j<=n;j++){
      const x=mix(ax,bx,j/n),y=mix(ay,by,j/n);
      if(w<=1)put(m,x,y,c);else for(let v=-ceil(w/2);v<=w/2;v++)for(let u=-ceil(w/2);u<=w/2;u++)if(hypot(u,v)<w/2)put(m,x+u,y+v,c);
    }
  }
}
// Плавная незамкнутая кривая
function curve(points,steps=8){
  const p=[points[0],...points,points.at(-1)],out=[];
  for(let i=1;i<p.length-2;i++)for(let j=0;j<steps;j++){
    const t=j/steps,q=t*t,w=q*t;
    out.push([0,1].map(k=>.5*(2*p[i][k]+(p[i+1][k]-p[i-1][k])*t+(2*p[i-1][k]-5*p[i][k]+4*p[i+1][k]-p[i+2][k])*q+(3*p[i][k]-p[i-1][k]-3*p[i+1][k]+p[i+2][k])*w)));
  }
  return [...out,points.at(-1)];
}
// Рисунок буквами: key — цвета, точка и пробел прозрачны
const stamp=(m,rows,x,y,key,flip)=>rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
  if(ch!=='.'&&ch!==' ')put(m,x+(flip?row.length-1-i:i),y+j,key[ch]||INK);
}));
// Конечность: ломаная с объёмом и контуром. tint(k,x,y): k от −1 в тени до 1 на свету
function limb(m,points,r0,r1,colors,{tint,edge=INK,lift=0}={}){
  const seg=points.slice(1).map((b,i)=>[points[i],b,hypot(b[0]-points[i][0],b[1]-points[i][1])]),total=seg.reduce((n,s)=>n+s[2],0)||1;
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),R=max(r0,r1)+2,cells=[];
  for(let y=floor(min(...ys)-R);y<=max(...ys)+R;y++)for(let x=floor(min(...xs)-R);x<=max(...xs)+R;x++){
    let best=null,run=0;
    for(const [[ax,ay],[bx,by],len] of seg){
      const dx=bx-ax,dy=by-ay,u=clamp(((x-ax)*dx+(y-ay)*dy)/(len*len||1),0,1),px=x-ax-dx*u,py=y-ay-dy*u,d=hypot(px,py),t=(run+u*len)/total,r=mix(r0,r1,t);
      if(!best||d-r<best.d-best.r)best={d,r,px,py,t};run+=len;
    }
    if(best.d<=best.r)cells.push([x,y,best]);else if(edge&&best.d<=best.r+1.05)put(m,x,y,edge);
  }
  for(const [x,y,{r,px,py,t}] of cells){
    const k=clamp(-(px*.55+py*.8)/r,-1,1);
    put(m,x,y,tint?.(k,t,x,y)||colors[clamp(floor((.5+k*.42+lift)*colors.length),0,colors.length-1)]);
  }
}
// Перенос прямоугольника из другого рисунка. keep(цвет,x,y) отбирает пиксели, by(x,y) сдвигает.
function copy(m,src,x0,y0,w,h,dx=0,dy=0,{flip,keep,dye}={}){
  for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){
    const p=at(src,x,y);if(p<0||!src.d[p+3])continue;
    const c=[...src.d.subarray(p,p+3)];if(keep&&!keep(c,x,y))continue;
    put(m,flip?2*flip-x+dx:x+dx,y+dy,dye?dye(c,x,y):c);
  }
}
// Поворот нарисованной головы как цилиндра: turn0 — поворот авторского рисунка, turn1 — нужный (градусы).
// Невидимая сторона берётся зеркально с видимой и на шаг темнее.
function spin(m,src,{x0,x1,y0,y1,cx,r,turn0,turn1,to=cx,keep,dark}){
  const A=PI/180,edge=88*A-turn0*A;
  for(let y=y0;y<=y1;y++)for(let x=ceil(to-r);x<=to+r;x++){
    const s=(x-to)/r;if(abs(s)>1)continue;
    let l=Math.asin(s)-turn1*A,hid=false;
    if(l>edge){l=-l;hid=true}
    const u=round(cx+r*sin(l+turn0*A));
    if(u<x0||u>x1||!solid(src,u,y)||keep&&!keep(u,y))continue;
    const p=at(src,u,y),c=[...src.d.subarray(p,p+3)];
    put(m,x,y,hid&&dark?dark(c):c);
  }
}
// Правая половина — отражение левой вокруг столбца cx (cx может быть дробным)
function mirror(m,cx,dark=c=>c,x1=m.w){
  const o=image(m.w,m.h);o.d.set(m.d);
  for(let y=0;y<m.h;y++)for(let x=ceil(cx+.01);x<x1;x++){
    const p=at(m,x,y),q=at(o,round(2*cx-x),y);
    if(p<0)continue;
    if(q<0||!o.d[q+3]){m.d[p+3]=0;continue}
    put(m,x,y,dark([...o.d.subarray(q,q+3)]));
  }
}
// Чёрный контур вокруг цветных точек, если его нет
function outline(m){
  const o=image(m.w,m.h);o.d.set(m.d);
  const lit=(x,y)=>{const p=at(o,x,y);return p>=0&&o.d[p+3]>0&&o.d[p]+o.d[p+1]+o.d[p+2]>90};
  for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(!solid(o,x,y)&&(lit(x-1,y)||lit(x+1,y)||lit(x,y-1)||lit(x,y+1)))put(m,x,y,INK);
}
// Отдельные крошки мельче size точек остаются от разреза, убираем их
function clean(m,size=9){
  const seen=new Uint8Array(m.w*m.h);
  for(let i=0;i<seen.length;i++){
    if(seen[i]||!m.d[4*i+3])continue;
    const group=[i];seen[i]=1;
    for(const j of group)for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const x=j%m.w+a,y=floor(j/m.w)+b,q=y*m.w+x;if(solid(m,x,y)&&!seen[q]){seen[q]=1;group.push(q)}}
    if(group.length<size)for(const j of group)m.d[4*j+3]=0;
  }
  return m;
}
// На ступень темнее внутри своей палитры
const darker=(...ramps)=>c=>{
  for(const q of ramps){const i=q.findIndex(p=>p[0]===c[0]&&p[1]===c[1]&&p[2]===c[2]);if(i>0)return q[i-1]}
  return c;
};
const authored=(kind,frame=0,columns=8)=>{ // кадр ожидания с авторского листа
  const png=PNG.sync.read(fs.readFileSync(path.join(root,kind,'sheet.png'))),m=image(F,F);
  for(let y=0;y<F;y++)for(let x=0;x<F;x++){const p=4*((floor(frame/columns)*F+y)*png.width+frame%columns*F+x);if(png.data[p+3]>127)put(m,x,y,png.data.subarray(p,p+3))}
  return m;
};

// ---------- Лист: каждый кадр обрезан по рисунку, поэтому лист в несколько раз меньше обычного ----------
// clips: {имя:{frames:[рисунок...],pivot:[x,y],frame_ms,loop,events}}. cells — по шесть чисел на кадр: x,y,ширина,высота,опорная точка.
function pack(kind,clips,file='turn.png'){
  const items=[],animations={};
  for(const [name,{frames,pivot,...info}] of Object.entries(clips)){
    const cells=Array(frames.length*6).fill(0);animations[name]={image:file,...info,frames:frames.length,cells};
    frames.forEach((img,i)=>{
      let l=img.w,t=img.h,r=-1,b=-1;
      for(let y=0;y<img.h;y++)for(let x=0;x<img.w;x++)if(img.d[4*(y*img.w+x)+3]){l=min(l,x);r=max(r,x);t=min(t,y);b=max(b,y)}
      if(r<0){l=t=r=b=0}
      if(r&&(l===0||t===0||r===img.w-1||b===img.h-1))throw Error(kind+' '+name+', кадр '+i+': рисунок у края холста');
      items.push({img,l,t,w:r-l+1,h:b-t+1,cells,i,pivot});
    });
  }
  const width=max(1024,ceil(sqrt(items.reduce((n,q)=>n+(q.w+1)*(q.h+1),0)*1.06)/64)*64);
  let x=0,y=0,line=0;
  for(const q of [...items].sort((a,b)=>b.h-a.h||b.w-a.w)){
    if(x+q.w>width){x=0;y+=line+1;line=0}
    q.x=x;q.y=y;x+=q.w+1;line=max(line,q.h);
  }
  const png=new PNG({width,height:y+line});
  for(const q of items){
    for(let v=0;v<q.h;v++){const p=4*((q.t+v)*q.img.w+q.l);png.data.set(q.img.d.subarray(p,p+4*q.w),4*((q.y+v)*width+q.x))}
    q.cells.splice(q.i*6,6,q.x,q.y,q.w,q.h,q.pivot[0]-q.l,q.pivot[1]-q.t);
  }
  return {png,animations};
}
const VIEWS={ // c — доля движения вбок, d — к зрителю, turn — направление взгляда на экране
  down:{c:0,d:1,turn:90,back:false},downright:{c:.72,d:.7,turn:45,back:false},
  upright:{c:.72,d:-.7,turn:-45,back:true},up:{c:0,d:-1,turn:-90,back:true}
};
module.exports={hex,ramp,smooth,oval,shape,ball,stroke,curve,stamp,limb,copy,spin,mirror,outline,clean,darker,authored,pack,VIEWS,root};
