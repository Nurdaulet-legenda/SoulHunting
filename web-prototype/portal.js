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
      hall.p.action=null;play(hall.p,'fly');sfx('world.portal');
    }],
    ['Назад',closePage]
  ],closePage,[
    plan.route?'Короткая охота до стража переправы.':'Полный путь до падшего короля болот.',
    ['Враги слабее на 30%.','Обычная сила врагов.','Здоровье и урон врагов выше на 35%.'][plan.difficulty],
    plan.vow?'−3 здоровья в обмен на двойную добычу.':'Без потерь здоровья при входе.',
    plan.gear?'Зуб утопца усиливает удары на 20%.':'Сердце ивы даёт 4 здоровья.',
    touch.on?'Нажми на строку, чтобы сменить условие.':'Выбери строку и нажми Enter, чтобы сменить условие.'
  ]);
  page.index=focus;
}
function pullIntoGate(dt){
  const a=hall.travel,p=hall.p;
  a.t+=dt;
  const k=Math.min(1,a.t/.85)**2;
  p.x=a.x+(gate.x-a.x)*k;
  p.y=a.y+(gate.y-a.y)*k-Math.sin(k*Math.PI)*9;
  turnTo(p,0,-1);
  p.scale=HERO_SIZE*(1-k); tickAnim(p,dt);
  if(k===1&&!G.fadeDir)transition(()=>{
    G.run={...a.plan,end:a.plan.route?3:5,rooms:{},kills:0,types:{},fragments:[],visited:[],cleared:[]};
    startGame(profile.hero);
    if(profile.rune==='river')G.player.energy=Math.min(8,G.player.energy+2);
  });
}
// Ворота нарисованы на фоне. Здесь только свет прилива за решёткой.
function drawGate(c,t,near){
  const go=hall.travel?Math.min(1,hall.travel.t/.85):0,k=go?1:near?.85:.4;
  c.save();c.globalCompositeOperation='lighter';
  glow(c,320,14,15,'#5cf6ff',.35+.3*k+.12*Math.sin(t*3));
  mist(c,320,61,44,7,.35*k+go*.5);
  c.beginPath();c.moveTo(297,57.5);c.lineTo(297,38);
  c.ellipse(320,38,23,17,0,Math.PI,Math.PI*2);c.lineTo(343,57.5);c.closePath();c.clip();
  glow(c,320,40,34,'#1fd8d0',k*.75);
  c.lineWidth=1.2;
  for(let i=0;i<9;i++){
    c.save();c.translate(320,40);c.scale(1,.8);c.rotate(t*(.5+i*.05)+i*2);
    c.globalAlpha=k*(.3+.2*Math.cos(i+t));c.strokeStyle=i%2?'#77fff5':'#4ac2e4';
    c.beginPath();c.arc(0,0,3+2.6*i,0,1.1+Math.cos(i)*.6);c.stroke();c.restore();
  }
  for(let i=0;i<9*options.particles;i++){
    const u=(i*.323+t*.35)%1;
    c.globalAlpha=k*(1-u);gem(c,299+(i*17.3)%42,57-u*36,2.4);
  }
  c.globalAlpha=go*.85;c.fillStyle='#bafff6';c.fillRect(296,20,48,38);
  c.restore();
}
function finishRun(won){
  const r=G.run;
  if(!r||r.paid)return;
  r.paid=true;r.won=won;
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
    ['В зал душ',()=>{closePage();transition(enterHall)}]
  ],null,[
    routes[r.route]+'   ·   '+modes[r.difficulty],
    HEROES[G.hero].title+'   ·   Комната '+G.roomNo,
    'Побеждено духов   '+r.kills,
    'Душ в зале   +'+kept+'     ·     Всего   '+profile.bank,
    won?(profile.wins===1?'В зале тебя ждёт Лунный странник.':'Обет исполнен.'):'После гибели сохраняется половина душ.',
    'Встань в круг душ, чтобы укрепить духа.'
  ]);
}
