'use strict';
// Набор «Стражи» из Guardians-128.zip: герой Ратмир и четыре монстра.
// Движения рисует art/source/guardians.js, номера кадров ударов лежат в extra.json (events).

// ---------- Ратмир ----------
const ratmirHero={
  title:'Ратмир',hp:12,speed:102,feet:33,size:.88, // size уменьшает рисунок, дальность меча и шаг
  animations:{fly:'run'},
  story:'Король-берсерк. Чем глубже рана, тем тяжелее его меч.',
  dialogue:['«Корону не снимаю. Под ней я помню, за кого дерусь.»','«Манекен уже сдался. Веди к тем, кто ещё нет.»'],
  hint:'Чем меньше здоровья, тем сильнее удар. Сдаваться рано, лечиться можно позже.',
  skills:{
    primary:{key:'ЛКМ',name:'Рубка',cd:0},
    secondary:{key:'ПКМ',name:'Прорыв',cd:2.6},
    special:{key:'Пробел',name:'Жернов',cd:5},
    super:{key:'E',name:'Ярость',cd:18}
  },
  showcase:['idle','run','slash','rise','breach','whirl','rage','hurt','death'],
  previewScale:{idle:1.15,run:1,slash:.9,rise:.9,breach:.8,whirl:.75,rage:.9,hurt:1,death:.8}
};
const RAGE=7,REACH=ratmirHero.size;
// Раны дают до +40% урона, ярость ещё в 1,4 раза
const wrath=p=>(1+.4*(1-Math.max(0,p.hp)/p.maxHp))*(p.rage>0?1.4:1);
const ratmirSkills={
  // Удары чередуются: сверху вниз и обратно
  primary(p){
    p.upward=!p.upward;
    startAction(p,p.upward?'slash':'rise',{moveMul:.6,onFrame:f=>{
      if(f===animInfo(p).events.hit)hitCircle(p,44*REACH,-4,40*REACH,2.8);
    }});
  },
  // Бросок вперёд с мечом: каждый враг на пути ранен один раз
  secondary(p){
    const angle=Math.atan2(p.aim.y-p.y,p.aim.x-p.x),cos=Math.cos(angle),sin=Math.sin(angle),hit=new Set();
    startAction(p,'breach',{moveMul:0,update:(dt,f)=>{
      const {on,off}=animInfo(p).events;
      if(f<on||f>off)return;
      moveActor(p,cos*360*dt,sin*360*dt);
      for(const e of G.enemies){
        const dx=e.x-p.x,dy=bodyY(e)-bodyY(p),along=clamp(dx*cos+dy*sin,0,62*REACH);
        if(alive(e)&&!hit.has(e)&&Math.hypot(dx-cos*along,dy-sin*along)<14+bodyR(e)){hit.add(e);hurt(e,4,p.x,p.y,p)}
      }
    }});
  },
  special(p){
    startAction(p,'whirl',{moveMul:.7,onFrame:f=>{
      if(animInfo(p).events.hit.includes(f))hitCircle(p,0,0,70*REACH,2.8);
    }});
  },
  super(p){
    startAction(p,'rage',{moveMul:.2,onFrame:f=>{
      if(f!==animInfo(p).events.roar)return;
      p.rage=RAGE;G.shake=Math.max(G.shake,5);
      burst(p.x,p.y,[255,110,70],26);hitCircle(p,0,0,58*REACH,1);
    }});
  }
};

// ---------- Монстры ----------
// near — подходит вплотную, range — держится на расстоянии. stats зависят от номера комнаты.
const MOBS={
  night_hook:{title:'Ночной ловец',feet:33,animations:{fly:'run'},near:40,blood:[95,220,230],drop:'root',
    stats:n=>({hp:5+n,speed:72}),attack:hookAttack},
  scarlet_bell:{title:'Алый звонарь',feet:33,animations:{fly:'run'},range:165,blood:[255,130,70],drop:'ember',
    stats:n=>({hp:4+n,speed:50}),attack:chimeAttack},
  grave_moth:{title:'Могильная моль',animations:{fly:'run'},range:125,blood:[196,130,240],drop:'root',
    stats:n=>({hp:3+n,speed:86}),attack:mothAttack},
  root_maw:{title:'Корнеед',feet:33,animations:{fly:'run'},near:46,blood:[150,214,90],drop:'root',
    stats:n=>({hp:12+n*1.5,speed:38,body:20}),attack:mawAttack}
};
const castOf=a=>HEROES[a.kind]||MOBS[a.kind];
const mobStats=(kind,n)=>({team:'enemy',...MOBS[kind].stats(n)});
// Удар перед собой с предупреждением на полу: кадр попадания берём из листа
function mobSwing(e,name,x,r,dmg){
  startAction(e,name,{moveMul:.15,onFrame:f=>{if(f===animInfo(e).events.hit)hitCircle(e,x,-4,r,dmg)}});
}
// Направление атаки следит за игроком только в начале замаха, дальше можно уйти
const takeAim=e=>(_,f)=>{if(f<=2)e.aimed=Math.atan2(bodyY(G.player)-bodyY(e),G.player.x-e.x)};

