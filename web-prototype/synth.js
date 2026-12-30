'use strict';
// Все звуки игры рассчитываются здесь, аудиофайлов нет. Функция ни от чего снаружи не зависит:
// audio.js запускает её текст в отдельном потоке, tests/audio.cjs — в Node.
// Рецепт: имя:[варианты, громкость, номер варианта => отсчёты]. Время попадания в ударах подогнано
// под кадр, с которого звук запускает таблица CUES в audio.js. Ноты взяты из ре минора, как и музыка.
function synth(){
  const TAU=Math.PI*2;
  const FULL=32000; // выше 16 кГц в этих звуках почти ничего нет, а памяти уходит на треть меньше
  let SR=FULL,seed=1;
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const noise=()=>rnd()*2-1, between=(a,b)=>a+(b-a)*rnd();
  const hz=n=>440*2**((n-69)/12);
  const buf=s=>new Float32Array(Math.ceil(s*SR));

  // ---------- Огибающие и слои ----------
  const swell=(peak,end)=>t=>t<peak?(t/peak)**2:t<end?((end-t)/(end-peak))**2:0;
  const decay=(attack,tau)=>t=>t<attack?t/attack:Math.exp((attack-t)/tau);
  // Число, функция времени или точки [секунда, значение]. log ведёт кривую по отношению, это нужно частотам.
  function curve(p,n,log){
    const out=new Float32Array(n);
    if(typeof p==='number')return out.fill(p);
    if(typeof p==='function'){for(let i=0;i<n;i++)out[i]=p(i/SR);return out}
    out.fill(p[p.length-1][1]);
    for(let s=0,i=0;s+1<p.length;s++){
      const [a,x]=p[s],[b,y]=p[s+1],end=Math.min(n,Math.round(b*SR)),len=Math.max(1,(b-a)*SR);
      for(;i<end;i++){const k=Math.max(0,(i-a*SR)/len);out[i]=log?x*(y/x)**k:x+(y-x)*k}
    }
    return out;
  }
  function filter(b,type,f,q=.7){
    const fr=curve(f,b.length,true),k=1/q;
    let s1=0,s2=0,a1=0,a2=0,a3=0;
    for(let i=0;i<b.length;i++){
      if(!(i&15)){const g=Math.tan(Math.PI*Math.min(.45,fr[i]/SR));a1=1/(1+g*(g+k));a2=g*a1;a3=g*a2}
      const x=b[i],v3=x-s2,v1=a1*s1+a2*v3,v2=s2+a2*s1+a3*v3;
      s1=2*v1-s1;s2=2*v2-s2;
      b[i]=type==='lp'?v2:type==='bp'?v1*k:x-k*v1-v2;
    }
    return b;
  }
  const peakOf=b=>{let p=0;for(let i=0;i<b.length;i++)p=Math.max(p,Math.abs(b[i]));return p};
  function mix(b,x,at=0,gain=1){
    const o=Math.round(at*SR),n=Math.min(x.length,b.length-o);
    for(let i=0;i<n;i++)b[o+i]+=x[i]*gain;
    return b;
  }
  // Слой приводим к единичному пику, чтобы gain значил одно и то же у шума, голоса и звона
  const lay=(b,x,at,gain)=>{const p=peakOf(x);return p?mix(b,x,at,gain/p):b};
  const shape=(x,a)=>{const am=curve(a,x.length);for(let i=0;i<x.length;i++)x[i]*=am[i];return x};
  const drive=(b,k)=>{for(let i=0;i<b.length;i++)b[i]=Math.tanh(b[i]*k);return b};
  const reverse=b=>b.reverse();

  function wave(type,ph,step){
    if(type==='sin')return Math.sin(TAU*ph);
    let v=2*ph-1; // пила со сглаженным скачком, без лишнего свиста
    if(ph<step){const t=ph/step;v-=t+t-t*t-1}
    else if(ph>1-step){const t=(ph-1)/step;v-=t*t+t+t+1}
    return v;
  }
  function tone(b,{at=0,dur,f,a=decay(.003,dur/4),type='sin',gain=1,vib=0,rate=5,rise=0,fm=0,ratio=2}){
    const o=Math.round(at*SR),n=Math.min(Math.round(dur*SR),b.length-o);
    if(n<1)return b;
    const fr=curve(f,n,true),am=curve(a,n),turn=rnd()*TAU,tail=Math.min(n,SR*.004|0);
    for(let i=0;i<tail;i++)am[n-1-i]*=i/tail; // без щелчка на обрыве
    let ph=type==='sin'?0:rnd(),mod=0;
    for(let i=0;i<n;i++){
      const t=i/SR,v=vib&&vib*(rise?Math.min(1,t/rise):1)*Math.sin(TAU*rate*t+turn),step=fr[i]*(1+v)/SR;
      ph=(ph+step)%1;mod+=step*ratio;
      b[o+i]+=gain*am[i]*wave(type,fm?(ph+1+fm*am[i]*Math.sin(TAU*mod))%1:ph,step);
    }
    return b;
  }
  // Шум через подвижный фильтр: взмах, дыхание, пламя, брызги
  function wind(b,{at=0,dur,f,q=1.4,a=swell(dur*.45,dur),gain=1,type='bp'}){
    const x=buf(dur);
    for(let i=0;i<x.length;i++)x[i]=noise();
    return lay(b,shape(filter(x,type,f,q),a),at,gain);
  }
  // Звон: сумма затухающих мод [отношение, сила, секунды]
  function ring(b,{at=0,f,parts,gain=1,long=1}){
    const o=Math.round(at*SR);
    for(const [r,a,d] of parts){
      if(f*r>SR*.42)continue;
      const w=TAU*f*r/SR,k=Math.exp(-1/(d*long*SR)),c=Math.cos(w)*k,s=Math.sin(w)*k;
      const n=Math.min(b.length-o,Math.round(d*long*7*SR));
      for(let i=0,x=gain*a,y=0;i<n;i++){b[o+i]+=y;const t=x*c-y*s;y=x*s+y*c;x=t}
    }
    return b;
  }
  const thump=(b,{at=0,f,to,dur=.3,gain=1})=>
    tone(b,{at,dur:dur*1.6,f:[[0,f],[dur*.22,to],[dur*1.6,to*.85]],a:decay(.002,dur/3.2),gain});
  function bubbles(b,{at=0,dur,n,low=300,high=1200,gain=1,size=.05}){
    const x=buf(dur+size*4);
    for(let i=0;i<n;i++){
      const f=between(low,high),len=size*between(.5,1.7);
      tone(x,{at:rnd()*dur,dur:len*2,f:[[0,f],[len*2,f*between(1.3,2.3)]],a:decay(.004,len/2),gain:between(.25,1)});
    }
    return lay(b,x,at,gain);
  }
  function crackle(b,{at=0,dur,n,gain=1,f=2600,fade=0}){
    const x=buf(dur+.02);
    for(let i=0;i<n;i++){
      const u=rnd(),o=Math.floor(u*dur*SR),k=Math.exp(-1/(between(.0006,.005)*SR));
      let v=rnd()**3*(1-fade*u);
      for(let j=o;j<x.length&&v>.001;j++){x[j]+=v*noise();v*=k}
    }
    return lay(b,filter(x,'lp',f,.6),at,gain);
  }
  const shards=(b,{at=0,dur,n,low=1800,high=7000,gain=1,long=1})=>{
    const x=buf(dur+.4*long);
    for(let i=0;i<n;i++)ring(x,{at:rnd()**1.6*dur,f:between(low,high),gain:between(.2,1),long,
      parts:[[1,1,between(.02,.09)],[1.53,.5,.03],[2.71,.3,.02]]});
    return lay(b,x,at,gain);
  };
  const chain=(b,{at=0,dur,n,gain=1,low=900,high=2600})=>{
    const x=buf(dur+.3);
    for(let i=0;i<n;i++)ring(x,{at:(i+rnd()*.8)/n*dur,f:between(low,high),gain:between(.3,1),parts:IRON,long:.35});
    return lay(b,x,at,gain);
  };

  // Голос: источник-пила с дыханием проходит через форманты. say — гласные по порядку, size<1 — тело крупнее.
  const VOWEL={a:[700,1120,2500,3400],o:[430,780,2500,3300],u:[310,690,2350,3200],
    e:[470,1850,2550,3400],i:[280,2200,2950,3600],m:[240,1050,2200,3100]};
  function formants(x,say,size=1){
    const out=new Float32Array(x.length),end=x.length/SR,s=[...say];
    [1,.55,.28,.14].forEach((amp,i)=>{
      const f=s.length<2?VOWEL[s[0]][i]*size:s.map((v,j)=>[j*end/(s.length-1),VOWEL[v][i]*size]);
      mix(out,filter(x.slice(),'bp',f,[6,8,10,10][i]),0,amp);
    });
    return out;
  }
  function voice(b,{at=0,dur,f,say='a',size=1,rough=0,breath=.12,a=swell(dur*.3,dur),gain=1,vib=0,rate=5}){
    const x=buf(dur),fr=curve(f,x.length,true);
    let ph=0,sub=0,shake=0;
    for(let i=0;i<x.length;i++){
      if(!(i&63))shake=shake*.9+noise()*.004;
      const step=fr[i]*(1+shake+vib*Math.sin(TAU*rate*i/SR))/SR;
      ph=(ph+step)%1;sub+=step/2;
      const growl=rough?1-rough*(.5+.5*Math.sin(TAU*sub))*(.7+.3*rnd()):1;
      x[i]=wave('saw',ph,step)*growl*(1-breath*.8)+noise()*breath*.9;
    }
    filter(x,'lp',2600,.6);
    const y=shape(formants(x,say,size),a);
    return lay(b,rough?drive(y,1+rough*2):y,at,gain);
  }

  // Громкость приведена к одной мерке, тишина в конце отрезана. Петли не трогаем, иначе будет слышен стык.
  function finish(b,level,looped){
    if(!looped)filter(b,'hp',28,.7);
    const ear=filter(b.slice(),'hp',180,.6),step=Math.round(.05*SR);
    let loud=1e-9;
    for(let o=0;o<b.length;o+=step/2|0){
      let e=0;const end=Math.min(b.length,o+step);
      for(let i=o;i<end;i++)e+=ear[i]*ear[i]+b[i]*b[i]*.12;
      loud=Math.max(loud,Math.sqrt(e/step));
    }
    const k=.2*level/loud;
    for(let i=0;i<b.length;i++){
      const v=b[i]*k,s=Math.abs(v);
      b[i]=s<.6?v:Math.sign(v)*(.6+.36*Math.tanh((s-.6)/.36));
    }
    if(looped)return b;
    let end=b.length;
    while(end>1&&Math.abs(b[end-1])<.0012)end--;
    b=b.slice(0,end);
    const tail=Math.min(end,Math.round(.03*SR));
    for(let i=0;i<tail;i++)b[end-1-i]*=i/tail;
    return b;
  }

  // ---------- Материалы ----------
  const GLASS=[[1,1,.35],[2.32,.45,.2],[4.25,.3,.11],[6.63,.16,.06]];
  const SILVER=[[1,1,.5],[1.004,.6,.45],[2.76,.5,.28],[5.4,.3,.15],[8.93,.15,.08]];
  const IRON=[[1,1,.12],[1.48,.7,.1],[2.09,.6,.08],[2.87,.5,.06],[3.91,.4,.04],[5.3,.25,.03]];
  // Колокол с малой терцией между основными тонами
  const BRONZE=[[.5,.75,2.4],[1,.9,1.6],[1.004,.45,1.5],[1.19,.8,1.35],[1.5,.4,1],[2,1,.95],[2.007,.5,.9],[2.51,.35,.5],
    [2.66,.3,.42],[3.01,.35,.35],[4.17,.3,.2],[5.43,.2,.13],[6.8,.12,.08]];
  const twinkle=(b,notes,at,gap,gain=.6,long=1)=>{
    notes.forEach((n,i)=>ring(b,{at:at+i*gap,f:hz(n),parts:GLASS,gain,long}));return b;
  };
  const backwards=(b,end,make)=>{const x=buf(end);make(x);return mix(b,reverse(x),0,1)};

  const bank={
    // ---------- Pixie: хрусталь, искры, музыкальная шкатулка ----------
    'pixie.spark':[4,.75,v=>{
      const b=buf(.55),f=hz([86,89,93,91][v]);
      ring(b,{f,parts:GLASS,gain:.7,long:.5});ring(b,{f:f*2.005,parts:GLASS,gain:.22,long:.3});
      tone(b,{dur:.09,f:[[0,f*.9],[.09,f*2.6]],a:swell(.01,.09),gain:.2});
      return wind(b,{dur:.14,f:[[0,4200],[.14,8800]],a:swell(.015,.14),gain:.22});
    }],
    'pixie.spark3':[2,.9,v=>{
      const b=buf(.8),notes=v?[84,89,93]:[86,89,93];
      twinkle(b,notes,0,.014,.5,.7);twinkle(b,notes.map(n=>n+12),.02,.014,.2,.4);
      return wind(b,{dur:.22,f:[[0,3800],[.22,9000]],a:swell(.02,.22),gain:.25});
    }],
    'pixie.burst':[3,.4,()=>shards(buf(.35),{dur:.09,n:7,low:2600,high:7600})],
    'pixie.comet':[2,.95,v=>{
      const b=buf(1);
      wind(b,{dur:.46,f:[[0,900],[.16,4200],[.46,1300]],q:2.4,a:swell(.15,.46),gain:.8});
      tone(b,{dur:.44,f:[[0,520],[.14,1560],[.44,390]],a:swell(.13,.44),vib:.03,rate:31,gain:.3});
      [101,98,96,93,91,89,86,84,81,79,77,74].forEach((n,i)=>ring(b,{at:.05+i*.03,f:hz(n+(v?-2*(n%12===0):0)),parts:GLASS,gain:.3*(1-i/14),long:.5}));
      return b;
    }],
    'pixie.nova':[1,1.25,()=>{
      const b=buf(1.8);
      backwards(b,.35,x=>twinkle(x,[86,93,98],0,.02,.35,.45));
      wind(b,{dur:.36,f:[[0,500],[.35,7000]],q:2,a:swell(.34,.36),gain:.45});
      thump(b,{at:.35,f:190,to:58,dur:.35,gain:.75});
      twinkle(b,[74,81,86,89,93,98],.35,.006,.42,1.3);
      wind(b,{at:.35,dur:.5,f:[[0,8000],[.5,1200]],q:.8,a:decay(.004,.12),gain:.5});
      return shards(b,{at:.36,dur:.35,n:14,gain:.3});
    }],
    'pixie.shine':[1,.9,()=>{
      const b=buf(2);
      twinkle(b,[74,77,81,86,89,93],0,.09,.45,1.4);
      for(const n of [62,69,74])tone(b,{dur:1.9,f:hz(n),a:swell(.6,1.9),vib:.006,gain:.16});
      return wind(b,{dur:.9,f:[[0,1500],[.6,7000],[.9,8000]],a:swell(.56,.9),gain:.22});
    }],
    'pixie.spawn':[1,.8,()=>{
      const b=buf(2.2);
      wind(b,{dur:1.3,f:[[0,350],[1.1,3200]],q:2,a:swell(.9,1.3),gain:.35});
      twinkle(b,[69,74,77,81,84,86,89],0,.13,.35,1.1);
      return twinkle(b,[86,93],1,.04,.5,1.8);
    }],
    'pixie.death':[1,1,()=>{
      const b=buf(2.4);
      shards(b,{dur:.3,n:26,gain:.7});thump(b,{f:200,to:70,dur:.25,gain:.5});
      [93,89,88,86,81,77,74].forEach((n,i)=>ring(b,{at:.14+i*(.11+i*.012),f:hz(n)*(1-i*.004),parts:GLASS,gain:.5-i*.05,long:1.4}));
      return wind(b,{at:.1,dur:1.5,f:[[0,4000],[1.5,300]],a:swell(.15,1.5),gain:.25});
    }],
    'pixie.hurt':[3,.95,v=>{
      const b=buf(.5);
      shards(b,{dur:.05,n:8,gain:.7});thump(b,{f:230,to:110,dur:.1,gain:.5});
      voice(b,{at:.01,dur:.17,f:[[0,[980,1100,880][v]],[.17,620]],say:'ie',size:1.6,breath:.15,a:swell(.03,.17),gain:.6});
      return ring(b,{at:.02,f:hz([85,87,92][v]),parts:GLASS,gain:.35,long:.6});
    }],
    'pixie.voice':[3,.6,v=>{
      const b=buf(1.3),talk=[[86,89,86,93],[93,91,89],[89,93,98,96,93]][v];
      talk.forEach((n,i)=>{
        const f=hz(n-12),at=i*between(.1,.15);
        tone(b,{at,dur:.13,f:[[0,f],[.05,f*1.18],[.13,f*.94]],a:swell(.03,.13),fm:.12,ratio:2,gain:.5});
        ring(b,{at:at+.03,f:hz(n+12),parts:GLASS,gain:.16,long:.7});
      });
      return b;
    }],
    'pixie.move':[4,.16,v=>ring(buf(.4),{f:hz([98,101,105,103][v]),parts:GLASS,long:.35})],
    'pixie.dash':[2,.6,v=>{
      const b=buf(.7);
      backwards(b,.12,x=>twinkle(x,[93,98],0,.01,.4,.2));
      wind(b,{dur:.3,f:[[0,1600],[.12,7500],[.3,3000]],q:1.8,a:swell(.1,.3),gain:.6});
      return ring(b,{at:.12,f:hz(v?96:98),parts:GLASS,gain:.35,long:.8});
    }],

    // ---------- Лунный странник: серебро, холодный воздух, тишина после удара ----------
    'moon.cut':[3,.85,v=>{
      const b=buf(.9),f=1480*[1,1.12,.89][v];
      wind(b,{dur:.34,f:[[0,650],[.13,3300],[.34,800]],q:1.8,a:swell(.13,.34),gain:.8});
      ring(b,{at:.12,f,parts:SILVER,gain:.26,long:.7});
      return tone(b,{at:.1,dur:.2,f:[[0,f*2.1],[.2,f*1.7]],a:swell(.03,.2),gain:.1});
    }],
    'moon.blink':[2,1,v=>{
      const b=buf(1.3);
      backwards(b,.273,x=>ring(x,{f:hz(v?77:81),parts:SILVER,gain:.35,long:.25}));
      wind(b,{dur:.28,f:[[0,3400],[.27,420]],q:2.2,a:swell(.26,.28),gain:.5});
      thump(b,{at:.273,f:130,to:44,dur:.4,gain:.85});
      ring(b,{at:.273,f:hz(v?86:81),parts:SILVER,gain:.35});
      return wind(b,{at:.273,dur:.4,f:[[0,2800],[.4,480]],a:decay(.004,.09),gain:.5});
    }],
    'moon.orbit':[1,1,()=>{
      const b=buf(1.7);
      for(const [at,n] of [[0,86],[.42,89]]){
        wind(b,{at,dur:.46,f:[[0,420],[.24,2700],[.46,420]],q:2,a:swell(.24,.46),gain:.75});
        ring(b,{at:at+.23,f:hz(n),parts:SILVER,gain:.3,long:.9});
      }
      return tone(b,{dur:1.2,f:hz(62),a:swell(.6,1.2),vib:.035,rate:2.4,gain:.3});
    }],
    'moon.eclipse':[1,1.15,()=>{
      const b=buf(3.8);
      backwards(b,.52,x=>{ring(x,{f:hz(74),parts:SILVER,gain:.3,long:.5});ring(x,{f:hz(80),parts:SILVER,gain:.2,long:.5})});
      wind(b,{dur:.53,f:[[0,260],[.52,5200]],q:1.6,a:swell(.51,.53),gain:.4});
      thump(b,{at:.52,f:95,to:31,dur:1.6,gain:1});
      for(const [n,to] of [[62,61],[57,56],[50,49]])
        voice(b,{at:.45,dur:3,f:[[0,hz(n)],[1.4,hz(n)],[3,hz(to)]],say:'uou',size:.9,breath:.45,a:swell(.5,3),vib:.008,gain:.3});
      return ring(b,{at:.52,f:hz(62),parts:SILVER,gain:.28,long:3});
    }],
    'moon.spawn':[1,.75,()=>{
      const b=buf(2);
      wind(b,{dur:1.1,f:[[0,240],[.8,1900],[1.1,900]],q:2.2,a:swell(.75,1.1),gain:.5});
      backwards(b,.75,x=>ring(x,{f:hz(74),parts:SILVER,gain:.3,long:.6}));
      ring(b,{at:.75,f:hz(81),parts:SILVER,gain:.35,long:1.3});
      return ring(b,{at:.82,f:hz(86),parts:SILVER,gain:.25,long:1.3});
    }],
    'moon.death':[1,1,()=>{
      const b=buf(3);
      ring(b,{f:hz(86),parts:SILVER,gain:.4,long:2.4});thump(b,{f:120,to:40,dur:.5,gain:.7});
      tone(b,{dur:1.9,f:[[0,hz(74)],[.3,hz(74)],[1.9,hz(50)]],a:swell(.2,1.9),vib:.012,gain:.35});
      voice(b,{dur:1.5,f:[[0,175],[1.5,82]],say:'aou',breath:.75,a:swell(.12,1.5),gain:.6});
      return wind(b,{at:.3,dur:1.8,f:[[0,1600],[1.8,260]],a:swell(.3,1.8),gain:.3});
    }],
    'moon.hurt':[3,.9,v=>{
      const b=buf(.6);
      voice(b,{dur:.24,f:[[0,[205,190,225][v]],[.24,140]],say:['eo','ao','ea'][v],breath:.5,a:swell(.03,.24),gain:.8});
      thump(b,{f:170,to:75,dur:.14,gain:.6});
      return ring(b,{at:.01,f:[2350,2090,2640][v],parts:SILVER,gain:.16,long:.6});
    }],
    'moon.voice':[3,.6,v=>{
      const b=buf(1.9);
      voice(b,{dur:[1.2,.9,1.4][v],f:[[0,128],[.5,142],[1.3,112]],say:['uoau','oae','uaou'][v],breath:.85,a:swell(.35,[1.2,.9,1.4][v]),gain:.8});
      return ring(b,{at:.45,f:hz([81,86,77][v]),parts:SILVER,gain:.12,long:1.6});
    }],
    'moon.move':[3,.14,v=>wind(buf(.5),{dur:.48,f:[[0,380],[.2,[820,940,720][v]],[.48,360]],q:1.8})],
    'moon.dash':[2,.6,v=>{
      const b=buf(.9);
      wind(b,{dur:.36,f:[[0,700],[.11,3900],[.36,700]],q:2,a:swell(.1,.36),gain:.8});
      return ring(b,{at:.09,f:hz(v?89:86),parts:SILVER,gain:.15,long:.8});
    }],

    // ---------- Мирон Медник: живой человек, стекло, шипение, пар ----------
    'alchemist.step':[4,.24,v=>{
      const b=buf(.22);
      thump(b,{f:[105,96,112,90][v],to:58,dur:.07,gain:.6});
      wind(b,{dur:.06,f:[1700,2100,1500,1900][v],q:.8,a:decay(.002,.016),gain:.4});
      if(v===2)ring(b,{at:.02,f:3300,parts:GLASS,gain:.05,long:.3});
      return crackle(b,{dur:.06,n:7,gain:.2});
    }],
    'alchemist.throw':[3,.75,v=>{
      const b=buf(.55);
      wind(b,{dur:.34,f:[[0,320],[.19,1700],[.34,600]],q:1.2,a:swell(.19,.34),gain:.65});
      voice(b,{at:.1,dur:.15,f:[[0,[150,140,160][v]],[.15,118]],say:['a','e','o'][v],rough:.2,a:swell(.03,.15),gain:.45});
      return tone(b,{at:.19,dur:.05,f:[[0,480],[.05,1250]],a:decay(.002,.014),gain:.5});
    }],
    'alchemist.shatter':[3,1.05,()=>{
      const b=buf(1.25);
      shards(b,{dur:.17,n:24,gain:.75});thump(b,{f:160,to:56,dur:.28,gain:.8});
      wind(b,{dur:.36,f:[[0,3200],[.36,600]],q:.8,a:decay(.003,.09),gain:.65});
      bubbles(b,{at:.07,dur:.65,n:18,low:340,high:1300,gain:.35});
      return crackle(b,{at:.05,dur:1,n:170,f:7000,fade:1,gain:.3});
    }],
    'alchemist.mist':[1,.85,()=>{
      const b=buf(2.6);
      shards(b,{dur:.12,n:9,gain:.35});
      bubbles(b,{at:.05,dur:1.4,n:30,low:420,high:1600,gain:.4});
      [65,69,72,77].forEach((n,i)=>tone(b,{at:.1+i*.09,dur:2.2,f:hz(n),a:swell(.5,2.2),vib:.005,gain:.2}));
      return wind(b,{dur:1.9,f:[[0,2600],[1.9,900]],q:1,a:swell(.3,1.9),gain:.25});
    }],
    'alchemist.spray':[2,.85,v=>{
      const b=buf(1.25),hold=[[0,0],[.08,.15],[.13,1],[.68,.8],[.82,.2],[1.1,0]];
      ring(b,{f:v?2100:1900,parts:IRON,gain:.4,long:.5});
      wind(b,{dur:1.15,f:[[0,2400],[.15,5600],[.7,4300],[1.1,1600]],q:.7,a:hold,gain:.7});
      wind(b,{dur:1.15,f:[[0,420],[.2,800],[1.1,300]],q:1.2,a:hold,gain:.35});
      bubbles(b,{at:.1,dur:.6,n:12,low:500,high:1500,gain:.14});
      return ring(b,{at:.86,f:1500,parts:IRON,gain:.18,long:.4});
    }],
    'alchemist.inspect':[2,.42,()=>{
      const b=buf(1.95);
      for(let i=0,t=.1;i<6;i++,t+=between(.16,.32))ring(b,{at:t,f:between(1850,2700),parts:GLASS,gain:between(.25,.6),long:.6});
      return bubbles(b,{at:.2,dur:1.4,n:14,low:380,high:1000,gain:.3});
    }],
    'alchemist.catalysis':[1,1.05,()=>{
      const b=buf(1.9);
      thump(b,{f:150,to:48,dur:.5,gain:.8});
      wind(b,{dur:1,f:[[0,280],[.3,1900],[1,500]],q:1,a:swell(.18,1),gain:.7});
      bubbles(b,{dur:.8,n:30,low:260,high:1700,gain:.35});
      twinkle(b,[69,74,77,81],.05,.05,.35,1.2);
      return crackle(b,{dur:1.4,n:90,fade:1,gain:.3});
    }],
    'alchemist.spawn':[1,.6,()=>{
      const b=buf(1.5);
      for(const at of [0,.32])wind(b,{at,dur:.32,f:[[0,380],[.15,1100],[.32,420]],q:1,gain:.4});
      for(const [at,f] of [[.12,2300],[.4,2650],[.48,1950]])ring(b,{at,f,parts:GLASS,gain:.35,long:.6});
      return voice(b,{at:.62,dur:.42,f:[[0,122],[.18,138],[.42,104]],say:'mom',breath:.12,gain:.6});
    }],
    'alchemist.death':[1,1,()=>{
      const b=buf(2.1);
      voice(b,{dur:.95,f:[[0,172],[.95,68]],say:'aou',rough:.3,breath:.25,a:swell(.1,.95),gain:.85});
      thump(b,{at:.52,f:92,to:42,dur:.35,gain:.8});
      shards(b,{at:.5,dur:.34,n:30,gain:.6});bubbles(b,{at:.7,dur:.9,n:18,gain:.25});
      return crackle(b,{at:.6,dur:1.3,n:120,f:6500,fade:1,gain:.22});
    }],
    'alchemist.hurt':[3,1,v=>{
      const b=buf(.5);
      voice(b,{dur:.22,f:[[0,[178,158,190][v]],[.22,112]],say:['ao','oa','eo'][v],rough:.35,a:swell(.025,.22),gain:.85});
      thump(b,{f:150,to:70,dur:.12,gain:.6});
      return ring(b,{at:.03,f:[2700,2350,3000][v],parts:GLASS,gain:.18,long:.6});
    }],
    // Мирон бормочет под нос
    'alchemist.voice':[3,.7,v=>{
      const b=buf(1.5);let t=0;
      for(const [say,f,d] of [[['mom',128,.24],['ua',146,.16],['em',118,.28]],[['om',116,.2],['ma',138,.18],['ue',150,.16],['om',110,.3]],[['um',142,.26],['um',112,.34]]][v]){
        voice(b,{at:t,dur:d,f:[[0,f],[d*.4,f*1.09],[d,f*.9]],say,breath:.14,gain:.7});t+=d+.045;
      }
      return b;
    }],
    'alchemist.dash':[2,.55,v=>{
      const b=buf(.6);
      wind(b,{dur:.32,f:[[0,280],[.12,1200],[.32,380]],q:1,a:swell(.11,.32),gain:.7});
      thump(b,{at:.17,f:110,to:55,dur:.1,gain:.7});
      ring(b,{at:.08,f:v?2500:2250,parts:GLASS,gain:.2,long:.5});
      return ring(b,{at:.2,f:2800,parts:GLASS,gain:.14,long:.5});
    }],

    // ---------- Болотный дух: вода, тина, полый стон ----------
    'swamp_spirit.slash':[3,.75,v=>{
      const b=buf(.7);
      wind(b,{dur:.42,f:[[0,230],[.18,[1300,1500,1150][v]],[.42,320]],q:1.3,a:swell(.18,.42),gain:.85});
      bubbles(b,{at:.13,dur:.28,n:11,low:190,high:800,gain:.4});
      ring(b,{at:.17,f:[610,660,560][v],parts:IRON,gain:.13,long:1.4});
      return wind(b,{at:.17,dur:.26,f:[[0,2400],[.26,500]],q:.8,a:decay(.01,.06),gain:.35});
    }],
    'swamp_spirit.thrust':[2,.8,v=>{
      const b=buf(.7);
      wind(b,{dur:.36,f:[[0,420],[.16,v?2300:2050],[.36,500]],q:2.4,a:swell(.15,.36),gain:.8});
      thump(b,{at:.16,f:100,to:48,dur:.2,gain:.6});
      return bubbles(b,{at:.1,dur:.4,n:14,low:220,high:900,gain:.45});
    }],
    'swamp_spirit.sword_return':[1,.85,()=>{
      const b=buf(1.5),spin=swell(.4,.95);
      wind(b,{dur:.95,f:[[0,420],[.4,1700],[.95,520]],q:1.6,a:t=>spin(t)*(.25+.75*Math.abs(Math.sin(Math.PI*10*t))),gain:.85});
      ring(b,{at:.9,f:520,parts:IRON,gain:.4,long:2});
      return bubbles(b,{at:.86,dur:.3,n:10,gain:.35});
    }],
    'swamp_spirit.vanish':[1,.7,()=>{
      const b=buf(1.1);
      bubbles(b,{dur:.7,n:30,low:260,high:1500,gain:.6});
      wind(b,{dur:.9,f:[[0,1500],[.9,170]],a:swell(.15,.9),gain:.4});
      return voice(b,{dur:.95,f:[[0,150],[.95,76]],say:'ou',size:.8,breath:.75,gain:.35});
    }],
    'swamp_spirit.reveal':[1,.7,()=>{
      const b=buf(1);
      bubbles(b,{dur:.7,n:26,low:200,high:1300,gain:.5});
      wind(b,{dur:.8,f:[[0,170],[.8,1900]],a:swell(.7,.8),gain:.5});
      return voice(b,{dur:.8,f:[[0,72],[.8,165]],say:'uo',size:.8,breath:.7,a:swell(.65,.8),gain:.4});
    }],
    'swamp_spirit.hurt':[3,.65,v=>{
      const b=buf(.6);
      wind(b,{dur:.16,f:[[0,900],[.16,220]],q:1,type:'lp',a:decay(.002,.045),gain:.75});
      bubbles(b,{dur:.16,n:8,low:230,high:720,gain:.5});
      return voice(b,{at:.02,dur:.34,f:[[0,[190,170,212][v]],[.34,104]],say:['ou','au','uo'][v],size:.78,rough:.3,breath:.35,a:swell(.05,.34),gain:.55});
    }],
    'swamp_spirit.death':[2,.85,v=>{
      const b=buf(2);
      voice(b,{dur:1.25,f:[[0,v?225:200],[.25,v?235:215],[1.25,56]],say:'aou',size:.75,rough:.4,breath:.4,a:swell(.15,1.25),gain:.8});
      bubbles(b,{at:.15,dur:1.4,n:40,low:170,high:900,gain:.5});
      return wind(b,{at:.1,dur:1.6,f:[[0,1000],[1.6,140]],q:.8,a:swell(.2,1.6),gain:.35});
    }],
    'swamp_spirit.spawn':[2,.55,v=>{
      const b=buf(1.4);
      bubbles(b,{dur:.9,n:24,low:150,high:700,gain:.6,size:.07});
      voice(b,{dur:1,f:[[0,66],[.8,v?142:128],[1,110]],say:'uoa',size:.75,breath:.55,a:swell(.75,1),gain:.5});
      return wind(b,{at:.65,dur:.45,f:[[0,1900],[.45,350]],q:.8,a:decay(.02,.11),gain:.4});
    }],
    'swamp_spirit.voice':[4,.42,v=>{
      const b=buf(1.8),d=[1.5,1.2,1.7,1][v];
      voice(b,{dur:d,f:[[0,105],[d*.4,[152,138,126,160][v]],[d,88]],say:['uou','oau','umo','uau'][v],size:.7,breath:.45,vib:.022,rate:4.2,gain:.8});
      return bubbles(b,{at:.2,dur:d*.7,n:6,low:190,high:620,gain:.25});
    }],

    // ---------- Огненный жнец: треск углей, рёв пламени, хрип ----------
    'fire_reaper.scythe':[3,.8,v=>{
      const b=buf(.85);
      wind(b,{dur:.44,f:[[0,380],[.18,[2300,2600,2050][v]],[.44,460]],q:1.2,a:swell(.18,.44),gain:.8});
      wind(b,{at:.08,dur:.5,f:[[0,900],[.5,240]],q:.7,type:'lp',a:swell(.12,.5),gain:.45});
      ring(b,{at:.16,f:[980,1060,910][v],parts:IRON,gain:.2,long:2});
      return crackle(b,{at:.08,dur:.6,n:60,fade:1,gain:.45});
    }],
    'fire_reaper.fireball_cast':[2,.75,v=>{
      const b=buf(1);
      wind(b,{dur:.36,f:[[0,260],[.35,1500]],q:1.6,a:swell(.34,.36),gain:.4});
      thump(b,{at:.355,f:v?185:165,to:54,dur:.26,gain:.75});
      wind(b,{at:.35,dur:.5,f:[[0,2400],[.5,380]],q:.8,a:decay(.008,.13),gain:.75});
      return crackle(b,{at:.3,dur:.6,n:55,fade:1,gain:.35});
    }],
    'fire_reaper.burst':[3,.7,v=>{
      const b=buf(.75);
      thump(b,{f:[140,155,128][v],to:44,dur:.28,gain:.85});
      wind(b,{dur:.42,f:[[0,2600],[.42,220]],q:.7,type:'lp',a:decay(.003,.1),gain:.7});
      return crackle(b,{dur:.6,n:55,fade:1,gain:.45});
    }],
    'fire_reaper.flame_wave':[1,1.05,()=>{
      const b=buf(1.7);
      wind(b,{dur:.3,f:[[0,180],[.28,1100]],q:1.4,a:swell(.27,.3),gain:.4});
      thump(b,{at:.27,f:115,to:36,dur:.6,gain:.95});
      wind(b,{at:.25,dur:1.1,f:[[0,1500],[.5,900],[1.1,260]],q:.7,type:'lp',a:swell(.2,1.1),gain:.9});
      wind(b,{at:.25,dur:1,f:[[0,1200],[.3,2800],[1,700]],q:1,a:swell(.3,1),gain:.4});
      return crackle(b,{at:.25,dur:1.3,n:170,fade:1,gain:.45});
    }],
    'fire_reaper.ignite':[1,.9,()=>{
      const b=buf(1.7);
      wind(b,{dur:.9,f:[[0,190],[.72,2200],[.9,1400]],q:1,a:swell(.72,.9),gain:.7});
      thump(b,{at:.72,f:150,to:46,dur:.5,gain:.8});
      ring(b,{at:.72,f:hz(74),parts:SILVER,gain:.3,long:1});
      return crackle(b,{dur:1.5,n:120,gain:.35});
    }],
    'fire_reaper.cooldown':[1,.55,()=>{
      const b=buf(1.2);
      wind(b,{dur:1,f:[[0,2600],[1,260]],q:.9,a:swell(.08,1),gain:.7});
      return crackle(b,{dur:1,n:60,fade:1,gain:.4});
    }],
    'fire_reaper.hurt':[3,.65,v=>{
      const b=buf(.55);
      voice(b,{dur:.26,f:[[0,[160,145,176][v]],[.26,92]],say:['ae','oa','ea'][v],size:.92,rough:.75,breath:.45,a:swell(.03,.26),gain:.75});
      thump(b,{f:150,to:66,dur:.12,gain:.45});
      return crackle(b,{dur:.4,n:32,fade:1,gain:.45});
    }],
    'fire_reaper.death':[2,.9,v=>{
      const b=buf(2.1);
      voice(b,{dur:1.15,f:[[0,v?205:185],[.2,v?212:200],[1.15,50]],say:'aeo',size:.88,rough:.8,breath:.4,a:swell(.12,1.15),gain:.75});
      wind(b,{at:.25,dur:1.7,f:[[0,5200],[1.7,900]],q:.8,a:swell(.12,1.7),gain:.45}); // огонь гаснет в воде
      return crackle(b,{dur:1.9,n:150,fade:1,gain:.5});
    }],
    'fire_reaper.spawn':[2,.6,v=>{
      const b=buf(1.4);
      wind(b,{dur:.85,f:[[0,150],[.78,1200],[.85,700]],q:1,a:swell(.78,.85),gain:.5});
      thump(b,{at:.76,f:v?165:145,to:52,dur:.3,gain:.7});
      wind(b,{at:.76,dur:.5,f:[[0,2200],[.5,300]],q:.7,type:'lp',a:decay(.005,.12),gain:.6});
      return crackle(b,{at:.2,dur:1.1,n:80,gain:.4});
    }],
    'fire_reaper.voice':[3,.42,v=>{
      const b=buf(1.4),d=[1,.8,1.2][v];
      voice(b,{dur:d,f:[[0,96],[d*.5,[112,90,104][v]],[d,74]],say:['ea','oa','aeo'][v],size:.9,rough:.95,breath:.8,gain:.7});
      return crackle(b,{dur:1.3,n:42,gain:.4});
    }],

    // ---------- Ирден, король болота: органный гул, рёв трона, земля дрожит ----------
    'irden.scythe':[2,1.1,v=>{
      const b=buf(1.5);
      wind(b,{dur:.62,f:[[0,150],[.18,v?1250:1050],[.62,170]],q:1,a:swell(.18,.62),gain:.8});
      thump(b,{at:.17,f:88,to:30,dur:.75,gain:1});
      ring(b,{at:.165,f:v?445:405,parts:IRON,gain:.3,long:4.5});
      return drive(crackle(b,{at:.1,dur:.9,n:80,fade:1,gain:.4}),1.3);
    }],
    'irden.fireball_cast':[2,1,v=>{
      const b=buf(1.6);
      voice(b,{dur:.42,f:[[0,56],[.36,v?98:88],[.42,80]],say:'uoa',size:.65,rough:.8,breath:.4,a:swell(.35,.42),gain:.55});
      thump(b,{at:.35,f:110,to:33,dur:.6,gain:.9});
      for(let i=0;i<5;i++)wind(b,{at:.35+i*.022,dur:.55,f:[[0,2600-i*250],[.55,300]],q:.8,a:decay(.006,.12),gain:.35});
      return crackle(b,{at:.3,dur:.9,n:110,fade:1,gain:.35});
    }],
    'irden.burst':[2,.75,v=>{
      const b=buf(.9);
      thump(b,{f:v?105:95,to:36,dur:.4,gain:.9});
      wind(b,{dur:.55,f:[[0,1900],[.55,160]],q:.7,type:'lp',a:decay(.004,.13),gain:.7});
      return crackle(b,{dur:.7,n:60,fade:1,gain:.4});
    }],
    'irden.flame_wave':[1,1.35,()=>{
      const b=buf(2.6);
      voice(b,{dur:1.6,f:[[0,58],[.3,82],[1.6,46]],say:'uoao',size:.6,rough:.9,breath:.35,a:swell(.35,1.6),gain:.7});
      thump(b,{at:.27,f:78,to:26,dur:1.3,gain:1});
      wind(b,{at:.22,dur:1.7,f:[[0,1300],[.6,900],[1.7,150]],q:.7,type:'lp',a:swell(.25,1.7),gain:.85});
      return drive(crackle(b,{at:.25,dur:1.9,n:230,fade:1,gain:.45}),1.4);
    }],
    'irden.hurt':[3,.55,v=>{
      const b=buf(.6);
      voice(b,{dur:.26,f:[[0,[92,84,100][v]],[.26,62]],say:['oa','uo','ao'][v],size:.62,rough:.85,a:swell(.03,.26),gain:.7});
      thump(b,{f:110,to:46,dur:.2,gain:.6});
      return ring(b,{f:[330,365,300][v],parts:IRON,gain:.18,long:1.6});
    }],
    'irden.death':[1,1.4,()=>{
      const b=buf(5.5);
      voice(b,{dur:3,f:[[0,96],[.5,116],[3,32]],say:'oaou',size:.58,rough:.9,breath:.3,a:swell(.4,3),gain:.8});
      for(const n of [62,65,69,74])voice(b,{at:.6,dur:4.6,f:[[0,hz(n)],[1.8,hz(n)],[4.6,hz(n-12)]],say:'aou',breath:.3,a:swell(1,4.6),vib:.01,gain:.2});
      for(const [at,g] of [[.1,1],[.9,.7],[1.7,.9],[2.6,.5]])thump(b,{at,f:76,to:26,dur:1,gain:g});
      ring(b,{at:.1,f:hz(38),parts:BRONZE,gain:.22,long:1.4});
      wind(b,{at:.2,dur:4,f:[[0,1600],[4,110]],q:.7,type:'lp',a:swell(.6,4),gain:.5});
      return crackle(b,{dur:4,n:260,fade:1,gain:.35});
    }],
    'irden.spawn':[1,1.15,()=>{
      const b=buf(3),x=buf(3);
      for(const n of [38,45,50,51,57])tone(x,{dur:2.9,f:hz(n),type:'saw',a:swell(.9,2.9),vib:.004,gain:.3});
      lay(b,filter(x,'lp',[[0,250],[.9,1500],[2.9,200]],.8),0,.55);
      wind(b,{dur:1.6,f:[[0,120],[.9,900],[1.6,300]],q:.8,a:swell(.85,1.6),gain:.5});
      thump(b,{at:.85,f:85,to:28,dur:1.2,gain:.9});
      voice(b,{at:.9,dur:1.5,f:[[0,72],[.5,86],[1.5,46]],say:'oao',size:.6,rough:.9,gain:.6});
      return crackle(b,{at:.5,dur:2,n:140,fade:1,gain:.3});
    }],
    'irden.rage':[1,1.4,()=>{
      const b=buf(3.4);
      voice(b,{dur:2.2,f:[[0,54],[.5,104],[1.4,96],[2.2,50]],say:'uoaao',size:.6,rough:1,breath:.3,a:swell(.6,2.2),gain:.9});
      thump(b,{at:.45,f:92,to:27,dur:1.5,gain:1});
      wind(b,{at:.3,dur:2.2,f:[[0,500],[.4,3000],[2.2,300]],q:.8,a:swell(.4,2.2),gain:.5});
      for(const n of [62,63,68])voice(b,{at:.4,dur:2.8,f:hz(n),say:'ao',breath:.25,a:swell(.5,2.8),vib:.012,gain:.16});
      return drive(crackle(b,{at:.3,dur:2.6,n:220,fade:1,gain:.35}),1.4);
    }],
    'irden.voice':[3,.6,v=>{
      const b=buf(2.2),d=[1.8,1.4,2][v];
      voice(b,{dur:d,f:[[0,46],[d*.4,[62,54,58][v]],[d,41]],say:['uoau','oau','uao'][v],size:.6,rough:1,breath:.4,gain:.85});
      return crackle(b,{dur:2,n:46,gain:.22});
    }],

    // ---------- Ратмир: тяжёлая сталь, кольчуга, рык короля ----------
    'crown_knight.step':[4,.3,v=>{
      const b=buf(.3);
      thump(b,{f:[92,84,99,88][v],to:46,dur:.09,gain:.8});
      wind(b,{dur:.05,f:[1300,1100,1500,1200][v],q:.8,a:decay(.002,.014),gain:.3});
      return chain(b,{at:.01,dur:.07,n:3,low:1700,high:3600,gain:.22});
    }],
    'crown_knight.slash':[4,.95,v=>{
      const b=buf(1),f=[352,392,330,370][v];
      wind(b,{dur:.44,f:[[0,190],[.138,[1500,1750,1350,1620][v]],[.44,230]],q:1.1,a:swell(.138,.44),gain:.95});
      thump(b,{at:.125,f:104,to:40,dur:.26,gain:.7});
      ring(b,{at:.13,f,parts:IRON,gain:.26,long:2.6});ring(b,{at:.13,f:f*4.1,parts:SILVER,gain:.09,long:.5});
      if(v%2)voice(b,{at:.05,dur:.17,f:[[0,v===1?118:106],[.17,86]],say:v===1?'a':'e',size:.86,rough:.55,a:swell(.05,.17),gain:.35});
      return b;
    }],
    'crown_knight.breach':[2,1.05,v=>{
      const b=buf(1.1);
      voice(b,{dur:.4,f:[[0,96],[.12,v?142:130],[.4,92]],say:'oa',size:.84,rough:.7,a:swell(.11,.4),gain:.5});
      wind(b,{dur:.55,f:[[0,320],[.13,2100],[.4,1300],[.55,300]],q:1.2,a:swell(.13,.55),gain:.85});
      for(let i=0;i<4;i++)thump(b,{at:.1+i*.075,f:96,to:50,dur:.08,gain:.45});
      ring(b,{at:.12,f:v?540:505,parts:IRON,gain:.25,long:2.2});
      return chain(b,{at:.05,dur:.35,n:9,low:1500,high:3400,gain:.18});
    }],
    'crown_knight.whirl':[1,1.1,()=>{
      const b=buf(1.5);
      for(const [at,peak,g] of [[0,.184,.85],[.3,.16,1]]){
        wind(b,{at,dur:.38,f:[[0,180],[peak,1500],[.38,220]],q:1.3,a:swell(peak,.38),gain:g*.85});
        ring(b,{at:at+peak-.01,f:at?410:365,parts:IRON,gain:.26*g,long:2.4});
        thump(b,{at:at+peak-.012,f:100,to:40,dur:.24,gain:.6*g});
      }
      return voice(b,{at:.1,dur:.62,f:[[0,92],[.35,138],[.62,100]],say:'uao',size:.85,rough:.65,a:swell(.38,.62),gain:.35});
    }],
    'crown_knight.rage':[1,1.3,()=>{
      const b=buf(2.6);
      wind(b,{dur:.36,f:[[0,160],[.35,1200]],q:1.4,a:swell(.34,.36),gain:.4});
      voice(b,{at:.18,dur:1.6,f:[[0,88],[.2,152],[.8,140],[1.6,74]],say:'uaao',size:.78,rough:.95,breath:.3,a:swell(.2,1.6),gain:.95});
      thump(b,{at:.345,f:112,to:32,dur:.8,gain:1});
      for(const n of [50,57,62])tone(b,{at:.34,dur:1.8,f:hz(n),type:'saw',a:decay(.02,.5),gain:.07});
      return crackle(b,{at:.34,dur:1.5,n:120,fade:1,gain:.35});
    }],
    'crown_knight.spawn':[1,.8,()=>{
      const b=buf(2.2);
      [62,69,74].forEach((n,i)=>ring(b,{at:.1+i*.16,f:hz(n),parts:SILVER,gain:.22,long:1.2}));
      chain(b,{at:.1,dur:.6,n:12,low:1300,high:3200,gain:.3});
      thump(b,{at:.62,f:110,to:40,dur:.4,gain:.8});ring(b,{at:.62,f:392,parts:IRON,gain:.3,long:3});
      return voice(b,{at:.8,dur:.5,f:[[0,92],[.2,108],[.5,80]],say:'om',size:.85,rough:.35,gain:.4});
    }],
    'crown_knight.hurt':[3,1,v=>{
      const b=buf(.7);
      ring(b,{f:[610,560,680][v],parts:IRON,gain:.32,long:1.6});thump(b,{f:140,to:58,dur:.15,gain:.7});
      voice(b,{at:.01,dur:.26,f:[[0,[136,122,146][v]],[.26,86]],say:['ao','oa','ea'][v],size:.85,rough:.6,a:swell(.03,.26),gain:.8});
      return chain(b,{at:.03,dur:.16,n:5,low:1600,high:3500,gain:.18});
    }],
    'crown_knight.death':[1,1.15,()=>{
      const b=buf(3);
      voice(b,{dur:1.3,f:[[0,140],[.2,150],[1.3,52]],say:'aou',size:.82,rough:.55,breath:.3,a:swell(.12,1.3),gain:.8});
      thump(b,{at:.3,f:96,to:34,dur:.5,gain:1});
      ring(b,{at:.31,f:330,parts:IRON,gain:.4,long:5});ring(b,{at:.55,f:349,parts:IRON,gain:.18,long:4});
      chain(b,{at:.32,dur:.8,n:18,gain:.35});
      [74,69,65,62].forEach((n,i)=>ring(b,{at:.7+i*.22,f:hz(n),parts:SILVER,gain:.16,long:1.6}));
      return b;
    }],
    'crown_knight.voice':[3,.7,v=>{
      const b=buf(1.6);let t=0;
      for(const [say,f,d] of [[['om',104,.24],['oa',118,.3]],[['e',122,.14],['ao',112,.2],['om',92,.32]],[['ma',98,.2],['uo',110,.36]]][v]){
        voice(b,{at:t,dur:d,f:[[0,f],[d*.4,f*1.08],[d,f*.86]],say,size:.84,rough:.3,breath:.14,gain:.7});t+=d+.05;
      }
      return chain(b,{at:t,dur:.2,n:4,low:1600,high:3000,gain:.08});
    }],
    'crown_knight.dash':[2,.65,v=>{
      const b=buf(.7);
      wind(b,{dur:.34,f:[[0,240],[.12,v?1150:1000],[.34,300]],q:1,a:swell(.11,.34),gain:.75});
      thump(b,{at:.02,f:100,to:48,dur:.1,gain:.6});thump(b,{at:.2,f:90,to:44,dur:.12,gain:.7});
      return chain(b,{at:.03,dur:.26,n:8,low:1500,high:3400,gain:.3});
    }],

    // ---------- Ночной ловец: мокрая цепь, тонкие крюки, шёпот ----------
    'night_hook.strike':[3,.75,v=>{
      const b=buf(.8);
      for(const [at,f] of [[0,2600],[.04,3300]])wind(b,{at,dur:.3,f:[[0,700],[.16,f*[1,1.12,.9][v]],[.3,900]],q:2.6,a:swell(.155,.3),gain:.6});
      ring(b,{at:.165,f:[1180,1260,1090][v],parts:IRON,gain:.3,long:1.5});
      return chain(b,{at:.1,dur:.25,n:7,low:1900,high:4200,gain:.25});
    }],
    'night_hook.cast':[2,.85,v=>{
      const b=buf(1.1);
      wind(b,{dur:.36,f:[[0,420],[.19,v?2500:2250],[.36,900]],q:2,a:swell(.19,.36),gain:.8});
      thump(b,{at:.18,f:150,to:62,dur:.14,gain:.5});
      return chain(b,{at:.18,dur:.55,n:22,low:1500,high:3600,gain:.3});
    }],
    'night_hook.pull':[1,.9,()=>{
      const b=buf(.9);
      ring(b,{f:920,parts:IRON,gain:.5,long:2});thump(b,{f:160,to:60,dur:.16,gain:.7});
      return chain(b,{at:.03,dur:.4,n:20,low:1300,high:3000,gain:.5});
    }],
    'night_hook.hurt':[3,.65,v=>{
      const b=buf(.5);
      voice(b,{dur:.22,f:[[0,[240,215,262][v]],[.22,150]],say:['ie','ei','ia'][v],size:1.02,rough:.3,breath:.7,a:swell(.03,.22),gain:.75});
      ring(b,{at:.01,f:[1500,1640,1380][v],parts:IRON,gain:.2,long:.9});
      return thump(b,{f:160,to:80,dur:.09,gain:.4});
    }],
    'night_hook.death':[2,.85,v=>{
      const b=buf(1.9);
      voice(b,{dur:1,f:[[0,v?250:228],[1,72]],say:'iau',size:.98,rough:.35,breath:.8,a:swell(.1,1),gain:.7});
      chain(b,{at:.25,dur:.8,n:26,low:900,high:2700,gain:.45});
      ring(b,{at:.34,f:v?760:700,parts:IRON,gain:.3,long:3});
      return wind(b,{at:.3,dur:1.4,f:[[0,2600],[1.4,320]],q:1,a:swell(.2,1.4),gain:.3});
    }],
    'night_hook.spawn':[2,.55,v=>{
      const b=buf(1.3);
      wind(b,{dur:.8,f:[[0,320],[.7,v?1900:1650],[.8,900]],q:2.2,a:swell(.7,.8),gain:.5});
      chain(b,{at:.3,dur:.6,n:14,low:1500,high:3600,gain:.35});
      return ring(b,{at:.72,f:v?1240:1120,parts:IRON,gain:.3,long:2});
    }],
    'night_hook.voice':[3,.4,v=>{
      const b=buf(1.4),d=[1,.8,1.15][v];
      voice(b,{dur:d,f:[[0,150],[d*.4,[184,168,176][v]],[d,132]],say:['iei','eia','iue'][v],size:1,breath:.95,gain:.8});
      return chain(b,{at:d*.4,dur:.3,n:5,low:1900,high:3800,gain:.2});
    }],

    // ---------- Алый звонарь: ручной колокольчик, жар, хрип ----------
    'scarlet_bell.ring':[2,.75,v=>{
      const b=buf(1.7);
      [.124,.248,.372].forEach((at,i)=>{ // три удара на кадрах 5, 7 и 9
        const f=hz(v?[81,84,81][i]:[82,81,84][i]);
        ring(b,{at,f,parts:SILVER,gain:.42,long:.8});ring(b,{at,f:f*.5,parts:BRONZE,gain:.13,long:.22});
        wind(b,{at,dur:.03,f:5200,q:.8,a:decay(.001,.006),gain:.16});
      });
      return crackle(b,{at:.1,dur:.7,n:30,fade:1,gain:.12});
    }],
    'scarlet_bell.burst':[3,.45,v=>{
      const b=buf(.6),f=hz([88,86,91][v]);
      ring(b,{f,parts:SILVER,gain:.35,long:.4});ring(b,{f:f*1.06,parts:SILVER,gain:.2,long:.3});
      return crackle(b,{dur:.3,n:18,fade:1,gain:.3});
    }],
    'scarlet_bell.mace':[2,.85,v=>{
      const b=buf(1);
      wind(b,{dur:.36,f:[[0,300],[.17,v?1500:1300],[.36,380]],q:1.3,a:swell(.17,.36),gain:.7});
      ring(b,{at:.168,f:hz(v?76:74),parts:BRONZE,gain:.34,long:.22});thump(b,{at:.165,f:140,to:56,dur:.16,gain:.75});
      return crackle(b,{at:.16,dur:.35,n:26,fade:1,gain:.3});
    }],
    'scarlet_bell.hurt':[3,.65,v=>{
      const b=buf(.6);
      voice(b,{dur:.25,f:[[0,[186,170,204][v]],[.25,108]],say:['ae','eo','oa'][v],size:.94,rough:.7,breath:.4,a:swell(.03,.25),gain:.7});
      return ring(b,{at:.02,f:hz([81,79,84][v]),parts:SILVER,gain:.18,long:.4});
    }],
    'scarlet_bell.death':[2,.9,v=>{
      const b=buf(2.3);
      voice(b,{dur:1.1,f:[[0,v?210:192],[1.1,56]],say:'aeu',size:.9,rough:.75,breath:.45,a:swell(.12,1.1),gain:.7});
      [[.42,76],[.64,75],[.8,72]].forEach(([at,n],i)=>ring(b,{at,f:hz(n+v),parts:BRONZE,gain:.24-i*.05,long:.35})); // колокольчик катится по камню
      return crackle(b,{at:.2,dur:1.6,n:110,fade:1,gain:.4});
    }],
    'scarlet_bell.spawn':[2,.6,v=>{
      const b=buf(1.6);
      wind(b,{dur:.8,f:[[0,190],[.72,1300],[.8,800]],q:1.1,a:swell(.72,.8),gain:.45});
      ring(b,{at:.72,f:hz(v?84:81),parts:SILVER,gain:.35,long:1});
      return crackle(b,{at:.3,dur:1,n:60,gain:.35});
    }],
    'scarlet_bell.voice':[3,.42,v=>{
      const b=buf(1.5),d=[1,.85,1.2][v];
      voice(b,{dur:d,f:[[0,112],[d*.5,[134,120,126][v]],[d,90]],say:['eoa','aoe','oea'][v],size:.93,rough:.85,breath:.7,gain:.7});
      return ring(b,{at:d*.6,f:hz([81,84,79][v]),parts:SILVER,gain:.07,long:.8});
    }],

    // ---------- Могильная моль: трепет крыльев, стрекот, пыль ----------
    'grave_moth.dive':[2,.85,v=>{
      const b=buf(1),beat=v?27:24;
      wind(b,{dur:.24,f:[[0,900],[.22,2300]],q:1.6,a:t=>swell(.2,.24)(t)*(.35+.65*Math.abs(Math.sin(Math.PI*beat*t))),gain:.4});
      wind(b,{at:.14,dur:.5,f:[[0,600],[.08,v?3300:2900],[.5,520]],q:1.7,a:t=>swell(.08,.5)(t)*(t>.08?Math.exp(-(t-.08)*4):1),gain:.95});
      return voice(b,{at:.15,dur:.34,f:[[0,520],[.1,v?940:860],[.34,430]],say:'ia',size:1.5,rough:.5,breath:.45,a:swell(.09,.34),gain:.4});
    }],
    'grave_moth.hurt':[3,.6,v=>{
      const b=buf(.45);
      voice(b,{dur:.2,f:[[0,[760,690,830][v]],[.2,410]],say:['ie','ia','ei'][v],size:1.5,rough:.45,breath:.35,a:swell(.02,.2),gain:.7});
      return wind(b,{dur:.2,f:[[0,2600],[.2,900]],q:.9,a:decay(.003,.05),gain:.4});
    }],
    'grave_moth.death':[2,.8,v=>{
      const b=buf(1.8);
      voice(b,{dur:.9,f:[[0,v?820:760],[.9,190]],say:'iau',size:1.4,rough:.5,breath:.5,a:swell(.07,.9),gain:.65});
      wind(b,{dur:1.1,f:[[0,1700],[1.1,420]],q:1.2,a:t=>swell(.1,1.1)(t)*(.3+.7*Math.abs(Math.sin(Math.PI*(19*t-6*t*t)))),gain:.6});
      return shards(b,{at:.5,dur:.9,n:16,low:2600,high:6800,gain:.18});
    }],
    'grave_moth.spawn':[2,.5,v=>{
      const b=buf(1.2),beat=v?23:20;
      wind(b,{dur:1,f:[[0,500],[.8,1900],[1,1100]],q:1.4,a:t=>swell(.75,1)(t)*(.3+.7*Math.abs(Math.sin(Math.PI*beat*t))),gain:.8});
      return shards(b,{at:.4,dur:.5,n:9,low:3000,high:7000,gain:.15});
    }],
    'grave_moth.voice':[3,.36,v=>{
      const b=buf(1.1),n=[7,5,9][v];
      for(let i=0;i<n;i++)voice(b,{at:i*.085,dur:.07,f:[[0,[620,560,700][v]*(1+.04*(i%3))],[.07,470]],say:'i',size:1.5,rough:.6,breath:.4,a:swell(.015,.07),gain:.5});
      return wind(b,{dur:.9,f:1500,q:1.3,a:t=>swell(.4,.9)(t)*Math.abs(Math.sin(Math.PI*21*t)),gain:.45});
    }],

    // ---------- Корнеед: утроба зверя, треск дерева, комья земли ----------
    'root_maw.bite':[2,.95,v=>{
      const b=buf(.9);
      voice(b,{dur:.36,f:[[0,58],[.19,v?104:92],[.36,62]],say:'oa',size:.6,rough:1,breath:.35,a:swell(.18,.36),gain:.7});
      thump(b,{at:.19,f:130,to:46,dur:.18,gain:.9});
      return ring(b,{at:.192,f:v?640:580,parts:IRON,gain:.4,long:.7}); // щелчок челюстей
    }],
    'root_maw.slam':[1,1.15,()=>{
      const b=buf(1.7);
      voice(b,{dur:.32,f:[[0,52],[.27,88],[.32,76]],say:'uo',size:.58,rough:1,breath:.4,a:swell(.26,.32),gain:.4});
      thump(b,{at:.275,f:84,to:27,dur:.9,gain:1});
      wind(b,{at:.27,dur:.5,f:[[0,1500],[.5,160]],q:.7,type:'lp',a:decay(.004,.12),gain:.6});
      return crackle(b,{at:.28,dur:.9,n:70,f:1500,fade:1,gain:.4});
    }],
    'root_maw.roots':[3,.75,v=>{
      const b=buf(.8);
      for(let i=0;i<4;i++)ring(b,{at:i*.022,f:[210,240,190][v]*(1+i*.21),parts:IRON,gain:.3,long:.9});
      thump(b,{f:118,to:42,dur:.24,gain:.8});
      return crackle(b,{dur:.5,n:46,f:1900,fade:1,gain:.55});
    }],
    'root_maw.hurt':[3,.65,v=>{
      const b=buf(.6);
      voice(b,{dur:.3,f:[[0,[96,88,106][v]],[.3,58]],say:['oa','uo','ao'][v],size:.62,rough:.95,a:swell(.04,.3),gain:.75});
      thump(b,{f:120,to:50,dur:.14,gain:.5});
      return crackle(b,{dur:.2,n:14,f:1600,fade:1,gain:.3});
    }],
    'root_maw.death':[2,1,v=>{
      const b=buf(2.6);
      voice(b,{dur:1.6,f:[[0,v?104:96],[.3,v?116:108],[1.6,36]],say:'oau',size:.58,rough:1,breath:.35,a:swell(.2,1.6),gain:.8});
      thump(b,{at:.46,f:80,to:28,dur:.8,gain:.9});
      return crackle(b,{at:.4,dur:1.9,n:150,f:1500,fade:1,gain:.5});
    }],
    'root_maw.spawn':[2,.7,v=>{
      const b=buf(1.7);
      crackle(b,{dur:.95,n:70,f:1400,gain:.55});
      voice(b,{at:.3,dur:1.1,f:[[0,48],[.5,v?82:74],[1.1,52]],say:'uoa',size:.58,rough:1,breath:.45,a:swell(.5,1.1),gain:.6});
      return thump(b,{at:.78,f:88,to:32,dur:.5,gain:.7});
    }],
    'root_maw.voice':[3,.46,v=>{
      const b=buf(1.8),d=[1.3,1,1.5][v];
      voice(b,{dur:d,f:[[0,50],[d*.4,[72,64,60][v]],[d,44]],say:['uou','oau','uo'][v],size:.58,rough:1,breath:.5,gain:.85});
      return crackle(b,{at:d*.3,dur:.6,n:10,f:1300,gain:.14});
    }],

    // ---------- Звонарь утопших: бронза, цепи, вода ----------
    'bell_ringer.windup':[1,.6,()=>{
      const b=buf(.75),x=buf(.72);
      chain(b,{dur:.6,n:15,gain:.6});
      tone(x,{dur:.7,f:[[0,58],[.68,104]],type:'saw',a:swell(.66,.7),vib:.05,rate:17,gain:1});
      lay(b,formants(x,'e',1.1),0,.4);
      return tone(b,{dur:.72,f:hz(38),a:swell(.68,.72),gain:.5});
    }],
    'bell_ringer.toll':[1,1.45,()=>{
      const b=buf(5.5);
      ring(b,{f:hz(50),parts:BRONZE,gain:.5,long:1.25});ring(b,{f:hz(38),parts:BRONZE,gain:.3,long:1.1});
      thump(b,{f:98,to:36,dur:.8,gain:.8});
      wind(b,{dur:.12,f:[[0,4200],[.12,900]],q:.7,a:decay(.001,.02),gain:.5});
      return ring(b,{f:hz(50)*5.1,parts:IRON,gain:.2,long:1.4});
    }],
    // Треснувший колокол: тоны расходятся и дребезжат
    'bell_ringer.toll2':[2,1.35,v=>{
      const b=buf(3.6),f=hz(v?49:50);
      ring(b,{f,parts:BRONZE,gain:.4,long:.7});ring(b,{f:f*1.047,parts:BRONZE,gain:.32,long:.55});
      const x=ring(buf(1.4),{f:f*2.94,parts:BRONZE,gain:.4,long:.45});
      for(let i=0;i<x.length;i++)x[i]*=Math.sin(TAU*53*i/SR)>.1?1:.12;
      lay(b,x,0,.55);
      thump(b,{f:104,to:38,dur:.6,gain:.75});
      return wind(b,{dur:.14,f:[[0,5000],[.14,900]],q:.7,a:decay(.001,.025),gain:.5});
    }],
    'bell_ringer.swing':[2,1,v=>{
      const b=buf(1.4);
      chain(b,{dur:.36,n:11,gain:.4});
      wind(b,{dur:.5,f:[[0,170],[.34,980],[.5,240]],q:1.3,a:swell(.34,.5),gain:.6});
      thump(b,{at:.355,f:98,to:36,dur:.45,gain:1});
      ring(b,{at:.355,f:v?278:255,parts:IRON,gain:.4,long:2.4});
      return ring(b,{at:.355,f:v?233:220,parts:BRONZE,gain:.24,long:.28});
    }],
    'bell_ringer.crack':[1,1.35,()=>{
      const b=buf(3.2),x=buf(.42);
      tone(x,{dur:.4,f:[[0,70],[.4,330]],type:'saw',a:swell(.39,.4),vib:.08,rate:23,gain:1});
      lay(b,formants(x,'ei',1),0,.4);
      wind(b,{at:.4,dur:.3,f:[[0,6500],[.3,700]],q:.7,a:decay(.001,.05),gain:.9});
      shards(b,{at:.4,dur:.4,n:26,low:480,high:3200,gain:.6,long:1.6});
      thump(b,{at:.4,f:120,to:32,dur:.9,gain:1});
      ring(b,{at:.4,f:hz(49),parts:BRONZE,gain:.4,long:.55});ring(b,{at:.4,f:hz(50)*1.03,parts:BRONZE,gain:.3,long:.4});
      return chain(b,{at:.6,dur:1.2,n:20,gain:.25});
    }],
    'bell_ringer.hurt':[3,.6,v=>{
      const b=buf(.9),f=[196,220,175][v];
      ring(b,{f,parts:BRONZE,gain:.45,long:.16});ring(b,{f:f*3.7,parts:IRON,gain:.25});
      return thump(b,{f:125,to:58,dur:.13,gain:.6});
    }],
    'bell_ringer.death':[1,1.4,()=>{
      const b=buf(6.5);
      [[0,50,.5],[.75,49,.42],[1.45,45,.5]].forEach(([at,n,gain])=>ring(b,{at,f:hz(n),parts:BRONZE,gain,long:at>1?1.2:.5}));
      chain(b,{at:.1,dur:1.5,n:34,gain:.45});
      thump(b,{at:1.45,f:92,to:27,dur:1.3,gain:1});
      wind(b,{at:1.5,dur:1.3,f:[[0,2600],[1.3,200]],q:.8,a:swell(.08,1.3),gain:.5});
      bubbles(b,{at:1.7,dur:3,n:60,low:110,high:620,gain:.45,size:.08});
      return voice(b,{at:.2,dur:2,f:[[0,120],[2,44]],say:'oau',size:.65,rough:.4,breath:.4,gain:.35});
    }],
    'bell_ringer.spawn':[1,1,()=>{
      const b=buf(4),x=ring(buf(3.2),{f:hz(50),parts:BRONZE,gain:.5,long:.9});
      bubbles(b,{dur:1.3,n:34,low:120,high:700,gain:.5,size:.08});
      chain(b,{at:.2,dur:1,n:16,gain:.35});
      lay(b,filter(x,'lp',[[0,260],[.8,900],[3,500]],.8),.75,.8); // колокол ещё под водой
      return thump(b,{at:.75,f:80,to:34,dur:.8,gain:.6});
    }],
    'bell_ringer.voice':[3,.5,v=>{
      const b=buf(1.9);
      chain(b,{dur:[.7,1,.5][v],n:[6,8,5][v],gain:.35});
      voice(b,{at:.1,dur:1.5,f:[[0,66],[.6,[84,72,78][v]],[1.5,58]],say:['muom','omu','muo'][v],size:.68,breath:.55,gain:.6});
      return ring(b,{at:.15,f:hz(50),parts:BRONZE,gain:.06,long:.6});
    }],

    // ---------- Мир и меню ----------
    'world.soul':[1,.42,()=>{
      const b=buf(.8);
      ring(b,{f:hz(74),parts:[[1,1,.18],[2,.4,.12],[3.01,.15,.07]],gain:.7});
      return wind(b,{dur:.4,f:[[0,900],[.4,3200]],q:3,a:swell(.08,.4),gain:.18});
    }],
    'world.heal':[1,.8,()=>{
      const b=buf(2);
      [65,69,72,77].forEach((n,i)=>tone(b,{at:i*.07,dur:1.7,f:hz(n),a:swell(.25,1.7),vib:.006,gain:.28}));
      twinkle(b,[84,89],.2,.12,.2,1.2);
      return wind(b,{dur:1.1,f:[[0,500],[1.1,2600]],q:2,a:swell(.4,1.1),gain:.2});
    }],
    'world.gate':[1,.9,()=>{
      const b=buf(3.6);
      for(const n of [50,57,62,64,69])voice(b,{dur:3.4,f:hz(n),say:'uoa',breath:.25,a:swell(.9,3.4),vib:.006,gain:.25});
      thump(b,{at:.05,f:90,to:36,dur:.9,gain:.6});
      return twinkle(b,[74,81,86],.5,.16,.22,1.6);
    }],
    'world.portal':[1,.95,()=>{
      const b=buf(2.6),spin=swell(.85,1);
      wind(b,{dur:1,f:[[0,200],[.85,3400],[1,1200]],q:1.8,a:t=>spin(t)*(.5+.5*Math.sin(TAU*(3*t+7*t*t))**2),gain:.6});
      tone(b,{dur:.95,f:[[0,hz(38)],[.85,hz(62)],[.95,hz(50)]],a:swell(.82,.95),vib:.03,rate:11,gain:.4});
      thump(b,{at:.85,f:120,to:30,dur:1.1,gain:.9});
      return wind(b,{at:.85,dur:1.6,f:[[0,2400],[1.6,180]],q:.9,a:decay(.01,.4),gain:.5});
    }],
    // Ядовитый круг: два сухих удара предупреждают, глухой хлопок — разрыв. Без плеска, он повторяется весь бой
    'world.warn':[2,.38,v=>{
      const b=buf(.8);
      for(const at of [0,.17])ring(b,{at,f:hz(v?51:50),parts:[[1,1,.16],[2.76,.45,.06],[5.4,.2,.025]],gain:at?.7:.5});
      return b;
    }],
    'world.poison':[2,.75,()=>{
      const b=buf(.6);
      thump(b,{f:170,to:56,dur:.28,gain:.9});
      return wind(b,{dur:.12,f:[[0,1800],[.12,500]],q:.8,a:decay(.002,.025),gain:.5});
    }],
    'world.echo':[1,.9,()=>{
      const b=buf(1.5);
      ring(b,{f:hz(62),parts:BRONZE,gain:.4,long:.35});thump(b,{f:140,to:44,dur:.4,gain:.8});
      return wind(b,{dur:.5,f:[[0,3800],[.5,500]],q:1,a:decay(.004,.12),gain:.5});
    }],
    'world.crit':[2,.55,v=>{
      const b=buf(.7);
      ring(b,{f:v?1865:1760,parts:SILVER,gain:.4,long:.6});
      return thump(b,{f:200,to:62,dur:.16,gain:.9});
    }],
    'world.weave':[1,.75,()=>{
      const b=buf(2.6);
      twinkle(b,[62,69,74,77,81],0,.08,.35,2);
      return voice(b,{dur:1.8,f:hz(50),say:'aou',breath:.9,a:swell(.5,1.8),gain:.3});
    }],
    'world.rank':[1,.95,()=>{
      const b=buf(3.2);
      for(const n of [50,57,62,65,69])voice(b,{dur:3,f:hz(n),say:'oa',breath:.2,a:swell(.9,3),vib:.007,gain:.25});
      twinkle(b,[74,77,81,86,89],.3,.12,.3,1.5);
      return thump(b,{at:.02,f:95,to:36,dur:.9,gain:.6});
    }],
    'world.forge':[1,.9,()=>{
      const b=buf(2);
      for(const [at,g] of [[0,.7],[.3,.8],[.62,1]]){
        ring(b,{at,f:880,parts:IRON,gain:.4*g,long:4});thump(b,{at,f:160,to:70,dur:.1,gain:.6*g});
        crackle(b,{at,dur:.25,n:26,f:6000,fade:1,gain:.25*g});
      }
      return b;
    }],
    'world.boil':[1,.8,()=>{
      const b=buf(2.6);
      bubbles(b,{dur:2,n:60,low:140,high:900,gain:.7,size:.07});
      wind(b,{dur:1.6,f:[[0,250],[.5,1600],[1.6,400]],q:.9,a:swell(.35,1.6),gain:.4});
      return twinkle(b,[69,74,77],.4,.13,.25,1.6);
    }],
    // Заставка студии: папка падает, шуршит, открывается, из неё выпрыгивает олень, складывается название
    'intro.drop':[1,.8,()=>{
      const b=buf(.5);
      thump(b,{f:190,to:78,dur:.22,gain:1});
      return wind(b,{dur:.16,f:[[0,2400],[.16,600]],q:.7,a:decay(.002,.03),gain:.4});
    }],
    'intro.rustle':[1,.3,()=>{
      const b=buf(.55);
      [0,.09,.19,.29].forEach((at,i)=>{
        wind(b,{at,dur:.1,f:[1500,2300,1700,2600][i],q:.8,a:swell(.025,.1),gain:.6});
        thump(b,{at,f:150,to:100,dur:.05,gain:.3});
      });
      return b;
    }],
    'intro.open':[1,.5,()=>{
      const b=buf(1.5);
      tone(b,{dur:.08,f:[[0,260],[.08,760]],a:swell(.015,.08),gain:.6});
      wind(b,{dur:.8,f:[[0,900],[.8,3600]],q:1.2,a:swell(.12,.8),gain:.16});
      [74,78,81,86].forEach((n,i)=>ring(b,{at:.04+i*.05,f:hz(n),parts:GLASS,gain:.3,long:.7}));
      return b;
    }],
    'intro.peek':[1,.5,()=>{
      const b=buf(.4);
      [66,69].forEach((n,i)=>tone(b,{at:i*.13,dur:.12,f:[[0,hz(n)*.94],[.05,hz(n)]],a:decay(.008,.035),gain:.7}));
      return b;
    }],
    'intro.jump':[1,.5,()=>{
      const b=buf(.5);
      wind(b,{dur:.26,f:[[0,500],[.2,3200],[.26,1800]],q:1.1,a:swell(.12,.26),gain:.4});
      return tone(b,{dur:.24,f:[[0,hz(57)],[.2,hz(74)],[.24,hz(74)]],a:swell(.1,.24),gain:.5});
    }],
    'intro.hoof':[1,.45,()=>{
      const b=buf(.3);
      [0,.06].forEach((at,i)=>{
        ring(b,{at,f:i?470:410,parts:[[1,1,.03],[2.31,.5,.016],[3.9,.3,.008]],gain:.7});
        thump(b,{at,f:170,to:110,dur:.06,gain:.4});
      });
      return b;
    }],
    'intro.letter':[1,.4,()=>ring(wind(buf(.4),{dur:.02,f:3000,a:decay(.001,.004),gain:.2}),{f:hz(74),parts:[[1,1,.07],[2,.35,.05],[4.1,.2,.02]],gain:.7})],
    'intro.logo':[1,.7,()=>{
      const b=buf(2.6);
      [50,57,62,66,69,74].forEach((n,i)=>ring(b,{at:i*.03,f:hz(n),parts:[[1,1,.5],[2,.4,.35],[3,.16,.2],[4.1,.1,.1]],gain:.5}));
      [86,93,90,98].forEach((n,i)=>ring(b,{at:.14+i*.11,f:hz(n),parts:GLASS,gain:.16})); // звёздочки вокруг названия
      return b;
    }],
    'ui.move':[1,.13,()=>ring(buf(.16),{f:hz(86),parts:GLASS,long:.12})],
    'ui.pick':[1,.32,()=>{
      const b=buf(.8);
      ring(b,{f:hz(62),parts:[[1,1,.2],[2,.5,.14],[3,.2,.08]],gain:.6});
      return ring(b,{at:.03,f:hz(81),parts:GLASS,gain:.2,long:.7});
    }]
  };

  // ---------- Инструменты для music.js ----------
  // Каждая нота рассчитана в нескольких высотах, остальные получаются небольшой сменой скорости.
  function choir(n,say){
    const dur=8.5,x=buf(dur);
    for(let v=0;v<6;v++)tone(x,{dur,f:hz(n)*2**(between(-9,9)/1200),type:'saw',a:1,vib:between(.002,.0045),rate:between(4.2,5.8),rise:1.5,gain:.2});
    for(let i=0;i<x.length;i++)x[i]+=noise()*.035;
    filter(x,'lp',1900,.5);
    return shape(formants(x,say,n<48?.92:1),t=>Math.min(1,t/1.5)**1.5*Math.min(1,Math.max(0,(dur-t)/2.8))**1.4);
  }
  function bowed(n,dur,a,bite){
    const x=buf(dur),b=new Float32Array(x.length),f=hz(n);
    for(const cents of [-3,3.5])tone(x,{dur,f:f*2**(cents/1200),type:'saw',a:1,vib:.0052,rate:5.3,rise:.9,gain:.5});
    const bow=buf(dur);for(let i=0;i<bow.length;i++)bow[i]=noise();
    mix(x,filter(bow,'bp',2400,.8),0,bite);
    mix(b,filter(x.slice(),'lp',Math.min(2600,900+f*2.2),.6),0,.7);
    for(const [r,q,g] of [[118,3,.5],[215,3.5,.55],[430,3,.4],[760,3,.25],[2300,1.5,.1]])mix(b,filter(x.slice(),'bp',r,q),0,g);
    return shape(b,a);
  }
  // fill — форма, которую струне задаёт щипок: шум для арфы, пила для электрогитары
  function pluck(n,dur,soft,t60=dur*.95,fill=noise){
    const b=buf(dur),period=SR/hz(n),s=.5,len=Math.floor(period-s-.1),frac=period-len-s,ap=(1-frac)/(1+frac);
    const line=new Float32Array(len);
    for(let i=0;i<len;i++)line[i]=fill(i/len);
    for(let k=0;k<soft;k++)for(let i=0;i<len;i++)line[i]=(line[i]+line[(i+len-1)%len])/2;
    const keep=.001**(1/(hz(n)*t60));
    let old=0,px=0,py=0;
    for(let i=0,j=0;i<b.length;i++){
      const v=line[j],low=(v+old)*.5*keep;old=v;
      py=ap*low+px-ap*py;px=low;
      line[j]=py;j=(j+1)%len;b[i]=v;
    }
    return mix(b,filter(b.slice(),'bp',240,1.2),0,.6);
  }
  const loop=(b,over)=>{ // конец плавно переходит в начало
    const x=Math.round(over*SR),n=b.length-x,out=b.slice(0,n);
    for(let i=0;i<x;i++)out[i]=b[i]*Math.sin(Math.PI/2*i/x)+b[n+i]*Math.cos(Math.PI/2*i/x);
    return out;
  };
  const roots=(name,notes,level,make,count=1,rate=22050)=>{for(const n of notes)bank['inst.'+name+'.'+n]=[count,level,v=>{SR=rate;return make(n,v)}]};
  const one=(name,count,level,make,looped,rate=22050)=>{bank['inst.'+name]=[count,level,v=>{SR=rate;return make(v)},looped]};
  roots('choir',[40,46,52,58,64,70],.5,n=>choir(n,'uo'));
  roots('chant',[43,50,57,64],.6,n=>choir(n,'ao'));
  roots('cello',[38,44,50,56,62,68,74],.6,n=>bowed(n,5.2,t=>Math.min(1,t/.16)*(.82+.18*Math.sin(Math.min(1,t/2.6)*Math.PI))*Math.min(1,Math.max(0,(5.2-t)/1)),.05));
  roots('harp',[38,45,52,59,66,73,80],.6,n=>pluck(n,4.2,n<56?6:3));
  roots('box',[74,81,88],.45,n=>{
    const b=buf(3.2);
    ring(b,{f:hz(n),parts:[[1,1,.75],[1.002,.4,.7],[2.01,.16,.5],[4.12,.22,.2],[6.9,.1,.09]],gain:.6});
    return wind(b,{dur:.03,f:3500,a:decay(.001,.006),gain:.12});
  });
  roots('bell',[38,50],.7,n=>{
    const b=buf(9);
    ring(b,{f:hz(n),parts:BRONZE,gain:.5,long:1.6});
    return wind(b,{dur:.1,f:[[0,3000],[.1,700]],q:.7,a:decay(.001,.018),gain:.2});
  });
  // ---------- Лобби: войлочное фортепиано, мягкие струнные, флейта ----------
  roots('piano',[34,41,48,55,62,69,76,83],.55,n=>{
    const b=buf(4.8),f=hz(n),parts=[],long=2.6*2**((60-n)/24);
    for(let k=1;k<=12&&f*k<8000;k++){ // у каждой ноты две чуть расстроенные струны: быстрая и долгая
      const r=k*Math.sqrt((1+.0004*k*k)/1.0004),g=Math.exp(-k*.52)*(k===7?.4:1);
      parts.push([r,g,long*.28/(1+k*.12)],[r*1.0006,g*.45,long/(1+k*.25)]);
    }
    wind(b,{dur:.05,f:Math.min(900,f*2),q:.8,a:decay(.002,.011),gain:.05});
    return shape(ring(b,{f,parts,gain:.6}),t=>Math.min(1,t/.007));
  });
  roots('pad',[45,52,59,66],.45,n=>{
    const dur=8,b=buf(dur);
    for(let v=0;v<5;v++)tone(b,{dur,f:hz(n)*2**(between(-10,10)/1200),type:'saw',a:1,vib:between(.001,.003),rate:between(3.5,5),rise:1.5,gain:.2});
    filter(filter(b,'lp',900,.5),'lp',1600,.5);
    return shape(b,t=>Math.min(1,t/1.3)**1.5*Math.min(1,Math.max(0,(dur-t)/2.6))**1.4);
  });
  roots('flute',[60,66,72,78],.5,n=>{
    const dur=4.6,b=buf(dur),f=hz(n);
    for(const [r,g] of [[1,1],[2,.3],[3,.13],[4,.04]])tone(b,{dur,f:f*r,a:1,vib:.0045,rate:4.9,rise:.9,gain:g*.5});
    wind(b,{dur,f:f*2,q:1.2,a:t=>.35+Math.exp(-t/.05),gain:.05});
    return shape(b,t=>Math.min(1,t/.1)*Math.min(1,Math.max(0,(dur-t)/.8)));
  });

  // ---------- Бой: электрогитара, бас, ударная установка ----------
  const saw=u=>1-2*u+noise()*.25;
  // Датчик стоит у края струны и гасит часть обертонов, отсюда гитарный тембр
  const pickup=(x,n,spot)=>{const d=Math.round(SR/hz(n)*spot);for(let i=x.length-1;i>=d;i--)x[i]-=x[i-d]*.85;return x};
  const level=x=>{const p=peakOf(x)||1;for(let i=0;i<x.length;i++)x[i]/=p;return x};
  // Чтение с переменной скоростью: подтяжка в начале ноты и вибрато пальцем
  function wobble(x,speed){
    const out=new Float32Array(x.length);
    for(let i=0,p=0;i<x.length&&p<x.length-1;i++){const k=Math.floor(p);out[i]=x[k]+(x[k+1]-x[k])*(p-k);p+=speed(i/SR)}
    return out;
  }
  // Струны сначала складываются, потом идут в перегруз: так рождается рык квинты.
  // Перегруз считаем на 64 кГц, иначе он свистит, затем динамик усилителя и половина частоты.
  function amp(notes,dur,{t60,soft,gain,spot=.13,chest=.35,a,speed}){
    SR=64000;
    let x=buf(dur);
    notes.forEach((n,i)=>mix(x,level(pickup(pluck(n,dur,soft,t60,saw),n,spot)),i*.0025,1/notes.length));
    if(speed)x=wobble(x,speed);
    level(filter(filter(x,'hp',95),'lp',5200));
    for(let i=0;i<x.length;i++)x[i]=Math.tanh(gain*x[i]+.15);
    drive(filter(filter(x,'hp',70),'lp',5600),1.7);
    const y=mix(mix(mix(new Float32Array(x.length),x,0,.55),filter(x.slice(),'bp',118,1.1),0,chest),filter(x.slice(),'bp',2300,.9),0,.95);
    shape(filter(filter(filter(y,'hp',75),'lp',4300,.9),'lp',5400),a);
    const out=new Float32Array(y.length>>1);
    for(let i=0;i<out.length;i++)out[i]=y[2*i];
    SR=32000;
    return out;
  }
  const held=(dur,off)=>t=>Math.min(1,Math.max(0,(dur-t)/off));
  roots('mute',[38,41,44,47],.7,n=>amp([n,n+7],.24,{t60:.2,soft:9,gain:9,chest:.8,a:t=>t<.085?1:Math.exp((.085-t)/.026)}),4);
  roots('power',[38,41,44,47,50],.75,n=>amp([n,n+7,n+12],2.8,{t60:6,soft:2,gain:13,a:held(2.8,.5)}),2);
  roots('lead',[62,67,72,77,82],.75,n=>amp([n],2.6,{t60:12,soft:1,gain:26,spot:.21,chest:.1,a:held(2.6,.4),
    speed:t=>2**((-70*Math.max(0,1-t/.06)+Math.min(1,Math.max(0,t-.16)/.35)*17*Math.sin(TAU*5.7*t))/1200)}));
  roots('clean',[45,50,55,60,65,70],.6,n=>{
    const x=level(filter(pickup(pluck(n,3,2,3.4,saw),n,.18),'lp',4200)),b=mix(x.slice(),wobble(x,t=>1+.0022*Math.sin(TAU*.8*t)),.011,.7);
    return drive(level(b),1.4);
  },1,32000);
  roots('bassgtr',[26,30,34,38],.8,n=>{
    const b=level(filter(pickup(pluck(n,1.3,5,3,saw),n,.2),'lp',2400));
    return filter(drive(b,2.6),'lp',2600);
  },2,32000);
  one('kick',2,.95,v=>{
    const b=buf(.4);
    thump(b,{f:v?158:150,to:52,dur:.2,gain:1});
    wind(b,{dur:.02,f:3400,q:.8,a:decay(.0008,.004),gain:.6});
    return drive(b,1.7);
  },false,32000);
  one('snare',3,.9,v=>{
    const b=buf(.4);
    ring(b,{f:[186,190,182][v],parts:[[1,1,.045],[1.78,.7,.03],[2.6,.35,.02]],gain:.7});
    wind(b,{dur:.32,f:1900,q:.6,type:'hp',a:decay(.001,.052),gain:.75});
    return drive(wind(b,{dur:.1,f:850,q:.9,a:decay(.001,.02),gain:.5}),1.5);
  },false,32000);
  one('hat',3,.3,v=>wind(buf(.12),{dur:.1,f:[7600,8200,7200][v],type:'hp',a:decay(.0008,.016)}),false,32000);
  one('openhat',2,.36,v=>ring(wind(buf(.6),{dur:.55,f:v?6800:6300,type:'hp',a:decay(.001,.11)}),{f:5100,parts:[[1,.05,.1],[1.34,.05,.08],[1.72,.04,.07]]}),false,32000);
  one('crash',2,.55,v=>{
    const b=buf(2.4);
    wind(b,{dur:2.3,f:[[0,3000],[2.3,5200]],q:.6,type:'hp',a:decay(.002,.42),gain:.8});
    return ring(b,{f:v?1130:1040,parts:[[1,.05,.5],[1.47,.06,.5],[2.09,.06,.45],[2.93,.06,.4],[4.17,.05,.35],[5.6,.05,.3]],gain:1});
  },false,32000);
  roots('tom',[43,48,53],.85,n=>{
    const b=buf(.6),f=hz(n);
    thump(b,{f:f*1.7,to:f,dur:.34,gain:1});
    return drive(wind(b,{dur:.05,f:1800,q:.7,a:decay(.001,.01),gain:.4}),1.4);
  },1,32000);
  one('boom',1,1,()=>{
    const b=buf(3.4);
    thump(b,{f:84,to:34,dur:2,gain:1});thump(b,{f:168,to:68,dur:.8,gain:.35});
    return wind(b,{dur:.9,f:[[0,500],[.9,90]],q:.7,type:'lp',a:decay(.004,.2),gain:.4});
  });
  one('water',3,.4,v=>{ // водный фон: смычок по металлу, полному воды
    const b=buf(6.5);
    for(const r of [1,1.37,1.83,2.41,3.07]){
      const f=hz([57,62,51][v])*r*between(.99,1.01),bend=between(-.05,.05);
      tone(b,{dur:6.3,f:[[0,f],[3,f*(1+bend)],[6.3,f*(1-bend)]],a:swell(between(1.2,3.2),6.3),vib:.008,rate:between(2,6),gain:.3/r});
    }
    return b;
  });
  one('whisper',3,.3,v=>{
    const b=buf(3.6);let t=0;
    for(const s of ['ae','ou','ie','au','oe','ua','ei'].slice(v,v+5)){
      const d=between(.35,.6);
      voice(b,{at:t,dur:d,f:100,say:s,breath:1.1,a:swell(d*.35,d),gain:between(.4,1)});t+=d*.95;
    }
    return filter(b,'hp',500,.6);
  });
  // Гул на ре: частоты кратны длине петли, поэтому стык не слышен
  one('drone',1,.5,()=>{
    const T=16,n=T*SR,b=new Float32Array(n);
    for(const [f,g] of [[36.75,.25],[73.4375,.6],[73.5625,.5],[110.0625,.5],[146.75,.55],[147,.45],[220.125,.35],[293.5625,.24],[440.25,.12],[587.5,.05]]){
      const k=Math.floor(between(1,5)),turn=rnd()*TAU,w=TAU*f/SR,lfo=TAU*k/n;
      for(let i=0;i<n;i++)b[i]+=g*Math.sin(w*i)*(.65+.35*Math.sin(lfo*i+turn));
    }
    return b;
  },true);
  // Ветер для меню, тоже петлёй
  one('air',1,.3,()=>{
    const b=buf(15);
    wind(b,{dur:15,f:[[0,300],[3,520],[7,330],[11,610],[15,300]],q:3,a:t=>.6+.4*Math.sin(t*.8),gain:.6});
    return loop(wind(b,{dur:15,f:[[0,900],[5,640],[10,1000],[15,900]],q:4,a:t=>.5+.5*Math.sin(t*.53+2),gain:.25}),1);
  },true);

  return {
    count:Object.fromEntries(Object.entries(bank).map(([k,v])=>[k,v[0]])),
    // id — имя и номер варианта через #
    render(id){
      const [name,v]=id.split('#');
      SR=FULL;seed=[...id].reduce((h,c)=>(h*31+c.charCodeAt(0))%2147483646,7)+1;
      const [,level,make,looped]=bank[name];
      const data=finish(make(Number(v)||0),level,looped);
      return {rate:SR,data};
    }
  };
}
if(typeof module==='object')module.exports=synth;
