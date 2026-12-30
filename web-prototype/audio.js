'use strict';
// Звук: загрузка сэмплов из synth.js, микшер, голоса персонажей и выбор музыки.
// Свои случайные числа, чтобы звук не менял ход боя: Math.random принадлежит игре.
const sound={count:synth().count,bank:{},played:{},last:{},variant:{},voices:0,mix:null,deck:null,seed:77};
const roll=()=>(sound.seed=sound.seed*16807%2147483647)/2147483647;

// ---------- Кто как звучит ----------
// Кадр действия, с которого запускается звук. Удар внутри звука подогнан под кадр попадания.
// Имя звука совпадает с именем действия, другое имя стоит вторым.
const CUES={
  pixie:{spawn:[0],spark:[2,a=>a.shine>0?'spark3':'spark'],comet:[0],nova:[0],shine:[0],death:[0]},
  moon:{spawn:[0],cut:[4],blink:[0],orbit:[0],eclipse:[0],death:[0]},
  alchemist:{spawn:[0],throw:[4],spray:[3],inspect:[0],death:[0]},
  swamp_spirit:{spawn:[0],slash:[2],thrust:[2],sword_return:[3],vanish:[0],reveal:[0],death:[0]},
  fire_reaper:{spawn:[0],scythe:[2],fireball:[1,()=>'fireball_cast'],fireball_cast:[1],flame_wave:[3],ignite:[0],cooldown:[0],death:[0]},
  crown_knight:{spawn:[0],slash:[2],rise:[1,()=>'slash'],breach:[1],whirl:[0],rage:[0],death:[0]},
  night_hook:{spawn:[0],strike:[2],cast:[2],death:[0]},
  scarlet_bell:{spawn:[0],ring:[3],mace:[2],death:[0]},
  grave_moth:{spawn:[0],dive:[1],death:[0]},
  root_maw:{spawn:[0],bite:[2],slam:[2],death:[0]},
  bell_ringer:{spawn:[0],toll:[0,()=>'windup'],swing:[2],crack:[0],death:[0]}
};
CUES.irden=CUES.fire_reaper;
// Ирден пока носит облик Жнеца, но голос у него свой
const speaker=a=>a.boss&&a.kind==='fire_reaper'?'irden':a.kind;
function voiceOf(a,name,opts={}){
  const id=speaker(a)+'.'+name;
  if(!sound.count[id])return;
  const own=G.state==='hall'?a===hall.p:a===G.player;
  let rate=opts.rate||1;
  if(a.blue&&a.kind==='fire_reaper'&&!a.boss)rate*=1.14; // синее пламя звонче
  if(!own&&G.player?.eclipse>0&&G.state==='play')rate*=.72; // затмение тянет время врагов
  sfx(id,{...opts,rate,at:own?null:a,gain:(opts.gain||1)*(own?1:G.state==='hall'?.4:a.boss?1:.72)});
}
// tickAnim сообщает о каждом новом кадре действия
function soundCue(a,frame){
  const {name}=a.action,cue=CUES[speaker(a)]?.[name];
  if(!cue||cue[0]!==frame||(G.state==='hall'&&a!==hall.p))return; // жители лобби тренируются молча
  const base=a.def.animations[name],pace=base?base.frame_ms/animInfo(a).frame_ms:1; // расколотый Звонарь бьёт быстрее
  voiceOf(a,cue[1]?cue[1](a):name,{rate:pace});
}

function sfx(name,{at=null,gain=1,rate=1,drift=.03}={}){
  sound.played[name]=(sound.played[name]||0)+1;
  const m=sound.mix;
  if(!m||m.ctx.state!=='running'||!options.sound||sound.voices>=26)return;
  const now=m.ctx.currentTime;
  if(now-(sound.last[name]??-9)<.05)return; // толпа не складывается в один громкий удар
  const n=sound.count[name];
  let v=Math.floor(roll()*n);
  if(n>1&&v===sound.variant[name])v=(v+1)%n;
  const buffer=sound.bank[name+'#'+v];
  if(!buffer)return;
  sound.last[name]=now;sound.variant[name]=v;
  const {ctx}=m,src=ctx.createBufferSource(),g=ctx.createGain(),pan=ctx.createStereoPanner();
  let far=0;
  if(at){
    const me=G.state==='hall'?hall.p:G.player,dx=at.x-me.x;
    far=Math.hypot(dx,at.y-me.y)/(G.state==='hall'?120:270);
    pan.pan.value=clamp(dx/340*(G.state==='hall'?2:1),-.75,.75);
  }
  src.buffer=buffer;src.playbackRate.value=rate*(1+(roll()*2-1)*drift);
  g.gain.value=gain/(1+far*far);
  src.connect(g);g.connect(pan);pan.connect(m.sfx);
  sound.voices++;src.onended=()=>{sound.voices--};
  src.start();
}
// Души звенят вверх по ладу, пока подбираешь их подряд
let soulStep=0,soulAt=-9;
function soulSound(){
  const now=clock();
  soulStep=now-soulAt<1.2?Math.min(soulStep+1,7):0;soulAt=now;
  sfx('world.soul',{rate:2**([0,3,5,7,10,12,15,17][soulStep]/12),drift:0});
}

