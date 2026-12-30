// Стражи из Guardians-128.zip: Ночной ловец, Алый звонарь, Могильная моль, Корнеед и герой Ратмир.
// node art/source/guardians.js && node web-prototype/build-sprites.js
// Авторский sheet.png (ожидание) только читаем. Из его первого кадра вырезаны части тела,
// ими нарисованы остальные движения: бег, удары, боль, появление, гибель. Результат — moves.png и extra.json.
// node art/source/guardians.js <папка> складывает туда листы для просмотра и ничего не меняет в игре.
const {PNG}=require('pngjs');
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../sprites128'),out=process.argv[2];
const F=128,{sin,cos,PI,round,abs,min,max,hypot,floor,atan2}=Math;
const clamp=(v,a,b)=>max(a,min(b,v)),mix=(a,b,k)=>a+(b-a)*k;
const INK=[11,9,18,255];

// ---------- Рисунок: RGBA по 4 байта, прозрачность только полная ----------
const image=(w,h)=>({w,h,d:new Uint8Array(w*h*4)});
const at=(m,x,y)=>x<0||y<0||x>=m.w||y>=m.h?-1:4*(y*m.w+x);
const solid=(m,x,y)=>{const p=at(m,x,y);return p>=0&&m.d[p+3]>0};
function put(m,x,y,c){const p=at(m,round(x),round(y));if(p>=0){m.d[p]=c[0];m.d[p+1]=c[1];m.d[p+2]=c[2];m.d[p+3]=255}}
const inside=(poly,x,y)=>{
  let r=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [ax,ay]=poly[i],[bx,by]=poly[j];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)r=!r;
  }
  return r;
};
// Увеличение вдвое без размытия (Scale2x). Трижды подряд даёт гладкий контур для поворота.
function twice(m){
  const o=image(m.w*2,m.h*2),s=new Uint32Array(m.d.buffer),t=new Uint32Array(o.d.buffer);
  const g=(x,y)=>x<0||y<0||x>=m.w||y>=m.h?0:s[y*m.w+x];
  for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
    const e=g(x,y),b=g(x,y-1),d=g(x-1,y),f=g(x+1,y),h=g(x,y+1),q=(y*2*o.w+x*2);
    const on=b!==h&&d!==f;
    t[q]=on&&d===b?d:e;t[q+1]=on&&b===f?f:e;t[q+o.w]=on&&d===h?d:e;t[q+o.w+1]=on&&h===f?f:e;
  }
  return o;
}

// ---------- Матрицы [a,b,c,d,e,f] ----------
const times=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
const point=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
// Сдвиг x,y, поворот r в градусах (по часовой), растяжение sx,sy, наклон k. Всё вокруг точки сустава.
function joint([px,py],{x=0,y=0,r=0,sx=1,sy=1,k=0}={}){
  const a=r*PI/180,c=cos(a),s=sin(a);
  return times([c,s,-s,c,px+x,py+y],times([sx,0,k*sx,sy,0,0],[1,0,0,1,-px,-py]));
}
function draw(to,part,m,ox,oy){
  const det=m[0]*m[3]-m[1]*m[2];
  if(abs(det)<1e-4)return;
  if(abs(m[0]-1)<1e-6&&abs(m[3]-1)<1e-6&&abs(m[1])<1e-6&&abs(m[2])<1e-6){ // без поворота пиксели переносятся как есть
    const dx=round(m[4]+ox),dy=round(m[5]+oy);
    for(let y=0;y<F;y++)for(let x=0;x<F;x++){const p=4*(y*F+x);if(part.img.d[p+3])put(to,x+dx,y+dy,part.img.d.subarray(p,p+3))}
    return;
  }
  part.big||=twice(twice(twice(part.img)));
  const corners=[[0,0],[F,0],[0,F],[F,F]].map(([x,y])=>point(m,x,y));
  const x0=floor(min(...corners.map(c=>c[0]))+ox),x1=max(...corners.map(c=>c[0]))+ox,y0=floor(min(...corners.map(c=>c[1]))+oy),y1=max(...corners.map(c=>c[1]))+oy;
  for(let y=max(0,y0);y<=min(to.h-1,y1);y++)for(let x=max(0,x0);x<=min(to.w-1,x1);x++){
    const u=x+.5-ox-m[4],v=y+.5-oy-m[5],sx=(m[3]*u-m[2]*v)/det,sy=(m[0]*v-m[1]*u)/det;
    const p=at(part.big,floor(sx*8),floor(sy*8));
    if(p>=0&&part.big.d[p+3])put(to,x,y,part.big.d.subarray(p,p+3));
  }
}

