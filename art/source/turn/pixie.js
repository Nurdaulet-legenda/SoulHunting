// Pixie: лицо и кристалл с авторских кадров сдвигаются к взгляду, со спины их нет.
// Полёт вверх и вниз собран из парящего рисунка, наискосок повёрнут авторский кадр полёта.
const G=require('../guardians.js'),B=require('../brush.js'),R=require('./rig.js'),{def,frame}=require('./sheet.js')('pixie');
const {image,put,at,solid,F,joint,draw}=G,{hex,stroke,curve,VIEWS}=B;
const {round,abs,sin,cos,min,max,floor,PI}=Math,[AX,AY]=R.AT;
const id=(m,x,y)=>{const p=at(m,x,y);return p<0||m.d[p+3]<250?0:(m.d[p]<<16|m.d[p+1]<<8|m.d[p+2])||1};
const WHITE=0xffffff,PALE=0xe4f8ff,ICE=0xb8e7ff,INK=0x10132c,GEM=0x334072;
const body=new Set([WHITE,PALE,ICE]),face=new Set([INK,0x577aba,0x31c9d5,0x218cba,0x83b9e5]),gemInk=new Set([GEM,0x31c9d5,0xb6ffff,0x65fff5]);
const rgb=c=>[c>>16,c>>8&255,c&255];
// Глаза и кристалл: отдельные фигурки внутри силуэта
function features(m){
  const eyes=[];let gem=null,l=1e3,r=-1,t=1e3,b=-1;
  for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(id(m,x,y)===GEM){l=min(l,x);r=max(r,x);t=min(t,y);b=max(b,y)}
  if(r>0)gem={x:(l+r)/2,y:(t+b)/2,cells:[]};
  if(gem)for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(abs(x-gem.x)+abs(y-gem.y)<=4.6&&gemInk.has(id(m,x,y)))gem.cells.push([x,y,id(m,x,y)]);
  // Группа тёмных точек: сначала с диагоналями, крупную слипшуюся с контуром делим ещё раз без них
  const cross=[[1,0],[-1,0],[0,1],[0,-1]],ring=[...cross,[1,1],[1,-1],[-1,1],[-1,-1]];
  const groups=(near,seeds)=>{
    const seen=new Uint8Array(m.w*m.h),out=[];
    for(const i of seeds){
      if(seen[i])continue;
      const cells=[i];seen[i]=1;let open=false;
      for(const j of cells)for(const [a,c] of near){const u=j%m.w+a,v=floor(j/m.w)+c,n=id(m,u,v),q=v*m.w+u;if(!n){if(!a||!c)open=true}else if(face.has(n)&&!seen[q]){seen[q]=1;cells.push(q)}}
      out.push({cells,open});
    }
    return out;
  };
  const dark=[];for(let i=0;i<m.w*m.h;i++)if(face.has(id(m,i%m.w,floor(i/m.w))))dark.push(i);
  const eye=({cells,open},least)=>{
    const xs=cells.map(i=>i%m.w),ys=cells.map(i=>floor(i/m.w));
    return !open&&cells.length>=least&&max(...xs)-min(...xs)<7&&max(...ys)-min(...ys)<9&&!(gem&&cells.some(i=>abs(i%m.w-gem.x)+abs(floor(i/m.w)-gem.y)<=5));
  };
  for(const g of groups(ring,dark)){
    if(eye(g,1))eyes.push(...g.cells.map(i=>[i%m.w,floor(i/m.w)]));
    else if(g.open)for(const q of groups(cross,g.cells))if(eye(q,6))eyes.push(...q.cells.map(i=>[i%m.w,floor(i/m.w)]));
  }
  for(const e of eyes)e.push(id(m,...e));
  // Блик внутри зрачка белый и сам в фигурку не входит
  for(const [x,y] of [...eyes])for(const u of [x+1])if(id(m,u,y)===WHITE&&eyes.some(e=>e[0]===u+1&&e[1]===y)&&eyes.some(e=>e[0]===u&&e[1]===y-1))eyes.push([u,y,WHITE]);
  return {eyes,gem};
}
// Стереть: точка получает цвет тела рядом
function wipe(m,cells){
  const hole=new Set(cells.map(([x,y])=>y*m.w+x));
  const paint=cells.map(([x,y])=>{
    for(let d=1;d<9;d++)for(const u of [x-d,x+d])if(!hole.has(y*m.w+u)&&(d>4||body.has(id(m,u,y))))return [x,y,id(m,u,y)];
    return [x,y,WHITE];
  });
  for(const [x,y,c] of paint)if(c)put(m,x,y,rgb(c));else m.d[at(m,x,y)+3]=0;
}
const clone=m=>{const o=image(m.w,m.h);o.d.set(m.d);return o};
const stampAt=(m,cells,dx,dy)=>{for(const [x,y,c] of cells)if(id(m,x+dx,y+dy))put(m,x+dx,y+dy,rgb(c))};
// Язычки пламени на затылке
function mane(m,shift){
  let l=1e3,r=-1,t=1e3,b=-1;
  for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(id(m,x,y)===WHITE&&id(m,x-1,y)&&id(m,x+1,y)&&id(m,x,y-1)){l=min(l,x);r=max(r,x);t=min(t,y);b=max(b,y)}
  if(r-l<14)return;
  const cx=(l+r)/2+shift,h=min(1,(r-l)/30),cy=t+(b-t)*.42;
  const line=(pts,c)=>{for(const [x,y] of curve(pts.map(([u,v])=>[cx+u*h,cy+v*h])))if(body.has(id(m,round(x),round(y))))put(m,x,y,rgb(c))};
  for(const [u,v] of [[-7,2],[1,-4],[7,5],[-1,10]]){line([[u-3,v-6],[u-3.4,v],[u,v+5],[u+3,v+1],[u+2,v-4]],ICE);line([[u-2,v-5],[u-2.4,v],[u,v+4]],PALE)}
}
function turned(m,view){
  const {eyes,gem}=features(m),o=clone(m);
  if(!eyes.length&&!gem)return o;
  wipe(o,[...eyes,...(gem?gem.cells:[])]);
  if(VIEWS[view].back){mane(o,view==='upright'?4:0);return o}
  const s=view==='down'?[-4,1,-3]:[-2,1,-1];
  stampAt(o,eyes,s[0],s[1]);if(gem)stampAt(o,gem.cells,s[2],0);
  return o;
}
// Кадр полёта для ракурса. i — номер из восьми
const crop=(m,x,y)=>{const o=image(F,F);for(let v=0;v<F;v++)for(let u=0;u<F;u++){const p=at(m,u+x,v+y);if(p>=0&&m.d[p+3]>=250)o.d.set(m.d.subarray(p,p+4),4*(v*F+u))}return o};
function flight(view,i){
  const m=image(...R.SIZE),V=VIEWS[view],w=2*PI*i/8,X=AX-64,Y=AY-64;
  if(V.c){ // наискосок: авторский полёт, повёрнутый вокруг головы
    const f=frame('fly',i),{eyes,gem}=features(f);
    wipe(f,[...eyes,...(gem?gem.cells:[])]);
    const flat=crop(f,X,Y),c=[70,62],r=V.back?-32:30;
    draw(m,{img:flat},joint(c,{x:-3,y:V.back?-2:2,r}),X,Y);
    if(V.back)mane(m,5);
    else{stampAt(m,eyes,-5,3);if(gem)stampAt(m,gem.cells,-8,3)}
  }else{ // прямо: пламя тянется назад от движения
    const f=B.clean(frame('idle',V.back?i*2:8),60),{eyes,gem}=features(f),mid=Y+(V.back?72:58);
    wipe(f,[...eyes,...(gem?gem.cells:[])]);
    for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
      const d=y-mid,k=V.back?(d>0?1.32:.86):(d<0?1.28:.8),sway=round(V.back?max(0,d)*.16*sin(w-d*.13):min(0,d)*-.13*sin(w+d*.13));
      const v=round(mid+d/k),u=x-sway;
      if(!V.back&&v>(abs(u-AX-1)<15?Y+77-((u-AX-1)/13)**2*6:Y+76))continue; // хвост анфас спрятан за телом
      const p=at(f,u,v);if(p>=0&&f.d[p+3]>=250&&abs(u-AX)<26)m.d.set(f.d.subarray(p,p+4),4*(y*m.w+x));
    }
    B.outline(m);
    for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const p=at(m,x,y);if(m.d[p+3]&&m.d[p]===11&&m.d[p+1]===9)put(m,x,y,rgb(INK))}
    if(V.back)mane(m,0);
    else{stampAt(m,eyes,-4,round(4+sin(w)*.6));if(gem)stampAt(m,gem.cells,-2,-1)}
  }
  // Искры остаются позади
  for(let j=0;j<4;j++){const u=((i+j*2)%8)/8,far=20+u*22,a=(V.turn+180)*R.RAD,q=(j-1.5)*9;const x=AX+cos(a)*far-sin(a)*q,y=AY-4+sin(a)*far+cos(a)*q;
    if(u<.85)for(const [a,b] of [[0,0],[0,-1],[0,1],...(j%2?[[1,0],[-1,0]]:[])])if(!id(m,round(x+a),round(y+b)))put(m,x+a,y+b,rgb(a||b?0x65fff5:WHITE))}
  return m;
}
function sheet(){
  const out={};
  for(const view of Object.keys(VIEWS))for(const [name,a] of Object.entries(def.animations)){
    const fly=name==='fly'||name==='comet';
    out[name+'_'+view]={frames:Array.from({length:a.frames},(_,i)=>fly?flight(view,i):turned(frame(name,i),view)),pivot:R.AT,frame_ms:a.frame_ms,loop:!!a.loop,...(a.events&&{events:a.events})};
  }
  return out;
}
module.exports={kind:'pixie',sheet};
