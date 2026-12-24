'use strict';
let hall;
const gate={x:438,y:240};
const throne={x:320,y:204};
const distanceTo=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function inhabitant(kind,x,y){
  const a=makeActor(kind,x,y);
  play(a,'idle');
  a.timer=1; a.goal=x; a.home=x; a.flip=x>320;
  return a;
}
function enterHall(){
  closePage();
  G.state='hall'; G.run=null; G.shake=0;
  const residents=HERO_KINDS.filter(k=>k!==profile.hero&&(k!=='moon'||profile.wins)).map(resident);
  hall={p:inhabitant(profile.hero,320,286),residents,time:0,phase:0};
  startAction(hall.p,'spawn');
}
function resident(kind){
  return inhabitant(kind,{moon:201,fire_reaper:552,swamp_spirit:82}[kind],kind==='moon'?263:237);
}
function hallTarget(){
  const {p}=hall;
  const targets=[...hall.residents,throne,gate];
  return targets.filter(n=>distanceTo(p,n)<(n===gate?66:n===throne?53:60))
    .sort((a,b)=>distanceTo(p,a)-distanceTo(p,b))[0];
}
function talk(npc){
  const moon=npc.kind==='moon',fire=npc.kind==='fire_reaper';
  openPage(HEROES[npc.kind].title,[
    ['Принять облик',()=>{
      closePage();hall.phase=.95;hall.chosen=npc;
      startAction(hall.p,'death');
    }],['Оставить духа',closePage]
  ],closePage,[
    moon?'«Я искал в воде полумесяц. Нашёл свой серп.»':fire?'«Когда пал двор, от него осталась горсть углей.»':'«Я помню каждого, кто не вернулся с переправы.»',
    moon?'«Он возвращается, даже когда луна уходит.»':fire?'«Один я держу в руке. Остальные спрятаны под водой.»':'«На дне до сих пор звонит их колокол.»','',
    Object.values(HEROES[npc.kind].skills).map(s=>s.name).join('   ·   '),
    moon?'Шаг к курсору. Затмение на пять секунд замедляет противников.':fire?'Огненный шар летит к курсору. Синее пламя усиливает урон.':'Атакуй из невидимости, чтобы нанести двойной урон.'
  ]);
}
function runes(){
  const choose=id=>{profile.rune=id;save();runes()};
  openPage('Руны памяти',[
    ['Река   ·   +2 энергии при старте',profile.ferryman?()=>choose('river'):null],
    ['Корона   ·   −1 с отката особого приёма',profile.crown?()=>choose('crown'):null],
    ['Снять руну',()=>choose(null)],
    ['Назад',throneMenu]
  ],throneMenu,[
    'Действует одна руна. Выбор сохраняется между походами.',
    'На оружии   ·   '+({river:'Река',crown:'Корона'}[profile.rune]||'нет руны'),'',
    (profile.ferryman?'◆':'◇')+'  Перевозчик   ·   Вернуться с победой и белым лотосом.',
    (profile.crown?'◆':'◇')+'  Цареубийца   ·   Победить Ирдена и покинуть двор.',
    (profile.wins?'◆':'◇')+'  Зов луны   ·   Завершить любую охоту и открыть Странника.'
  ]);
}
function throneMenu(){
  const k=profile.hero,rank=profile.ranks[k]||0,cost=4+rank*3;
  openPage('Память престола',[
    [rank===5?'Дар раскрыт':'Укрепить духа   ·   '+cost+' душ',rank<5&&profile.bank>=cost?()=>{
      profile.bank-=cost; profile.ranks[k]=rank+1; save(); throneMenu()
    }:null],
    ['Закалка   ·   +10% урона за 8 душ',profile.bank>=8&&!(profile.blades?.[k]>=3)?forge:null],
    ['Разжечь очаг   ·   12 душ',!profile.hearth&&profile.bank>=12?restoreHall:null],
    ['Достижения и руны',runes],
    ['Назад',closePage]
  ],closePage,[HEROES[k].title+'   ·   Ранг '+rank,'Свободных душ   '+profile.bank,'Уровень оружия   '+(profile.blades?.[k]||0)+' / 3',
    profile.hearth?'Очаг горит. Каждый поход начинается с 3 энергии.':'Очаг даёт 3 энергии в начале каждого похода.',
    'Походы   '+profile.runs+'   ·   Победы   '+profile.wins,'Каждый ранг навсегда даёт 2 здоровья выбранному духу.']);
}
function hallAction(){
  if(hall.phase||hall.travel)return;
  const target=hallTarget();
  if(target?.kind)talk(target);
  else if(target===throne)throneMenu();
  else if(target===gate)journey();
}
function updateHall(dt){
  const {p,chosen:npc}=hall;
  hall.time+=dt;
  if(hall.travel){pullIntoGate(dt);return}
  if(hall.phase){
    hall.phase=Math.max(0,hall.phase-dt);
    if(!hall.phase){
      profile.hero=npc.kind; save();
      hall.p=inhabitant(npc.kind,p.x,p.y);
      const previous=resident(p.kind);
      hall.residents[hall.residents.indexOf(npc)]=previous;
      startAction(hall.p,'spawn');startAction(previous,'spawn');return;
    }
  }else{
    const ix=Number(down('KeyD')||down('ArrowRight'))-Number(down('KeyA')||down('ArrowLeft'));
    const iy=Number(down('KeyS')||down('ArrowDown'))-Number(down('KeyW')||down('ArrowUp'));
    const step=dt*152/(Math.hypot(ix,iy)||1);
    p.x=clamp(p.x+step*ix,28,612); p.y=clamp(p.y+step*iy,209,316);
    for(const npc of hall.residents)if(distanceTo(p,npc)<31){
      const angle=Math.atan2(p.y-npc.y,p.x-npc.x);
      p.x=npc.x+31*Math.cos(angle);p.y=clamp(npc.y+31*Math.sin(angle),209,316);
    }
    if(ix)p.flip=ix<0;
    if(ix||iy)p.action=null;
    if(!p.action)play(p,ix||iy?'fly':'idle');
  }
  tickAnim(p,dt);
  for(const n of hall.residents)updateResident(n,p,dt);
}
function updateResident(npc,p,dt){
  const near=hallTarget()===npc;
  if(near){npc.flip=p.x<npc.x;if(!npc.action)play(npc,'idle')}
  else if(!npc.action){
    npc.timer-=dt;
    if(npc.timer<=0){
      npc.timer=rand(2.3,4.7);
      npc.goal=npc.home+rand(-28,28);
      const action=npc.kind==='moon'?'watch':pick(npc.kind==='fire_reaper'?['scythe','fireball_cast','idle_front']:['vanish','slash','idle_front']);
      if(action==='idle_front'||action==='watch')play(npc,action);
      else startAction(npc,action,{onEnd:()=>{
        if(action==='vanish')startAction(npc,'reveal');
      }});
    }else if(Math.abs(npc.goal-npc.x)>1){
      npc.flip=npc.goal<npc.x;npc.x+=Math.sign(npc.goal-npc.x)*dt*25;play(npc,'fly');
    }else if(!['idle_front','watch'].includes(npc.anim.name))play(npc,'idle');
  }
  tickAnim(npc,dt);
}
function drawHall(c){
  const {p,residents,time:t}=hall,target=hallTarget();
  c.imageSmoothingEnabled=true; c.drawImage(G.hall,0,0,640,360); c.imageSmoothingEnabled=false;
  glow(c,586,162,43,'#ff8c28',.26+.1*Math.sin(15*t));
  glow(c,67,180,45,'#64ffd0',.24+.09*Math.cos(4*t));
  if(options.detail){
    for(const x of [13,124,516,628])glow(c,x,120,24,'#c478ff',.36+.13*Math.sin(t*9+x));
    for(let i=0;i<17*options.particles;i++){
      const heat=i%2===0;
      const x=(heat?585:65)+Math.sin(i*39+t*.93)*(heat?20:38);
      const y=heat?174-(t*22+i*17)%46:166+Math.sin(i+t*1.5)*21;
      gem(c,x,y,1.7,heat?gold:frost);
    }
  }
  motes(c,t);
  if(profile.hearth){
    glow(c,320,125,49,'#ffc952',.65);gem(c,320,125+3*Math.sin(t*3),14,gold);
  }
  drawGate(c,t,target===gate);
  for(const a of [...residents,p].sort((a,b)=>a.y-b.y)){
    const sy=a.y-36+Math.sin(t*2+a.home)*2, scale=a.scale;
    mist(c,a.x,a.y,26,6,.32);
    glow(c,a.x,sy,38,a.kind==='swamp_spirit'?'#67e8d4':'#ff7842',.28);
    const frame=frameRect(a.def,a.anim.name,frameOf(a));
    drawSprite(c,frame,a.x,sy,a.flip,scale,1,false);
    if(a===p&&!hall.travel)gem(c,a.x,sy-38,6);
  }
  if(page)return;
  const shade=c.createLinearGradient(0,0,0,70);
  shade.addColorStop(0,'#020517ed');shade.addColorStop(1,'#02051700');
  c.fillStyle=shade;c.fillRect(0,0,640,70);
  label(c,'Тронный зал забытых душ',320,19,14);rule(c,320,33,89);
  label(c,HEROES[p.kind].title,14,18,11,frost,'Georgia','left');
  label(c,profile.bank+' душ',625,18,11,gold,'Georgia','right');
  if(hall.travel)return;
  for(const [a,name,y] of [...residents.map(n=>[n,HEROES[n.kind].title,n.kind==='moon'?170:145]),[throne,'Престол',179],[gate,'Портал',112]]){
    const active=a===target;
    const x=a.kind?clamp(a.x,91,549):a.x;
    c.save();c.translate(x,y);c.scale(1,.24);glow(c,0,0,85,'#030818',.96);c.restore();
    label(c,(active?'['+keyName('KeyF')+']  ':'')+name,x,y,active?12:10,active?frost:pearl);
  }
  c.fillStyle='#03091be0';c.fillRect(0,330,640,30);
  const hint=target?.kind?'Говорить и сменить облик':target===throne?'Улучшить духа':target===gate?'Выбрать путь':null;
  label(c,hint?keyName('KeyF')+'   ·   '+hint:'WASD / стрелки — движение     '+keyName('KeyF')+' — действие     Esc — пауза',320,345,11,hint?frost:pearl,'Segoe UI');
}
function pauseGame(){
  openPage('Пауза',[
    ['Продолжить',closePage],['Настройки',()=>settings(pauseGame)],
    G.run?['Вернуться с половиной душ',()=>finishRun(false)]:
      ['Главное меню',()=>{closePage();transition(titleScreen)}]
  ],closePage);
}
