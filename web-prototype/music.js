'use strict';
// Музыка игры. Три главные темы: меню, лобби и бой, для итогов похода есть две короткие.
// title — тёмный ре минор с хором. hall — тёплый фа мажор: фортепиано, флейта, арфа, без гула и шумов.
// battle и boss — один рок-состав на 140 ударов в минуту: в болоте гитары приглушены, у стражей ревут вместе с соло.
// Сцену выбирает musicScene в audio.js. Слои calm, fight и rage включаются на ходу, не сбивая такт.
const STEPS={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const midi=s=>{const [,n,x,o]=/^([A-G])([#b]?)(\d)$/.exec(s);return 12*(+o+1)+STEPS[n]+(x==='#')-(x==='b')};
const bars=s=>s.split('|').map(bar=>bar.trim().split(/\s+/));
const chords=s=>bars(s).map(bar=>bar.map(midi));

// ---------- Способы игры ----------
// say(нота, доля, длительность в долях, сила). q: bar, pass, chord, root, beats, chords, seconds, roll.
const sing=(text,shift=0)=>{ // 'A4:2.5 Bb4 . | …' — нота и число долей, точка — пауза
  const line=bars(text).map(bar=>{
    let at=0;
    return bar.flatMap(q=>{const [n,d=1]=q.split(':'),t=at;at+=+d;return n==='.'?[]:[[midi(n)+shift,t,+d]]});
  });
  return (say,q)=>{for(const [n,t,d] of line[q.bar%line.length])say(n,t,d,t?.88:1)};
};
// Аккорд. Общие с соседним тактом ноты тянутся, пока хватает сэмпла
const hold=(shift=0)=>(say,q)=>{
  const span=Math.max(1,Math.floor(7/q.seconds));
  for(const n of q.chord){
    let from=q.bar,to=q.bar;
    while(from&&q.chords[from-1].includes(n))from--;
    while(to+1<q.chords.length&&q.chords[to+1].includes(n))to++;
    if((q.bar-from)%span===0)say(n+shift,0,Math.min(span,to-q.bar+1)*q.beats+.3,1);
  }
};
const bass=(shift=0)=>(say,q)=>say(q.root+shift,0,q.beats,1);
const arp=(order,odds=1,shift=0)=>(say,q)=>{
  const c=[...q.chord,...q.chord.map(n=>n+12),...q.chord.map(n=>n+24)];
  order.forEach((k,i)=>{if(k!==null&&q.roll()<odds)say(c[k]+shift,i*q.beats/order.length,3,i%2?.68:1)});
};
// Ударные: X громко, x обычно, o тихо
const beat=text=>{
  const lines=text.split('|');
  return (say,q)=>[...lines[q.bar%lines.length]].forEach((c,i,all)=>{
    const v={X:1,x:.62,o:.35}[c];if(v)say(null,i*q.beats/all.length,2,v);
  });
};
// Рифф: полутоны от баса такта, сильнее на каждой доле
const riff=(text,shift=0)=>{
  const lines=text.split('|').map(line=>line.trim().split(/\s+/));
  return (say,q)=>lines[q.bar%lines.length].forEach((n,i,all)=>{
    if(n!=='.')say(q.root+shift+Number(n),i*q.beats/all.length,.5,i%4?.75:1);
  });
};
const once=(odds=1,note=null,vel=1)=>(say,q)=>{if(q.roll()<odds)say(note&&midi(note),q.roll()*(odds<1),q.beats*2,vel)};

const THEME='A4:2.5 Bb4:.5 A4|F4:3 E4|G4:1.5 A4:.5 Bb4:2|A4:3 .|D5:2.5 C#5:.5 A4|Bb4:2 A4 G4|G4:2 F4 Eb4|E4:2 C#4:2|F4:2 E4:2|F4:2 D4:2|.:4|.:4';
const GARDEN='A4:1.5 C5:.5 F5:2|E5:1.5 D5:.5 C5:2|D5:1.5 C5:.5 A4:2|Bb4 C5 D5:2|C5:1.5 A4:.5 F4:2|G4 A4 Bb4:2|D5:2 C5 Bb4|G4:3 .|F5:1.5 E5:.5 D5:2|E5:1.5 D5:.5 C5:2|D5 C5 Bb4 D5|C5:3 .|Bb4:1.5 A4:.5 G4:2|E4 G4 C5:2|A4:2 G4 F4|F4:3 .';
// Соло стражей: восемь тактов над риффом и припев, где гитара поёт начало темы меню
const SOLO='D5:1.5 E5:.5 F5 E5:.5 D5:.5|A5:3 G5:.5 F5:.5|F5:.5 E5:.5 D5:.5 E5:.5 F5 A5|Bb5:1.5 G5:1.5 E5|D5:.5 F5:.5 A5 G5:.5 F5:.5 E5|F5:1.5 E5:.5 D5:2|D6:3 C6:.5 A5:.5|G5 Ab5:.5 G5:.5 F5 Eb5';
const CHORUS='A4:1.5 Bb4:.5 A4 F4|D5:3 C5|C5:1.5 D5:.5 C5 A4|G4:3 A4|A4:1.5 Bb4:.5 A4 D5|F5:2 E5 D5|G5:2 F5 Eb5|E5:2 C#5:2';
const THIRDS='F5:1.5 G5:.5 F5 D5|F5:3 E5|A5:1.5 Bb5:.5 A5 F5|E5:3 F5|F5:1.5 G5:.5 F5 F5|Bb5:2 G5 F5|Bb5:2 Ab5 G5|A5:2 E5:2';
const REST='.:4|.:4|.:4|.:4|.:4|.:4|.:4|.:4|';
const CHUG='. . . . 0 . 0 0 0 . 0 0 . . . .|0 . 0 0 0 . 0 0 0 . 0 0 . . . .|0 . 0 0 0 . 0 0 0 . 0 0 . . . .|. . . . . . . . . . . . . . . .';
const STABS='D2 .:2 F2:.5 Eb2:.5|.:3 G2:.5 Ab2:.5|.:3 F2:.5 Eb2:.5|Bb2:1.5 C3:1.5 C#3|D2 .:2 F2:.5 Eb2:.5|.:3 G2:.5 Ab2:.5|.:3 F2:.5 Eb2:.5|G2 Ab2:.5 G2:.5 F2 Eb2|'
  +'D2:1.5 D2:1.5 D2|Bb2:1.5 Bb2:1.5 Bb2|F2:1.5 F2:1.5 F2|C3:1.5 C3:1.5 C3|D2:1.5 D2:1.5 D2|Bb2:1.5 Bb2:1.5 Bb2|Eb2:1.5 Eb2:1.5 Eb2|A2:1.5 A2:.5 A2 A2';
// Одна партия двумя дублями по краям: так она звучит широко, а не из одной точки
const wide=(part,pan)=>[-1,1].map((side,take)=>({...part,pan:side*pan,take,detune:side*(part.detune||0)}));

// ---------- Партитуры ----------
// loud — громкость всей сцены, rise — за сколько секунд она вступает, loose — разброс нот в секундах, как у живых рук.
// part: inst, play, level, pan, wet (доля эха), layer, when(проход, такт), skip (с какой секунды сэмпла), fade, release, take (дубль), detune (центы)
const SCORE={
  title:{beat:1,beats:4,rise:3,loud:1.2,
    chords:chords('D3 F3 A3|D3 F3 Bb3|D3 G3 Bb3|C#3 E3 A3|D3 F3 A3|D3 F3 Bb3|Eb3 G3 Bb3|C#3 E3 A3|D3 A3|D3 A3|D3 F3 A3|D3 A3'),
    bass:chords('D2|Bb1|G2|A1|D2|Bb1|G2|A1|D2|D2|D2|D2').flat(),
    parts:[
      {inst:'drone',loop:true,level:.42},
      {inst:'choir',play:hold(),level:.42,wet:.7},
      {inst:'cello',play:bass(),level:.34,pan:-.25,wet:.4,when:(p,b)=>p||b>3},
      {inst:'box',play:sing(THEME,12),level:1.15,pan:.25,wet:.7,when:p=>p%4===0||p%4===3},
      {inst:'cello',play:sing(THEME),level:.6,pan:-.1,wet:.6,when:p=>p%4===1},
      {inst:'chant',play:sing(THEME),level:.55,wet:.9,when:p=>p%4===2},
      {inst:'cello',play:sing(THEME,-12),level:.4,pan:-.2,wet:.6,when:p=>p%4===3},
      {inst:'harp',play:arp([0,2,3,4,5,4,3,2],.62),level:.4,pan:-.35,wet:.6,when:(p,b)=>p%4||b>7},
      {inst:'bell',play:once(1,'D3'),level:.6,pan:.4,wet:1.2,when:(p,b)=>b===0||b===8},
      {inst:'water',play:once(.8),level:.5,pan:-.5,wet:.9,when:(p,b)=>b===10||p%4===2&&b%4===2},
      {inst:'whisper',play:once(.8),level:.5,pan:.5,wet:1,when:(p,b)=>b===11}
    ]},
  hall:{beat:.9091,beats:4,rise:2,loud:1.3,
    chords:chords('F3 A3 C4|E3 G3 C4|D3 F3 A3 C4|D3 F3 Bb3|C3 F3 A3|D3 G3 Bb3|D3 F3 Bb3|C3 E3 G3|D3 F3 A3|C3 E3 A3|D3 F3 Bb3|C3 F3 A3|D3 G3 Bb3|C3 E3 G3|C3 F3 A3|C3 F3 A3'),
    bass:chords('F2|E2|D2|Bb1|A1|G2|Bb1|C2|D2|C2|Bb1|A1|G2|C2|F2|F2').flat(),
    parts:[
      ...wide({inst:'pad',play:hold(),level:.3,detune:5,wet:.4,fade:.5},.85),
      {inst:'piano',play:bass(),level:.5,pan:-.2,wet:.3},
      {inst:'piano',play:arp([null,1,null,2,null,3,null,2],.85),level:.42,pan:-.45,wet:.4},
      {inst:'harp',play:arp([0,null,2,null,4,null,3,null],.8),level:.34,pan:-.75,wet:.5},
      {inst:'harp',play:arp([null,3,null,5,null,4,null,1],.55),level:.3,pan:.75,wet:.5},
      {inst:'piano',play:sing(GARDEN),level:.85,pan:.2,wet:.45,when:p=>p%3===0},
      {inst:'flute',play:sing(GARDEN),level:.6,pan:.3,wet:.6,when:p=>p%3===1},
      {inst:'piano',play:sing(GARDEN,12),level:.5,pan:.4,wet:.6,when:(p,b)=>p%3===2&&b%4<2}
    ]},
  battle:{beat:.42857,beats:4,loose:.004,rise:.3,loud:.92,
    chords:chords('D3 F3 A3|D3 F3 A3|D3 F3 Bb3|C3 E3 G3|D3 F3 A3|D3 F3 A3|Eb3 G3 Bb3|C#3 E3 A3'),
    bass:chords('D2|D2|Bb1|C2|D2|D2|Eb2|A1').flat(),
    parts:[
      ...wide({inst:'pad',play:hold(),level:.26,detune:5,wet:.5,fade:.4},.8),
      {inst:'clean',play:arp([0,null,2,null,3,null,2,null]),level:.42,pan:-.45,wet:.45},
      {inst:'clean',play:arp([null,1,null,4,null,1,null,3],.8),level:.36,pan:.45,wet:.45},
      {inst:'bell',layer:'calm',play:once(1,'D3'),level:.35,wet:1,when:(p,b)=>b===0},
      {inst:'kick',layer:'calm',play:beat('x..o............'),level:.4,wet:.5},
      {inst:'kick',layer:'fight',play:beat('X..x..x.X.x...x.|X..x..x.X.x..xx.'),level:.6,wet:.05},
      {inst:'snare',layer:'fight',play:beat('....X.......X...|....X.......X...|....X.......X...|....X..o....X.xx'),level:.72,wet:.25},
      {inst:'hat',layer:'fight',play:beat('X.x.X.x.X.x.X.x.'),level:1.3,pan:.3,wet:.1},
      {inst:'bassgtr',layer:'fight',play:riff('0 . 0 . 0 . 0 0 0 . 0 . 0 . 0 .'),level:.38,release:.04},
      ...wide({inst:'mute',layer:'fight',play:riff('0 . . 0 . . 0 . 0 . 0 . . . 0 .|0 . . 0 . . 0 . 0 . 0 . 3 . 1 .'),level:.62,wet:.08},.75),
      ...wide({inst:'power',layer:'fight',play:sing('.:4|.:4|Bb2:3.8|C3:3.8|.:4|.:4|Eb2:3.8|A2:1.5 A2:1.5 A2:.8'),level:.36,release:.05,wet:.12},.8)
    ]},
  boss:{beat:.42857,beats:4,loose:.004,rise:.02,loud:.88,
    chords:chords('D3 A3|D3 A3|D3 A3|Bb3 F3|D3 A3|D3 A3|D3 A3|Eb3 G3|D3 F3 A3|D3 F3 Bb3|C3 F3 A3|C3 E3 G3|D3 F3 A3|D3 F3 Bb3|Eb3 G3 Bb3|C#3 E3 A3'),
    bass:chords('D2|D2|D2|D2|D2|D2|D2|D2|D2|Bb1|F2|C2|D2|Bb1|Eb2|A1').flat(),
    parts:[
      {inst:'crash',play:beat('X...............'),level:.7,pan:-.35,wet:.2,when:(p,b)=>b%8===0},
      {inst:'crash',play:beat('X...............'),level:.5,pan:.4,wet:.2,when:(p,b)=>b===12},
      {inst:'kick',play:beat('X.xx..xxX.xx..x.|X.xx..xxX.xx..x.|X.xx..xxX.xx..x.|X.....x.....X...'),level:.66,wet:.04,when:(p,b)=>b<8},
      {inst:'kick',play:beat('X..x..X.x..x..x.'),level:.66,wet:.04,when:(p,b)=>b>7},
      {inst:'snare',play:beat('....X.......X...|....X.......X...|....X.......X...|....X.......X.xx|....X.......X...|....X.......X...|....X.......X..x|....X...X.X.XXXX'),level:.8,wet:.22},
      {inst:'tom',play:sing('.:2 F3:.25 F3:.25 C3:.5 G2:.5 G2:.5'),level:.6,wet:.2,when:(p,b)=>b===15},
      {inst:'hat',play:beat('X.x.X.x.X.x.X.x.'),level:1.3,pan:.3,wet:.08,when:(p,b)=>b<8},
      {inst:'openhat',play:beat('X...X...X...X...'),level:1,pan:.3,wet:.1,when:(p,b)=>b>7},
      {inst:'bassgtr',play:riff('0 . 0 0 0 . 0 0 0 . 0 0 3 . 1 .|0 . 0 0 0 . 0 0 0 . 0 0 5 . 6 .|0 . 0 0 0 . 0 0 0 . 0 0 3 . 1 .|8 . 8 . 8 . 10 . 10 . 10 . 11 . 11 .|0 . 0 0 0 . 0 0 0 . 0 0 3 . 1 .|0 . 0 0 0 . 0 0 0 . 0 0 5 . 6 .|0 . 0 0 0 . 0 0 0 . 0 0 3 . 1 .|5 . 5 . 6 . 5 . 3 . 3 . 1 . 1 .',-12),level:.42,release:.04,when:(p,b)=>b<8},
      {inst:'bassgtr',play:riff('0 . 0 . 0 . 0 . 0 . 0 . 0 . 0 0'),level:.42,release:.04,when:(p,b)=>b>7},
      ...wide({inst:'mute',play:riff(CHUG),level:.74,wet:.06},.8).map(p=>({...p,when:(q,b)=>b<7})),
      ...wide({inst:'power',play:sing(STABS),level:.5,release:.03,wet:.1},.8),
      {inst:'lead',play:sing(SOLO+'|'+REST.slice(0,-1)),level:.5,pan:.1,wet:.4,release:.05,when:(p,b)=>p%2===1&&b<8},
      {inst:'lead',play:sing(REST+CHORUS),level:.52,pan:.1,wet:.4,release:.05},
      {inst:'kick',layer:'rage',play:beat('.x..xx..xx..xx.x'),level:.6,wet:.04},
      {inst:'lead',layer:'rage',play:sing(REST+THIRDS),level:.36,pan:-.4,wet:.4,release:.05},
      {inst:'chant',layer:'rage',play:hold(),level:.24,wet:.6,skip:.6,fade:.1}
    ]},
  lost:{beat:1.2,beats:4,rise:.2,loud:1.1,
    chords:chords('D3 F3 A3|D3 F3 Bb3|D3 G3 Bb3|C#3 E3 A3|D3 A3|D3 A3|D3 F3 A3|D3 A3'),
    bass:chords('D2|Bb1|G2|A1|D2|D2|D2|D2').flat(),
    parts:[
      {inst:'drone',loop:true,level:.45},
      {inst:'choir',play:hold(),level:.38,wet:.9},
      {inst:'boom',play:once(1),level:.6,wet:.5,when:(p,b)=>!p&&!b},
      {inst:'bell',play:once(1,'D3'),level:.4,wet:1,when:(p,b)=>b===0},
      {inst:'box',play:sing('F5 E5 F5 D5|E5 C5 D5:2|.:4|.:4|A5:2.5 Bb5:.5 A5|F5 E5 F5 D5|.:4|.:4'),level:1,pan:.2,wet:1},
      {inst:'cello',play:bass(),level:.35,pan:-.2,wet:.6},
      {inst:'whisper',play:once(.6),level:.5,wet:1,when:(p,b)=>b>5}
    ]},
  won:{beat:1,beats:4,rise:.2,loud:1.2,
    chords:chords('Bb2 F3 Bb3 D4|C3 G3 C4 E4|D3 A3 D4 F#4|D3 A3 D4 F#4|D3 G3 Bb3 D4|D3 F#3 A3 D4|Eb3 G3 Bb3|D3 F#3 A3'),
    bass:chords('Bb1|C2|D2|D2|G2|D2|Eb2|D2').flat(),
    parts:[
      {inst:'choir',play:hold(),level:.35,wet:.8},
      {inst:'chant',play:sing('F4:4|G4:4|A4:2 F#4:2|A4:4|Bb4:2 A4 G4|F#4:4|G4:2 Bb4:2|A4:4'),level:.45,wet:.8,skip:.6,fade:.2,when:p=>!p},
      {inst:'cello',play:bass(),level:.35,wet:.4},
      {inst:'harp',play:arp([0,1,2,3,4,5,6,5],.9),level:.5,pan:-.2,wet:.6},
      {inst:'box',play:sing('.:4|.:4|A5:2.5 Bb5:.5 A5|F#5:4|G5:1.5 A5:.5 Bb5:2|A5:4|G5:2 Eb5:2|F#5:2 D5:2'),level:.9,pan:.3,wet:.8},
      {inst:'bell',play:once(1,'D3'),level:.4,wet:.9,when:(p,b)=>b===2}
    ]}
};

// ---------- Проигрыватель ----------
// Высоты, в которых рассчитан каждый инструмент
const ROOTS={};
for(const id of Object.keys(sound.count)){
  const [group,name,n]=id.split('.');
  if(group==='inst'&&n)(ROOTS[name]||=[]).push(+n);
}
// Дубли широкой партии берут разные записи одной ноты
function sample(inst,note,roll,take){
  const list=ROOTS[inst];
  if(!list){
    const id='inst.'+inst;
    return [sound.bank[id+'#'+Math.floor(roll()*sound.count[id])],1];
  }
  const root=list.reduce((a,b)=>Math.abs(b-note)<Math.abs(a-note)?b:a);
  const id='inst.'+inst+'.'+root,n=sound.count[id],half=n>>1;
  const v=n<2?0:take===undefined?Math.floor(roll()*n):take*half+Math.floor(roll()*half);
  return [sound.bank[id+'#'+v],2**((note-root)/12)];
}
const trackReady=name=>SCORE[name].parts.every(p=>p.layer||Object.keys(sound.count)
  .filter(id=>id==='inst.'+p.inst||id.startsWith('inst.'+p.inst+'.')).every(id=>sound.bank[id+'#0']));

// Дека — одна играющая партитура. dry и wet ведут в микшер, каждый слой включается своей парой ручек.
function startDeck(mix,name,at){
  const {ctx}=mix,track=SCORE[name],dry=ctx.createGain(),wet=ctx.createGain();
  dry.connect(mix.music);wet.connect(mix.musicWet);
  for(const g of [dry,wet]){g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(track.loud,at+track.rise)}
  const deck={mix,name,track,dry,wet,layers:{},lit:{},buses:new Map(),loops:[],next:at+.05,n:0,recent:[]};
  light(deck,'base',true,at);
  for(const part of track.parts)if(part.loop){
    const src=ctx.createBufferSource();
    src.buffer=sound.bank['inst.'+part.inst+'#0'];src.loop=true;
    src.connect(busOf(deck,part));src.start(at);deck.loops.push(src);
  }
  return deck;
}
function stopDeck(deck,at,seconds){
  const {ctx}=deck.mix;
  for(const g of [deck.dry,deck.wet]){
    g.gain.cancelScheduledValues(at);g.gain.setTargetAtTime(0,at,seconds/4);
  }
  for(const src of deck.loops)src.stop(at+seconds*1.6);
  setTimeout(()=>{deck.dry.disconnect();deck.wet.disconnect()},(at-ctx.currentTime+seconds*1.6)*1000);
}
function layerOf(deck,name){
  return deck.layers[name]||=[deck.dry,deck.wet].map(to=>{
    const g=deck.mix.ctx.createGain();g.gain.value=0;g.connect(to);return g;
  });
}
function light(deck,name,on,at){
  if(!!deck.lit[name]===on)return;
  deck.lit[name]=on;
  for(const g of layerOf(deck,name))g.gain.setTargetAtTime(on?1:0,at,on?.12:.7);
  // Слой входит сразу, на своём месте в уже идущем такте
  if(on)for(const {n,at:start} of deck.recent)playBar(deck,n,start,name,at+.03);
}
function busOf(deck,part){
  let bus=deck.buses.get(part);
  if(bus)return bus;
  const {ctx}=deck.mix,[dry,wet]=layerOf(deck,part.layer||'base'),send=ctx.createGain(),pan=ctx.createStereoPanner();
  bus=ctx.createGain();bus.gain.value=part.level;pan.pan.value=part.pan||0;send.gain.value=part.wet||0;
  bus.connect(pan);pan.connect(dry);pan.connect(send);send.connect(wet);
  deck.buses.set(part,bus);
  return bus;
}
function strike(deck,part,note,at,dur,vel){
  const {ctx,roll}=deck.mix,[buffer,pitch]=sample(part.inst,note,roll,part.take);
  if(!buffer)return;
  const src=ctx.createBufferSource(),g=ctx.createGain(),rate=pitch*2**((part.detune||0)/1200),fade=part.fade||.004,skip=part.skip||0;
  src.buffer=buffer;src.playbackRate.value=rate;
  const whole=(buffer.duration-skip)/rate,release=part.release||.35;
  if(note===null||whole<1){ // короткие сэмплы затихают сами, плавная ручка им не нужна и стоит дорого
    g.gain.value=vel;src.connect(g);g.connect(busOf(deck,part));src.start(at);return;
  }
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vel,at+fade);
  if(dur<whole)g.gain.setTargetAtTime(0,at+Math.max(fade,dur),release);
  src.connect(g);g.connect(busOf(deck,part));
  src.start(at,skip);src.stop(at+Math.min(whole,dur+release*6));
}
function playBar(deck,n,start,layer,from=0){
  const {track}=deck,{roll}=deck.mix,count=track.chords.length,bar=n%count,pass=Math.floor(n/count);
  const q={bar,pass,roll,chord:track.chords[bar],root:track.bass[bar],beats:track.beats,chords:track.chords,seconds:track.beat*track.beats};
  for(const part of track.parts){
    const own=part.layer||'base';
    if(part.loop||!deck.lit[own]||(layer&&own!==layer)||(part.when&&!part.when(pass,bar)))continue;
    part.play((note,beatNo,len,vel)=>{
      const at=start+beatNo*track.beat+roll()*(track.loose??.014);
      if(at>=from)strike(deck,part,note,at,len*track.beat,vel*(.9+.2*roll()));
    },q);
  }
}
// Такты ставятся в очередь заранее, чтобы заминка кадра не сбивала ритм
function playAhead(deck,until){
  const len=deck.track.beat*deck.track.beats,now=deck.mix.ctx.currentTime;
  if(deck.next<now-.2)deck.next=now+.05;
  while(deck.next<until){
    playBar(deck,deck.n,deck.next);
    deck.recent.push({n:deck.n,at:deck.next});
    deck.n++;deck.next+=len;
  }
  deck.recent=deck.recent.filter(r=>r.at+len>now);
}