// ---------- Разрез на части ----------
// parts идут от передних к задним: пиксель достаётся первой подошедшей. Последняя часть без poly берёт остаток.
// under — место, закрытое другими частями. Оно дорисовано ближайшими цветами самой части, край обведён.
function crumbs(parts){
  const names=Object.keys(parts),rest=parts[names.at(-1)].img,seen=new Uint8Array(F*F);
  for(let i=0;i<F*F;i++){
    if(seen[i]||!rest.d[4*i+3])continue;
    const group=[i];seen[i]=1;
    for(const j of group)for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
      const x=j%F+a,y=floor(j/F)+b,q=y*F+x;
      if(solid(rest,x,y)&&!seen[q]){seen[q]=1;group.push(q)}
    }
    if(group.length>40)continue;
    const votes={};
    for(const j of group)for(let a=-2;a<3;a++)for(let b=-2;b<3;b++)for(const n of names.slice(0,-1))
      if(solid(parts[n].img,j%F+a,floor(j/F)+b))votes[n]=(votes[n]||0)+1;
    const to=Object.keys(votes).sort((a,b)=>votes[b]-votes[a])[0];
    if(!to)continue;
    for(const j of group){put(parts[to].img,j%F,floor(j/F),rest.d.subarray(4*j,4*j+3));rest.d[4*j+3]=0}
  }
}
function carve(kind,rig){
  const png=PNG.sync.read(fs.readFileSync(path.join(root,kind,'sheet.png')));
  const src=image(F,F),taken=new Uint8Array(F*F),parts={};
  for(let y=0;y<F;y++)for(let x=0;x<F;x++){const p=4*(y*png.width+x);if(png.data[p+3]>127)put(src,x,y,png.data.subarray(p,p+3))}
  for(const [name,o] of Object.entries(rig.parts)){
    const img=image(F,F),polys=o.poly?(Array.isArray(o.poly[0][0])?o.poly:[o.poly]):null;
    for(let y=0;y<F;y++)for(let x=0;x<F;x++){
      const p=4*(y*F+x);
      if(!src.d[p+3]||taken[y*F+x]||polys&&!polys.some(q=>inside(q,x+.5,y+.5)))continue;
      taken[y*F+x]=1;put(img,x,y,src.d.subarray(p,p+3));
    }
    parts[name]={...o,img};
  }
  crumbs(parts);
  for(const o of Object.values(parts)){
    if(!o.under)continue;
    const {img}=o,own=[],k=o.shade??.72;
    for(let y=0;y<F;y++)for(let x=0;x<F;x++)if(solid(img,x,y))own.push([x,y]);
    const bright=own.filter(([x,y])=>{const p=4*(y*F+x);return img.d[p]+img.d[p+1]+img.d[p+2]>70});
    for(const poly of Array.isArray(o.under[0][0])?o.under:[o.under]){
      const dye=o.fill;
      const cells=[],hole=(x,y)=>inside(poly,x+.5,y+.5);
      for(let y=0;y<F;y++)for(let x=0;x<F;x++)if(hole(x,y)&&!solid(img,x,y)){
        let best=1e9,c=INK;
        if(!dye)for(const [a,b] of bright){const d=(a-x)**2+(b-y)**2;if(d<best){best=d;c=img.d.subarray(4*(b*F+a),4*(b*F+a)+3)}}
        const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!hole(x+a,y+b)&&!own.some(([u,v])=>u===x+a&&v===y+b));
        cells.push([x,y,edge&&!o.soft?INK:typeof dye==='function'?dye(x,y):dye||[c[0]*k,c[1]*k,c[2]*k]]);
      }
      for(const [x,y,c] of cells)put(img,x,y,c);
    }
  }
  return parts;
}

// Нагрудник Ратмира, который обычно закрыт рукой: пластины, свет слева, золотая кайма
const plate=(x,y)=>y>79?[196,140,66]:y%6===2?[26,26,40]:x<47?[128,136,160]:x<51?[92,98,126]:x<61?[62,66,92]:[44,46,66];