// ---------- Микшер ----------
// Сухой звук и эхо идут парами. muffle глушит музыку на паузе и в затмении.
function makeMixer(ctx){
  const gain=(to,v=1)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g};
  const limit=ctx.createDynamicsCompressor();
  limit.threshold.value=-9;limit.knee.value=8;limit.ratio.value=8;limit.attack.value=.004;limit.release.value=.22;
  limit.connect(ctx.destination);
  // Эхо — самая дорогая часть звука, на телефоне хвост короче
  const hall=ctx.createConvolver(),rate=ctx.sampleRate,length=Math.round(rate*(touch.on?1.5:2.3)),ir=ctx.createBuffer(2,length,rate);
  for(let c=0;c<2;c++){ // каменный зал: редкие ранние отражения, потом тёмный хвост
    const d=ir.getChannelData(c);
    let low=0;
    for(let i=Math.round(rate*.018);i<length;i++){
      const t=i/rate,k=.55*Math.exp(-t*1.5)+.04;
      low+=k*((roll()*2-1)-low);
      d[i]=low*Math.exp(-t*2.5)*Math.min(1,(length-i)/rate/.3)*(t<.09&&roll()<.97?.25:1);
    }
  }
  hall.buffer=ir;hall.connect(gain(limit,.85));
  const floor=ctx.createBiquadFilter(); // низы в эхо не пускаем, иначе гул сливается в кашу
  floor.type='highpass';floor.frequency.value=190;floor.Q.value=.5;floor.connect(hall);
  const muffles=[limit,floor].map(to=>{
    const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=15500;f.Q.value=.4;f.connect(to);return f;
  });
  const music=gain(muffles[0]),musicWet=gain(muffles[1]),sfxBus=gain(limit),sfxWet=gain(floor,.3);
  sfxBus.connect(sfxWet);
  return {ctx,roll,muffles,music,musicWet,sfx:sfxBus};
}
// Браузер разрешает звук только после первого нажатия, приложения — сразу.
// Сэмплы рассчитаны на 32 кГц, выше считать незачем: это экономит треть работы процессора.
const MIX_RATE=32000;
function wakeSound(){
  try{
    sound.mix||=makeMixer(new AudioContext({sampleRate:MIX_RATE}));
    if(!document.hidden)sound.mix.ctx.resume().catch(()=>{});
  }catch{sound.off=true} // нет звуковой карты: играем молча
}
for(const name of ['keydown','mousedown','pointerup','touchend'])
  addEventListener(name,()=>{if(!sound.off&&sound.mix?.ctx.state!=='running')wakeSound()},true);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)sound.mix?.ctx.suspend().catch(()=>{});
  else if(sound.mix)wakeSound();
});
if(desktop||mobileApp)wakeSound();

// ---------- Расчёт сэмплов ----------
// Сначала инструменты меню, затем герой, зал, болото и стражи: к каждой сцене звук уже готов.
// Начинаем с заставкой, а без неё после загрузки рисунков, чтобы не задерживать появление меню.
function loadSounds(){
  const order=[...(intro.on?['intro']:[]),'ui','inst.choir','inst.drone','inst.box','inst.harp','inst.bell','inst.cello','inst.chant','inst.water','inst.whisper',
    'inst.air','inst.piano','inst.pad','inst.flute',profile?.hero||'pixie','world','inst.clean','inst.kick','inst.snare','inst.hat',
    'inst.bassgtr','inst.mute','inst.power','inst','swamp_spirit','fire_reaper','night_hook','grave_moth','bell_ringer','scarlet_bell','root_maw','irden','intro'];
  const place=id=>order.findIndex(p=>id===p||id.startsWith(p+'.'));
  const queue=Object.keys(sound.count).sort((a,b)=>place(a)-place(b))
    .flatMap(id=>Array.from({length:sound.count[id]},(_,v)=>id+'#'+v));
  sound.total=queue.length;
  const keep=(id,rate,data)=>{
    const buffer=new AudioBuffer({length:data.length,sampleRate:rate});
    buffer.copyToChannel(data,0);sound.bank[id]=buffer;
  };
  // Запасной путь без отдельного потока: по одному звуку между кадрами
  const here=()=>{
    sound.slow=true;
    const bank=synth(),step=()=>{
      const id=queue.shift();
      if(!id)return;
      const {rate,data}=bank.render(id);keep(id,rate,data);setTimeout(step,30);
    };
    step();
  };
  try{
    const code='const s=('+synth+')();onmessage=e=>{const r=s.render(e.data);postMessage([e.data,r.rate,r.data],[r.data.buffer])}';
    const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    let failed=false;
    for(let i=0;i<((navigator.hardwareConcurrency||2)>3?2:1);i++){
      const w=new Worker(url);
      let busy;
      const next=()=>{busy=queue.shift();if(busy)w.postMessage(busy);else w.terminate()};
      w.onmessage=({data:[id,rate,data]})=>{keep(id,rate,data);next()};
      w.onerror=()=>{queue.unshift(busy);if(!failed){failed=true;here()}};
      next();
    }
  }catch{here()}
}

