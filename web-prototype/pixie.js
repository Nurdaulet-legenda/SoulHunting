'use strict';
// Pixie — главный герой. Лист собирает art/source/pixie.js из авторской гифки.
const pixieHero={
  title:'Pixie',hp:11,speed:132,flash:'#ff7f9fd9',
  story:'Белый огонёк с кристаллом. Ведёт потерянные души домой.',
  dialogue:['«Я свечу, чтобы души не заблудились в тумане.»','«Возьми мой огонёк. Вместе не страшно.»'],
  hint:'Искры летят туда, куда целишься. Во время вспышки удары проходят мимо.',
  skills:{
    primary:{key:'ЛКМ',name:'Искра',cd:.05},
    secondary:{key:'ПКМ',name:'Комета',cd:1.6},
    special:{key:'Пробел',name:'Вспышка',cd:4.5},
    super:{key:'E',name:'Сияние',cd:14}
  },
  showcase:['idle','fly','spark','comet','nova','shine','hurt','death','spawn'],
  previewScale:{nova:1.75,death:1.75,spawn:1.5}
};
const NOVA_REACH=50;
const pixieSkills={
  // Звезда летит к курсору. Во время «Сияния» их три.
  primary(p){
    startAction(p,'spark',{moveMul:.75,onFrame:f=>{
      if(f!==2)return;
      const x=p.x+(p.flip?-16:16),y=p.y-2,angle=Math.atan2(p.aim.y-y,p.aim.x-x);
      for(const k of p.shine>0?[-.2,0,.2]:[0])shootFireball(p,x,y,angle+k,{speed:310,dmg:1.6});
      for(const b of G.projectiles)if(b.def===p.def&&!b.star){b.star=true;b.rgb=[120,245,245];b.life=.85}
    }});
  },
  // Полёт к курсору сквозь врагов, каждый получает урон один раз
  secondary(p){
    const angle=Math.atan2(p.aim.y-p.y,p.aim.x-p.x),hit=new Set();
    startAction(p,'comet',{moveMul:0,update:(dt,f)=>{
      if(f<1||f>6)return;
      moveActor(p,Math.cos(angle)*330*dt,Math.sin(angle)*330*dt);
      burst(p.x,p.y+4,[140,250,250],1);
      for(const e of G.enemies)if(alive(e)&&!hit.has(e)&&dist(p.x,bodyY(p),e.x,bodyY(e))<18+bodyR(e)){
        hit.add(e);hurt(e,3,p.x,p.y,p);
      }
    }});
  },
  // Pixie сжимается в звезду, пока её нет, удары проходят мимо. Кольцо ранит всех вокруг.
  special(p){
    startAction(p,'nova',{moveMul:.2,onFrame:f=>{
      if(f===3)p.invuln=Math.max(p.invuln,.42);
      if(f===7){hitCircle(p,0,0,NOVA_REACH,4);burst(p.x,p.y,[160,255,250],26)}
    }});
  },
  super(p){startAction(p,'shine',{moveMul:.5,onEnd:()=>{p.shine=6}})}
};
function drawStar(c,b){
  const x=Math.round(b.x),y=Math.round(b.y),k=Math.floor(b.t*14)%2;
  c.fillStyle='#10132c';c.fillRect(x-2,y-6,5,13);c.fillRect(x-6,y-2,13,5);
  c.fillStyle='#65fff5';c.fillRect(x-1,y-5,3,11);c.fillRect(x-5,y-1,11,3);c.fillRect(x-2,y-2,5,5);
  c.fillStyle='#ffffff';c.fillRect(x,y-4-k,1,9+2*k);c.fillRect(x-4-k,y,9+2*k,1);c.fillRect(x-1,y-1,3,3);
}