// ---------- Скелеты: координаты в пикселях авторского кадра ----------
const rigs={
  crown_knight:{order:['cape','legL','legR','torso','head','arms'],parts:{
    arms:{joint:[45,69],on:'torso',poly:[[39,66],[44,62],[50,65],[54,71],[65,72],[65,63],[73,62],[71,55],[75,51],[97,14],[118,3],[126,3],[126,28],[102,62],[102,76],[86,76],[84,72],[80,76],[78,84],[76,91],[64,91],[64,84],[52,83],[42,80]]},
    head:{joint:[56,60],on:'torso',poly:[[38,20],[78,20],[77,52],[73,56],[73,61],[66,62],[56,60],[48,57],[43,54],[40,50],[40,40]]},
    legL:{joint:[46,82],fill:[52,56,78],poly:[[38,81],[50,80],[53,88],[53,99],[37,99],[38,86]],under:[[40,76],[51,76],[51,84],[40,84]]},
    legR:{joint:[67,83],fill:[44,47,68],poly:[[60,83],[64,83],[64,91],[77,91],[77,99],[60,99]],under:[[61,76],[73,76],[74,92],[63,92]]},
    cape:{joint:[42,66],on:'torso',poly:[[[23,93],[23,84],[30,64],[36,67],[41,75],[41,81],[38,83],[38,93]],[[24,47],[33,47],[35,56],[32,61],[24,60]],[[49,85],[67,85],[62,90],[48,90]]],under:[[34,62],[50,60],[50,84],[40,84]]},
    torso:{joint:[56,84],fill:plate,under:[[43,62],[68,60],[69,66],[67,82],[45,82],[42,70]]}
  }},
  night_hook:{order:['cape','armR','legL','legR','torso','head','armL'],parts:{
    armL:{joint:[47,62],on:'torso',poly:[[23,64],[31,61],[40,59],[51,59],[51,70],[48,74],[47,80],[47,88],[42,93],[29,92],[22,84],[22,68]]},
    armR:{joint:[68,63],on:'torso',poly:[[65,60],[73,59],[77,66],[79,59],[89,58],[90,76],[82,87],[74,85],[68,76],[66,72]]},
    head:{joint:[60,61],on:'torso',poly:[[40,28],[58,26],[79,30],[79,48],[74,57],[70,62],[62,63],[56,61],[48,56],[41,52],[41,40]]},
    cape:{joint:[47,58],on:'torso',poly:[[26,52],[49,55],[49,61],[38,62],[31,64],[25,66]],under:[[44,56],[56,58],[56,72],[44,70]]},
    legL:{joint:[53,85],poly:[[46,86],[59,86],[61,99],[46,99]],under:[[48,80],[58,80],[58,88],[48,88]]},
    legR:{joint:[63,85],poly:[[58,84],[70,86],[71,96],[60,96]],under:[[59,79],[68,79],[68,88],[59,88]]},
    torso:{joint:[57,84],fill:(x,y)=>x<52?[38,58,98]:y%6<1?[18,28,52]:[27,42,74],under:[[47,58],[69,58],[68,80],[47,80]]}
  }},
  scarlet_bell:{order:['tails','armR','legL','legR','torso','head','armL'],parts:{
    armL:{joint:[47,59],on:'torso',poly:[[41,56],[52,57],[53,70],[52,86],[44,87],[43,78],[36,74],[38,66]]},
    armR:{joint:[68,64],on:'torso',poly:[[66,62],[74,62],[76,59],[84,59],[89,78],[80,83],[74,79],[69,77]]},
    head:{joint:[58,60],on:'torso',poly:[[30,27],[60,26],[79,34],[78,52],[72,58],[70,62],[64,62],[60,60],[52,61],[45,57],[40,52],[38,46],[30,51]]},
    legL:{joint:[53,86],poly:[[46,86],[59,86],[60,99],[46,99]],under:[[48,80],[59,80],[59,90],[48,90]]},
    legR:{joint:[65,87],poly:[[59,86],[73,87],[73,99],[59,99]],under:[[60,80],[70,80],[70,90],[60,90]]},
    tails:{joint:[50,70],on:'torso',poly:[[[27,93],[27,82],[36,74],[44,77],[46,87],[48,89],[47,93]],[[65,79],[78,80],[78,90],[66,89]]],fill:[88,24,42],under:[[40,66],[66,66],[68,84],[46,88]]},
    torso:{joint:[59,86],fill:(x,y)=>x<53?[112,36,52]:(x+y)%8<1?[52,16,32]:[82,26,44],under:[[45,57],[69,58],[68,80],[45,82]]}
  }},
  grave_moth:{order:['wingL','wingR','legL','legR','torso','head'],parts:{
    head:{joint:[58,54],on:'torso',poly:[[37,21],[78,21],[78,28],[70,31],[73,38],[74,49],[66,59],[58,57],[52,53],[45,52],[45,46],[40,41],[39,36],[47,36],[47,28],[37,27]]},
    wingL:{joint:[45,54],on:'torso',poly:[[17,34],[28,37],[39,41],[44,50],[46,57],[42,62],[36,64],[35,72],[38,83],[32,80],[26,74],[17,50]],under:[[38,46],[52,48],[52,62],[40,62]]},
    wingR:{joint:[71,53],on:'torso',poly:[[73,40],[73,35],[93,28],[94,50],[90,58],[86,64],[83,67],[76,63],[70,59],[73,50]],under:[[62,42],[76,42],[76,60],[64,60]]},
    legL:{joint:[54,84],poly:[[43,86],[56,82],[60,90],[60,100],[43,100]]},
    legR:{joint:[64,86],poly:[[60,86],[68,85],[73,92],[73,98],[60,98]]},
    torso:{joint:[60,72],under:[[48,48],[70,48],[68,62],[48,62]]}
  }},
  root_maw:{order:['tail','legB','legR','body','legF','head'],parts:{
    head:{joint:[56,60],on:'body',poly:[[40,25],[64,34],[74,27],[94,28],[94,38],[88,42],[87,50],[83,60],[82,71],[76,76],[66,76],[61,72],[57,66],[52,64],[52,52],[48,46],[46,40]]},
    legF:{joint:[54,76],poly:[[47,75],[58,73],[62,82],[62,90],[72,91],[72,99],[50,99],[44,90]],soft:true,under:[[48,70],[60,70],[62,78],[47,78]]},
    legR:{joint:[79,74],poly:[[76,73],[82,71],[87,82],[94,91],[94,98],[75,98],[73,86]],soft:true,under:[[70,66],[78,66],[82,74],[74,78]]},
    legB:{joint:[37,80],poly:[[30,80],[41,79],[46,88],[46,99],[26,99],[26,86]],soft:true,under:[[34,74],[44,74],[46,84],[32,84]]},
    tail:{joint:[31,78],on:'body',poly:[[17,47],[32,47],[32,58],[31,62],[32,80],[28,80],[18,67]]},
    body:{joint:[56,90],fill:[16,34,42],under:[[44,48],[76,58],[74,84],[36,86],[34,78]]}
  }}
};

// ---------- Кадр из частей ----------
const K=(t,...keys)=>{ // значение между опорными кадрами [кадр, число]
  for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){
    const [a,x]=keys[i-1],[b,y]=keys[i],k=clamp((t-a)/(b-a),0,1);
    return mix(x,y,k*k*(3-2*k));
  }
  return keys.at(-1)[1];
};
function matrices(rig,pose){
  const world={},base=joint(rig.feet||[57,97],pose.root);
  const of=name=>world[name]||=(()=>{
    const part=rig.parts[name],own=pose[name]||{};
    return times(times(part.on?of(part.on):base,own.m||[1,0,0,1,0,0]),joint(part.joint,own));
  })();
  for(const name of rig.order)of(name);
  return world;
}
// Кадр размером size, точка опоры автора [64,64] попадает в pivot.
function assemble(rig,parts,pose,{size,pivot}){
  const img=image(...size),ox=pivot[0]-64,oy=pivot[1]-64,m=matrices(rig,pose);
  for(const name of pose.order||rig.order){
    pose.before?.[name]?.(img,ox,oy,m);
    if(!pose[name]?.hide)draw(img,parts[name],m[name],ox,oy);
  }
  pose.after?.(img,ox,oy,m);
  return img;
}
// Полупрозрачная точка: свечение и след удара
function glow(m,x,y,[r,g,b],a){
  const p=at(m,round(x),round(y));
  if(p<0)return;
  const k=a/255,under=m.d[p+3]/255,o=k+under*(1-k);
  [r,g,b].forEach((v,i)=>m.d[p+i]=round((v*k+m.d[p+i]*under*(1-k))/o));
  m.d[p+3]=round(o*255);
}
// След клинка: полоса между двумя точками части на пути из позы в позу. colors от кромки внутрь.
function trail(rig,name,poses,inner,outer,colors){
  return (img,ox,oy)=>{
    const cells=new Map(),n=poses.length-1;
    for(let j=0;j<=n*40;j++){
      const s=j/(n*40),a=min(n-1,floor(s*n)),k=s*n-a;
      const [p,q]=[poses[a],poses[a+1]].map(q=>matrices(rig,q)[name]);
      const m=p.map((v,i)=>mix(v,q[i],k)),[ax,ay]=point(m,...inner),[bx,by]=point(m,...outer);
      const from=.9-.62*s*s;
      for(let v=from;v<=1;v+=.008){
        const x=round(mix(ax,bx,v)+ox),y=round(mix(ay,by,v)+oy);
        cells.set(y*4096+x,[(v-from)/(1-from),s]);
      }
    }
    for(const [q,[v,s]] of cells){
      const c=colors[clamp(floor((1-v)*colors.length),0,colors.length-1)];
      glow(img,q%4096,floor(q/4096),c,s>.72?235:s>.4?165:s>.15?95:45);
    }
  };
}
const hash=(x,y,n=0)=>{const v=sin(x*127.1+y*311.7+n*74.7)*43758.5453;return v-floor(v)};
// k от 0 (цел) до 1 (исчез): фигура рассыпается снизу вверх или сверху вниз на искры цвета tint
function dissolve(img,k,tint,up=1){
  const o=image(img.w,img.h);
  let top=img.h,bottom=0;
  for(let y=0;y<img.h;y++)for(let x=0;x<img.w;x++)if(img.d[4*(y*img.w+x)+3]){top=min(top,y);bottom=max(bottom,y)}
  for(let y=0;y<img.h;y++)for(let x=0;x<img.w;x++){
    const p=4*(y*img.w+x);
    if(!img.d[p+3])continue;
    const h=(y-top)/(bottom-top||1),gone=k*1.75-(.45*(up>0?h:1-h)+.55*hash(x>>1,y>>1)); // пары точек, а не песок
    if(gone<0)o.d.set(img.d.subarray(p,p+4),p);
    else if(gone<.13)glow(o,x,y,[255,255,255].map((v,i)=>mix(tint[i],v,.55)),255);
    else if(gone<.3)glow(o,x,y,tint,235);
    else if(gone<.75&&hash(x,y,3)<.16)glow(o,x+round(sin(y+gone*9)*3*gone),y-round((gone-.25)*34),tint,round(255*(1-gone)));
  }
  return o;
}
const line=(img,x0,y0,x1,y1,c,a)=>{const n=max(abs(x1-x0),abs(y1-y0),1);for(let i=0;i<=n;i++)glow(img,x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,c,a)};
// Шаг: ноги идут навстречу друг другу, i — номер из восьми кадров
const stride=(i,far=4,high=3,shift=0)=>{const a=(i+shift)*PI/4;return {x:round(cos(a)*far),y:-round(max(0,sin(a))*high)}};

