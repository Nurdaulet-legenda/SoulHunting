'use strict';
// Управление пальцами: слева джойстик, справа удары. Кнопки рисуются на отдельном холсте поверх всего экрана,
// чтобы на длинных телефонах занимать пустые поля по бокам, а не закрывать игру.
// limit — предел чёткости: на медленном телефоне игра сама рисует мельче и растягивает кадр.
const touch={on:matchMedia('(hover: none) and (pointer: coarse)').matches,limit:Infinity,slow:0,target:null,aim:null};
// Приложение для Android отдаёт игру с того же адреса, что и окно Windows, но без chrome.webview
const mobileApp=location.origin==='https://game.soul-hunting.invalid'&&!window.chrome?.webview;
const fingers=new Map(), pad=document.createElement('canvas'), pc=pad.getContext('2d');
pad.id='pad';
pad.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none';
document.body.append(pad);
const STICK=46;
// Подсказка клавиши перед названием действия. На телефоне вместо неё загорается кнопка.
const keyTag=code=>touch.on?'':'['+keyName(code)+'] ';
const portrait=()=>innerHeight>innerWidth;

const padUnit=()=>Math.min(innerHeight/360,innerWidth/640);
function padAction(){ // есть ли рядом то, с чем можно взаимодействовать
  if(G.state==='hall')return !hall.travel&&!hall.phase&&!!hallTarget();
  return !!G.run&&G.portal.active&&(footDistance(G.portal)<48||!!G.room.lily&&footDistance(G.room.lily)<40);
}
function padButtons(){
  if(!touch.on||page||G.fadeDir>0||portrait()||!['hall','play','paused'].includes(G.state))return [];
  const u=padUnit(),W=innerWidth,H=innerHeight,cx=W-82*u,cy=H-76*u;
  const top=(H-360*u)/2; // верх картинки: на планшете над ней пустая полоса
  const small=(id,code,n)=>({id,code,x:W-22*u,y:top+(56+36*n)*u,r:15*u});
  const list=[small('pause','Escape',0)];
  const act=padAction();
  if(G.state==='hall')return act?[...list,{id:'act',code:'KeyF',x:cx,y:cy,r:36*u}]:list;
  if(G.state==='paused')return list;
  list.push(act?{id:'act',code:'KeyF',x:cx,y:cy,r:36*u}:{id:'primary',slot:0,x:cx,y:cy,r:36*u});
  const ring=(o,deg)=>{const a=deg*Math.PI/180;list.push({...o,x:cx+80*u*Math.cos(a),y:cy+80*u*Math.sin(a),r:22*u})};
  ring({id:'secondary',slot:1},222);
  ring({id:'special',slot:2,code:'Space'},264);
  ring({id:'super',slot:3,code:'KeyE'},306);
  if(G.run){
    ring({id:'dash',code:'ShiftLeft'},180);
    list.push({id:'heal',code:'KeyR',x:W-128*u,y:H-28*u,r:18*u},small('map','KeyM',1),small('bag','KeyI',2));
  }
  return list;
}
function padDown(b){
  if(b.id==='primary'){mouse.left=true;pressedAt.Mouse0=clock()}
  else if(b.id==='secondary'){mouse.right=true;pressedAt.Mouse2=clock()}
  else {
    keys.add(b.code);pressedAt[b.code]=clock();onKey(b.code);
    if(page)keys.clear();
  }
}
function padUp(b){
  if(b.id==='primary')mouse.left=false;
  else if(b.id==='secondary')mouse.right=false;
  else keys.delete(b.code);
}
function dropFingers(){
  for(const f of fingers.values())if(f.button)padUp(f.button);
  fingers.clear();
}
function touchStart(t){
  const x=t.clientX,y=t.clientY,f={x,y,x0:x,y0:y};
  fingers.set(t.identifier,f);
  if(portrait()){f.idle=true;return}
  if(page){
    // Меню могло открыться прямо под пальцем, поэтому первые мгновения нажатия не считаются
    pointer(t);hoverPage();
    if(page.age>.2){f.page=page;f.row=rowAt(mouse.sx,mouse.sy)}
    return;
  }
  if(G.state==='select'){pointer(t);onClick();return}
  if(G.state==='over'&&!G.run){onKey('Enter');return}
  const u=padUnit();
  let best=null,gap=9*u; // промах мимо кнопки на несколько миллиметров прощается
  for(const b of padButtons()){
    const d=Math.hypot(x-b.x,y-b.y)-b.r;
    if(d<gap){gap=d;best=b}
  }
  if(best){f.button=best;padDown(best)}
  else if(x<innerWidth*.5&&![...fingers.values()].some(o=>o.stick))f.stick=true;
}
function touchMove(t){
  const f=fingers.get(t.identifier);
  if(!f)return;
  f.x=t.clientX;f.y=t.clientY;
  if(f.page&&f.page===page){pointer(t);hoverPage()}
  if(f.stick){ // основание джойстика тянется за пальцем
    const r=STICK*padUnit(),d=Math.hypot(f.x-f.x0,f.y-f.y0);
    if(d>r){f.x0+=(f.x-f.x0)*(1-r/d);f.y0+=(f.y-f.y0)*(1-r/d)}
  }
}
function touchEnd(t){
  const f=fingers.get(t.identifier);
  fingers.delete(t.identifier);
  if(!f)return;
  if(f.button)padUp(f.button);
  if(f.page&&f.page===page&&f.row>=0){
    pointer(t);
    if(rowAt(mouse.sx,mouse.sy)===f.row)hoverPage(true);
  }
}
for(const [name,fn] of [['touchstart',touchStart],['touchmove',touchMove],['touchend',touchEnd]]){
  addEventListener(name,e=>{
    e.preventDefault(); // без этого браузер шлёт следом поддельную мышь, листает и увеличивает страницу
    touch.on=true;
    for(const t of e.changedTouches)fn(t);
    if(name==='touchend'&&!mobileApp&&!desktop&&!touch.asked&&matchMedia('(hover: none)').matches){
      touch.asked=true; // в браузере телефона первый же тап убирает адресную строку
      document.documentElement.requestFullscreen?.().then(()=>screen.orientation.lock('landscape')).catch(()=>{});
    }
  },{passive:false});
}
addEventListener('touchcancel',dropFingers);
addEventListener('mousemove',e=>{
  if(touch.on&&(e.movementX||e.movementY)&&!e.sourceCapabilities?.firesTouchEvents){touch.on=false;dropFingers()}
});
function pauseHunt(){
  dropFingers();
  if(touch.on&&G.run&&G.state==='play'&&!page&&!G.fadeDir&&!G.player.dead)pauseGame();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseHunt()});
