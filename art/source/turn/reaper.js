// Огненный жнец: тело спереди и сзади авторское (idle_front, idle_back), коса вырезана из взмаха,
// бегущее пламя — из flame_wave. Синий облик собирается из красного: своя палитра, пламя за спиной и свечение.
const G=require('../guardians.js'),B=require('../brush.js'),R=require('./rig.js'),S=require('./ghost.js'),{def,frame}=require('./sheet.js')('fire_reaper');
const {image,put,at,F,mix,draw,joint,dissolve,clamp}=G,{hex,VIEWS}=B;
const {round,abs,sin,cos,min,max,PI}=Math,[X,Y]=[R.AT[0]-64,R.AT[1]-64];
const PLUM=hex('73275c'),FLAME=hex('e36956'),SUN=hex('ffbb61'),PALE=hex('ffffeb'),NIGHT=hex('3e2347'),TEAL=hex('66ffe3'),BLACK=[0,0,0];
const code=(d,p)=>d[p]<<16|d[p+1]<<8|d[p+2];
const BLUE=new Map(Object.entries({'73275c':'274ac4',e36956:'25baff',ffbb61:'8afaff',ffffeb:'f3ffff','422445':'223384','3e2347':'18255a','66ffe3':'b7ffff','912044':'182d99',ff5028:'1269ff',ffa72c:'25caff',fff093:'9cffff'}).map(([a,b])=>[parseInt(a,16),hex(b)]));
const TOP=[44,45,46,45,44,43,42,43]; // верх капюшона по кадрам: он плавно качается

// ---------- Тело ----------
const cut={};
const source=(back,i)=>cut[back+'/'+i]||=S.crop(frame(back?'idle_back':'idle_front',i));
const parts={};
function body(view,i){ // {trunk, arms}: руки отдельно, чтобы их можно было заменить
  i%=8;
  return parts[view+i]||=(()=>{
    const V=VIEWS[view],src=source(V.back,i),t=TOP[i],trunk=image(F,F),arms=image(F,F);
    for(let y=0;y<F;y++)for(let x=0;x<F;x++){
      const p=4*(y*F+x);if(!src.d[p+3])continue;
      const own=y<t+15||(y<t+30?x>58&&x<71:x>56&&x<72);
      (own?trunk:arms).d.set(src.d.subarray(p,p+4),p);
    }
    if(!V.c)return {trunk,arms};
    let o=S.spinRows(trunk,t+5,t+13,V.back?-24:25,55,73);
    o=S.spinRows(o,t+15,t+33,V.back?-30:24,57,71);
    return {trunk:o,arms};
  })();
}
const lay=(m,src,dx=0,dy=0)=>{for(let y=0;y<F;y++)for(let x=0;x<F;x++){const p=4*(y*F+x);if(src.d[p+3])put(m,x+X+dx,y+Y+dy,src.d.subarray(p,p+3))}};
function orb(m,x,y){x=round(x);y=round(y);for(let v=-3;v<4;v++)for(let u=-3;u<4;u++){const q=abs(u)+abs(v);if(q<6&&!(abs(u)===3&&abs(v)===3)&&!(q===5&&max(abs(u),abs(v))===3))put(m,x+u,y+v,abs(u)<3&&abs(v)<3&&q<4?TEAL:BLACK)}}
function arm(m,[ax,ay],[bx,by]){
  B.stroke(m,[[ax,ay],[bx,by]],BLACK,4);B.stroke(m,[[ax,ay],[mix(ax,bx,.8),mix(ay,by,.8)]],NIGHT);orb(m,bx,by);
}

// ---------- Коса из пятого кадра взмаха, древко почти горизонтально ----------
const GRIP=[72,64.5],LEVEL=7;
const EDGE=[[111,39],[115,39],[119,45],[122,52],[123,62],[121,70],[119,77],[112,74],[108,78],[101,76],[100,66],[107,63],[111,55],[112,47]];
const SCYTHE=(()=>{
  const src=S.crop(frame('scythe',4)),m=image(F,F);
  for(let y=36;y<80;y++)for(let x=72;x<125;x++){
    const p=at(src,x,y);if(!src.d[p+3])continue;
    const c=code(src.d,p),line=64.6+(x-72)*.115;
    if(x<103?y>line-1.6&&y<line+3.4&&c!==0x66ffe3&&!(x<78&&c===0):G.inside(EDGE,x+.5,y+.5))put(m,x,y,src.d.subarray(p,p+3));
  }
  return {img:m};
})();