// ---------- Движения ----------
// pose(i) описывает кадр i, числа — сдвиг и поворот части вокруг её сустава. events читает игра.
const STEEL=[[255,255,255],[206,232,242],[132,168,204],[70,92,140]],TEAL=[[240,255,255],[143,247,240],[62,170,196],[30,82,140]];
const GOLD=[[255,250,214],[255,214,120],[222,146,60],[140,70,40]],BONE=[[255,246,222],[222,200,150],[150,190,90],[60,110,70]];
const wave=(i,n=8,shift=0)=>sin((i/n+shift)*2*PI);
// Падение и распад, проявление из искр. Одинаковы для всех, цвет искр свой.
const fading=(pose,tint,fall,n)=>({frames:n,ms:80,pose:i=>pose(min(i,fall)),post:(img,i)=>i<fall?img:dissolve(img,(i-fall+1)/(n-fall),tint)});
const rising=(tint,n=11)=>({frames:n,ms:70,pose:()=>({}),post:(img,i)=>dissolve(img,1-(i+1)/n,tint,-1)});
const sparks=(tint,n,spread,height,seed=0)=>(img,ox,oy,i)=>{ // искры поднимаются вокруг фигуры
  for(let j=0;j<n;j++){
    const u=(hash(j,1,seed)+i*.09)%1,x=57+ox+(hash(j,2,seed)*2-1)*spread,y=99+oy-u*height;
    const c=tint[j%tint.length],a=round(255*(1-u));
    glow(img,x,y,c,a);glow(img,x,y-1,c,a);if(j%3===0){glow(img,x+1,y,c,a);glow(img,x,y+1,c,a>>1)}
  }
};

