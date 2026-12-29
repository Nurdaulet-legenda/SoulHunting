'use strict';
let hall;
// Фон зала — art/scenes/hall-2d-v2.png. Координаты сняты с рисунка в единицах экрана 640×360.
// x, y — где стоят ноги героя, reach — с какого расстояния работает F, ly — высота подписи.
const HERO_SIZE=.75;
const gate={name:'Врата прилива',hint:'Выбрать путь',x:320,y:66,reach:36,ly:81,use:()=>journey()};
const circle={name:'Круг душ',hint:'Укрепить духа',x:320,y:180,reach:44,ly:262,use:()=>circleMenu()};
const spots=[gate,circle,
  {name:'Оружейная',hint:'Закалить оружие',x:548,y:76,reach:50,ly:84,use:()=>armoryMenu()},
  {name:'Стол алхимика',hint:'Руны и достижения',x:96,y:76,reach:50,ly:84,use:()=>runes()},
  {name:'Котёл',get hint(){return profile.hearth?'Котёл пробуждён':'Пробудить котёл'},x:84,y:300,reach:44,lx:74,ly:347,use:()=>cauldronMenu()}
];
const candles=[[320,115],[268,137],[372,138],[249,181],[390,181],[266,224],[372,224],[319,249]];
const corners=[{x:108,y:292,side:-1},{x:532,y:288,side:1}]; // книги с котлом слева, книги с глобусом справа
const homes={swamp_spirit:[150,190],fire_reaper:[490,190],moon:[455,285]};
const distanceTo=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function inhabitant(kind,x,y){
  const a=makeActor(kind,x,y,{scale:HERO_SIZE});
  play(a,'idle');
  a.timer=1; a.goal=x; a.home=x; a.flip=x>320;
  return a;
}
function enterHall(){
  closePage();
  G.state='hall'; G.run=null; G.shake=0;
  const residents=HERO_KINDS.filter(k=>k!==profile.hero&&(k!=='moon'||profile.wins)).map(resident);
  hall={p:inhabitant(profile.hero,circle.x,circle.y),residents,time:0,phase:0,pulse:0,moved:false};
  startAction(hall.p,'spawn');
}
function resident(kind){
  return inhabitant(kind,...homes[kind]);
}
function hallTarget(){
  const {p}=hall;
  return [...hall.residents,...spots].filter(n=>distanceTo(p,n)<(n.reach||46))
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
    ['Назад',closePage]
  ],closePage,[
    'Действует одна руна. Выбор сохраняется между походами.',
    'На оружии   ·   '+({river:'Река',crown:'Корона'}[profile.rune]||'нет руны'),'',
    (profile.ferryman?'◆':'◇')+'  Перевозчик   ·   Вернуться с победой и белым лотосом.',
    (profile.crown?'◆':'◇')+'  Цареубийца   ·   Победить Ирдена и покинуть двор.',
    (profile.wins?'◆':'◇')+'  Зов луны   ·   Завершить любую охоту и открыть Странника.'
  ]);
}
function circleMenu(){
  const k=profile.hero,rank=profile.ranks[k]||0,cost=4+rank*3;
  openPage('Круг душ',[
    [rank===5?'Дар раскрыт':'Укрепить духа   ·   '+cost+' душ',rank<5&&profile.bank>=cost?()=>{
      profile.bank-=cost; profile.ranks[k]=rank+1; save(); hall.pulse=1; circleMenu()
    }:null],
    ['Назад',closePage]
  ],closePage,[HEROES[k].title+'   ·   Ранг '+rank+' / 5','Свободных душ   '+profile.bank,
    'Каждый ранг навсегда даёт 2 здоровья выбранному духу.',
    'Походы   '+profile.runs+'   ·   Победы   '+profile.wins]);
}
function armoryMenu(){
  const k=profile.hero,level=profile.blades?.[k]||0;
  openPage('Оружейная',[
    [level>=3?'Оружие закалено до предела':'Закалить оружие   ·   8 душ',level<3&&profile.bank>=8?forge:null],
    ['Назад',closePage]
  ],closePage,[HEROES[k].title+'   ·   Закалка '+level+' / 3','Свободных душ   '+profile.bank,
    'Каждая закалка навсегда даёт этому духу +10% урона.']);
}
function cauldronMenu(){
  openPage('Котёл',[
    [profile.hearth?'Котёл пробуждён':'Пробудить котёл   ·   12 душ',!profile.hearth&&profile.bank>=12?restoreHall:null],
    ['Назад',closePage]
  ],closePage,['Свободных душ   '+profile.bank,
    profile.hearth?'Каждый поход начинается с 3 энергии.':'Пробуждённый котёл даёт 3 энергии в начале каждого похода.']);
}
function hallAction(){
  if(hall.phase||hall.travel)return;
  const target=hallTarget();
  if(target?.kind)talk(target);
  else target?.use();
}
// Герой не заходит на стены, мебель и свечи. Свечи он огибает, а не упирается в них.
function hallWalls(p){
  p.x=clamp(p.x,24,616);p.y=clamp(p.y,p.x<142||p.x>496?74:64,326);
  for(const {x,y,side} of corners){
    const inX=(p.x-x)*side,inY=p.y-y;
    if(inX>0&&inY>0){if(inX<inY)p.x=x;else p.y=y}
  }
  for(const [x,y] of candles){
    let dx=(p.x-x)/13,dy=(p.y-y)/9;
    if(Math.hypot(dx,dy)>=1)continue;
    if(Math.abs(dx)<.05)dx=.05;
    const d=Math.hypot(dx,dy);
    p.x=x+13*dx/d;p.y=y+9*dy/d;
  }
}
function updateHall(dt){
  const {p,chosen:npc}=hall;
  hall.time+=dt; hall.pulse=Math.max(0,hall.pulse-dt*.7);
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
    p.x+=step*ix; p.y+=step*iy;
    for(const npc of hall.residents)if(distanceTo(p,npc)<25){
      const angle=Math.atan2(p.y-npc.y,p.x-npc.x);
      p.x=npc.x+25*Math.cos(angle);p.y=npc.y+25*Math.sin(angle);
    }
    hallWalls(p);
    if(ix||iy)hall.moved=true;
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
function drawCircle(c,t,near){
  const {pulse}=hall,k=(near?.75:.3)+.12*Math.sin(t*2)+pulse;
  const star=[[320,137],[347.5,209],[278,162.7],[361.7,162.7],[292.5,209]];
  c.save();c.globalCompositeOperation='lighter';
  glow(c,320,177,66,'#ff2436',.2*k);
  c.globalAlpha=Math.min(1,.55*k);c.strokeStyle='#ff4a4a';c.lineWidth=1;
  c.beginPath();for(const s of star)c.lineTo(...s);c.closePath();c.stroke();
  // Огонёк обходит лучи звезды
  for(let i=0;i<(options.detail?2:0);i++){
    const u=(t*.55+i*2.5)%5,n=Math.floor(u),[ax,ay]=star[n],[bx,by]=star[(n+1)%5];
    c.globalAlpha=1;glow(c,ax+(bx-ax)*(u-n),ay+(by-ay)*(u-n),5,'#ff7048',.65);
  }
  if(pulse){
    c.globalAlpha=pulse;c.strokeStyle=frost;c.lineWidth=2;
    c.beginPath();c.ellipse(320,177,62+(1-pulse)*70,57+(1-pulse)*64,0,0,7);c.stroke();
    glow(c,320,177,90,'#9affe9',.6);
  }
  c.restore();
}
function drawLights(c,t){
  for(const x of [278,361])glow(c,x,29,30,'#3df5ff',.3+.1*Math.sin(t*9+x));
  for(const [x,y] of [[86,29],[601,29],[276,333],[362,333]])glow(c,x,y,24,'#ffb03a',.26+.05*Math.sin(t*5+x));
  if(options.detail)for(const [x,y] of candles)glow(c,x,y-9,19,'#ff9a2c',.24+.1*Math.sin(t*11+x+y));
  const lit=profile.hearth;
  glow(c,72,312,lit?46:26,'#52ffe6',(lit?.5:.22)+.08*Math.sin(t*4));
  glow(c,73,333,18,'#ff4a20',.3+.12*Math.sin(t*8));
  glow(c,613,307,20,'#4cefff',.22+.08*Math.sin(t*2));
  for(let i=0;i<(lit?8:3)*options.particles;i++){
    const u=(i*.37+t*(lit?.42:.25))%1;
    c.globalAlpha=1-u;
    gem(c,72+Math.sin(i*4+t*2)*(4+u*9),309-u*(lit?52:26),lit?4-u*2:2.6-u,'#8ffff0');
  }
  c.globalAlpha=1;
}
function drawHall(c){
  const {p,residents,time:t}=hall,target=hallTarget();
  c.imageSmoothingEnabled=true; c.drawImage(G.hall,0,0,640,360); c.imageSmoothingEnabled=false;
  drawCircle(c,t,target===circle);
  drawLights(c,t);
  motes(c,t);
  drawGate(c,t,target===gate);
  for(const a of [...residents,p].sort((a,b)=>a.y-b.y)){
    const sy=a.y-36*HERO_SIZE+Math.sin(t*2+a.home)*2, scale=a.scale;
    mist(c,a.x,a.y,20,5,.32);
    glow(c,a.x,sy,30,a.kind==='swamp_spirit'?'#67e8d4':'#ff7842',.28);
    const frame=frameRect(a.def,a.anim.name,frameOf(a));
    drawSprite(c,frame,a.x,sy,a.flip,scale,1,false);
    if(a===p&&!hall.travel)gem(c,a.x,sy-31,5);
  }
  if(page)return;
  const shade=c.createLinearGradient(0,0,0,30);
  shade.addColorStop(0,'#020517d0');shade.addColorStop(1,'#02051700');
  c.fillStyle=shade;c.fillRect(0,0,220,30);c.fillRect(420,0,220,30);
  // Название места показываем при входе, дальше оно не закрывает рисунок
  c.globalAlpha=clamp(4.5-t,0,1);
  shadow(c,320,96,150);label(c,'Зал забытых душ',320,95,15);
  c.globalAlpha=1;
  label(c,HEROES[p.kind].title,14,12,11,frost,'Georgia','left');
  label(c,profile.bank+' душ',625,12,11,gold,'Georgia','right');
  if(hall.travel)return;
  for(const a of [...residents,...spots]){
    const active=a===target,name=a.name||HEROES[a.kind].title;
    const x=a.lx||a.x,y=a.ly||a.y-64;
    shadow(c,x,y,active?80:58);
    label(c,(active?'['+keyName('KeyF')+']  ':'')+name,x,y,active?12:9,active?frost:pearl);
  }
  // Пока герой не сдвинулся, внизу управление, потом действие рядом
  const hint=!hall.moved||!target?null:target.kind?'Говорить и сменить облик':target.hint;
  shadow(c,320,346,230);shadow(c,320,346,190);
  label(c,hint?keyName('KeyF')+'   ·   '+hint:'WASD / стрелки — движение     '+keyName('KeyF')+' — действие     Esc — пауза',320,346,11,hint?frost:pearl,'Segoe UI');
}
function shadow(c,x,y,w){c.save();c.translate(x,y);c.scale(1,12/w);glow(c,0,0,w,'#030818',.9);c.restore()}
function pauseGame(){
  openPage('Пауза',[
    ['Продолжить',closePage],['Настройки',()=>settings(pauseGame)],
    G.run?['Вернуться с половиной душ',()=>finishRun(false)]:
      ['Главное меню',()=>{closePage();transition(titleScreen)}]
  ],closePage);
}