// ---------- Бегущее пламя: по кадрам, низ в точке (0,0) ----------
const RUN=[33,44,52,68,84,98,114,130,144];
const FIRES=RUN.map((far,k)=>{
  const src=frame('flame_wave',6+k,true),list=[],hot=new Set([0x912044,0xff5028,0xffa72c,0xfff093]);
  const cx=64+far;
  for(let y=60;y<116;y++)for(let x=max(78,cx-30);x<cx+30;x++){
    const p=at(src,x+X,y+Y),c=p<0||!src.d[p+3]?-1:code(src.d,p);
    if(hot.has(c)||c===0xffffeb&&y>96||c===0xffbb61&&y>(k?106:98))list.push([x-cx,y-109,[...src.d.subarray(p,p+3)]]);
  }
  return list;
});

// ---------- Синий облик ----------
const auras={};
const aura=i=>auras[i]||=(()=>{
  const m=image(F,F),move=[0,-3,-5,0,7,6,4,1],own=new Set([...BLUE.values()].map(c=>c.join()).concat('0,0,0'));
  const red=S.crop(frame('idle',i)),face=[red,source(false,i),source(true,i)];
  const take=(src,shift,skip)=>{for(let y=0;y<F;y++)for(let x=0;x<F;x++){
    const p=at(src,x+shift,y),q=at(m,x,y);if(p<0||m.d[q+3]||src.d[p+3]<255||skip(x,y,src.d.subarray(p,p+3).join()))continue;m.d.set(src.d.subarray(p,p+4),q)}};
  take(S.crop(frame('blue_idle',i)),0,(x,y)=>face[0].d[at(m,x,y)+3]);
  take(S.crop(frame('blue_fireball_cast',i)),move[i],(x,y,c)=>x>64||own.has(c)); // рука там вытянута вперёд, видно пламя под левой
  // Последние дырки под руками закрывает ближайшее пламя того же столбца
  for(let x=0;x<F;x++){
    const rows=[];for(let y=0;y<F;y++)if(m.d[at(m,x,y)+3])rows.push(y);
    if(rows.length<9)continue;
    for(let y=rows[0]+12;y<rows.at(-1);y++)if(!m.d[at(m,x,y)+3]){const q=at(m,x,y-1);if(m.d[q+3])m.d.set(m.d.subarray(q,q+4),at(m,x,y))}
  }
  return m;
})();
function glowing(m){
  const near=(t,x,y)=>[[-1,0],[1,0],[0,-1],[0,1]].some(([a,b])=>{const p=at(m,x+a,y+b);return p>=0&&t(m.d[p+3])});
  for(const [c,a,t] of [['47bcff',0xb4,v=>v===255],['196cff',0x50,v=>v===0xb4]]){
    const list=[];for(let y=1;y<m.h-1;y++)for(let x=1;x<m.w-1;x++)if(!m.d[at(m,x,y)+3]&&near(t,x,y))list.push(at(m,x,y));
    for(const p of list){m.d.set(hex(c),p);m.d[p+3]=a}
  }
  return m;
}
function bluer(m,i,dx,dy){
  const o=image(m.w,m.h),a=aura(i%8);lay(o,a,dx,dy);
  for(let p=0;p<m.d.length;p+=4)if(m.d[p+3]){const c=BLUE.get(code(m.d,p));o.d.set(c||m.d.subarray(p,p+3),p);o.d[p+3]=255}
  return glowing(o);
}

// ---------- Движения. Углы косы и сдвиги тела сняты с авторских кадров ----------
const SWEEP=[[-60,0],[-96,-3],[-132,-5],[-63,0],[7,7],[53,6],[31,4],[-16,1]];
const CAST=[[0,14],[-3,16],[-5,18],[0,20],[7,20],[6,18],[4,16],[1,14]],BALL=[1.6,3.2,4.6,7,7.4],BALL_AT=[20,25,31,38,41];
const WAVE=[[null,0,44],[-33,-1,42],[-67,-3,40],[-110,-5,40],[-115,-5,40],[-39,0,41],[44,6,52],[45,6,52],[43,4,51],[42,3,50],[31,2,46],[8,1,44],[-16,0,42],[-35,0,42],[-48,0,41],[null,0,44]];
const CHOP={down:[-80,82],downright:[-105,60],upright:[-165,-32],up:[-205,-78]}; // замах через голову и удар в пол перед собой