Object.assign(rigs.crown_knight,{pivot:[64,64],feet:[57,97],size:[240,168],at:[96,108],moves:(()=>{
  const inner=[82,62],outer=[121,5];
  const steps=(i,k=1)=>({legL:stride(i,4*k,3),legR:stride(i,4*k,3,4)});
  const down=i=>({root:{x:K(i,[0,0],[3,-4],[6,7],[8,6],[10,0]),r:K(i,[0,0],[3,-7],[6,9],[8,8],[10,0])},
    head:{r:K(i,[0,0],[3,6],[6,-5],[10,0])},legR:{x:K(i,[3,0],[6,5],[8,5],[10,0])},legL:{x:K(i,[3,0],[6,-3],[8,-3],[10,0])},
    cape:{k:K(i,[0,0],[3,-.12],[6,.3],[10,0])},arms:{r:K(i,[0,0],[3,-66],[4,-62],[6,48],[8,51],[10,0])}});
  const up=i=>({root:{x:K(i,[0,0],[2,2],[5,6],[7,5],[9,0]),r:K(i,[0,0],[2,9],[5,-5],[7,-5],[9,0])},
    legR:{x:K(i,[0,2],[5,5],[7,4],[9,0])},cape:{k:K(i,[0,0],[2,.2],[5,-.15],[9,0])},
    arms:{r:K(i,[0,14],[2,60],[3,58],[5,-54],[7,-60],[9,0])}});
  const cut=(pose,from,to)=>i=>{
    const p=pose(i);
    if(i>from&&i<=to+1){
      const a=max(from,i-1.7),b=min(i,to),path=Array.from({length:9},(_,j)=>pose(a+(b-a)*j/8));
      p.before={arms:trail(rigs.crown_knight,'arms',path,inner,outer,i>to?STEEL.slice(1):STEEL)};
    }
    return p;
  };
  const breach=i=>{
    const go=i>2&&i<8;
    return {root:{r:K(i,[0,0],[2,-8],[3,10],[7,11],[9,0]),x:K(i,[0,0],[2,-6],[3,4],[7,6],[9,0])},...(go?steps(i*2,1.4):{}),
      cape:{k:K(i,[0,0],[2,-.1],[3,.5],[7,.45],[9,0]),x:go?-2:0},
      arms:{r:K(i,[0,0],[2,40],[3,38],[7,38],[9,0]),x:K(i,[0,0],[2,-9],[3,8],[7,9],[9,0]),y:K(i,[0,0],[2,-8],[3,-13],[7,-13],[9,0])},
      after:(img,ox,oy,m)=>{if(!go)return;
        for(let j=0;j<9;j++){const y=oy+30+j*8+round(hash(i,j)*5),x=ox+8+hash(j,i)*30;line(img,x-16-hash(j,i,2)*26,y,x,y,STEEL[j%3],j%2?150:210)}
        const [tx,ty]=point(m.arms,122,5);for(let j=0;j<24;j++)for(const s of [-1,1])for(const q of [0,1])glow(img,tx+ox+7-j*1.7,ty+oy+s*(1+j*.72+q),STEEL[j>12?2:1],225-j*8);
      }};
  };
  const whirl=i=>{
    const turn=(i-1)/6.5*360,phi=((turn%360)+360)%360,spin=i>0&&i<15;
    if(!spin)return {arms:{r:i?20:-20},root:{r:i?3:-4}};
    const back=cos(phi*PI/180)<0,far=sin(phi*PI/180)<0,flat=.44;
    const ring=side=>(img,ox,oy)=>{ // след по кругу: дальняя половина за спиной, ближняя перед героем
      const cells=new Map();
      for(let a=0;a<175;a+=.35){
        const s=1-a/175,t=(phi-a)*PI/180;
        if((sin(t)<0)!==(side<0))continue;
        for(let r=.62+.3*(1-s);r<=1;r+=.006)cells.set(round(57+ox+cos(t)*87*r)+4096*round(74+oy+sin(t)*87*flat*r),[(1-r)/(.38-.3*(1-s)+.001),s]);
      }
      for(const [q,[v,s]] of cells)glow(img,q%4096,floor(q/4096),STEEL[clamp(floor(v*4),0,3)],s>.8?230:s>.5?160:s>.2?95:45);
    };
    const pose={root:{y:-(i%2)},torso:{sx:back?-1:1},...steps(i,1.1),cape:{k:back?-.4:.4},
      arms:{r:46+(back?180-phi:phi),m:[1,0,0,flat,0,74*(1-flat)]},
      order:far?['arms','cape','legL','legR','torso','head']:undefined};
    pose.before={[far?'arms':'cape']:ring(-1),...(far?{}:{arms:ring(1)})};
    if(far)pose.after=ring(1);
    return pose;
  };
  const fire=[[255,96,64],[255,190,90],[216,40,52]];
  const rage=i=>({root:{y:round(K(i,[0,0],[3,4],[5,-2],[9,0],[11,0])),sy:K(i,[0,1],[3,.95],[5,1.03],[9,1],[11,1])},
    arms:{r:K(i,[0,0],[3,16],[5,-40],[9,-38],[11,0]),y:K(i,[3,0],[5,-4],[9,-4],[11,0])},cape:{k:K(i,[0,0],[5,.35],[9,.25],[11,0])},head:{y:K(i,[3,0],[5,-1],[9,-1],[11,0]),r:K(i,[3,0],[5,-8],[9,-8],[11,0])},
    before:{cape:(img,ox,oy)=>{
      if(i<4)return;
      const r=(i-4)*11+16,a=round(220*(1-(i-4)/7));
      for(let t=0;t<720;t++)for(const d of [0,1,2])glow(img,57+ox+cos(t*PI/360)*(r-d),97+oy+sin(t*PI/360)*(r-d)*.3,fire[d],a);
    }},after:(img,ox,oy)=>i>3&&sparks(fire,46,40,92)(img,ox,oy,i)});
  const kneel=i=>{const k=K(i,[0,0],[5,1]);return {root:{x:-2*k,y:round(3*k)},torso:{y:round(8*k),r:12*k},legL:{sy:1-.35*k,y:round(-2*k),x:-round(3*k)},legR:{sy:1-.35*k,y:round(-2*k),x:round(3*k)},
    head:{r:14*k,y:k},arms:{r:44*k,y:-4*k},cape:{k:.1*k}}};
  return {
    run:{frames:8,ms:80,loop:true,pose:i=>({root:{y:-round(abs(wave(i,8))*2),r:4},...steps(i),head:{y:round(abs(wave(i,8,.12)))},
      arms:{r:9+3*wave(i,4),y:round(abs(wave(i,8,.1)))},cape:{k:.22+.1*wave(i)}})},
    slash:{frames:11,ms:46,events:{hit:5},pose:cut(down,4,6)},
    rise:{frames:10,ms:46,events:{hit:4},pose:cut(up,3,5)},
    breach:{frames:10,ms:52,events:{on:3,off:7},pose:breach},
    whirl:{frames:16,ms:46,events:{hit:[4,10]},pose:whirl},
    rage:{frames:12,ms:70,events:{roar:5},pose:rage},
    hurt:{frames:6,ms:60,pose:i=>({root:{x:K(i,[0,-2],[1,-5],[5,0]),r:K(i,[0,-5],[1,-10],[5,0])},head:{r:K(i,[0,-8],[1,-14],[5,0])},arms:{r:K(i,[0,-6],[2,12],[5,0])},cape:{k:K(i,[0,.2],[5,0])}})},
    death:{...fading(kneel,[255,150,80],6,16),ms:62},spawn:rising([255,190,90],12)
  };
})()});

