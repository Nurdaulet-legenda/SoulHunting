'use strict';
const moonHero={
  title:'Лунный странник',hp:10,speed:138,
  story:'Оставил серп в отражении луны. Теперь серп всегда находит дорогу к нему.',
  dialogue:['«Я искал в воде полумесяц. Нашёл свой серп.»','«Он возвращается, даже когда луна уходит.»'],
  hint:'Шаг ведёт туда, куда целишься. Затмение на пять секунд замедляет противников.',
  skills:{
    primary:{key:'ЛКМ',name:'Серп',cd:0},
    secondary:{key:'ПКМ',name:'Лунный шаг',cd:1.9},
    special:{key:'Пробел',name:'Орбита',cd:4.5},
    super:{key:'E',name:'Затмение',cd:14}
  },
  showcase:['idle','cut','blink','orbit','eclipse','watch'],
  previewScale:{cut:1.5,blink:1.5,orbit:1.25,eclipse:1.2,watch:1.75}
};
const moonSkills={
  primary(p){
    startAction(p,'cut',{moveMul:.68,onFrame:f=>{if(f===8)hitCircle(p,30,0,32,2.8)}});
  },
  secondary(p){
    startAction(p,'blink',{moveMul:0,onFrame:f=>{
      if(f===4)p.invuln=.34;
      if(f!==7)return;
      const angle=Math.atan2(p.aim.y-p.y,p.aim.x-p.x);
      const distance=Math.min(115,distanceTo(p,p.aim));
      for(let i=0;i<24;i++)moveActor(p,Math.cos(angle)*distance/24,Math.sin(angle)*distance/24);
      burst(p.x,p.y,[198,178,255],20);hitCircle(p,0,0,33,3);
    }});
  },
  special(p){
    startAction(p,'orbit',{moveMul:.72,onFrame:f=>{
      if(f===4||f===11)hitCircle(p,0,0,60,4);
    }});
  },
  super(p){
    startAction(p,'eclipse',{onFrame:f=>{if(f===8)p.eclipse=5}});
  }
};
