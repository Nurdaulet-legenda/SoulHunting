'use strict';
const places=['','Причал без имени','Сад кувшинок','Колокол на дне','Топь присяги','Затонувший двор','Лодка без имени'];
const bossName=()=>G.roomNo===3?'Звонарь утопших':'Ирден, король болота';
function encounter(n){
  const mob=(kind,hp,speed,scale=1)=>({kind,opts:{team:'enemy',hp,speed,scale,boss:scale>1}});
  const ringer={kind:'bell_ringer',opts:{team:'enemy',hp:36,speed:62,boss:true,body:22}};
  const guard=()=>mob('swamp_spirit',5+n,52+n*3);
  const ember=()=>mob('fire_reaper',4+n,48);
  const [hook,chime,moth,maw]=['night_hook','scarlet_bell','grave_moth','root_maw'].map(kind=>()=>({kind,opts:mobStats(kind,n)}));
  switch(n){
    case 1:return [[guard(),ember(),hook()]];
    case 2:return [[guard(),moth(),pick([hook,ember])()],[moth(),guard()]];
    case 3:return [[ringer,chime()]];
    case 4:return [[maw(),ember(),hook()],[guard(),chime(),moth()]];
    case 5:return [[mob('fire_reaper',55,51,1.65)]];
    default:return [];
  }
}
function swampFloor(room) {
  const c=room.canvas.getContext('2d');
  c.imageSmoothingEnabled=true;
  c.drawImage(G.swamp,0,0,room.pw,room.ph);
  c.imageSmoothingEnabled=false;
  // Keep authored collision masks. Moss edges stand out against the flooded floor.
  for(let y=0;y<room.h;y++)for(let x=0;x<room.w;x++){
    if(!TM.solidAt(room,x,y))continue;
    const i=y*room.w+x,tx=x*32,ty=y*32;
    c.fillStyle='#020d15a6';c.fillRect(tx,ty,32,32);
    if(y+1<room.h&&!TM.solidAt(room,x,y+1)){
      const tile=room.tiles[i];
      if(tile>=0)c.drawImage(G.tilesImg,tile%8*32,Math.floor(tile/8)*32,32,32,tx,ty,32,32);
      c.fillStyle='#03212670';c.fillRect(tx,ty,32,32);
      for(let j=0;j<54;j++){
        const xx=tx+randInt(0,31),yy=ty+randInt(0,6);
        c.fillStyle=pick(['#0f2522','#174044','#166056','#285f47','#5c9468']);
        c.fillRect(xx,yy,2,randInt(1,j%7===0?14:5));
      }
      if(i%4===0)glow(c,tx+14,ty+12,21,'#71ffce',.25);
    }
    if(!TM.solidAt(room,x-1,y)||!TM.solidAt(room,x+1,y)||!TM.solidAt(room,x,y-1)){
      c.strokeStyle='#356467';c.lineWidth=.8;c.strokeRect(tx+.5,ty+.5,31,31);
    }
  }
}
function initSwamp(n){
  const r=G.run,room=G.room;
  r.rooms[n]=room;
  r.drops=new Set();
  if(!r.visited.includes(n))r.visited.push(n);
  if(r.cleared.includes(n)){
    G.waves=[];G.portal.active=true;
  }else G.waves=encounter(n);
  r.hazards=[];r.rings=[];r.tide=n===1?5:3;
  if(n===2&&!room.lily){
    const cells=room.open.filter(([x,y])=>x>1&&y>3&&x<room.w-2&&y<room.h-2);
    room.lily=cellCenter(cells.at(-1)||room.player);
  }
  showMessage(n===1&&r.visited.length===1?'Причал без имени   ·   Избегай ядовитых кругов':places[n]);
}
function clearSwamp(){
  const r=G.run,n=G.roomNo;
  r.cleared.push(n);
  drainSouls();
  r.hazards=[];r.rings=[];G.projectiles=[];
  if(n!==6)extract();
  if(n===3){profile.checkpoint=true;save()}
  if(n===6){
    r.lotus=true;
    G.player.hp=G.player.maxHp+=3;
    showMessage('Белый лотос   ·   +3 здоровья и полное лечение');
  }else showMessage(n===3?'Звонарь умолк. Срезка открыта.':'Путь открыт   ·   Ищи бирюзовые врата');
}
const footDistance=a=>dist(G.player.x,G.player.y+FOOT,a.x,a.y);
function swampTravel(n){
  closePage();
  transition(()=>startRoom(n));
}
function crossings(){
  const r=G.run,n=G.roomNo;
  if(!G.portal.active||G.fadeDir||!alive(G.player))return;
  if(n===2&&footDistance(G.room.lily)<40){swampTravel(6);return}
  if(footDistance(G.portal)>48){showMessage('Подойди к вратам');return}
  if(n===r.end){finishRun(true);return}
  const go=(id,title)=>[title||places[id],()=>swampTravel(id)];
  const rows=[go(n===6?2:n+1)];
  if(n===1){
    rows.push(['Срезка к колоколу   ·   2 души',G.soulsCount>=2?()=>{
      G.soulsCount-=2;swampTravel(3)
    }:null]);
    if(!r.route)rows.push([profile.checkpoint?'Тропа звонаря   ·   Сразу в топь':'Тропа закрыта печатью звонаря',profile.checkpoint?()=>swampTravel(4):null]);
  }
  if(n>1&&n<5)rows.push(go(1,'Вернуться на причал'));
  rows.push(['Остаться',closePage]);
  openPage('По воде',rows,closePage,[places[n],n===2?'По ночам белые цветы раскрываются над затонувшими лодками.':'Там, где кончается мост, ещё слышен колокол.']);
}
function swampMap(){
  const r=G.run;
  openPage('Болото забытых душ',[['Назад',closePage]],closePage,[
    'Причал   →   Сад   →   Колокол'+(r.route?'':'   →   Топь   →   Двор'),
    profile.checkpoint?'Печать звонаря снята.':'Звонарь хранит печать короткой тропы.','',
    ...places.slice(1,r.end+1).map((s,i)=>(G.roomNo===i+1?'◆  ':r.cleared.includes(i+1)?'✓  ':'◇  ')+s),
    r.lotus?'✓  Лодка без имени':'',
    touch.on?'После боя подойди к вратам и нажми золотую кнопку.':'После боя нажми '+keyName('KeyF')+' у врат.'
  ]);
}
function swampTick(dt){
  const r=G.run,p=G.player;
  if(G.portal.active||p.dead||G.roomNo===6)return;
  r.tide-=dt;
  ringTick(p.eclipse>0?dt*.4:dt);
  if(p.dead)return;
  const boss=G.enemies.find(e=>e.boss&&alive(e));
  if(boss&&!boss.enraged&&boss.hp<=boss.maxHp*.5){
    boss.enraged=true;boss.speed*=1.36;
    if(boss.kind==='fire_reaper'){boss.blue=true;voiceOf(boss,'rage')}
    if(isBell(boss))breakBell(boss);
    showMessage(bossName()+'   ·   Последняя клятва');
  }
  // Круги не появляются, пока идёт звон: от двух угроз сразу не уйти.
  const ringing=r.rings.length||boss&&isBell(boss)&&(tolling(boss)||boss.action?.name==='crack');
  if(r.tide<=0&&!p.stealth&&!p.spawning&&!ringing){
    r.tide=boss?.enraged?(isBell(boss)?4:2.6):6;
    for(const dx of boss?.enraged?[0,78,-78]:[0]){
      r.hazards.push({x:p.x+dx,y:p.y+FOOT,t:1.45});
    }
    sfx('world.warn');
  }
  for(const q of r.hazards){
    q.t-=dt;
    if(q.t<=0&&!q.spent){
      q.spent=true;
      sfx('world.poison',{at:q});
      burst(q.x,q.y-12,[170,255,88],18);
      if(footDistance(q)<34)hurt(p,1,q.x,q.y,null);
    }
  }
  r.hazards=r.hazards.filter(q=>q.t>-.25);
}
function swampDetails(c){
  const r=G.run,t=G.time;
  drawPowers(c);
  if(options.detail)for(let i=0;i<5;i++)mist(c,150*i+Math.sin(t*.4+i)*44,92+i*79,144,27,.09);
  motes(c,t,G.room.pw,G.room.ph);
  for(const q of r.hazards){
    glow(c,q.x,q.y,43,'#9ff034',q.spent?.94:.33);
    c.strokeStyle='#ddff76';c.lineWidth=1;
    for(const radius of [34,Math.max(0,q.t/1.45)*34]){
      c.beginPath();c.arc(q.x,q.y,radius,0,7);c.stroke();
    }
  }
  drawRings(c);
  const l=G.room.lily;
  if(l){
    glow(c,l.x,l.y,22,'#c9ffbf',.65);
    for(let i=-2;i<=2;i++)gem(c,l.x+i*3,l.y+Math.abs(i)*2,7,'#fdffe4');
  }
  for(const e of G.enemies){
    if(!alive(e))continue;
    if(e.boss){
      glow(c,e.x,e.y-5,68,e.enraged&&!isBell(e)?'#587fff':'#faab52',e.enraged?.36:.27);
      if(isBell(e)){drawBell(c,e);continue}
      for(let j=-2;j<=2;j++)gem(c,e.x+j*7,e.y-37*e.scale-3*(j%2===0),j?6:10,gold);
    }
    if(e.action&&['slash','thrust','scythe','fireball_cast','flame_wave'].includes(e.action.name)&&frameOf(e)<5){
      const x=e.x+(e.flip?-1:1)*32*e.scale;
      c.strokeStyle='#ff926b';c.lineWidth=1;
      c.beginPath();c.ellipse(x,e.y+FOOT*e.scale,38*e.scale,12*e.scale,0,0,7);c.stroke();
      gem(c,e.x,e.y-34*e.scale,7,'#ff8754');
    }
  }
}
function swampHud(c){
  powerHud(c);
  const r=G.run;
  label(c,places[G.roomNo],626,16,11,pearl,'Georgia','right');
  if(!touch.on)label(c,keyName('KeyM')+' Карта   ·   '+keyName('KeyI')+' Вещи   ·   Esc',626,33,9,dim,'Segoe UI','right');
  if(G.portal.active){
    const near=G.room.lily&&footDistance(G.room.lily)<40;
    const q=toScreen(G.portal.x,G.portal.y);
    if(G.messageT>0&&footDistance(G.portal)>=48&&!near)return;
    if(near||footDistance(G.portal)<48)label(c,keyTag('KeyF')+(near?'Коснуться цветка':G.roomNo===r.end?'Вернуться в зал':'Выбрать путь'),320,284,13,frost);
    else{
      const x=clamp(q.x,24,616),y=clamp(q.y-40,74,284);
      label(c,'◆  Врата',x,y,11,frost);
    }
  }
}