Object.assign(rigs.night_hook,{pivot:[57,64],feet:[57,97],size:[176,144],at:[76,90],moves:(()=>{
  const glint=[95,235,225];
  const strike=i=>({root:{x:K(i,[0,0],[3,-4],[5,9],[7,8],[9,0]),r:K(i,[0,0],[3,-8],[5,10],[7,8],[9,0])},legR:{x:K(i,[3,0],[5,5],[7,4],[9,0])},legL:{x:K(i,[3,0],[5,-4],[7,-3],[9,0])},
    armL:{r:K(i,[0,0],[3,42],[5,-122],[7,-126],[9,0])},armR:{r:K(i,[0,0],[3,-104],[5,14],[7,20],[9,0])},cape:{k:K(i,[0,0],[5,.5],[9,0])},head:{x:K(i,[3,0],[5,2],[9,0])}});
  const cast=i=>({root:{x:K(i,[0,0],[4,-5],[5,6],[7,5],[9,0]),r:K(i,[0,0],[4,-10],[5,9],[9,0])},legR:{x:K(i,[4,0],[5,4],[9,0])},
    armL:{r:K(i,[0,0],[4,66],[5,-108],[7,-112],[9,0])},armR:{r:K(i,[0,0],[4,-30],[9,0])},cape:{k:K(i,[0,0],[5,.4],[9,0])}});
  const swing=(pose,a,b,arms)=>i=>{
    const p=pose(i);
    if(i>a&&i<=b+1){
      const path=Array.from({length:9},(_,j)=>pose(a+(min(i,b)-a)*j/8)),r=rigs.night_hook;
      p.after=(...q)=>{for(const [n,x,y] of arms)trail(r,n,path,x,y,i>b?TEAL.slice(1):TEAL)(...q)};
    }
    return p;
  };
  const drop=i=>{const k=K(i,[0,0],[5,1]);return {root:{r:-14*k,x:-4*k},torso:{y:round(6*k)},legL:{sy:1-.3*k},legR:{sy:1-.3*k},head:{r:-16*k},armL:{r:34*k},armR:{r:-40*k}}};
  return {
    run:{frames:8,ms:72,loop:true,pose:i=>({root:{y:-round(abs(wave(i))*3),r:9},legL:stride(i,6,4),legR:stride(i,6,4,4),armL:{r:14+12*wave(i)},armR:{r:-10*wave(i)},cape:{k:.35+.15*wave(i,8,.2),y:round(wave(i,8,.3))},head:{y:round(abs(wave(i,8,.1)))}})},
    strike:{frames:10,ms:58,events:{hit:5},pose:swing(strike,3,5,[['armL',[40,68],[26,86]],['armR',[72,68],[84,82]]])},
    cast:{frames:10,ms:66,events:{release:5},pose:swing(cast,4,5,[['armL',[40,68],[26,86]]])},
    hurt:{frames:5,ms:60,pose:i=>({root:{x:K(i,[0,-3],[1,-5],[4,0]),r:K(i,[0,-8],[1,-12],[4,0])},head:{r:K(i,[0,-10],[4,0])},armL:{r:K(i,[0,24],[4,0])},armR:{r:K(i,[0,-24],[4,0])}})},
    death:fading(drop,glint,5,13),spawn:rising(glint)
  };
})()});

Object.assign(rigs.scarlet_bell,{pivot:[57,64],feet:[57,97],size:[176,144],at:[76,90],moves:(()=>{
  const glint=[255,176,70],bell=[80,72];
  const toll=i=>({root:{y:round(K(i,[0,0],[3,2],[4,-1],[11,-1],[13,0])),r:K(i,[0,0],[3,-4],[11,-3],[13,0])},head:{r:K(i,[0,0],[4,-8],[11,-6],[13,0])},
    armR:{r:K(i,[0,0],[3,-62],[4,-88],[5,-52],[6,-88],[7,-52],[8,-88],[9,-52],[11,-60],[13,0])},armL:{r:K(i,[0,0],[4,16],[11,12],[13,0])},tails:{k:K(i,[0,0],[4,.12],[8,-.08],[13,0])}});
  const mace=i=>({root:{x:K(i,[0,0],[3,-4],[5,8],[7,7],[9,0]),r:K(i,[0,0],[3,-9],[5,11],[7,9],[9,0])},legR:{x:K(i,[3,0],[5,5],[9,0])},head:{r:K(i,[3,0],[5,-6],[9,0])},
    armR:{r:K(i,[0,0],[3,-128],[5,8],[7,14],[9,0])},armL:{r:K(i,[0,0],[3,22],[5,-10],[9,0])},tails:{k:K(i,[0,0],[5,.25],[9,0])}});
  const kneel=i=>{const k=K(i,[0,0],[5,1]);return {torso:{y:round(8*k),r:10*k},legL:{sy:1-.35*k},legR:{sy:1-.35*k},head:{r:16*k,y:k},armR:{r:26*k},armL:{r:-10*k}}};
  return {
    run:{frames:8,ms:90,loop:true,pose:i=>({root:{y:-round(abs(wave(i))*2),r:5},legL:stride(i,4,3),legR:stride(i,4,3,4),armL:{r:9*wave(i)},armR:{r:-8*wave(i)},tails:{k:.18+.1*wave(i)},head:{y:round(abs(wave(i,8,.1)))}})},
    ring:{frames:14,ms:62,events:{ring:[5,7,9]},pose:i=>{
      const p=toll(i),n=[5,7,9].findIndex(f=>i===f||i===f+1);
      if(n>=0)p.after=(img,ox,oy,m)=>{ // дуги звука у колокольчика
        const [x,y]=point(m.armR,...bell),k=i%2?0:1;
        for(const r of [9+k*5,14+k*6])for(let a=-55;a<=55;a+=1.5)for(const s of [0,180])
          glow(img,x+ox+cos((a+s)*PI/180)*r,y+oy+sin((a+s)*PI/180)*r,GOLD[r>14?2:1],k?130:230);
      };
      return p;
    }},
    mace:{frames:10,ms:58,events:{hit:5},pose:i=>{
      const p=mace(i);
      if(i>3&&i<7){const path=Array.from({length:9},(_,j)=>mace(3+(min(i,5)-3)*j/8));p.after=trail(rigs.scarlet_bell,'armR',path,[72,68],[86,80],i>5?GOLD.slice(1):GOLD)}
      return p;
    }},
    hurt:{frames:5,ms:60,pose:i=>({root:{x:K(i,[0,-3],[1,-5],[4,0]),r:K(i,[0,-7],[1,-11],[4,0])},head:{r:K(i,[0,-10],[4,0])},armR:{r:K(i,[0,-30],[4,0])},armL:{r:K(i,[0,18],[4,0])}})},
    death:fading(kneel,glint,6,14),spawn:rising(glint)
  };
})()});