// ---------- Музыка и шум места ----------
function musicScene(){
  if(G.state==='hall')return 'hall';
  if(G.state==='over')return G.run?.won?'won':'lost';
  if(G.state==='play'||G.state==='paused'){
    return G.enemies.some(e=>e.boss&&!e.dead)?'boss':'battle';
  }
  return 'title';
}
let volume='';
function setVolume(m){
  const glide=(p,v)=>p.setTargetAtTime(v,m.ctx.currentTime,.08);
  const key=options.music+' '+options.sound;
  if(key!==volume){
    volume=key;
    const [mv,sv]=[options.music,options.sound].map(v=>(v/4)**1.6);
    for(const g of [m.music,m.musicWet])glide(g.gain,mv*.8);
    glide(m.sfx.gain,sv*1.35);
  }
}
function mixTick(){
  const m=sound.mix,{ctx}=m,now=ctx.currentTime,glide=(p,v,t)=>p.setTargetAtTime(v,now,t);
  setVolume(m);
  const quiet=(page||G.state==='paused')&&G.state!=='title'&&G.state!=='over';
  const cut=quiet?900:G.state==='play'&&G.player?.eclipse>0?650:15500;
  if(cut!==m.cut){m.cut=cut;for(const f of m.muffles)glide(f.frequency,cut,.18)}

  const name=options.music?musicScene():null;
  if(sound.deck&&sound.deck.name!==name){stopDeck(sound.deck,now,name==='boss'?.8:2.4);sound.deck=null}
  if(!sound.deck&&name&&trackReady(name))sound.deck=startDeck(m,name,now+.06);
  if(sound.deck){
    const foes=G.state==='play'||G.state==='paused'?G.enemies.filter(e=>!e.dead):[];
    light(sound.deck,'fight',foes.length>0,now);
    light(sound.deck,'calm',!foes.length,now);
    light(sound.deck,'rage',foes.some(e=>e.boss&&(e.enraged||e.hp<e.maxHp*.5)),now);
    playAhead(sound.deck,now+.6);
  }
  // Ветер слышен только в меню. В лобби и в бою фонового шума нет
  const wind=G.state==='title',buffer=sound.bank['inst.air#0'];
  if(!m.wind&&wind&&buffer){
    const src=ctx.createBufferSource();
    m.wind=ctx.createGain();m.wind.gain.value=0;
    src.buffer=buffer;src.loop=true;src.connect(m.wind);m.wind.connect(m.sfx);src.start();
  }
  if(m.wind&&wind!==m.blows){m.blows=wind;glide(m.wind.gain,wind?.45:0,.5)}
}

// ---------- Каждый кадр ----------
let seenPage=null,seenRow=0,pace=0,foot=-1;
function audioTick(dt){
  if(G.state==='loading'&&!intro.on)return;
  if(!sound.total)loadSounds();
  if(intro.on){if(sound.mix)setVolume(sound.mix);return} // музыка меню ждёт конца заставки
  // Меню: перемещение по строкам и любая смена страницы
  if(page!==seenPage){if(sound.mix)sfx('ui.pick',{drift:0})}
  else if(page&&page.index!==seenRow)sfx('ui.move',{drift:0});
  seenPage=page;seenRow=page?.index;
  if(!page&&(G.state==='hall'||G.state==='play'))stepTick(dt);
  if(!page&&G.state==='play')for(const e of G.enemies){ // враги подают голос, пока не заняты ударом
    if(!alive(e)||e.action)continue;
    e.murmur=(e.murmur??1.5+roll()*5)-dt;
    if(e.murmur<0){e.murmur=(e.boss?5:7)+roll()*7;voiceOf(e,'voice')}
  }
  // Сбой звука не должен останавливать игру
  if(sound.mix?.ctx.state==='running')try{mixTick()}catch(e){sound.off=true;sound.mix=null;console.error(e)}
}
// Мирон и Ратмир ступают ногами, духи оставляют за собой слабый звон или шорох
function stepTick(dt){
  const a=G.state==='hall'?hall.p:G.player;
  if(a.action||a.dead)return;
  if(HEROES[a.kind]?.feet){
    const f=a.anim.name==='run'?frameOf(a):-1;
    if(f!==foot&&(f===1||f===5))voiceOf(a,'step',{drift:.08});
    foot=f;return;
  }
  if(a.anim.name!=='fly'){pace=.12;return}
  pace-=dt;
  if(pace<0){pace=a.kind==='moon'?.62:.44;voiceOf(a,'move')}
}
