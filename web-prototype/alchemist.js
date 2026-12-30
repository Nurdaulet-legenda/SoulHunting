'use strict';
// Мирон Медник. Движения, отдельная пробирка и оба облака лежат на одном листе.
const alchemistHero={
  sides:true,
  title:'Мирон Медник',hp:10,speed:122,feet:33,
  animations:{fly:'run',spawn:'inspect',death:'hurt'},
  story:'Полевой алхимик. Белая прядь осталась после первого опыта с эктоплазмой.',
  dialogue:['«Я алхимик. Видишь белую прядь? Первая пробирка с эктоплазмой.»',
    '«Вторую я уже научился бросать подальше.»'],
  hint:'Бросай реагент во врагов. Войди в живой туман, чтобы вернуть 3 здоровья.',
  skills:{
    primary:{key:'ЛКМ',name:'Реагент',cd:0},
    secondary:{key:'ПКМ',name:'Распыление',cd:3.5},
    special:{key:'Пробел',name:'Живой туман',cd:9},
    super:{key:'E',name:'Катализ',cd:18}
  },
  showcase:['idle','run','inspect','throw','spray','hurt'],
  previewScale:{spray:1,hurt:1.9}
};
const VIAL_RANGE=240, SPRAY_REACH=136, CATALYSIS=7;
// Пять нарисованных сторон от «вверх» до «вниз», влево отражаем. Пустая строка — авторский вид вбок.
// Ракурсы рисует art/source/alchemist.js, анимации называются idle_up, run_downright и так далее.
const SIDES=['up','upright','','downright','down'];
function turnTo(a,dx,dy){
  if(!HEROES[a.kind].sides){if(dx)a.flip=dx<0;return}
  if(Math.hypot(dx,dy)<.5)return;
  if(dx)a.flip=dx<0;
  const turn=Math.atan2(dy,Math.abs(dx))/(Math.PI/4)+2;
  // Небольшой запас, чтобы герой не дрожал на границе двух сторон
  if(Math.abs(turn-SIDES.indexOf(a.side||''))>.6)a.side=SIDES[Math.round(turn)];
}
const sideAnim=(a,name=a.anim.name)=>a.side&&a.def.animations[name+'_'+a.side]?name+'_'+a.side:name;
// Анфас и со спины рисунок не отражаем: лупа всегда на правом глазу
const mirrored=a=>a.side==='up'||a.side==='down'||noFlip(a.anim.name)?false:a.flip;
// Сопло распылителя относительно центра кадра
const MUZZLE={up:[-18,-26],upright:[27,-16],'':[30,0],downright:[24,16],down:[0,18]};

const alchemistSkills={
  primary(p){throwVial(p,false)},
  secondary(p){
    const hit=new Set(),{mist_on,mist_off}=p.def.animations.spray.events;
    const ax=p.aim.x-p.x,ay=p.aim.y-actorY(p);
    p.sprayAngle=Math.hypot(ax,ay)<12?(p.flip?Math.PI:0):Math.atan2(ay,ax);
    const cos=Math.cos(p.sprayAngle),sin=Math.sin(p.sprayAngle);
    startAction(p,'spray',{moveMul:.5,update:(_,f)=>{
      if(f<mist_on||f>mist_off)return;
      const reach=sprayReach(p,f);
      for(const e of G.enemies){
        const dx=e.x-p.x,dy=bodyY(e)-actorY(p),along=dx*cos+dy*sin;
        if(!alive(e)||hit.has(e)||along<0||along>reach+bodyR(e)||
          Math.abs(dy*cos-dx*sin)>16+bodyR(e)||!mixtureReaches(p,e))continue;
        if(hurt(e,4,p.x,p.y,p)){
          if(!hit.size)restoreHealth(p,1);
          hit.add(e);
        }
      }
    }});
  },
  special(p){throwVial(p,true)},
  super(p){
    startAction(p,'inspect',{moveMul:.75,onEnd:()=>{
      p.catalysis=CATALYSIS;voiceOf(p,'catalysis');
      burst(p.x,p.y,[255,196,80],18);
    }});
  }
};

function restoreHealth(p,amount){
  if(!alive(p)||p.hp>=p.maxHp)return;
  const gain=Math.min(amount,p.maxHp-p.hp);
  p.hp=Math.min(p.maxHp,p.hp+amount);
  addText(p.x,p.y-42,'+'+fmt(gain),[117,255,171]);
  burst(p.x,p.y,[117,255,171],10);
}