function scene(view,i,{dx=0,dy=0,staff,cast,blue,free,under,over}={}){
  const V=VIEWS[view],m=image(...R.SIZE),b=body(view,i),t=TOP[i%8]+dy,cx=64+dx,X0=cx+X,Y0=t+20.5+Y;
  const weapon=()=>{
    const a=staff*PI/180,hand=[X0+cos(a)*14,Y0+sin(a)*14];
    arm(m,[X0+(cos(a)<-.2?-5:5),Y0-2],hand);
    draw(m,SCYTHE,joint(GRIP,{x:cx-GRIP[0],y:t+20.5-GRIP[1],r:staff-LEVEL}),X,Y);
  };
  const reach=()=>{const a=V.turn*PI/180,[u,w]=[cos(a),sin(a)];
    for(const s of V.back?[1,-1]:[-1,1])arm(m,[X0+u*3-w*s*5,Y0-2+abs(u)*s*2],[X0+u*cast-w*s*4.2,Y0-1+w*cast*.86+u*s*4.2]);
  };
  const act=()=>{if(staff!==undefined)weapon();if(cast!==undefined)reach()};
  const far=V.back&&(cast!==undefined||sin((staff||0)*PI/180)<.35);
  under?.(m);if(far)act();
  lay(m,b.trunk,dx,dy);
  if(cast===undefined){ // левая рука висит, правая занята косой
    if(staff===undefined)lay(m,b.arms,dx,dy);
    else{const o=image(F,F),right=cos(staff*PI/180)>-.2||V.back&&!V.c;for(let y=0;y<F;y++)for(let x=0;x<F;x++){const p=4*(y*F+x);if(b.arms.d[p+3]&&(right?x<64:x>64))o.d.set(b.arms.d.subarray(p,p+4),p)}lay(m,o,dx,dy)}
  }
  if(!far)act();over?.(m);
  return blue?bluer(m,i,dx,dy):m;
}
const arc=(m,view,dx,dy,i,a)=>{ // огненный след за лезвием
  const c=[64+dx+4+X,TOP[i%8]+dy+23+Y];
  S.arc(m,c[0],c[1],44,a-112,a-14,[[FLAME,255],[SUN,255]]);S.arc(m,c[0],c[1],43,a-62,a-14,[[FLAME,255],[SUN,255]]);
};
function clips(view){
  const V=VIEWS[view],a=V.turn*PI/180,[ux,uy]=[cos(a),sin(a)],{animations:A}=def,out={};
  const step=b=>({dx:round(b*V.c),dy:round(b*V.d*.6)});
  const add=(name,n,fn,more={})=>{const s=A[name];out[name+'_'+view]={frames:Array.from({length:n},(_,i)=>fn(i)),pivot:R.AT,frame_ms:s.frame_ms,loop:!!s.loop,...(s.events&&{events:s.events}),...more}};
  for(const blue of [false,true]){
    const N=blue?'blue_':'';
    add(N+'idle',8,i=>scene(view,i,{blue}));
    add(N+'fly',8,i=>scene(view,i,{blue,...step([0,2,3,2,0,-2,-3,-2][i]),under:m=>{for(let j=0;j<6;j++){ // угольки за спиной
      const v=(j-2.5)*8+G.hash(j,i)*3,u=-24-G.hash(i,j)*30,x=64+ux*u-uy*v+X,y=66+uy*u+ux*v+Y;B.stroke(m,[[x,y],[x-ux*4,y-uy*4]],FLAME)}}}));
    add(N+'scythe',8,i=>{const [q,b]=SWEEP[i],s=step(b),r=q+V.turn;return scene(view,i,{blue,...s,staff:r,under:m=>{if(i>2&&i<6)arc(m,view,s.dx,s.dy,i,r)}})});
    add(N+'fireball_cast',8,i=>{
      const [b,reach]=CAST[i],s=step(b),r=BALL[i],q=BALL_AT[i];
      const ball=m=>{
        if(!r)return;
        const x=64+s.dx+ux*q+X,y=TOP[i]+s.dy+19+uy*q+Y;
        if(r>2)for(let j=-2;j<3;j++){const w=j*r*.36,l=r*2.4-abs(j)*2.6;if(l>r)B.stroke(m,[[x-ux*l-uy*w,y-uy*l+ux*w],[x-uy*w,y+ux*w]],FLAME,j%2?1:2)}
        for(const [k,c] of r<2?[[1,PLUM],[.5,FLAME]]:[[1,PLUM],[.8,FLAME],[.56,SUN],[.32,PALE]])if(k*r>.7)for(let v=-9;v<10;v++)for(let u=-9;u<10;u++)if(Math.hypot(u,v)<=k*r)put(m,x+u,y+v,c);
      };
      return scene(view,i,{blue,...s,cast:reach,under:V.back?ball:undefined,over:V.back?undefined:ball});
    },{release_offset:[round(50*ux),round(50*uy)-1]});
    add(N+'flame_wave',16,i=>{
      const [q,b,top]=WAVE[i],s=step(b),k=q===null?0:(q+115)/159,[from,to]=CHOP[view],r=mix(from,to,k),dy=top-TOP[i%8]+(V.back?0:min(s.dy,3));
      const fire=m=>{
        if(i<6||i>14)return;
        const far=RUN[i-6],x=64+X+ux*far,y=64+Y+uy*far+16+28*V.c*V.c;
        for(const [dx,dy,c] of FIRES[i-6])put(m,x+dx,y+dy,c);
      };
      return scene(view,i,{blue,dx:s.dx,dy,staff:q===null?undefined:r,under:m=>{if(V.back)fire(m);if(i>4&&i<7)arc(m,view,s.dx,dy,i,r)},over:V.back?undefined:fire});
    });
    add(N+'hurt',8,i=>{
      const b=[0,-3,-5,-5,-5,-3,-1,0][i],s=step(b),x=64+s.dx+X,y=64+s.dy+Y;let m=scene(view,i,{blue,...s});
      const light=blue?BLUE.get(0xffbb61):SUN;
      if(i===1){m=S.flash(m,blue?[243,255,255]:PALE);S.rays(m,x,y,3,8,light)}
      if(i===2||i===3)S.rays(m,x,y,i===2?14:22,i===2?19:30,light);
      return m;
    });
  }
  const own=new Set([...BLUE.keys(),0]);
  const embers=(o,src)=>{for(let y=0;y<o.h;y++)for(let x=0;x<o.w;x++){const p=at(o,x,y);if(src.d[p+3]&&!own.has(code(src.d,p))&&!o.d[p+3])o.d.set(src.d.subarray(p,p+4),p)}return o};
  add('spawn',8,i=>i===7?scene(view,7):embers(i>2?dissolve(scene(view,i),1-(i-1.5)/5.5,hex('ffbb42'),-1):image(...R.SIZE),frame('spawn',i)));
  add('death',8,i=>i?embers(i<5?dissolve(scene(view,i),i/5.5,hex('ffbb42')):image(...R.SIZE),frame('death',i)):scene(view,0));
  // Кольцо холодного пламени поднимается и меняет облик, при остывании опускается: синее всегда под ним
  const FX=new Set([0x46dfff,0x2384ff,0xbfffff]);
  for(const [name,hot] of [['ignite',true],['cooldown',false]])add(name,8,i=>{
    const src=frame(name,i),ring=[];
    for(let y=0;y<src.h;y++)for(let x=0;x<src.w;x++){const p=at(src,x,y);if(src.d[p+3]===255&&code(src.d,p)===0x2384ff)ring.push(y)}
    const cold=scene(view,i),blue=scene(view,i,{blue:true});if(!ring.length)return (i>3)===hot?blue:cold;
    const line=ring.reduce((n,y)=>n+y,0)/ring.length,o=image(...R.SIZE);
    for(let y=0;y<o.h;y++)for(let x=0;x<o.w;x++){const p=at(o,x,y),s=y>line?blue:cold;if(s.d[p+3])o.d.set(s.d.subarray(p,p+4),p);
      if(src.d[p+3]===255&&FX.has(code(src.d,p)))o.d.set(src.d.subarray(p,p+4),p)}
    return o;
  });
  return out;
}
module.exports={kind:'fire_reaper',sheet:()=>Object.assign({},...Object.keys(VIEWS).map(clips))};