// Ночной ловец бросает крюк и подтягивает к себе
const HOOK_REACH=180;
function hookAttack(e,p,d,dx,dy){
  if(d<54){mobSwing(e,'strike',30,34,1);e.cd=rand(1.1,1.6);return true}
  if(d>70&&d<HOOK_REACH-10&&e.cd2<=0&&mixtureReaches(e,p)){
    startAction(e,'cast',{moveMul:0,update:takeAim(e),onFrame:f=>{if(f===animInfo(e).events.release)throwHook(e)}});
    e.cd2=rand(3.4,4.6);e.cd=1.3;
    return true;
  }
  return false;
}
function throwHook(e){
  G.projectiles.push({tick:hookTick,draw:drawHook,src:e,def:e.def,x:e.x+Math.cos(e.aimed)*24,y:bodyY(e)+Math.sin(e.aimed)*24,
    gy:FOOT,ang:e.aimed,far:24,t:0});
}
function hookTick(b,dt){
  const e=b.src,p=G.player;
  b.t+=dt;
  if(!alive(e)){b.dead=true;burst(b.x,b.y,[95,220,230],8);return}
  if(b.back){
    const dx=e.x-b.x,dy=bodyY(e)-b.y,d=Math.hypot(dx,dy);
    if(d<20){b.dead=true;return}
    b.x+=dx/d*430*dt;b.y+=dy/d*430*dt;
    return;
  }
  b.x+=Math.cos(b.ang)*320*dt;b.y+=Math.sin(b.ang)*320*dt;b.far+=320*dt;
  if(b.far>HOOK_REACH||solidPx(b.x,b.y+b.gy)){b.back=true;return}
  // Точка удара — за спиной игрока, поэтому толчок тянет его к Ловцу
  if(alive(p)&&dist(b.x,b.y,p.x,bodyY(p))<9+bodyR(p)&&hurt(p,1,2*p.x-e.x,2*p.y-e.y,e)){
    b.back=true;p.kbx*=3.2;p.kby*=3.2;
    voiceOf(e,'pull');
  }
}
function drawHook(c,b){
  const e=b.src,x=e.x+(e.flip?-1:1)*20,y=e.y-2,dx=b.x-x,dy=b.y-y,n=Math.floor(Math.hypot(dx,dy)/6);
  for(let i=1;i<n;i++){
    const u=x+dx*i/n,v=y+dy*i/n+Math.sin(i/n*Math.PI)*5;
    c.fillStyle='#0b0912';c.fillRect(Math.round(u)-2,Math.round(v)-1,4,3);
    c.fillStyle=i%2?'#6f9fc4':'#33547f';c.fillRect(Math.round(u)-1,Math.round(v),2,1);
  }
  glow(c,b.x,b.y,16,'#5fe0e6',.35);
  const a=b.def.animations.hook_fly;
  drawSprite(c,frameRect(b.def,'hook_fly',Math.floor(b.t*1000/a.frame_ms)%a.frames),b.x,b.y,Math.cos(b.ang)<0,1,1,false);
}

// Алый звонарь: три удара колокольчика, каждый посылает волну звона
function chimeAttack(e,p,d){
  if(d<50){mobSwing(e,'mace',28,32,1);e.cd=rand(1.3,1.9);return true}
  if(d<320){
    startAction(e,'ring',{moveMul:0,onFrame:f=>{
      const n=animInfo(e).events.ring.indexOf(f);
      if(n<0)return;
      const x=e.x+(e.flip?-1:1)*26,y=e.y-18,angle=Math.atan2(bodyY(p)-y,p.x-x)+[0,.24,-.24][n]*e.strafe;
      G.projectiles.push({x,y,gy:FOOT+16,ang:angle,scale:1,def:e.def,fly:'note_fly',voice:'scarlet_bell.burst',t:0,
        vx:Math.cos(angle)*138,vy:Math.sin(angle)*138,r:6,dmg:1,team:'enemy',life:2.4,rgb:[255,196,96]});
    }});
    e.cd=rand(2.4,3.2);
    return true;
  }
  return false;
}