Object.assign(rigs.grave_moth,{pivot:[57,64],feet:[60,72],size:[176,144],at:[76,90],moves:(()=>{
  const glint=[190,120,235];
  const flap=(i,n)=>{const w=wave(i,n);return {wingL:{r:20*w,sx:1-.22*max(0,-w)},wingR:{r:-20*w,sx:1-.22*max(0,-w)}}};
  const dive=i=>{
    const go=K(i,[0,0],[4,-1],[5,1],[9,1],[11,0]),fwd=max(0,go),back=max(0,-go);
    return {root:{x:-7*back+4*fwd,y:round(-6*back),r:-15*back+44*fwd},wingL:{r:34*back-34*fwd,sx:1-.18*fwd},wingR:{r:-34*back-62*fwd,sx:1-.1*fwd},
      legL:{r:-8*back+26*fwd},legR:{r:-8*back+20*fwd},head:{r:8*back-24*fwd},
      after:(img,ox,oy)=>{if(i<5||i>9)return;
        for(let j=0;j<13;j++){const y=oy+22+j*6+round(hash(j,i)*5),x=ox+4+hash(i,j)*34;line(img,x-10-hash(j,i,5)*28,y-6,x,y,j%3?glint:[143,247,240],j%2?120:200)}}};
  };
  const drop=i=>{const k=K(i,[0,0],[5,1]);return {root:{r:-20*k,y:round(12*k)},wingL:{r:-44*k,sx:1-.3*k},wingR:{r:46*k,sx:1-.3*k},head:{r:14*k}}};
  return {
    run:{frames:8,ms:62,loop:true,pose:i=>({...flap(i,8),root:{y:round(-3*wave(i,8,.2)),r:7},legL:{r:9+4*wave(i,8,.1)},legR:{r:7+4*wave(i,8,.3)},head:{y:round(wave(i,8,.4))}})},
    dive:{frames:12,ms:58,events:{on:5,off:9},pose:dive},
    hurt:{frames:5,ms:60,pose:i=>({root:{x:K(i,[0,-3],[1,-6],[4,0]),r:K(i,[0,-10],[1,-14],[4,0])},wingL:{r:K(i,[0,-22],[4,0])},wingR:{r:K(i,[0,22],[4,0])},head:{r:K(i,[0,-10],[4,0])}})},
    death:fading(drop,glint,5,13),spawn:rising(glint)
  };
})()});

Object.assign(rigs.root_maw,{pivot:[57,64],feet:[38,97],size:[176,144],at:[76,90],moves:(()=>{
  const glint=[150,214,90];
  const bite=i=>({root:{x:K(i,[0,0],[3,-5],[5,8],[6,8],[8,0])},body:{y:round(K(i,[0,0],[3,2],[5,-1],[8,0]))},head:{x:K(i,[0,0],[3,-6],[5,14],[6,13],[8,0]),y:K(i,[0,0],[3,-4],[5,4],[8,0]),r:K(i,[0,0],[3,-14],[5,10],[8,0])},
    legF:{x:K(i,[3,0],[5,6],[6,6],[8,0])},legR:{x:K(i,[3,0],[5,6],[6,6],[8,0])},tail:{r:K(i,[0,0],[3,-14],[5,12],[8,0])}});
  const slam=i=>({root:{r:K(i,[0,0],[4,-19],[5,-21],[6,3],[8,2],[12,0]),y:K(i,[5,0],[6,2],[9,0])},head:{r:K(i,[0,0],[5,-12],[6,14],[9,8],[12,0]),y:K(i,[5,0],[6,4],[12,0])},
    legF:{r:K(i,[0,0],[5,-26],[6,4],[12,0]),x:K(i,[5,0],[6,2],[12,0])},legR:{r:K(i,[0,0],[5,-34],[6,2],[12,0])},legB:{r:K(i,[0,0],[5,18],[6,-2],[12,0])},tail:{r:K(i,[0,0],[5,16],[6,-12],[12,0])}});
  const drop=i=>{const k=K(i,[0,0],[5,1]);return {body:{y:round(9*k)},legF:{sy:1-.4*k,x:round(3*k)},legR:{sy:1-.4*k,x:round(3*k)},legB:{sy:1-.4*k},head:{y:round(7*k),r:16*k},tail:{r:-30*k}}};
  return {
    run:{frames:8,ms:92,loop:true,pose:i=>({root:{y:-round(abs(wave(i))*2)},body:{r:2*wave(i,8,.15)},legF:stride(i,6,4),legR:stride(i,6,4,4),legB:stride(i,5,3,3),head:{y:round(1.5*wave(i,8,.3)),r:-3*wave(i,8,.1)},tail:{r:12*wave(i)}})},
    bite:{frames:9,ms:66,events:{hit:5},pose:i=>{
      const p=bite(i);
      if(i>4&&i<7)p.after=(img,ox,oy)=>{ // след клыков: две дуги смыкаются
        const k=i-5;
        for(const s of [-1,1])for(let a=-70;a<=70;a+=1.2){
          const t=a*PI/180,w=round(4*cos(t));
          for(let j=0;j<w;j++)glow(img,100+ox+sin(t)*17,62+oy+s*(cos(t)*(15-k*9)-j),BONE[min(3,j+k)],k?130:235);
        }
      };
      return p;
    }},
    slam:{frames:13,ms:70,events:{slam:6},pose:i=>{
      const p=slam(i);
      if(i>5&&i<10)p.after=(img,ox,oy)=>{
        const k=(i-6)/4;
        for(let j=0;j<30;j++){const s=hash(j,8)*2-1,u=k+.12;glow(img,72+ox+s*(14+u*44),98+oy-sin(min(1,u+.1)*PI)*(4+hash(j,4)*15),j%3?[92,112,60]:[150,214,90],round(235*(1-k)))}
      };
      return p;
    }},
    hurt:{frames:5,ms:60,pose:i=>({root:{x:K(i,[0,-2],[1,-4],[4,0])},head:{r:K(i,[0,-14],[4,0]),x:K(i,[0,-3],[4,0])},body:{r:K(i,[0,-3],[4,0])},tail:{r:K(i,[0,20],[4,0])}})},
    death:fading(drop,glint,6,15),spawn:rising(glint,12)
  };
})()});

