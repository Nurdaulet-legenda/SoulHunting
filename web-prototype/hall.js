'use strict';
let hall;
// Фон лобби — art/scenes/hall-garden.png: зал, под ним по лестнице сад с прудом. Ширина рисунка 640 единиц.
// x, y — где стоят ноги героя, reach — с какого расстояния работает F, ly — высота подписи.
const HALL_W=640,HALL_H=640*1882/1672;
// Приближение камеры и размер героев относительно комнаты. Меняются независимо друг от друга.
const HALL_ZOOM=1.45,HERO_SIZE=.574;
const gate={name:'Врата прилива',hint:'Выбрать путь',x:320,y:66,reach:36,ly:81,use:()=>journey()};
const circle={name:'Круг душ',hint:'Укрепить духа',x:320,y:180,reach:44,ly:262,use:()=>circleMenu()};
const spots=[gate,circle,
  {name:'Оружейная',hint:'Закалить оружие',x:548,y:76,reach:50,ly:84,use:()=>armoryMenu()},
  {name:'Стол алхимика',hint:'Руны и достижения',x:96,y:76,reach:50,ly:84,use:()=>runes()},
  {name:'Котёл',get hint(){return profile.hearth?'Котёл пробуждён':'Пробудить котёл'},x:84,y:300,reach:44,lx:74,ly:347,use:()=>cauldronMenu()}
];
const candles=[[320,115],[268,137],[372,138],[249,181],[390,181],[266,224],[372,224],[319,249]];
const braziers=[[62,563],[577,563]];
// Контур пола по часовой стрелке. Пруд, мебель, жаровни и скалы снаружи, поэтому берег — такая же стена.
const floor=[
  [24,74],[142,74],[142,64],[496,64],[496,74],[616,74],[616,288],[532,288],[532,326], // зал
  [349,326],[349,404],[372,410],[398,410],[412,420],[424,429],[434,429],[436,422],[504,422],[508,440],[524,445], // лестница, стена сада
  [526,452],[542,457],[564,463],[582,463],[583,474],[598,480],[612,494],[618,498],[618,543],[585,547], // алтарь, правая колонна
  [577,552],[566,556],[562,563],[566,570],[577,574],[592,575],[592,582],[606,592],[618,594],[618,604],[606,612],[584,630],[562,638],[556,650],[554,658],[534,663], // жаровня, правые скалы
  [530,671],[514,672],[500,679],[488,686],[478,692],[462,697],[450,690],[440,684],[424,688],[414,692],[405,688], // нижний край
  [394,691],[387,699],[374,695],[362,697],[350,703],[338,704],[330,701],[318,706],[310,702],[300,698],[286,701],
  [281,693],[274,690],[267,695],[263,701],[258,696],[250,692],[240,694],[225,702],[208,705],[200,700],[190,693],
  [180,693],[168,697],[164,689],[149,689],[140,684],[118,682],[104,685],[101,668],[86,660],[84,653],[62,652], // левые скалы
  [60,630],[50,622],[42,620],[41,602],[32,596],[20,592],[20,583],[32,580],[44,577],
  [62,574],[73,570],[77,563],[73,556],[62,552],[55,547],[22,543], // жаровня, левая колонна
  [22,500],[32,484],[56,481],[78,483],[90,492],[76,502],[74,518],[78,530],[86,537],[96,546],[106,554],[106,562], // берег слева
  [98,566],[88,572],[80,580],[76,590],[67,594],[66,604],[72,611],[88,616],[98,622],[103,632],[116,638],[132,643],
  [146,648],[164,652],[196,652],[202,658],[222,660],[240,656],[262,656],[286,658],[300,661],[326,661],[340,660], // берег снизу
  [358,660],[374,655],[394,654],[412,655],[430,653],[450,650],[470,648],[486,644],[500,638],[516,636],[520,627],
  [534,620],[552,616],[564,612],[564,600],[558,586],[549,582],[548,572],[542,564],[538,552],[540,543],[552,539], // берег справа
  [560,530],[568,520],[566,508],[556,502],[550,494],[540,484],[530,474],[522,464],[512,461],[498,460],[494,454],
  [478,452],[466,455],[452,449],[446,445],[438,440],[418,440],[398,436],[380,437],[372,446], // берег сверху
  [347,446],[347,468],[290,468],[290,446],[250,447],[244,440],[208,440],[204,446],[184,447],[170,444],[140,444], // причал
  [136,438],[142,432],[148,423],[206,422],[212,428],[226,429],[236,421],[246,411],[268,410],[290,404], // стена сада слева
  [290,326],[108,326],[108,292],[24,292]
];
// Предметы, за которые можно зайти: [линия пола, вырез]. Если герой дальше этой линии, рисуем их поверх него.
const brazier=x=>[563,[[-5,-17],[-3,-26],[0,-30],[4,-23],[5,-18],[10,-18],[9,-13],[4,-9],[4,-6],[9,-3],[9,2],[0,4],[-8,2],[-8,-3],[-3,-6],[-3,-10],[-8,-13],[-9,-18]].map(([a,b])=>[x+a,563+b])];
const fronts=[
  [556,[[23,487],[34,480],[47,478],[48,536],[50,543],[54,550],[54,563],[40,567],[17,563],[17,548],[22,541],[23,535]]],
  [556,[[593,481],[600,479],[609,487],[616,490],[617,525],[618,538],[620,546],[623,550],[622,563],[605,566],[587,562],[587,548],[592,543],[595,535]]],
  ...braziers.map(([x])=>brazier(x))
];
const homes={pixie:[460,190],moon:[450,255],alchemist:[185,195]}; // все видны со старта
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
  hall.cam=hallView();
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
  const hero=HEROES[npc.kind];
  openPage(hero.title,[
    ['Принять облик',()=>{
      closePage();hall.phase=.95;hall.chosen=npc;
      startAction(hall.p,'death');
    }],['Оставить духа',closePage]
  ],closePage,[
    ...hero.dialogue,'',
    Object.values(hero.skills).map(s=>s.name).join('   ·   '),
    hero.hint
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
function onFloor(x,y){
  let inside=false;
  for(let i=0,j=floor.length-1;i<floor.length;j=i++){
    const [ax,ay]=floor[i],[bx,by]=floor[j];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside;
}
// Герой не заходит на стены, мебель и воду. За краем пола возвращаем его в ближайшую точку контура,
// поэтому вдоль стены и берега он скользит. Свечи огибает.
function hallWalls(p){
  for(const [x,y] of candles){
    let dx=(p.x-x)/13,dy=(p.y-y)/9;
    if(Math.hypot(dx,dy)>=1)continue;
    if(Math.abs(dx)<.05)dx=.05;
    const d=Math.hypot(dx,dy);
    p.x=x+13*dx/d;p.y=y+9*dy/d;
  }
  if(onFloor(p.x,p.y))return;
  let best=1e9,nx=p.x,ny=p.y;
  for(let i=0,j=floor.length-1;i<floor.length;j=i++){
    const [ax,ay]=floor[j],[bx,by]=floor[i],dx=bx-ax,dy=by-ay;
    const k=clamp(((p.x-ax)*dx+(p.y-ay)*dy)/(dx*dx+dy*dy),0,1),x=ax+dx*k,y=ay+dy*k,d=Math.hypot(p.x-x,p.y-y);
    if(d<best){best=d;nx=x;ny=y}
  }
  p.x=nx;p.y=ny;
}
// Камера держит героя в центре и не показывает ничего за краем рисунка
function hallView(){
  const {p}=hall,w=VIEW_W/HALL_ZOOM,h=VIEW_H/HALL_ZOOM;
  return {x:clamp(p.x-w/2,0,HALL_W-w),y:clamp(p.y-20-h/2,0,HALL_H-h)};
}
function updateHall(dt){
  moveHall(dt);
  const view=hallView(),k=1-Math.exp(-8*dt);
  hall.cam.x+=(view.x-hall.cam.x)*k;hall.cam.y+=(view.y-hall.cam.y)*k;
}
function moveHall(dt){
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
    const step=dt*125/(Math.hypot(ix,iy)||1);
    p.x+=step*ix; p.y+=step*iy;
    for(const npc of hall.residents)if(distanceTo(p,npc)<20){
      const angle=Math.atan2(p.y-npc.y,p.x-npc.x);
      p.x=npc.x+20*Math.cos(angle);p.y=npc.y+20*Math.sin(angle);
    }
    hallWalls(p);
    if(ix||iy)hall.moved=true;
    turnTo(p,ix,iy);
    if(ix||iy)p.action=null;
    if(!p.action)play(p,ix||iy?'fly':'idle');
  }
  tickAnim(p,dt);
  for(const n of hall.residents)updateResident(n,p,dt);
}
function updateResident(npc,p,dt){
  const near=hallTarget()===npc;
  if(near){turnTo(npc,p.x-npc.x,p.y-npc.y);if(!npc.action)play(npc,'idle')}
  else if(!npc.action){
    npc.timer-=dt;
    if(npc.timer<=0){
      npc.timer=rand(2.3,4.7);
      npc.goal=npc.home+rand(-28,28);
      if(npc.kind==='moon')play(npc,'watch');
      else if(npc.kind==='alchemist'){turnTo(npc,rand(-1,1),1);startAction(npc,'inspect')}
      else startAction(npc,pick(['spark','shine','nova']));
    }else if(Math.abs(npc.goal-npc.x)>1){
      turnTo(npc,npc.goal-npc.x,0);npc.x+=Math.sign(npc.goal-npc.x)*dt*25;play(npc,'fly');
    }else if(npc.anim.name!=='watch')play(npc,'idle');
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
// Живой свет сада: огонь, кристаллы, водопад, лунная дорожка
const embers=[[276,368],[363,368],[545,411],[537,425],[541,430],[583,427],[589,433]];
const crystals=[[38,395],[617,395],[18,608],[625,473],[89,682],[597,630],[124,408],[20,455],[14,542],[46,675],[154,697],[625,541],[524,677],[569,672],[433,695]];
const stars=[[180,508],[244,495],[207,546],[230,560],[283,586],[392,492],[357,575],[388,587],[433,550],[417,514]];
function drawGarden(c,t){
  for(const [x,y] of embers)glow(c,x,y,20,'#ffb03a',.26+.06*Math.sin(t*7+x));
  for(const [x,y] of crystals)glow(c,x,y,20,'#3fd8ff',.2+.09*Math.sin(t*1.6+x));
  glow(c,328,527,58,'#ffe9ae',.17+.05*Math.sin(t*1.3));
  c.save();c.lineWidth=.6;c.strokeStyle='#a8ecff';
  for(let i=0;i<3;i++){
    const u=(t*.09+i/3)%1;
    c.globalAlpha=.4*Math.sin(u*Math.PI);
    c.beginPath();c.ellipse(322,530,22+92*u,8+34*u,0,0,7);c.stroke();
  }
  c.fillStyle='#f2fdff';
  stars.forEach(([x,y],i)=>{
    const k=Math.max(0,Math.sin(t*1.8+i*2.1));
    c.globalAlpha=k*.9;c.fillRect(x-3*k,y-.3,6*k,.6);c.fillRect(x-.3,y-3*k,.6,6*k);
  });
  // Струи и брызги водопада
  for(let i=0;i<12*options.particles;i++){
    const u=(i*.381+t*(.7+i%3*.12))%1,x=94+(i*5.3)%12;
    c.globalAlpha=.55*(1-u*.4);c.fillStyle='#dffaff';c.fillRect(x+u*3,421+u*48,.7,4);
    c.globalAlpha=.6*(1-u);c.fillRect(100+Math.cos(i*2.4)*20*u,471-Math.sin(u*Math.PI)*(4+i%5),.9,.9);
  }
  c.restore();
}
function drawFlames(c,t){
  for(const [x,y] of braziers){
    glow(c,x,y-22,38,'#ff9a2c',.34+.09*Math.sin(t*9+x));
    for(let i=0;i<4*options.particles;i++){
      const u=(i*.29+t*.55)%1;
      c.globalAlpha=1-u;gem(c,x+Math.sin(i*5+t*2)*(2+u*5),y-27-u*26,1.8-u,'#ffd27a');
    }
  }
  c.globalAlpha=1;
}
function drawHall(c){
  const {p,residents,cam,time:t}=hall,target=hallTarget();
  // Камеру и героев ставим на целые точки экрана: рисунок не дрожит и не расплывается
  const dot=HALL_ZOOM*S,snap=v=>Math.round(v*dot)/dot,cx=snap(cam.x),cy=snap(cam.y);
  const backdrop=()=>{
    const ratio=dot*HALL_W/1672;
    c.imageSmoothingEnabled=Math.abs(ratio-Math.round(ratio))>.01;
    c.drawImage(G.hall,0,0,HALL_W,HALL_H);c.imageSmoothingEnabled=false;
  };
  c.save();c.scale(HALL_ZOOM,HALL_ZOOM);c.translate(-cx,-cy);
  backdrop();
  if(cy<340){drawCircle(c,t,target===circle);drawLights(c,t);drawGate(c,t,target===gate)}
  if(cy+VIEW_H/HALL_ZOOM>340)drawGarden(c,t);
  motes(c,t);c.save();c.translate(0,360);motes(c,t+37);c.restore();
  const actors=[...residents,p],list=actors.map(a=>[a.y,()=>drawInhabitant(c,a,snap)]);
  for(const [y,shape] of fronts){
    if(!actors.some(a=>a.y<y&&a.y>y-90&&Math.abs(a.x-shape[0][0])<60))continue;
    list.push([y,()=>{
      c.save();c.beginPath();for(const q of shape)c.lineTo(...q);c.closePath();c.clip();backdrop();c.restore();
    }]);
  }
  for(const [,draw] of list.sort((a,b)=>a[0]-b[0]))draw();
  if(cy+VIEW_H/HALL_ZOOM>480)drawFlames(c,t);
  // Метка поверх всего, чтобы не потерять героя за колонной
  if(!hall.travel)gem(c,snap(p.x),snap(p.y-79*HERO_SIZE+Math.sin(t*4)),4);
  c.restore();
  if(page)return;
  const place=(x,y)=>[(x-cx)*HALL_ZOOM,(y-cy)*HALL_ZOOM];
  shadow(c,50,12,130);shadow(c,600,12,110);
  // Название места показываем при входе, дальше оно не закрывает рисунок
  c.globalAlpha=clamp(4.5-t,0,1);
  shadow(c,320,18,150);label(c,'Зал забытых душ',320,17,15);
  c.globalAlpha=1;
  label(c,HEROES[p.kind].title,14,12,11,frost,'Georgia','left');
  label(c,profile.bank+' душ',625,12,11,gold,'Georgia','right');
  if(hall.travel)return;
  for(const a of [...residents,...spots]){
    const active=a===target,name=a.name||HEROES[a.kind].title;
    const [x,y]=place(a.lx||a.x,a.ly||a.y-90*HERO_SIZE);
    if(x<40||x>VIEW_W-40||y<20||y>VIEW_H-30)continue; // обрезанную краем подпись не показываем
    shadow(c,x,y,active?80:58);
    label(c,(active?'['+keyName('KeyF')+']  ':'')+name,x,y,active?12:9,active?frost:pearl);
  }
  // Пока герой не сдвинулся, внизу управление, потом действие рядом
  const hint=!hall.moved||!target?null:target.kind?'Говорить и сменить облик':target.hint;
  shadow(c,320,346,230);shadow(c,320,346,190);
  label(c,hint?keyName('KeyF')+'   ·   '+hint:'WASD / стрелки — движение     '+keyName('KeyF')+' — действие     Esc — пауза',320,346,11,hint?frost:pearl,'Segoe UI');
}
function drawInhabitant(c,a,snap){
  const scale=a.scale,feet=HEROES[a.kind].feet;
  const sy=feet?a.y-feet*scale:a.y-36*HERO_SIZE+Math.sin(hall.time*2+a.home)*1.5;
  mist(c,a.x,a.y,27*HERO_SIZE,7*HERO_SIZE,.32);
  glow(c,a.x,sy,40*HERO_SIZE,a.kind==='moon'?'#a99bff':'#8ff4ff',.28);
  c.save();c.translate(snap(a.x),snap(sy));
  drawSprite(c,frameRect(a.def,sideAnim(a),frameOf(a)),0,0,mirrored(a),scale,actorOpacity(a),false);
  c.restore();
}
function shadow(c,x,y,w){c.save();c.translate(x,y);c.scale(1,12/w);glow(c,0,0,w,'#030818',.9);c.restore()}
function pauseGame(){
  openPage('Пауза',[
    ['Продолжить',closePage],['Настройки',()=>settings(pauseGame)],
    G.run?['Вернуться с половиной душ',()=>finishRun(false)]:
      ['Главное меню',()=>{closePage();transition(titleScreen)}]
  ],closePage);
}