// Могильная моль складывает крылья и проносится сквозь игрока
const DIVE=205;
function mothAttack(e,p,d){
  if(d>DIVE-15||!mixtureReaches(e,p))return false;
  let hit=false;
  const aim=takeAim(e);
  startAction(e,'dive',{moveMul:0,update:(dt,f)=>{
    const {on,off}=animInfo(e).events;
    aim(dt,f);
    if(f<on||f>off)return;
    const step=DIVE/((off-on+1)*animInfo(e).frame_ms/1000)*dt;
    moveActor(e,Math.cos(e.aimed)*step,Math.sin(e.aimed)*step);
    if(!hit&&alive(p)&&dist(e.x,bodyY(e),p.x,bodyY(p))<10+bodyR(p))hit=hurt(p,1,e.x,e.y,e);
  }});
  e.cd=rand(1.9,2.9);
  return true;
}

// Корнеед кусает вблизи, издали бьёт лапами: корни бегут к игроку
const ROOT_SIZE=28;
function mawAttack(e,p,d){
  if(d<60){mobSwing(e,'bite',34,32,2);e.cd=rand(1.5,2.1);return true}
  if(d<250&&e.cd2<=0){
    startAction(e,'slam',{moveMul:0,onFrame:f=>{
      if(f!==animInfo(e).events.slam)return;
      G.shake=Math.max(G.shake,4);
      const x=e.x+(e.flip?-1:1)*30,y=e.y+FOOT,dx=p.x-x,dy=p.y+FOOT-y;
      [.4,.72,1].forEach((k,i)=>G.projectiles.push({tick:rootTick,draw:drawRootSign,src:e,def:e.def,x:x+dx*k,y:y+dy*k,gy:-90,t:.42+i*.17,full:.42+i*.17}));
    }});
    e.cd2=rand(3.6,4.8);e.cd=1.2;
    return true;
  }
  return false;
}
function rootTick(b,dt){
  b.t-=dt;
  if(b.t>0)return;
  b.dead=true;
  if(solidPx(b.x,b.y))return;
  G.effects.push({def:b.def,name:'roots',t:0,x:b.x,y:b.y,gy:6,ang:0,scale:1});
  burst(b.x,b.y-8,[150,190,90],10);
  sfx('root_maw.roots',{at:b});
  if(footDistance(b)<ROOT_SIZE)hurt(G.player,1,b.x,b.y-FOOT,b.src);
}
function drawRootSign(c,b){
  const k=clamp(1-b.t/b.full,0,1);
  c.save();c.fillStyle=`rgba(120,150,60,${.1+.2*k})`;c.strokeStyle='#b9dc6a';c.lineWidth=1;
  c.beginPath();c.ellipse(b.x,b.y,ROOT_SIZE,ROOT_SIZE*.72,0,0,7);c.fill();c.stroke();
  c.beginPath();c.ellipse(b.x,b.y,ROOT_SIZE*(1-k),ROOT_SIZE*.72*(1-k),0,0,7);c.stroke();c.restore();
}

// Предупреждения на полу: куда полетит крюк и моль, куда придётся удар
function drawMobSigns(c){
  for(const e of G.enemies){
    const name=e.action?.name,events=MOBS[e.kind]&&animInfo(e).events;
    if(!events||!alive(e))continue;
    const f=frameOf(e),k=f/(events.hit||events.release||events.on||1);
    if(k>=1)continue;
    if(events.hit){
      const x=e.x+(e.flip?-1:1)*32;
      c.strokeStyle='#ff926b';c.lineWidth=1;
      c.beginPath();c.ellipse(x,e.y+FOOT,38,12,0,0,7);c.stroke();
      gem(c,e.x,e.y-52,7,'#ff8754');
    }else if(name==='cast'||name==='dive'){
      if(e.aimed===undefined)continue;
      const reach=soundPath(e.x,e.y+FOOT,e.aimed,name==='cast'?HOOK_REACH:DIVE),wide=name==='cast'?5:11;
      c.save();c.translate(e.x,e.y+FOOT);c.rotate(e.aimed);
      c.globalAlpha=.25+.5*k;c.strokeStyle=name==='cast'?'#7fe9ec':'#d79bff';c.lineWidth=1;
      c.beginPath();c.moveTo(16,-wide);c.lineTo(reach,-wide);c.moveTo(16,wide);c.lineTo(reach,wide);c.stroke();
      for(let x=24+(G.time*90)%22;x<reach-6;x+=22){c.beginPath();c.moveTo(x-4,-wide+2);c.lineTo(x+2,0);c.lineTo(x-4,wide-2);c.stroke()}
      c.restore();
    }
  }
}
