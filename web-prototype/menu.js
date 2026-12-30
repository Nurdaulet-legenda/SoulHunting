'use strict';
// The current page freezes its underlying scene. Rows are shared by mouse and keyboard.
let page=null, capture=null, fps=0;
const desktop = location.origin==='https://game.soul-hunting.invalid' && window.chrome?.webview;
function desktopFullscreen(enabled){
  options.fullscreen=enabled;
  desktop.postMessage(enabled?'fullscreen':'window');
  save();
}
if(desktop){
  if(options.fullscreen)desktop.postMessage('fullscreen');
  addEventListener('keydown',event=>{
    if(event.code!=='F11'&&!(event.altKey&&event.code==='Enter'))return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(event.repeat)return;
    desktopFullscreen(!options.fullscreen);
    if(page?.refreshDisplay)page.refreshDisplay();
  });
}
function openPage(title,rows,back,notes=[],art=null) {
  page={title,rows,back,notes,art,index:Math.max(0,rows.findIndex(r=>r[1])),age:0};
  clearInput();
}
function clearInput(){
  keys.clear(); mouse.left=mouse.right=false;
  for(const k in pressedAt) delete pressedAt[k];
}
function closePage(){ page=null; capture=null; clearInput(); }
function titleScreen(){
  G.state='title'; G.run=null;
  const begin=reset=>{
    if(reset) {profile=fresh(); save();}
    closePage(); transition(enterHall);
  };
  openPage('',[
    [tr('Продолжить','Continue'),profile?()=>begin(false):null],
    [tr('Новая игра','New game'),()=>profile?
      openPage(tr('Начать заново?','Start again?'),[
        [tr('Отмена','Cancel'),titleScreen],[tr('Начать заново','Reset progress'),()=>begin(true)]
      ],titleScreen,[tr('Текущий прогресс будет заменён.','This replaces your current progress.')]):begin(true)],
    [tr('Настройки','Settings'),()=>settings(titleScreen)],
    [tr('Коллекция духов','Spirit collection'),()=>collection(0)],
    [tr('Об игре','About'),()=>openPage('Soul Hunting',[[tr('Назад','Back'),titleScreen]],titleScreen,[
      tr('В ночь потопа король забрал имена своих подданных.','The king took every name on the night of the flood.'),
      tr('Теперь лишь духи помнят дорогу к трону.','Only the spirits remember the way to the throne.'),
      tr('Охоться за отголосками. Верни имена забытым.','Hunt their echoes. Restore the forgotten names.'),
      '','Datadir Game Studio   ·   Nurdaulet-legenda   ·   '+tr('Бета 0.4.1','Beta 0.4.1')
    ])],
    ...(desktop?[[tr('Выход','Exit'),()=>desktop.postMessage('exit')]]:[])
  ],null);
}
const lockedFilter='grayscale(1) brightness(1.15)';
function spiritPortrait(kind){
  return c=>{
    c.save();
    if(heroLocked(kind))c.filter=lockedFilter;
    glow(c,320,121,65,'#78cbff',.23);
    const a=SPR[kind].animations.idle;
    drawSprite(c,frameRect(SPR[kind],'idle',Math.floor(page.age*1000/a.frame_ms)%a.frames),320,111,false,1.25,1,false);
    c.restore();
  };
}
function collection(i){
  const kind=HERO_KINDS[i], h=HEROES[kind];
  openPage(h.title,[[tr('Следующий дух','Next spirit'),()=>collection((i+1)%HERO_KINDS.length)],
    [tr('Назад','Back'),titleScreen]],titleScreen,[
    ...Array(5).fill(''),
    h.story,
    Object.values(h.skills).map(s=>s.name).join('   ·   '),
    ...(heroLocked(kind)?[tr('Облик откроется после первой победы.','Win a hunt to unlock this spirit.')]:[])
  ],spiritPortrait(kind));
}
function settings(back,index=0){
  const toggle=(k,n)=>()=>{options[k]=n?(options[k]+1)%n:!options[k];save();resize();settings(back,page.index)};
  const on=k=>options[k]?tr('да','on'):tr('нет','off');
  openPage(tr('Настройки','Settings'),[
    [tr('Разрешение','Resolution')+'    '+['Auto','1280 × 720','1920 × 1080'][options.resolution],toggle('resolution',3)],
    ...(mobileApp?[]:[[tr('Полный экран','Fullscreen')+(desktop?'  F11':'')+'    '+((desktop?options.fullscreen:document.fullscreenElement)?'−':'+'),async()=>{
      if(desktop){
        desktopFullscreen(!options.fullscreen);
        settings(back,1);
        return;
      }
      try {if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
      catch {openPage('F11',[[tr('Назад','Back'),()=>settings(back)]],back,['Полный экран доступен через браузер.']);return}
      settings(back,1)
    }]]),
    [tr('Высокая детализация','High detail')+'    '+on('detail'),toggle('detail')],
    [tr('Тряска камеры','Camera shake')+'    '+on('shake'),toggle('shake')],
    [tr('Частицы','Particles')+'    '+options.particles*50+'%',toggle('particles',3)],
    ['FPS    '+on('fps'),toggle('fps')],
    [tr('Музыка','Music')+'    '+options.music*25+'%',toggle('music',5)],
    [tr('Звуки','Sounds')+'    '+options.sound*25+'%',toggle('sound',5)],
    ...(touch.on?[]:[[tr('Управление','Controls'),()=>bindings(back)]]),
    [tr('Язык меню    Русский','Menu language    English'),toggle('en')],
    [tr('Назад','Back'),back]
  ],back);
  page.index=index;
  page.refreshDisplay=()=>settings(back,page.index);
}
function bindings(back){
  const exit=()=>settings(back,8);
  openPage(tr('Управление','Controls'),[
    ...Object.entries(controls).map(([k,v])=>[tr(...v)+'     '+keyName(k),()=>{capture=k}]),
    [tr('Сбросить','Reset'),()=>{options.bindings={};save();bindings(back)}],
    [tr('Назад','Back'),exit]
  ],exit);
  page.rebind=()=>bindings(back);
}
function rowBox(i){
  // Под палец строки выше
  const home=!page.title, h=home?(touch.on?31:26):Math.min(touch.on?34:26,(246-page.notes.length*17)/page.rows.length);
  return {x:home?130:320,y:home?169+h*i:315-(page.rows.length-1-i)*h,w:home?182:355,h};
}
function hoverPage(click=false){
  if(!page||G.fadeDir||capture)return;
  const i=rowAt(mouse.sx,mouse.sy);
  if(i<0)return;
  page.index=i;
  if(click)page.rows[i][1]();
}
const rowAt=(px,py)=>page.rows.findIndex((row,i)=>{
  const {x,y,w,h}=rowBox(i);
  return row[1]&&Math.abs(px-x)<w/2&&Math.abs(py-y)<h/2;
});
function pageKey(code){
  if(capture){
    if(code==='Escape'){capture=null;return}
    if(!/^(Key(?!Z|Q)[A-Z]|Digit[0-9]|Space|ShiftLeft|ShiftRight)$/.test(code))return;
    const other=Object.keys(controls).find(k=>binding(k)===code);
    if(other)options.bindings[other]=binding(capture);
    options.bindings[capture]=code;save();
    const idx=page.index; capture=null; page.rebind(); page.index=idx;return;
  }
  if(code==='Escape')page.back?.();
  else if(code==='Enter'||code==='Space')page.rows[page.index][1]?.();
  else {
    const d={ArrowUp:-1,KeyW:-1,ArrowDown:1,KeyS:1}[code];
    if(!d)return;
    const n=page.rows.length;
    do {page.index=(page.index+d+n)%n}while(!page.rows[page.index][1]);
  }
}
function drawPage(c){
  const home=!page.title;
  c.save();
  if(home){
    c.globalAlpha=Math.min(1,page.age*3.5);
    wordmark(c,130,77);
    label(c,tr('Бета 0.4.1','Beta 0.4.1'),130,331,9,dim,'Segoe UI');
  }else{
    c.fillStyle='#020711cd';c.fillRect(0,0,640,360);
    mist(c,320,40,215,130,.12);
    label(c,capture?tr('Нажми клавишу','Press a key'):page.title,320,35,21);
    rule(c,320,56,175);
    page.notes.forEach((s,i)=>label(c,s,320,79+17*i,11,dim,'Segoe UI'));
    page.art?.(c);
  }
  page.rows.forEach(([name,action],i)=>{
    const {x,y,h,w}=rowBox(i),active=i===page.index;
    if(active){
      mist(c,x,y,w*.48,h*.8,.17);
      for(const d of [-1,1]){
        const a=x+d*(home?77:157);
        gem(c,a,y,6,frost);gem(c,a+d*(7+Math.sin(performance.now()/320)),y,2);
      }
    }
    label(c,name,x,y,home?14:h<21?11:13,!action?'#667588':active?frost:pearl);
  });
  if(capture)label(c,tr('A–Z кроме Q и Z, цифры, Shift или пробел. Esc — отмена.','Letters except Q and Z, numbers, Shift or Space. Esc cancels.'),320,344,10,gold,'Segoe UI');
  c.restore();
}