// ---------- Отдельные предметы ----------
// Крюк вращается вокруг своей середины, рисунок взят с левой руки Ловца.
function hookFly(parts){
  return {name:'hook_fly',frames:8,ms:45,loop:true,size:[48,48],pivot:[24,24],cell:i=>{
    const img=image(48,48),only=image(F,F),{d}=parts.armL.img;
    for(let y=64;y<93;y++)for(let x=22;x<48;x++){const p=4*(y*F+x);if(d[p+3]&&!(x>38&&y<77))put(only,x,y,d.subarray(p,p+3))}
    draw(img,{img:only},joint([35,79],{r:i*45}),24-35,24-79);
    return img;
  }};
}
const note={name:'note_fly',frames:4,ms:70,loop:true,size:[28,28],pivot:[14,14],cell:i=>{ // золотые дуги звона, летят вправо
  const img=image(28,28);
  for(const [r,x,c,a] of [[10+i%2,6,GOLD[0],255],[9+i%2,5,GOLD[1],255],[8,1,GOLD[1],200],[7,0,GOLD[2],200],[5,-3,GOLD[2],150]])
    for(let t=-58;t<=58;t+=2)glow(img,14+x-8+cos(t*PI/180)*r,14+sin(t*PI/180)*r,c,a);
  return img;
}};
const roots={name:'roots',frames:10,ms:66,size:[88,84],pivot:[44,66],cell:i=>{ // шипы из земли
  const img=image(88,84),grow=K(i,[0,.12],[2,1],[5,1],[9,0]),wood=[[44,26,30],[96,58,44],[156,104,62],[214,190,140]];
  for(let j=0;j<44;j++){const a=hash(j,5)*2*PI,r=.5+hash(j,6)*.5;glow(img,44+cos(a)*30*r,66+sin(a)*11*r,j%3?[58,66,44]:[118,140,62],round(235*min(1,grow*2)))}
  for(const [x,y,h,lean] of [[-19,-4,30,-9],[17,-5,34,8],[-1,-7,44,3],[-10,4,33,-5],[9,5,37,6],[24,3,19,8],[-25,3,17,-8]]){
    const top=h*grow;
    for(let v=0;v<=top;v+=.5){
      const u=v/h,cx=44+x+lean*u*u+sin(u*5+x)*1.5,w=max(.6,(1-u)*4.6);
      for(let k=-w-1;k<=w+1;k+=.5)put(img,cx+k,66+y-v,abs(k)>w?INK:u>.8?wood[3]:wood[k<-w*.25?2:k<w*.4?1:0]);
      if(v>4&&v%9<.5&&u<.75)for(let q=0;q<4;q++)put(img,cx+(v%18<9?1:-1)*(w+q),66+y-v-q,q<3?[104,150,64]:[176,220,100]);
    }
    if(top>3)put(img,44+x+lean*(top/h)**2+sin(top/h*5+x)*1.5,65+y-top,INK);
  }
  return img;
}};

// ---------- Листы ----------
function build(kind){
  const rig=rigs[kind],parts=carve(kind,rig),per=8,[w,h]=rig.size,animations={},cells=[];
  for(const [name,a] of Object.entries(rig.moves)){
    while(cells.length%per)cells.push(null);
    animations[name]={image:'moves.png',row:cells.length/per,frames:a.frames,frames_per_row:per,frame_ms:a.ms,loop:!!a.loop,frame_size:rig.size,pivot:rig.at,...(a.events?{events:a.events}:{})};
    for(let i=0;i<a.frames;i++){
      const pose=a.pose(i),img=assemble(rig,parts,pose,{size:rig.size,pivot:[rig.at[0]-rig.pivot[0]+64,rig.at[1]]});
      cells.push(a.post?a.post(img,i):img);
    }
  }
  const files={'moves.png':sheet(cells,per,w,h)};
  for(const x of {night_hook:[hookFly(parts)],scarlet_bell:[note],root_maw:[roots]}[kind]||[]){
    files[x.name+'.png']=sheet(Array.from({length:x.frames},(_,i)=>x.cell(i)),per,...x.size);
    animations[x.name]={image:x.name+'.png',row:0,frames:x.frames,frames_per_row:per,frame_ms:x.ms,loop:!!x.loop,frame_size:x.size,pivot:x.pivot};
  }
  return {files,animations};
}
function sheet(cells,per,w,h){
  const png=new PNG({width:per*w,height:Math.ceil(cells.length/per)*h});
  cells.forEach((img,n)=>{
    if(!img)return;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const p=4*(y*w+x);
      if(!img.d[p+3])continue;
      if(x===0||y===0||x===w-1||y===h-1)sheet.cut=(sheet.cut||0)+1;
      png.data.set(img.d.subarray(p,p+4),4*((floor(n/per)*h+y)*png.width+n%per*w+x));
    }
  });
  return png;
}
if(require.main===module)for(const kind of Object.keys(rigs)){
  const {files,animations}=build(kind),dir=out?path.join(out,kind):path.join(root,kind);
  fs.mkdirSync(dir,{recursive:true});
  for(const [name,png] of Object.entries(files))fs.writeFileSync(path.join(dir,name),PNG.sync.write(png));
  fs.writeFileSync(path.join(dir,'extra.json'),JSON.stringify({animations},null,2)+'\n');
  console.log('✓ '+kind+': '+Object.keys(animations).join(', ')+(sheet.cut?'   у края кадра '+sheet.cut+' точек':''));
  sheet.cut=0;
}
module.exports={rigs,carve,F,INK,image,at,put,solid,inside,times,point,joint,draw,K,glow,hash,dissolve,sparks,line,wave,stride,clamp,mix,twice,STEEL,TEAL,GOLD,BONE};
