// Звонарь утопших. Колокол вместо капюшона, язык колокола на цепи вместо меча.
// node art/source/bell.js && node web-prototype/build-sprites.js
// Вид вбок лежит в sheet.png. Остальные ракурсы той же функцией рисует art/source/turn/bell.js.
const {PNG}=require('pngjs');
const fs=require('fs'),path=require('path');
const out=path.resolve(__dirname,'../sprites/bell_ringer');
// Имя: [мс на кадр, расколот ли колокол]. broken_ включается во второй фазе.
const clips={
  idle:[105,0],fly:[70,0],toll:[85,0],swing:[60,0],crack:[80,0],spawn:[80,0],death:[100,1],
  broken_idle:[90,1],broken_fly:[60,1],broken_toll:[75,1],broken_swing:[54,1]
};
const N=15,F=144,H=48;
const {sin,cos,PI,round,abs,min,max,hypot,floor}=Math,tau=2*PI;
const ink=0x070913,black=0x02030a,plum=0x2a2048,violet=0x4b3b78,slate=0x35506e,
  deep=0x0f2c3a,sea=0x1a4c55,moss=0x2b7571,verd=0x55ad9b,pale=0xb4efd6,
  rust=0x4b2f2a,bronze=0x8d6036,brass=0xd29c4e,amber=0xffc35c,hot=0xfff1c4,white=0xfffdf2,blood=0x8a2f3c;
const mix=(a,b,t)=>a+(b-a)*t;
const noise=(x,y=0)=>{const v=sin(x*127.1+y*311.7)*43758.5453;return v-floor(v)};
// Значение по ключевым кадрам: [[кадр, значение], ...]
const keyed=(list,i)=>{
  for(let k=1;k<list.length;k++)if(i<=list[k][0]){
    const [a,x]=list[k-1],[b,y]=list[k];return mix(x,y,(i-a)/(b-a));
  }
  return list.at(-1)[1];
};
function about(name){
  const [ms,broken]=clips[name],base=name.replace('broken_','');
  const info={frames:N,frame_ms:ms,loop:base==='idle'||base==='fly'};
  if(base==='toll')info.events={ring:broken?[8,12]:[8]};
  if(base==='swing')info.events={hit:8};
  return info;
}
function build(){
  const sheet=new PNG({width:F*N,height:Object.keys(clips).length*F});
  const def={frame_size:[F,F],pivot:[72,72],animations:{}};
  let row=0;
  for(const [name,[,broken]] of Object.entries(clips)){
    const {frames,...info}=about(name);
    def.animations[name]={row,frames,frames_per_row:N,...info};
    for(let i=0;i<N;i++)draw(name.replace('broken_',''),i,!!broken,(x,y,c)=>sheet.data.writeUInt32BE(c*256+255,4*((row*F+y)*sheet.width+i*F+x)));
    row++;
  }
  fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'sheet.png'),PNG.sync.write(sheet));
  fs.writeFileSync(path.join(out,'sheet.json'),JSON.stringify(def,null,2)+'\n');
}

// Ракурс: c — доля движения вбок, d — к зрителю, turn — куда смотрит (радианы), arch — середина арки,
// lean — насколько видно раскачивание, hang — где висит язык. Сзади вместо маски бронзовый ромб.
const SIDE={c:1,d:0,turn:0,lean:1,arch:7,crack:0,hang:[13,28]};
const VIEWS={
  down:{c:0,d:1,turn:PI/2,lean:.62,arch:0,crack:-5,hang:[2,31]},downright:{c:.72,d:.7,turn:PI/4,lean:.85,arch:4,crack:-2,hang:[9,30]},
  upright:{c:.72,d:-.7,turn:-PI/4,lean:.85,arch:-5,crack:-4,back:true,hang:[8,22]},up:{c:0,d:-1,turn:-PI/2,lean:.62,arch:0,crack:-5,back:true,hang:[-3,21]}
};

