'use strict';
const traits={
  pixie:'Лёгкое пламя   ·   рывок перезаряжается быстрее',
  alchemist:'Полевая медицина   ·   распыление лечит при первом попадании',
  moon:'Серебряный край   ·   каждый третий удар критический',
  crown_knight:'Кровь короля   ·   раны прибавляют до 40% урона'
};
const fragments={
  ember:['Уголь горна','После удара цель горит 2 секунды.'],
  root:['Тина','Попадания замедляют врага на 45%.'],
  echo:['Эхо звонаря','Рывок оставляет взрывающегося двойника.'],
  curse:['Шип присяги','Критический удар восстанавливает 1 здоровье.'],
};
const soulKinds=['обычная','огненная','болотная','проклятая','древняя','босса'];
function soulKind(t,i){
  if(t.boss)return i===0?5:i<4?4:0;
  if(G.roomNo===4&&!i)return 3;
  return i?0:t.kind==='fire_reaper'||t.kind==='scarlet_bell'?1:2;
}
function takeSoul(s){
  G.soulsCount++;
  soulSound();
  const r=G.run;
  if(!r)return;
  const type=s.type;
  r.types[type]=(r.types[type]||0)+1;
  const p=G.player;
  p.energy=Math.min(8,p.energy+1);
  if(type===4)p.cds.super=Math.max(0,p.cds.super-1.5);
  if(type===5)p.hp=Math.min(p.maxHp,p.hp+2);
}
function drainSouls(){
  for(const s of G.souls)takeSoul(s);
  G.souls=[];
}
function inventory(){
  const p=G.player,r=G.run;
  openPage('Память охоты',[['Назад',closePage]],closePage,[
    HEROES[p.kind].title+'   ·   '+traits[p.kind],
    gear[r.gear]+(r.gear?'   ·   +20% урона':'   ·   +4 здоровья')+(r.lotus?'   ·   Белый лотос +3':''),
    'Добыто душ за поход',
    soulKinds.map((name,i)=>name+' '+(r.types[i]||0)).join('    '),
    (touch.on?'Крест':keyName('KeyR'))+'   ·   3 энергии за 3 здоровья. Древние души ускоряют возврат силы.',
    '',
    ...r.fragments.map(id=>fragments[id].join('    ')),
    !r.fragments.length?'Фрагменты хранятся до возвращения в зал.':'',
    touch.on?'Прицел сам находит врага. Потяни кнопку удара, чтобы целиться самому.':'ЛКМ и ПКМ — атаки. '+keyName('Space')+' — особый приём. '+keyName('KeyE')+' — сила.'
  ]);
}
function extract(){
  const r=G.run;
  const ids=Object.keys(fragments).filter(k=>r.drops.has(k)&&!r.fragments.includes(k));
  if(!ids.length)return;
  openPage('Извлечение памяти',[
    ...ids.map(id=>[fragments[id][0],()=>{
      r.fragments.push(id); sfx('world.weave'); closePage();showMessage('Вплетено в оружие   ·   '+fragments[id][0])
    }]),['Уйти без фрагмента',closePage]
  ],closePage,['Одно воспоминание побеждённых духов останется с тобой до конца похода.','',
    ...ids.map(id=>fragments[id].join('    '))]);
}
function empower(p,t,d){
  const r=G.run;
  p.chain=p.comboT>0?p.chain+1:1;p.comboT=1.65;
  p.strikes++;
  if(p.chain%3===0||Math.random()<.08||(p.kind==='moon'&&p.strikes%3===0)){
    d*=1.65;addText(t.x,t.y-49,'КРИТ',[255,200,95]);
    sfx('world.crit',{at:t});
    if(r.fragments.includes('curse'))p.hp=Math.min(p.maxHp,p.hp+1);
  }
  if(r.fragments.includes('root'))t.root=1.7;
  if(r.fragments.includes('ember')){t.burn=2;t.emberTick=.47}
  G.stop=.038;
  return d*(1+.1*(profile.blades?.[p.kind]||0));
}
function afflict(e,dt){
  if(!alive(e))return;
  if(e.root>0)e.root-=dt;
  if(e.burn>0){
    e.burn-=dt; e.emberTick-=dt;
    if(e.emberTick<=0){
      e.emberTick=.5; e.hp-=.5;
      addText(e.x,e.y-19,'−0.5',[255,143,92]);
      if(e.hp<=0)kill(e);
    }
  }
}
function spiritTick(p,dt,ix,iy){
  p.recover=Math.max(0,p.recover-dt);p.comboT-=dt;
  p.eclipse=Math.max(0,p.eclipse-dt);
  if(p.echo){
    p.echo.left-=dt;
    if(p.echo.left<=0){
      const a=p.echo;p.echo=null;
      burst(a.x,a.y,[143,247,255],32);
      sfx('world.echo',{at:a});
      for(const e of G.enemies)if(alive(e)&&distanceTo(e,a)<78)hurt(e,4,a.x,a.y,p);
    }
  }
  if(!p.spawning&&recently('ShiftLeft',.15)&&!p.recover){
    pressedAt.ShiftLeft=-9;
    voiceOf(p,'dash');
    p.dash=.17; p.recover=p.kind==='pixie'?.92:1.32;
    p.invuln=Math.max(p.invuln,.24);
    [p.dx,p.dy]=ix||iy?[ix,iy]:facing(p);
    if(G.run.fragments.includes('echo'))p.echo={x:p.x,y:p.y,left:.62};
  }
  if(p.dash>0){
    const speed=Math.min(dt,p.dash)*440;
    moveActor(p,p.dx*speed,p.dy*speed); p.dash-=dt;
    burst(p.x,p.y,[143,240,241],2);
  }
}
function heal(){
  const p=G.player;
  if(p.energy<3){showMessage('Нужно 3 энергии душ');return}
  if(p.hp>=p.maxHp)return;
  p.energy-=3;p.hp=Math.min(p.maxHp,p.hp+3);burst(p.x,p.y,[87,255,156],20);sfx('world.heal');
}
function drawPowers(c){
  const p=G.player;
  if(p.echo)drawSprite(c,frameRect(p.def,sideAnim(p,'idle'),0),p.echo.x,p.echo.y+actorY(p)-p.y,mirrored(p),sizeOf(p),.55,false);
  if(p.eclipse)glow(c,p.x,p.y,84,'#d7b3ff',.44);
  if(p.shine>0)glow(c,p.x,p.y,58,'#8ffcff',.4);
  for(const e of G.enemies)if(alive(e)){
    if(e.root>0)mist(c,e.x,e.y+38,31,9,.7);
    if(e.burn>0)glow(c,e.x,e.y,26,'#ff6c22',.64);
  }
}
function abilityMark(c,x,y,i,ready){
  c.save();c.translate(x,y);
  const color=ready?[frost,gold,'#a5afff','#edb3ff'][i]:dim;
  c.strokeStyle=color;c.lineWidth=1;
  if(i===0){
    c.rotate(.72);c.fillStyle=color;c.fillRect(-.7,-6,1.5,12);c.fillRect(-3,2,6,1);
  }else if(i===1){
    c.beginPath();c.arc(0,0,4,0,7);c.stroke();gem(c,0,0,3,color);
  }else if(i===2){
    for(const u of [-3,0,3])gem(c,u,0,u?4:8,color);
  }else{
    c.beginPath();c.arc(0,0,5,0,Math.PI);c.stroke();gem(c,0,-2,6,color);
  }
  c.restore();
}
function powerHud(c){
  const p=G.player;
  for(let i=0;i<8;i++)gem(c,18+i*9,62,7,i<p.energy?frost:'#486576');
  label(c,(touch.on?'':keyName('KeyR')+'  ')+'Лечение',125,62,9,p.energy>=3?frost:dim,'Segoe UI');
  if(!touch.on)label(c,keyName('ShiftLeft')+'   '+(p.recover?p.recover.toFixed(1):'Рывок'),61,337,11,p.recover?dim:frost);
  if(p.comboT>0&&p.chain>1)label(c,'× '+p.chain,...(touch.on?[206,20]:[593,337]),14,gold);
  if(p.eclipse)label(c,'Затмение  '+Math.ceil(p.eclipse),320,296,11);
  for(let i=0;i<G.run.fragments.length;i++)label(c,fragments[G.run.fragments[i]][0],17,80+i*13,9,frost,'Segoe UI','left');
}
function restoreHall(){
  profile.bank-=12;profile.hearth=1;save();sfx('world.boil');cauldronMenu();
}
function forge(){
  const k=profile.hero;
  profile.blades ||= {};
  profile.bank-=8; profile.blades[k]=(profile.blades[k]||0)+1;save();sfx('world.forge');armoryMenu();
}