// Проекция на пол. Высота дуги влияет только на рисунок, за стену смесь не попадает.
function mixturePath(x,y,dx,dy){
  const steps=Math.ceil(Math.hypot(dx,dy)/3);
  for(let i=1;i<=steps;i++){
    if(solidPx(x+dx*i/steps,y+dy*i/steps))return (i-1)/steps;
  }
  return 1;
}
function mixtureReaches(a,b){
  return mixturePath(a.x,a.y+FOOT,b.x-a.x,b.y-a.y+FOOT*(b.scale-1))===1;
}
function sprayReach(p,f){
  const length=Math.min(SPRAY_REACH,32+(f-p.def.animations.spray.events.mist_on)*30);
  return length*mixturePath(p.x,p.y+FOOT,Math.cos(p.sprayAngle)*length,Math.sin(p.sprayAngle)*length);
}
function throwVial(p,healing){
  startAction(p,'throw',{moveMul:.7,lockFacing:false,healing,onFrame:f=>{
    if(f!==animInfo(p).events.release)return;
    p.action.lockFacing=true;
    const dx=p.aim.x-p.x,dy=p.aim.y-p.y;
    const range=Math.min(1,VIAL_RANGE/(Math.hypot(dx,dy)||1));
    const k=range*mixturePath(p.x,p.y+FOOT,dx*range,dy*range);
    const target={x:p.x+dx*k,y:p.y+dy*k};
    const x=p.x+(p.flip?-1:1),y=actorY(p)-26;
    const boosted=!healing&&p.catalysis>0;
    G.projectiles.push({
      vial:true,healing,def:p.def,flip:p.flip,target,x,y,gy:p.y+FOOT-y,
      startX:x,startY:y,ground:p.y+FOOT,t:0,duration:.24+distanceTo(p,target)/740,
      radius:healing?50:boosted?66:44,dmg:boosted?5.25:3.5,
      rgb:healing?[93,255,166]:boosted?[255,167,54]:[103,242,255]
    });
  }});
}
function updateVial(b,dt){
  b.t+=dt;
  const u=Math.min(1,b.t/b.duration),{x,y}=b.target;
  b.x=b.startX+(x-b.startX)*u;
  b.y=b.startY+(y+FOOT-b.startY)*u-120*u*(1-u);
  b.gy=b.ground+(y+FOOT-b.ground)*u-b.y;
  if(u<1)return;
  b.dead=true;
  burst(x,y+FOOT-6,b.rgb,22);
  sfx('alchemist.'+(b.healing?'mist':'shatter'),{at:b.target,rate:b.radius>50?.84:1});
  if(b.healing){
    G.effects.push({def:b.def,name:'heal_mist',t:0,x,y:y+FOOT-28,gy:28,scale:1,ang:0,
      center:b.target,radius:b.radius});
    return;
  }
  debugShape({type:'circle',x,y:y+FOOT,r:b.radius});
  for(const e of G.enemies){
    const distance=dist(x,y+FOOT,e.x,e.y+FOOT*e.scale);
    if(alive(e)&&distance<b.radius+bodyR(e)&&mixtureReaches(b.target,e)){
      hurt(e,b.dmg,x,y,G.player);
    }
  }
}
function updateHealingMist(fx){
  const a=fx.def.animations[fx.name],f=Math.floor(fx.t*1000/a.frame_ms),p=G.player;
  if(fx.used||f<a.events.heal_start||f>a.events.heal_end||!alive(p)||p.hp>=p.maxHp)return;
  if(distanceTo(fx.center,p)<=fx.radius&&mixtureReaches(fx.center,p)){
    restoreHealth(p,3);
    fx.used=true;
  }
}
function drawVial(c,b){
  const a=b.def.animations.vial,f=Math.floor(b.t*1000/a.frame_ms)%a.frames;
  c.strokeStyle=rgba(b.rgb,.65);c.lineWidth=1;
  c.beginPath();c.arc(b.target.x,b.target.y+FOOT,b.radius,0,Math.PI*2);c.stroke();
  glow(c,b.x,b.y,13,b.healing?'#5dffa6':'#67f2ff',.5);
  drawSprite(c,frameRect(b.def,'vial',f),b.x,b.y,b.flip,1,1,false);
}
function drawSpray(c,p,f){
  const {mist_on,mist_off}=p.def.animations.spray.events;
  if(f<mist_on||f>mist_off+1)return;
  // Облако тянется от сопла к точке на линии удара
  const cos=Math.cos(p.sprayAngle),sin=Math.sin(p.sprayAngle);
  const [side,my]=MUZZLE[p.side||''],mx=mirrored(p)?-side:side;
  c.save();
  c.translate(Math.round(p.x+mx),Math.round(actorY(p)+my));
  c.rotate(Math.atan2(sin*SPRAY_REACH-my,cos*SPRAY_REACH-mx));
  if(cos<0)c.scale(1,-1);
  c.beginPath();c.rect(-14,-64,Math.max(0,sprayReach(p,f)-mx*cos-my*sin)+14,128);c.clip();
  drawSprite(c,frameRect(p.def,'spray_mist',f),50,0,false,1,1,false);
  c.restore();
}