// Половина ширины колокола на высоте t (0 — макушка, 1 — губа).
function profile(t){
  return keyed([[0,6],[.05,10],[.13,13.5],[.3,16],[.55,17.5],[.75,20],[.88,24],[.95,27],[1,28]],t);
}
// set(x,y,цвет) ставит точку кадра 144×144
function draw(name,i,broken,set,V=SIDE){
  const a=tau*i/N,t=i/(N-1),toll=name==='toll',swing=name==='swing',fly=name==='fly',
    spawn=name==='spawn',death=name==='death',crack=name==='crack';
  const img=new Int32Array(F*F).fill(-1);
  const floorY=43; // уровень воды: при появлении и гибели всё ниже скрыто
  // Наклон: положительный выносит губу вперёд.
  const tilt=V.lean*(toll?(broken?keyed([[0,0],[4,-.42],[6,-.62],[7,-.5],[8,.5],[9,.34],[10,-.2],[11,-.42],[12,.5],[13,.2],[14,.03]],i)
      :keyed([[0,0],[3,-.26],[6,-.58],[7,-.46],[8,.5],[9,.38],[10,-.2],[11,-.12],[12,.16],[13,.07],[14,0]],i))
    :swing?keyed([[0,0],[4,-.2],[6,-.27],[8,.24],[10,.2],[14,0]],i)
    :fly?.17+.05*sin(a):crack?.13*sin(i*2.4)*(1-t*.5)
    :death?keyed([[0,0],[3,-.16],[7,.5],[11,1],[14,1.25]],i)
    :spawn?.22*sin(i*.9)*(1-t):.05*sin(a));
  const lift=toll?keyed([[0,0],[6,-8],[7,-8],[8,3],[10,-1],[14,0]],i):crack?-5*sin(t*PI):0;
  const sink=spawn?90*(1-t)**1.6:death?keyed([[0,0],[5,2],[9,26],[14,98]],i):0;
  const oy=round(2*sin(a)*(toll||death?0:1)+lift+sink);
  const top=[fly?4*V.c:0,-47+oy],C=cos(tilt),S=sin(tilt);
  const rot=(u,v)=>[top[0]+u*C+v*S,top[1]-u*S+v*C]; // локальные координаты колокола → кадр
  const rim=rot(0,H);

  function px(x,y,c){
    x=round(x)+72;y=round(y)+72;
    if(x>=0&&x<F&&y>=0&&y<F)img[y*F+x]=c;
  }
  // Слой с контуром в один пиксель.
  function layer(paint,edge=ink){
    const b=new Int32Array(F*F).fill(-1);
    paint((x,y,c)=>{x=round(x)+72;y=round(y)+72;if(x>=0&&x<F&&y>=0&&y<F)b[y*F+x]=c});
    for(let y=0;y<F;y++)for(let x=0;x<F;x++){
      const k=y*F+x;
      if(b[k]>=0)img[k]=b[k];
      else if(edge!==null&&((x&&b[k-1]>=0)||(x<F-1&&b[k+1]>=0)||(y&&b[k-F]>=0)||(y<F-1&&b[k+F]>=0)))img[k]=edge;
    }
  }
  // Мокрые пряди и обрывки верёвок под губой.
  const drift=fly?-1.15*V.c:toll?-tilt*.7:swing?-tilt*.6:0;
  const strands=()=>{
  layer(p=>{
    for(let k=-9;k<=9;k++){
      const len=(31+7*sin(k*2.3)+3*noise(k)-abs(k)*.9)*(death?1-t*.5:fly?1-.22*V.d:1);
      for(let v=-7;v<len;v++){
        const q=max(0,v)/len;
        const x=rim[0]+k*2.15*(1-q*.5)+drift*q*q*24+sin(v*.2-a+k*.8)*q*2.6;
        const y=rim[1]+v-(fly?q*q*7:0);
        if(q>.72&&(k&1)&&noise(k,v)>.6)continue;
        p(x,y,k%4===0?(q<.6?sea:moss):k%3===0?violet:(k&1)?black:plum);
        if(k%3===0&&q<.7)p(x+1,y,black);
      }
    }
  });
  // Два длинных каната: по ним Звонарь поднимает колокол.
  layer(p=>{
    for(const [k,off] of [[-17,0],[13,2]]){
      const root=rot(k,H-1);
      for(let v=0;v<34;v+=.5){
        const q=v/34,x=root[0]+drift*q*30+sin(v*.17-a+off)*q*5,y=root[1]+v*(fly?.7:1);
        p(x,y,floor(v/2)%2?bronze:rust);
      }
    }
  });
  };
  // Колокол: обратное преобразование каждой точки, поэтому при наклоне нет дыр.
  const gap=broken?1:crack?max(0,(i-4)/10):0;
  // Язык колокола на цепи.
  const hang=[V.hang[0]+2*sin(a-.8)+drift*15,V.hang[1]+cos(a)];
  let q=[rim[0]*.4+hang[0],hang[1]+oy],trace=null;
  if(toll)q=[rim[0]*.9+10*V.c+2*(1-V.c),rim[1]+(V.back?14:20)+(i===8||broken&&i===12?-5:0)];
  if(swing){
    const w=V===SIDE?1:keyed([[0,0],[4,1],[11,1],[14,0]],i);
    const ang=keyed([[0,1.1],[3,2.3],[6,3.75],[7,4.7],[8,6.28],[9,6.75],[11,7.2],[14,7.38]],i)+V.turn*w;
    const r=keyed([[0,24],[5,31],[7,43],[8,52],[9,48],[12,30],[14,24]],i);
    const tall=g=>.86+(V.back?.42*max(0,-sin(g)):0); // со спины удар виден над колоколом
    q=[6*V.c+cos(ang)*r,5+oy*.3+sin(ang)*r*tall(ang)];
    if(w<1)q=[mix(rim[0]*.4+hang[0],q[0],w),mix(hang[1]+oy,q[1],w)];
    if(i>=7&&i<=10)trace=()=>{for(let j=0;j<150;j++){ // след идёт по той же дуге
      const fade=j/150,back=ang-.12-fade*(i===10?1:1.6);
      if(fade>.45&&(j%7)/7<(fade-.45)*1.7)continue;
      for(let w=0;w<5*(1-fade)+.5;w++)px(6*V.c+cos(back)*(r+4-w),5+sin(back)*(r+4-w)*tall(back),w===0?hot:w===1?amber:bronze);
    }};
  }
  if(death)q=[(24+t*8)*(V.c+(1-V.c)*.4),30+oy*.55];
  if(spawn)q=[V.hang[0]-1,V.hang[1]+2+oy];
  const from=[rim[0]+5*V.c*C,rim[1]-1];
  const clapper=()=>{
    trace?.();
    layer(p=>{
      const n=max(6,hypot(q[0]-from[0],q[1]-from[1])*1.2),sag=swing?0:5;
      for(let j=0;j<=n;j++){
        const u=j/n;
        p(mix(from[0],q[0],u),mix(from[1],q[1],u)+sin(u*PI)*sag,floor(j/2)%2?slate:0x91a5bd);
      }
    });
    layer(p=>{
      for(let v=-8;v<=8;v++)for(let u=-8;u<=8;u++){
        const r=v<-1?3.2+(v+8)*.6:7.4;
        if(v<-1?abs(u)>r:hypot(u,v+.5)>r)continue;
        const l=-u*.7-v*.5;
        p(q[0]+u,q[1]+v,abs(u)+abs(v-1)<=2?amber:l>5?hot:l>2?brass:l>-2?bronze:l>-5?rust:plum);
      }
    });
  };
  const behind=V.back&&!death;
  if(behind)clapper();
  strands();
  layer(p=>{
    for(let Y=-72;Y<72;Y++)for(let X=-72;X<72;X++){
      const dx=X-top[0],dy=Y-top[1],u=dx*C-dy*S,v=dx*S+dy*C;
      if(v>-8&&v<1){ // ушко
        const e=(u/5.5)**2+((v+2.5)/5.5)**2;
        if(e<=1&&e>.22){p(X,Y,u<-1?brass:u<2?bronze:rust);continue}
      }
      const bow=5*Math.sqrt(max(0,1-(u/28)**2)); // губа выгнута к зрителю
      if(v<0||v>H+bow)continue;
      const k=v/(H+bow),w=profile(k);
      if(abs(u)>w)continue;
      const s=u/w,lip=k>.93;
      // Отколотый край второй фазы
      if(gap>.35&&u<-12&&k>1-(.05+.017*min(9,-12-u))*gap+.035*sin(u*2.1))continue;
      // Арка в стенке. За ней темнота и маска.
      const au=(u-V.arch)/(10*(1-max(0,.62-k)*1.7));
      if(!V.back&&k>.36&&k<.95&&abs(au)<1&&k>.36+.17*au*au){
        p(X,Y,abs(au)>.8?plum:black);continue;
      }
      let c;
      const l=-s*.75-(k-.35)*.35+.12*sin(u*1.3)+(noise(round(u),0)-.5)*.22;
      if(lip)c=l>.35?hot:l>-.1?brass:l>-.5?bronze:rust;
      else {
        c=l>.62?pale:l>.33?verd:l>-.02?moss:l>-.36?sea:l>-.62?deep:plum;
        // Литые пояса и потёки бронзы под патиной
        if(abs(k-.2)<.018||abs(k-.8)<.018)c=l>0?brass:bronze;
        else if(noise(round(u*.7),3)>.72&&k>.3+.4*noise(round(u*.7),9)&&k<.78)c=l>.1?bronze:rust;
        else if(noise(round(u*.5),5)>.76&&s>.1)c=violet;
        if(k>.225&&k<.31&&((round(u)+60)%7===0||((round(u)+60)%7===3&&k<.265)))c=amber;
      }
      // Трещина
      const crackU=keyed([[0,-4],[9,-8],[14,-4],[22,-10],[28,-6],[38,-13],[54,-11]],v)+V.crack;
      const reach=mix(.6,.14,gap),width=.5+1.5*gap*max(.2,k-reach);
      if(k>reach&&abs(u-crackU)<width+1){
        c=abs(u-crackU)>=width?ink:abs(u-crackU)<width-.8?hot:amber;
      }
      // Боковой скол отходит от излома
      if(gap>.6&&v>21&&v<27&&abs(u+10+(v-21)*1.1)<.8)c=amber;
      // Литой ромб на спине повторяет маску
      if(V.back){
        const m=abs(u-V.arch)/7.5+abs(v-29)/11.5,n=abs(u-V.arch)/2.2+abs(v-29)/5;
        if(m<1.12&&m>.86||n<1)c=v-29+(u-V.arch)<-1?brass:v-29+(u-V.arch)<6?bronze:rust;
        else if(m<=.86&&m>.68||n<1.7&&m<.8)c=deep;
      }
      p(X,Y,c);
    }
  });
  // Маска: белый ромб с тёмным разрезом, как у болотных духов.
  const wake=toll&&i>=3&&i<=12||crack||swing&&i>=4&&i<=9;
  const eye=rot(V.arch+.5,32+.6*sin(a));
  if(!V.back)for(let Y=-10;Y<=10;Y++)for(let X=-10;X<=10;X++){
    const x=round(eye[0])+X,y=round(eye[1])+Y,u=X*C-Y*S,v=X*S+Y*C;
    if(abs(u)/5.4+abs(v)/8.6>1)continue;
    const slit=abs(u)/1.9+abs(v)/4.4<=1;
    px(x,y,slit?(wake?amber:abs(u)<.7&&abs(v)<2?blood:ink):u>2.6&&v>0?0xc9d7e6:white);
  }
  if(!behind)clapper();
  // Искры звона, осколки и рябь.
  if(toll&&(i>=8&&i<=10||broken&&i>=12)){
    const j=i>=12?i-12:i-8;
    for(const side of [-1,1])for(let n=0;n<3;n++)for(let v=-9+n*2;v<=9-n*2;v++){
      if(noise(v+n*9,i)<.18*j)continue;
      px(rim[0]+side*(35+n*5+j*4-abs(v)*.35),rim[1]-10+v*1.4,n===0?hot:amber);
    }
  }
  if(toll&&i>=2&&i<8)for(let n=0;n<13;n++){
    const g=n*tau/13+i*.35,r=46-i*4.4; // свет стягивается к маске
    const [x,y]=rot(V.arch+.5+cos(g)*r,32+sin(g)*r);px(x,y,n%3?amber:hot);px(x+1,y,brass);
  }
  if(crack||death&&i<9)for(let n=0;n<15;n++){
    const g=n*2.4,r=(crack?max(0,i-4):i)*(2.6+noise(n)*3.4)+8;
    const x=-9+cos(g)*r,y=-14+oy*.4+sin(g)*r+(r*r)/95;
    if((crack&&i<5)||r>58)continue;
    px(x,y,n%3?brass:hot);px(x+1,y,n%3?bronze:amber);px(x,y+1,n%2?verd:rust);
  }
  if(spawn||death){
    const level=min(1,sink/22);
    for(let x=-72;x<72;x++)for(let y=floorY;y<72;y++)img[(y+72)*F+x+72]=-1;
    const wet=spawn?1-t*.92:min(1,i/5)*(1-max(0,(i-11)/3.2));
    if(level>0||i<N-1)for(let n=0;n<3;n++){
      const R=(15+n*11+(i*2.3)%11)*(.55+.45*wet);
      for(let j=0;j<120;j++){
        const g=j*tau/120;
        if(noise(j+n*50,i)>wet*(.95-n*.22))continue;
        px(cos(g)*R,floorY-1+sin(g)*R*.26,n===0?pale:n===1?verd:moss);
      }
    }
    if(death&&i===N-1)img.fill(-1);
  }
  for(let y=0;y<F;y++)for(let x=0;x<F;x++){
    const c=img[y*F+x];
    if(c>=0)set(x,y,c);
  }
}
if(require.main===module)build();
module.exports={clips,about,draw,VIEWS};
