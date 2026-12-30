'use strict';
// Музыка игры: ре минор, своя партитура у каждой сцены. Сэмплы инструментов рассчитывает synth.js.
// Сквозная тема THEME звучит в меню, её обрывки слышны в болоте и у Ирдена. Она кончается ходом фа-ми-фа-ре:
// это начало средневекового напева Dies irae, на нём же держится бой со Звонарём.
// Сцену выбирает musicScene в audio.js. Слои fight и rage вступают поверх основы, не сбивая такт.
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
// Остинато: полутоны от баса такта
const pulse=(text,shift=12)=>{
  const s=text.split(' ');
  return (say,q)=>s.forEach((n,i)=>{if(n!=='.')say(q.root+shift+Number(n),i*q.beats/s.length,.5,i%4?.7:1)});
};
const wander=(notes,odds,steps=8)=>{
  const scale=notes.split(' ').map(midi);
  return (say,q)=>{for(let i=0;i<steps;i++)if(q.roll()<odds)say(scale[Math.floor(q.roll()*scale.length)],i*q.beats/steps,3,.5+.5*q.roll())};
};
const once=(odds=1,note=null,vel=1)=>(say,q)=>{if(q.roll()<odds)say(note&&midi(note),q.roll()*(odds<1),q.beats*2,vel)};

const THEME='A4:2.5 Bb4:.5 A4|F4:3 E4|G4:1.5 A4:.5 Bb4:2|A4:3 .|D5:2.5 C#5:.5 A4|Bb4:2 A4 G4|G4:2 F4 Eb4|E4:2 C#4:2|F4:2 E4:2|F4:2 D4:2|.:4|.:4';
const LULLABY='A4:2 F4|D4:3|C5:2 A4|G4:3|Bb4:2 G4|A4:2 F4|D4 F4 Bb4|A4:3|D5:2 A4|C5:2 A4|Bb4 A4 G4|F4:3|G4:2 Bb4|A4:2 F4|E4:2 C#4|D4:3';
const DIES='F3:2 E3:2|F3:2 D3:2|E3:2 C3:2|D3:4|Bb3:2 A3:2|G3:2 A3:2|Bb3:2 C#4:2|D4:4';
const KING='D4:3 Eb4|D4:2 A3:2|Bb3:3 G3|A3:4|F4:2 D4:2|Bb3:2 D4:2|G4:3 F4|E4:2 C#4:2';

