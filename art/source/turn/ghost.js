// Общее для духов без ног: поворот округлого тела, вспышка боли, лучи.
const G=require('../guardians.js'),R=require('./rig.js');
const {image,at,put,F}=G,{round,sin,cos,asin,min,max,abs,PI}=Math;
// Квадрат 128×128 вокруг опорной точки общего холста и обратно
const crop=(m,keep)=>{const o=image(F,F),[X,Y]=[R.AT[0]-64,R.AT[1]-64];
  for(let y=0;y<F;y++)for(let x=0;x<F;x++){const p=at(m,x+X,y+Y);if(p>=0&&m.d[p+3]&&(!keep||keep(x,y,m.d.subarray(p,p+4))))o.d.set(m.d.subarray(p,p+4),4*(y*F+x))}
  return o};
// Каждая строка между y0 и y1 — срез круглого тела. Поворот на deg сдвигает рисунок вбок, контур остаётся.
function spinRows(m,y0,y1,deg,x0=0,x1=F-1){
  const o=image(m.w,m.h);o.d.set(m.d);
  for(let y=y0;y<=y1;y++){
    let l=x0,r=x1;
    while(l<=r&&!m.d[at(m,l,y)+3])l++;while(r>=l&&!m.d[at(m,r,y)+3])r--;
    if(r-l<5)continue;
    const c=(l+r)/2,q=(r-l)/2-.6;
    for(let x=l+1;x<r;x++){
      const a=max(-78,min(78,asin(max(-1,min(1,(x-c)/q)))*180/PI-deg)),u=round(c+q*sin(a*PI/180)),p=at(m,u,y),t=at(o,x,y);
      if(m.d[p+3])o.d.set(m.d.subarray(p,p+4),t);
    }
  }
  return o;
}
const flash=(m,c=[255,255,235])=>{const o=image(m.w,m.h);for(let p=0;p<m.d.length;p+=4)if(m.d[p+3]>99){o.d.set(c,p);o.d[p+3]=255}return o};
function rays(m,x,y,from,to,c){for(let j=0;j<8;j++){const a=j*PI/4;for(let r=from;r<=to;r+=.5)G.glow(m,x+cos(a)*r,y+sin(a)*r,c,255)}}
// Дуга: след оружия вокруг точки
function arc(m,x,y,r,a0,a1,colors,squash=1){
  colors.forEach(([c,a],k)=>{for(let q=a0;q<=a1;q+=.4)G.glow(m,x+cos(q*PI/180)*(r-k),y+sin(q*PI/180)*(r-k)*squash,c,a)});
}
const smoke=m=>{const o=image(m.w,m.h);for(let p=0;p<m.d.length;p+=4)if(m.d[p+3]&&m.d[p+3]<250)o.d.set(m.d.subarray(p,p+4),p);return o}; // только полупрозрачный туман
module.exports={crop,spinRows,flash,rays,arc,smoke};
