'use strict';
// Звонарь утопших. Кадры ударов заданы в art/source/bell.js, поле events.
// Опасность считается на полу, от точки ног. Рисунок предупреждения использует те же числа.
const TOLL_REACH=196, TOLL_SPEED=165, SWING={x:34,r:40};
const isBell=e=>e.kind==='bell_ringer';
const tolling=e=>e.action?.name==='toll';

// Сколько пикселей звон пройдёт в эту сторону до первой стены.
function soundPath(x,y,angle,max){
  const dx=Math.cos(angle)*4,dy=Math.sin(angle)*4;
  for(let d=4;d<max;d+=4)if(solidPx(x+dx*d/4,y+dy*d/4))return d;
  return max;
}
const soundRays=(x,y)=>Array.from({length:120},(_,i)=>soundPath(x,y,i*Math.PI/60,TOLL_REACH));

function ringBell(e){
  const x=e.x,y=e.y+FOOT;
  G.run.rings.push({x,y,r:14,rays:soundRays(x,y),src:e,passed:false});
  G.shake=Math.max(G.shake,3);
  burst(x,e.y-10,[255,205,110],16);
  voiceOf(e,e.enraged?'toll2':'toll',{drift:0});
}
function toll(e){
  startAction(e,'toll',{moveMul:0,onFrame:f=>{if(animInfo(e).events.ring.includes(f))ringBell(e)}});
  e.cd2=e.enraged?3.4:4.4; e.cd=1.5;
}
function swingClapper(e){
  startAction(e,'swing',{moveMul:.12,onFrame:f=>{
    if(f!==animInfo(e).events.hit)return;
    const p=G.player,x=e.x+(e.flip?-1:1)*SWING.x,y=e.y+FOOT;
    debugShape({type:'circle',x,y,r:SWING.r});
    burst(x,y-4,[255,205,110],10);
    if(alive(p)&&dist(x,y,p.x,p.y+FOOT)<SWING.r)hurt(p,1,e.x,e.y,e);
  }});
  e.cd=e.enraged?rand(.8,1.1):rand(1.2,1.6);
}
function bellAttack(e,p,d,dx,dy){
  if(e.cd2<=0&&d<TOLL_REACH-16){toll(e);return true}
  if(d<62&&Math.abs(dy)<34){swingClapper(e);return true}
  return false;
}
function breakBell(e){
  e.cd2=.2;e.cd=.35;
  startAction(e,'crack',{moveMul:0,onFrame:f=>{
    if(f!==5)return;
    G.shake=Math.max(G.shake,7);burst(e.x-8,e.y-14,[255,205,110],30);
  }});
}
// Кольцо задевает один раз, когда проходит через ноги. Рывок и колонна спасают.
function ringTick(dt){
  const r=G.run,p=G.player;
  for(const q of r.rings){
    const d=dist(q.x,q.y,p.x,p.y+FOOT);
    q.r+=TOLL_SPEED*dt;
    if(!q.passed&&q.r>=d){
      q.passed=true;
      if(d<TOLL_REACH&&soundPath(q.x,q.y,Math.atan2(p.y+FOOT-q.y,p.x-q.x),d+1)>d)hurt(p,2,q.x,q.y-FOOT,q.src);
    }
  }
  r.rings=r.rings.filter(q=>q.r<TOLL_REACH);
}
function soundLine(c,q,radius){
  c.beginPath();
  let pen=false;
  for(let i=0;i<=120;i++){
    const open=radius<=q.rays[i%120],a=i*Math.PI/60;
    if(open)c[pen?'lineTo':'moveTo'](q.x+Math.cos(a)*radius,q.y+Math.sin(a)*radius);
    pen=open;
  }
  c.stroke();
}
function drawBell(c,e){
  const f=frameOf(e),x=e.x,y=e.y+FOOT,hit=animInfo(e).events;
  c.save();
  if(tolling(e)&&f<hit.ring[0]){
    // Вся зона звона: контур повторяет стены, за колонной остаётся тень.
    const rays=soundRays(x,y),k=Math.min(1,e.anim.t/(hit.ring[0]*animInfo(e).frame_ms));
    c.beginPath();
    rays.forEach((d,i)=>c.lineTo(x+Math.cos(i*Math.PI/60)*d,y+Math.sin(i*Math.PI/60)*d));
    c.closePath();
    c.fillStyle='rgba(255,183,82,'+(.05+.1*k)+')';c.fill();
    c.strokeStyle='rgba(255,205,120,'+(.35+.5*k)+')';c.lineWidth=1;c.stroke();
    c.strokeStyle='rgba(255,241,196,'+(.25+.6*k)+')';
    soundLine(c,{x,y,rays},14+(1-k)*(TOLL_REACH-14));
  }
  if(e.action?.name==='swing'&&f<hit.hit){
    c.strokeStyle='#ff926b';c.fillStyle='rgba(255,120,70,.14)';c.lineWidth=1;
    c.beginPath();c.arc(x+(e.flip?-1:1)*SWING.x,y,SWING.r,0,7);c.fill();c.stroke();
  }
  c.restore();
}
function drawRings(c){
  c.save();
  for(const q of G.run.rings){
    const fade=clamp((TOLL_REACH-q.r)/50,0,1);
    for(const [back,width,color,alpha] of [[14,2,'#8d6036',.35],[7,3,'#d29c4e',.55],[0,3,'#ffc35c',.95],[-1,1,'#fff1c4',1]]){
      if(q.r-back<8)continue;
      c.globalAlpha=alpha*(.35+.65*fade);c.strokeStyle=color;c.lineWidth=width;
      soundLine(c,q,q.r-back);
    }
  }
  c.restore();
}

// ---------- Обход колонн ----------
// Волна расстояний от клетки игрока. Пересчитывается, когда он переходит в другую клетку.
let trail={room:null,cell:-1,steps:null};
function stepsToPlayer(){
  const r=G.room,cell=Math.floor((G.player.y+FOOT)/TILE)*r.w+Math.floor(G.player.x/TILE);
  if(trail.room===r&&trail.cell===cell)return trail.steps;
  const steps=new Int16Array(r.w*r.h).fill(-1),queue=[cell];
  steps[cell]=0;
  for(const i of queue)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const x=i%r.w+dx,y=Math.floor(i/r.w)+dy,j=y*r.w+x;
    if(!solidAt(x,y)&&steps[j]<0){steps[j]=steps[i]+1;queue.push(j)}
  }
  trail={room:r,cell,steps};
  return steps;
}
// Направление к игроку: прямо, если путь свободен, иначе через соседнюю клетку.
function pursue(e,p,dx,dy){
  if(e.scale!==1)return [dx,dy];
  const x=e.x,y=e.y+FOOT,d=dist(e.x,e.y,p.x,p.y);
  let clear=true;
  for(let k=8;k<d&&clear;k+=8)if(hitsWall(x+dx*k,y+dy*k,10))clear=false;
  if(clear)return [dx,dy];
  const steps=stepsToPlayer(),w=G.room.w,tx=Math.floor(x/TILE),ty=Math.floor(y/TILE);
  let best=steps[ty*w+tx],goal=null;
  if(best<0)return [dx,dy];
  for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
    if(solidAt(tx+u,ty+v))continue;
    const s=steps[(ty+v)*w+tx+u];
    if(s>=0&&s<best){best=s;goal=cellCenter([tx+u,ty+v])}
  }
  if(!goal)return [dx,dy];
  const gx=goal.x-x,gy=goal.y-y,g=Math.hypot(gx,gy)||1;
  return [gx/g,gy/g];
}