addEventListener('resize',()=>{if(portrait())pauseHunt()});
// Кнопка «Назад» на Android. false — игра уже на главном экране, приложение можно закрыть.
function backButton(){
  if(intro.on){intro.skip();return true}
  if(capture){capture=null;return true}
  if(page){
    if(page.back){page.back();return true}
    return G.state!=='title';
  }
  if(!G.fadeDir)onKey('Escape');
  return true;
}

// Направление движения: клавиши или джойстик
function moveAxes(){
  const k=(...codes)=>Number(codes.some(down));
  for(const f of fingers.values())if(f.stick){
    const x=f.x-f.x0,y=f.y-f.y0,d=Math.hypot(x,y);
    return d>STICK*.2*padUnit()?[x/d,y/d]:[0,0];
  }
  return [k('KeyD','ArrowRight')-k('KeyA','ArrowLeft'),k('KeyS','ArrowDown')-k('KeyW','ArrowUp')];
}
// Прицел сам берёт ближайшего врага, которого видно. Потяни кнопку удара в сторону, чтобы целиться вручную.
function touchAim(p){
  const u=padUnit(),flask=p.kind==='alchemist';
  touch.target=null;touch.aim=null;
  const [ix,iy]=moveAxes();
  if(ix||iy)touch.dir=[ix,iy];
  const [dx,dy]=touch.dir||[p.flip?-1:1,0];
  if(flask&&(p.action?.healing||down('Space')||recently('Space'))&&!p.action?.lockFacing)return {x:p.x,y:p.y}; // лечебный туман себе под ноги
  for(const f of fingers.values())if(f.button?.id==='primary'){
    const x=f.x-f.x0,y=f.y-f.y0,d=Math.hypot(x,y);
    if(d>16*u){
      const far=Math.min(1,d/(60*u))*190;
      touch.dir=[x/d,y/d];
      return touch.aim={x:p.x+x/d*far,y:p.y+y/d*far};
    }
  }
  let best=1e9;
  for(const e of G.enemies){
    if(!alive(e))continue;
    let d=dist(p.x,p.y,e.x,e.y);
    if(d>360)continue;
    if(!mixtureReaches(p,e))d+=400; // за стеной: только если больше некого
    if(e===touch.last)d*=.8;        // не прыгать между двумя соседями
    if(d<best){best=d;touch.target=e}
  }
  const e=touch.last=touch.target;
  if(!e)return {x:p.x+dx*90,y:p.y+dy*90};
  const spray=p.action?.name==='spray'||mouse.right||recently('Mouse2');
  return {x:e.x,y:flask&&!spray?e.y+FOOT*(e.scale-1):bodyY(e)};
}
function drawTouchAim(c){
  const p=G.player;
  if(G.state!=='play'||!p||p.dead)return;
  if(touch.aim){
    const a=toScreen(p.x,bodyY(p)),b=toScreen(touch.aim.x,touch.aim.y);
    for(let i=3;i<=8;i++)gem(c,a.x+(b.x-a.x)*i/8,a.y+(b.y-a.y)*i/8,i===8?8:3);
  }else if(alive(touch.target)){
    const e=touch.target,q=toScreen(e.x,e.y+FOOT*e.scale),w=15*e.scale*G.zoom,k=1+.08*Math.sin(G.time*7);
    c.save();c.strokeStyle=frost;c.lineWidth=1.2;c.globalAlpha=.85;
    for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
      c.beginPath();c.ellipse(q.x,q.y,w*k,w*.42*k,0,a+.45,a+1.12);c.stroke();
    }
    c.restore();
  }
}

