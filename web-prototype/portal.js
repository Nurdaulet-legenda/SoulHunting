'use strict';
const routes=['Болото забытых душ','Переправа у колокола'];
const modes=['Странник','Охотник','Кошмар'];
const gear=['Сердце ивы','Зуб утопца'];
const vows=['Без обета','Долг крови'];
function journey(plan={route:0,difficulty:1,vow:0,gear:0},focus=0){
  const cycle=(field,list)=>()=>{plan[field]=(plan[field]+1)%list.length;journey(plan,page.index)};
  openPage('Врата прилива',[
    ['Путь   ·   '+routes[plan.route],cycle('route',routes)],
    ['Трудность   ·   '+modes[plan.difficulty],cycle('difficulty',modes)],
    ['Обет   ·   '+vows[plan.vow],cycle('vow',vows)],
    ['Реликвия   ·   '+gear[plan.gear],cycle('gear',gear)],
    ['Войти в портал',()=>{
      closePage(); hall.travel={plan,t:0,x:hall.p.x,y:hall.p.y};
      hall.p.action=null;play(hall.p,'fly');
    }],
    ['Назад',closePage]
  ],closePage,[
    plan.route?'Короткая охота до стража переправы.':'Полный путь до падшего короля болот.',
    ['Враги слабее на 30%.','Обычная сила врагов.','Здоровье и урон врагов выше на 35%.'][plan.difficulty],
    plan.vow?'−3 здоровья в обмен на двойную добычу.':'Без потерь здоровья при входе.',
    plan.gear?'Зуб утопца усиливает удары на 20%.':'Сердце ивы даёт 4 здоровья.',
    'Выбери строку и нажми Enter, чтобы сменить условие.'
  ]);
  page.index=focus;
}
function pullIntoGate(dt){
  const a=hall.travel,p=hall.p;
  a.t+=dt;
  const k=Math.min(1,a.t/.85)**2;
  p.x=a.x+(gate.x-a.x)*k;
  p.y=a.y+(gate.y-13-a.y)*k-Math.sin(k*Math.PI)*21;
  p.scale=1-k; tickAnim(p,dt);
  if(k===1&&!G.fadeDir)transition(()=>{
    G.run={...a.plan,end:a.plan.route?3:5,rooms:{},kills:0,types:{},fragments:[],visited:[],cleared:[]};
    startGame(profile.hero);
    if(profile.rune==='river')G.player.energy=Math.min(8,G.player.energy+2);
  });
}
function drawGate(c,t,near){
  const k=hall.travel?1+hall.travel.t:near?1:.52;
  c.save();c.translate(gate.x,gate.y-55);
  mist(c,0,56,66,10,.65);
  glow(c,0,0,87,'#25ffe4',k*.68);
  c.scale(.72,1);
  const g=c.createRadialGradient(0,0,1,0,0,46);
  g.addColorStop(0,'#040724');g.addColorStop(.58,'#0d3263');g.addColorStop(.87,'#17878a');g.addColorStop(1,'#c5ffff');
  c.fillStyle=g;c.beginPath();c.arc(0,0,46,0,7);c.fill();
  for(let i=0;i<24;i++){
    c.rotate(Math.PI/12);
    c.lineWidth=10;c.strokeStyle=['#182039','#242942','#304059'][i%3];
    c.beginPath();c.arc(0,0,51,0,.245);c.stroke();
    c.lineWidth=1;c.strokeStyle='#8792aa';c.beginPath();c.arc(0,0,56,0,.24);c.stroke();
    if(i%3===0)gem(c,0,-54,8,'#67788d');
  }
  for(let i=0;i<14;i++){
    c.save();c.rotate(t*(.33+i*.013)+i*2);
    c.strokeStyle=i%2?'#77fff589':'#4ac2e4aa';
    c.beginPath();c.arc(0,0,13+2.35*i,0,.65+Math.cos(i)*.52);c.stroke();
    c.restore();
  }
  c.save();c.rotate(-t*.27);
  for(const ch of 'ᚢᚱᛟᚦᚨᚹᛞᛗᚷᛚᚠᛏᚾᛜᛒᚲ'){
    c.rotate(Math.PI/8);label(c,ch,0,-51,8,frost,'Segoe UI Symbol');
  }
  c.restore();
  for(let i=0;i<15*options.particles;i++){
    const u=(i*.323+t*.44)%1, angle=i+t*2.7;
    gem(c,Math.cos(angle)*u*46,Math.sin(angle)*u*46,3*u);
  }
  glow(c,0,0,34,'#80ffff',k*.44);
  c.restore();
}
function finishRun(won){
  const r=G.run;
  if(!r||r.paid)return;
  r.paid=true;
  const total=G.soulsCount+(won?G.souls.length:0);
  const kept=(won?total:Math.ceil(total/2))*(r.vow?2:1);
  profile.bank+=kept;profile.runs++;
  if(won){
    profile.wins++;
    if(!r.route)profile.crown=true;
    if(r.lotus)profile.ferryman=true;
  }
  save();
  G.state='over';
  openPage(won?'Имена возвращены':'Тьма забрала тебя',[
    ['В тронный зал',()=>{closePage();transition(enterHall)}]
  ],null,[
    routes[r.route]+'   ·   '+modes[r.difficulty],
    HEROES[G.hero].title+'   ·   Комната '+G.roomNo,
    'Побеждено духов   '+r.kills,
    'Душ в зале   +'+kept+'     ·     Всего   '+profile.bank,
    won?(profile.wins===1?'В зале тебя ждёт Лунный странник.':'Обет исполнен.'):'После гибели сохраняется половина душ.',
    'Подойди к престолу, чтобы усилить духа.'
  ]);
}