// ---------- Партитуры ----------
// loud — громкость всей сцены, rise — за сколько секунд она вступает.
// part: inst, play, level, pan, wet (доля эха), layer, when(проход, такт), skip (с какой секунды сэмпла), fade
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
  hall:{beat:.8333,beats:3,rise:2.5,loud:1.35,
    chords:chords('D3 F3 A3|D3 F3 A3|C3 F3 A3|C3 E3 G3|D3 G3 Bb3|D3 F3 A3|D3 F3 Bb3|C#3 E3 A3|D3 F3 A3|C3 F3 A3|D3 G3 Bb3|D3 F3 Bb3|Eb3 G3 Bb3|D3 F3 A3|C#3 E3 A3|D3 F3 A3'),
    bass:chords('D2|D2|F2|C2|G2|D2|Bb1|A1|D2|F2|G2|Bb1|Eb2|A1|A1|D2').flat(),
    parts:[
      {inst:'choir',play:hold(),level:.27,wet:.7,skip:.7,fade:.6},
      {inst:'cello',play:bass(),level:.26,pan:-.25,wet:.4},
      {inst:'harp',play:arp([0,null,1,2,3,2],.94),level:.5,pan:-.2,wet:.5},
      {inst:'box',play:sing(LULLABY,12),level:.95,pan:.3,wet:.7,when:p=>p%4===0},
      {inst:'cello',play:sing(LULLABY),level:.5,pan:.1,wet:.6,when:p=>p%4===1},
      {inst:'harp',play:arp([3,4,5,null,4,null],.6),level:.26,pan:.4,wet:.8,when:p=>p%4>=2},
      {inst:'chant',play:sing(LULLABY),level:.45,wet:.9,when:p=>p%4===3},
      {inst:'water',play:once(.5),level:.3,pan:.5,wet:1,when:(p,b)=>b%8===7}
    ]},
  swamp:{beat:1.1111,beats:4,rise:2,loud:1,
    chords:chords('D3 A3|D3 A3|Eb3 G3 Bb3|D3 A3|C3 Eb3 G3|D3 A3|Bb2 D3 F3|A2 D3 E3'),
    bass:chords('D2|D2|D2|D2|D2|D2|D2|A1').flat(),
    parts:[
      {inst:'drone',loop:true,level:.6},
      {inst:'choir',play:hold(),level:.38,wet:.9},
      {inst:'harp',play:wander('D3 Eb3 F3 G3 A3 Bb3 D4',.2),level:.45,pan:-.3,wet:.8},
      {inst:'box',play:sing('A5:1.5 Bb5:.5 A5 F5|.:4|.:4|G5:1.5 F5:.5 Eb5 D5|.:4|.:4|F5 E5 F5 D5|.:4'),level:.65,pan:.45,wet:1.2,when:p=>p%2===1},
      {inst:'water',play:once(.6),level:.65,pan:-.55,wet:.9,when:(p,b)=>b%2===0},
      {inst:'water',play:once(.35),level:.5,pan:.6,wet:1,when:(p,b)=>b%2===1},
      {inst:'whisper',play:once(.3),level:.55,pan:.3,wet:1},
      {inst:'bell',play:once(1,'D3'),level:.3,pan:.5,wet:1.2,when:(p,b)=>p%2===0&&b===0},
      {inst:'taiko',layer:'fight',play:beat('X..x..x.x..xx.x.|X..x..x.x.xxX.xx'),level:.62,wet:.35},
      {inst:'stick',layer:'fight',play:beat('..x...x...x..xxo'),level:.75,pan:.35,wet:.4},
      {inst:'spicc',layer:'fight',play:pulse('0 0 1 0 3 1 0 . 0 0 1 0 5 3 1 0'),level:.5,pan:-.2,wet:.3},
      {inst:'cello',layer:'fight',play:sing('D3:3 Eb3|D3:4|Eb3:3 F3|D3:4|C3:3 Eb3|D3:4|F3:2 Eb3:2|E3:2 C#3:2'),level:.36,pan:.2,wet:.5}
    ]},
  bell:{beat:.9091,beats:4,rise:.4,loud:.95,
    chords:chords('D3 A3|D3 F3 Bb3|C3 E3 G3|D3 A3|D3 G3 Bb3|Eb3 G3 Bb3|C#3 E3 A3|D3 A3'),
    bass:chords('D2|Bb1|C2|D2|G2|Eb2|A1|D2').flat(),
    parts:[
      {inst:'drone',loop:true,level:.4},
      {inst:'choir',play:hold(),level:.32,wet:.7},
      {inst:'chant',play:sing(DIES),level:.62,wet:.6,skip:.7,fade:.2},
      {inst:'bell',play:once(1,'D3'),level:.75,pan:.2,wet:.9,when:(p,b)=>b%2===0},
      {inst:'boom',play:beat('X...............'),level:.5,wet:.3},
      {inst:'taiko',play:beat('X.....x.X...x.x.|X.....x.X..xx.xx'),level:.6,wet:.4},
      {inst:'chains',play:beat('....x.......x..o'),level:.8,pan:-.4,wet:.5},
      {inst:'spicc',play:pulse('0 . 7 . 0 . 8 7 0 . 7 . 3 . 2 .'),level:.42,pan:-.25,wet:.3},
      {inst:'taiko',layer:'rage',play:beat('..xx.xx...xx.xxX'),level:.5,pan:.3,wet:.35},
      {inst:'spicc',layer:'rage',play:pulse('0 7 12 7 0 8 12 8 0 7 13 7 3 2 1 0',24),level:.4,pan:.3,wet:.35},
      {inst:'chant',layer:'rage',play:sing(DIES,12),level:.45,wet:.8,skip:.7,fade:.2},
      {inst:'horn',layer:'rage',play:bass(),level:.4,wet:.4}
    ]},
  king:{beat:.625,beats:4,rise:.3,loud:.85,
    chords:chords('D3 F3 A3|D3 F3 A3|Eb3 G3 Bb3|D3 F3 A3|D3 F3 Bb3|D3 G3 Bb3|Eb3 G3 Bb3|C#3 E3 A3'),
    bass:chords('D2|D2|Eb2|D2|Bb1|G1|Eb2|A1').flat(),
    parts:[
      {inst:'organ',play:hold(),level:.34,wet:.6},
      {inst:'organ',play:bass(),level:.4,wet:.3},
      {inst:'chant',play:sing(KING),level:.72,wet:.6,skip:.9,fade:.12},
      {inst:'horn',play:sing(KING,-12),level:.42,pan:.25,wet:.5,when:p=>p%2===1},
      {inst:'boom',play:beat('X...............'),level:.5,wet:.3,when:(p,b)=>b%2===0},
      {inst:'taiko',play:beat('X..x..X.x.xxX.x.|X..x..X.x.x.XXxx'),level:.6,wet:.35},
      {inst:'spicc',play:pulse('0 0 7 0 8 7 0 3 0 0 7 0 10 8 7 3'),level:.45,pan:-.25,wet:.3},
      {inst:'stick',layer:'rage',play:beat('x.xxx.xxx.xxx.xx'),level:.6,pan:.35,wet:.35},
      {inst:'taiko',layer:'rage',play:beat('..x.xx..xx..xxxx'),level:.5,pan:-.3,wet:.35},
      {inst:'spicc',layer:'rage',play:pulse('12 12 15 12 19 15 12 15 12 12 15 12 20 19 15 13'),level:.42,pan:.3,wet:.4},
      {inst:'organ',layer:'rage',play:hold(12),level:.26,wet:.6},
      {inst:'bell',layer:'rage',play:once(1,'D3'),level:.4,wet:.9,when:(p,b)=>b%4===0}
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
function sample(inst,note,roll){
  const list=ROOTS[inst];
  if(!list){
    const id='inst.'+inst;
    return [sound.bank[id+'#'+Math.floor(roll()*sound.count[id])],1];
  }
  const root=list.reduce((a,b)=>Math.abs(b-note)<Math.abs(a-note)?b:a);
  return [sound.bank['inst.'+inst+'.'+root+'#0'],2**((note-root)/12)];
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
  const {ctx,roll}=deck.mix,[buffer,rate]=sample(part.inst,note,roll);
  if(!buffer)return;
  const src=ctx.createBufferSource(),g=ctx.createGain(),fade=part.fade||.004,skip=part.skip||0;
  src.buffer=buffer;src.playbackRate.value=rate;
  const whole=(buffer.duration-skip)/rate,release=.35;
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
      const at=start+beatNo*track.beat+roll()*.014;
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