// ---------- Рисунок кнопок ----------
function padIcon(c,id,r,on){
  const ink=on?frost:dim;
  c.strokeStyle=c.fillStyle=ink;c.lineWidth=1.6;c.lineCap=c.lineJoin='round';
  const line=(...q)=>{c.beginPath();for(let i=0;i<q.length;i+=2)c.lineTo(q[i],q[i+1]);c.stroke()};
  if(id==='pause'){c.fillRect(-4,-5,2.6,10);c.fillRect(1.4,-5,2.6,10)}
  else if(id==='map'){line(-6,-4,-2,-6,2,-4,6,-6,6,4,2,6,-2,4,-6,6,-6,-4);line(-2,-6,-2,4);line(2,-4,2,6)}
  else if(id==='bag'){line(-5,-2,-6,6,6,6,5,-2,-5,-2);c.beginPath();c.arc(0,-2,3.2,Math.PI,0);c.stroke();gem(c,0,2,4,ink)}
  else if(id==='dash'){for(const x of [-7,-1,5])line(x-2,-5,x+3,0,x-2,5)}
  else if(id==='heal'){c.fillRect(-1.7,-6,3.4,12);c.fillRect(-6,-1.7,12,3.4)}
  else if(id==='act'){gem(c,0,0,20,ink);gem(c,0,0,12,'#0b2030');gem(c,0,0,6,ink)}
}
function drawPad(){
  const dpr=Math.min(window.devicePixelRatio||1,2),w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);
  if(!touch.on){if(pad.width>1)pad.width=pad.height=1;return}
  if(pad.width!==w||pad.height!==h){pad.width=w;pad.height=h}
  const c=pc,u=padUnit();
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.setTransform(dpr,0,0,dpr,0,0);
  if(portrait()){
    c.fillStyle='#07060b';c.fillRect(0,0,innerWidth,innerHeight);
    label(c,'Поверни телефон боком',innerWidth/2,innerHeight/2,Math.round(innerWidth/16));
    return;
  }
  const buttons=padButtons();
  if(!buttons.length)return;
  const pressed=id=>[...fingers.values()].some(f=>f.button?.id===id);
  if(G.state!=='paused'){
    const s=[...fingers.values()].find(f=>f.stick),x=s?s.x0:88*u,y=s?s.y0:innerHeight-84*u;
    c.globalAlpha=s?.6:.3;c.lineWidth=1.5*u;c.strokeStyle=frost;c.fillStyle='#071122';
    c.beginPath();c.arc(x,y,STICK*u,0,7);c.fill();c.stroke();
    c.globalAlpha=s?.95:.5;
    c.fillStyle='#8fded5';c.beginPath();c.arc(s?s.x:x,s?s.y:y,19*u,0,7);c.fill();
  }
  const p=G.player,hero=G.state==='play'&&HEROES[p.kind];
  for(const b of buttons){
    const sk=b.slot!==undefined&&Object.values(hero.skills)[b.slot],left=sk?p.cds[b.id]:b.id==='dash'?p.recover:0;
    const ready=b.id==='heal'?p.energy>=3&&p.hp<p.maxHp:left<=0,full=sk?sk.cd:p?.kind==='pixie'?.92:1.32;
    c.save();c.translate(b.x,b.y);c.scale(u,u);
    const r=b.r/u,hit=pressed(b.id);
    c.globalAlpha=hit?.95:ready?.78:.55;
    c.beginPath();c.arc(0,0,r,0,7);c.fillStyle=hit?'#17384a':'#071122';c.fill();
    c.lineWidth=hit?2.2:1.3;c.strokeStyle=b.id==='act'?gold:ready?'#7fd8d0':'#3b4a63';c.stroke();
    if(left>0&&full>=.5){ // остаток перезарядки — убывающий сектор
      c.fillStyle='#000000a0';c.beginPath();c.moveTo(0,0);
      c.arc(0,0,r-1,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,left/full));c.fill();
    }
    c.globalAlpha=ready?1:.7;
    c.save();
    if(sk){c.translate(0,b.slot?-4:-5);const k=b.slot?1.45:2.2;c.scale(k,k);abilityMark(c,0,0,b.slot,ready)}
    else if(b.id==='act'){c.translate(0,-5);padIcon(c,'act',r,true)}
    else {if(b.id==='heal'||b.id==='dash')c.translate(0,b.id==='dash'?-3:0);padIcon(c,b.id,r,ready)}
    c.restore();
    const name=sk?sk.name:{dash:'Рывок',act:'Действие'}[b.id];
    if(name){
      const big=r>30;
      text(c,left>1?left.toFixed(1):name,0,big?19:12,{size:big?8.5:6.6,align:'center',color:ready?pearl:'#a59fc0'});
    }
    c.restore();
  }
  c.globalAlpha=1;
}
// Телефон не успевает — уменьшаем число точек, а не частоту кадров
function watchSpeed(dt){
  if(!touch.on||options.resolution||!['hall','play'].includes(G.state)||G.time<4)return;
  touch.slow=fps<42?touch.slow+dt:0;
  if(touch.slow>3&&S>1.5){touch.slow=0;touch.limit=Math.max(1.5,S*.75);resize()}
}
